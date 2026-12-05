// MonadCharge demo sunucusu: npm run demo -- --network local|testnet  →  http://localhost:5173
// Anahtarlar yalnızca bu Node sürecinde (.env) kalır; tarayıcı olayları SSE ile alır ve yalnızca komut gönderir.
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer as createVite } from "vite";
import { getAddress, isAddress, type Address } from "viem";
import { monadChargeAbi } from "../client/generated/MonadCharge";
import { makeContext } from "../client/context";
import { addressUrl, parseNetworkArg } from "../client/net";
import { runScenario, type Mode, type ScenarioEvent } from "../client/scenario";
import { DEFAULT_STATION, DEFAULT_TRACE, makeTrace } from "../client/trace";
import { optionalEnv } from "../client/env";

const network = parseNetworkArg();
const portArg = process.argv.indexOf("--port");
const PORT = Number(portArg >= 0 ? process.argv[portArg + 1] : (optionalEnv("DEMO_PORT") ?? "5173"));
const THRESHOLD_WH = Number(optionalEnv("DEMO_THRESHOLD_WH") ?? "150");

const clients = new Set<ServerResponse>();
let history: ScenarioEvent[] = [];
let running = false;
let cutRequested = false;

const ctx = await makeContext(network, (record) => broadcast({ type: "tx", record }));
const d = ctx.deployment;
const roles = ctx.net.roles;

function broadcast(e: ScenarioEvent | { type: "reset" } | { type: "error"; msg: string }) {
  if (e.type === "reset") history = [];
  else history.push(e as ScenarioEvent);
  const data = `data: ${JSON.stringify(e, (_k, v) => (typeof v === "bigint" ? v.toString() : v))}\n\n`;
  for (const c of clients) c.write(data);
}

const readJson = (p: string) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null);

/** ?fleet=0x… geçerli bir adresse onu, değilse .env'deki filo hesabını döndürür. */
function fleetParam(url: URL): Address {
  const f = url.searchParams.get("fleet");
  return f && isAddress(f) ? getAddress(f) : roles.fleet.address;
}

async function config(fleet: Address) {
  const c = { address: d.address, abi: monadChargeAbi } as const;
  const setup = d.setup!;
  const [policy, remaining, fleetBalance, allow1, allow2] = await Promise.all([
    ctx.publicClient.readContract({ ...c, functionName: "policies", args: [fleet, roles.vehicle.address] }),
    ctx.publicClient.readContract({ ...c, functionName: "remainingToday", args: [fleet, roles.vehicle.address] }),
    ctx.publicClient.readContract({ ...c, functionName: "fleetBalance", args: [fleet] }),
    ctx.publicClient.readContract({
      ...c,
      functionName: "operatorAllowed",
      args: [fleet, roles.vehicle.address, BigInt(setup.operator1Id)],
    }),
    ctx.publicClient.readContract({
      ...c,
      functionName: "operatorAllowed",
      args: [fleet, roles.vehicle.address, BigInt(setup.operator2Id)],
    }),
  ]);
  const bench = readJson(`bench/results/latest-${network}.json`);
  return {
    network,
    chainId: d.chainId,
    contract: d.address,
    contractUrl: addressUrl(ctx.net, d.address),
    explorer: ctx.net.explorer,
    disputeWindow: d.disputeWindow,
    setup: d.setup,
    roles: Object.fromEntries(Object.entries(roles).map(([k, a]) => [k, a.address])),
    fleet,
    usingEnvFleet: fleet === roles.fleet.address,
    rpcUrl: ctx.net.rpcUrl,
    policy: { maxPricePerWh: policy[0].toString(), dailyCap: policy[1].toString(), active: policy[2] },
    allowed: { operator1: allow1, operator2: allow2 },
    remainingToday: remaining.toString(),
    fleetBalance: fleetBalance.toString(),
    station: DEFAULT_STATION,
    thresholdWh: THRESHOLD_WH,
    bench: bench && {
      startedAt: bench.startedAt,
      network: bench.network,
      runs: bench.runs.map(({ txs: _t, ...r }: { txs: unknown }) => r),
    },
    previousDemo: readJson(`bench/results/demo-${network}-latest.json`),
    running,
  };
}

async function startRun(mode: Mode, fleet: Address) {
  if (running) return;
  running = true;
  cutRequested = false;
  broadcast({ type: "reset" });
  try {
    const result = await runScenario(
      ctx,
      {
        mode,
        trace: makeTrace(DEFAULT_TRACE),
        station: DEFAULT_STATION,
        thresholdWh: THRESHOLD_WH,
        maxWh: 2_000,
        sessionDurationSec: 30 * 60,
        tryRejectedOffer: true,
        fleet,
      },
      broadcast,
      () => cutRequested,
    );
    mkdirSync("bench/results", { recursive: true });
    writeFileSync(
      `bench/results/demo-${network}-latest.json`,
      JSON.stringify({ finishedAt: new Date().toISOString(), result }, null, 2) + "\n",
    );
  } catch (e) {
    broadcast({ type: "error", msg: e instanceof Error ? e.message : String(e) });
  } finally {
    running = false;
  }
}


async function api(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const json = (status: number, body: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/api/events") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" });
    for (const e of history) res.write(`data: ${JSON.stringify(e)}\n\n`);
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return true;
  }
  if (url.pathname === "/api/config") {
    json(200, await config(fleetParam(url)));
    return true;
  }
  if (url.pathname === "/api/run" && req.method === "POST") {
    const mode = url.searchParams.get("mode") === "A" ? "A" : "B";
    if (running) {
      json(409, { started: false, reason: "Bir koşu zaten sürüyor" });
    } else {
      void startRun(mode, fleetParam(url));
      json(202, { started: true, mode });
    }
    return true;
  }
  if (url.pathname === "/api/cut" && req.method === "POST") {
    cutRequested = true;
    json(200, { cut: true });
    return true;
  }
  return false;
}

const httpServer = createHttpServer(async (req, res) => {
  try {
    if (await api(req, res)) return;
  } catch (e) {
    res.writeHead(500);
    res.end(String(e));
    return;
  }
  vite.middlewares(req, res);
});
// HMR aynı HTTP sunucusunu kullanır; birden fazla demo kopyası ayrı portlarda çakışmadan çalışır.
const vite = await createVite({
  root: "web",
  server: { middlewareMode: true, hmr: { server: httpServer } },
  appType: "spa",
  logLevel: "warn",
});
httpServer.listen(PORT, "127.0.0.1", () => {
  console.log(`MonadCharge demo (${network}): http://localhost:${PORT}`);
  console.log(`Kontrat: ${d.address}`);
});

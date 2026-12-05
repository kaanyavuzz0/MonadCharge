// Tekrarlanabilir ölçüm: aynı sayaç izi ve aynı kesinti anı iki modda çalıştırılır.
//   npm run bench -- --network local|testnet [--modes A,B] [--cut 20] [--threshold 150]
// Çıktı: bench/results/<ağ>-<zaman>.json, bench/results/latest-<ağ>.json ve bench/results/latest-<ağ>.md
import { mkdirSync, writeFileSync } from "node:fs";
import { makeContext } from "../client/context";
import { parseNetworkArg } from "../client/net";
import { runScenario, type Mode, type RunResult, type ScenarioParams } from "../client/scenario";
import { DEFAULT_STATION, DEFAULT_TRACE, makeTrace } from "../client/trace";
import { renderMarkdown, type BenchFile } from "./report";

function arg(name: string, fallback: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const network = parseNetworkArg();
const modes = arg("modes", "A,B").split(",") as Mode[];
const trace = makeTrace(DEFAULT_TRACE);
const base: Omit<ScenarioParams, "mode"> = {
  trace,
  station: DEFAULT_STATION,
  cutAfterReceipt: Number(arg("cut", "20")),
  thresholdWh: Number(arg("threshold", "150")),
  maxWh: 2_000,
  sessionDurationSec: 30 * 60,
  tryRejectedOffer: false,
};

const ctx = await makeContext(network, (r) =>
  console.log(`  ${r.kind.padEnd(10)} ${r.receiptMs.toFixed(0).padStart(5)} ms  ${r.url ?? r.hash}`),
);
const startedAt = new Date().toISOString();
const runs: RunResult[] = [];
for (const mode of modes) {
  console.log(`\n▶ Mod ${mode} (${mode === "A" ? "her fiş zincire" : `eşik ${base.thresholdWh} Wh`})`);
  runs.push(await runScenario(ctx, { ...base, mode }, () => {}));
}

const file: BenchFile = {
  startedAt,
  finishedAt: new Date().toISOString(),
  network,
  chainId: ctx.deployment.chainId,
  contract: ctx.deployment.address,
  rpcHost: new URL(ctx.net.rpcUrl).host,
  trace: { spec: DEFAULT_TRACE, cumulativeWh: trace },
  station: DEFAULT_STATION,
  runs,
};
mkdirSync("bench/results", { recursive: true });
const stamp = startedAt.replace(/[:.]/g, "-");
const json = JSON.stringify(file, null, 2) + "\n";
writeFileSync(`bench/results/${network}-${stamp}.json`, json);
writeFileSync(`bench/results/latest-${network}.json`, json);
const md = renderMarkdown(file, ctx.net.explorer);
writeFileSync(`bench/results/latest-${network}.md`, md);
console.log("\n" + md);
process.exit(0);

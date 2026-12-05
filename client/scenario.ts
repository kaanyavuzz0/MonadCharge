// Şarj senaryosu: teklif → teminat → çift imzalı şarj → araç imzası kesilir → istasyon sınırda durur →
// tek taraflı tahsilat → filo iadesi. Benchmark ve web demosu aynı motoru kullanır.
//
// Mod A: her çift imzalı fiş zincire yazılır (settle).
// Mod B: operatörün zincire yazılmamış alacağı eşiğe ulaşınca mahsup edilir.
// Her iki modda maliyet kapsamı aynıdır: açılış + mahsuplar + startClose + finalizeClose + withdrawCredit.
import {
  BaseError,
  ContractFunctionRevertedError,
  parseEventLogs,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from "viem";
import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import { monadChargeAbi } from "./generated/MonadCharge";
import { signMeter, signOffer, type Offer } from "./eip712";
import type { Deployment, Network, RoleName } from "./net";
import { stationStop, whAt, type StationParams, type StopResult } from "./trace";
import type { TxRecord, TxSender } from "./tx";

export type Mode = "A" | "B";

export interface ScenarioParams {
  mode: Mode;
  trace: number[];
  station: StationParams;
  /** Benchmark: araç bu numaralı fişten sonra imzalamaz. Demo: undefined (düğmeyle kesilir). */
  cutAfterReceipt?: number;
  /** Mod B eşiği (Wh). */
  thresholdWh: number;
  maxWh: number;
  sessionDurationSec: number;
  /** Operatör 2'nin teklifini eth_call ile dener (zincire işlem yazmaz). */
  tryRejectedOffer: boolean;
  /** Teminatı sağlayan filo. Verilmezse .env'deki filo hesabı; demoda MetaMask ile bağlanan adres olabilir. */
  fleet?: Address;
}

export type ScenarioEvent =
  | { type: "offer"; operator: 1 | 2; offer: Record<string, string>; signature: Hex; accepted: boolean; reason?: string }
  | { type: "tx"; record: TxRecord }
  | { type: "sessionOpened"; sessionId: string; collateral: string; pricePerWh: string; maxWh: string }
  | {
      type: "meter";
      deliveredWh: number;
      jointWh: number;
      settledWh: number;
      unsignedWh: number;
      vehicleSigning: boolean;
      charging: boolean;
    }
  | { type: "receipt"; index: number; wh: number; stationSigned: boolean; vehicleSigned: boolean }
  | { type: "cut"; lastJointWh: number }
  | ({ type: "stationStop"; boundWh: number; cutLatencyMs: number } & StopResult)
  | { type: "closing"; disputeEndsAt: number; windowSec: number; claimedWh: number }
  | { type: "closed"; finalWh: string; paid: string; refunded: string }
  | { type: "withdrawn"; amount: string }
  | { type: "done"; result: RunResult }
  | { type: "log"; msg: string };

export interface Stats {
  n: number;
  avg: number;
  p95: number;
}

export interface RunResult {
  mode: Mode;
  network: string;
  chainId: number;
  contract: Address;
  sessionId: string;
  params: Omit<ScenarioParams, "trace"> & { traceTicks: number };
  settleCount: number;
  receiptMs: Stats;
  settleReceiptMs: Stats;
  finalityMs: Stats | null;
  totalFeeWei: string;
  feeByKind: Record<string, string>;
  feeByPayer: Record<string, string>;
  /** Kesinti anından operatörün tahsil edilebilir alacağın tamamını çektiği makbuza kadar (ms). */
  collectionMs: number;
  lastJointWh: number;
  deliveredWh: number;
  uncollectableWh: number;
  finalSettledWh: number;
  refundedWei: string;
  disputeWindowSec: number;
  /** Ethereum L1 modeli için aynı başlangıç/bitiş: açılış makbuzu → son mahsup makbuzu (X = açılış + mahsuplar). */
  chain: { x: number; monadMs: number; l1ModelSec: number };
  txs: TxRecord[];
}

export interface ScenarioContext {
  net: Network;
  deployment: Deployment;
  publicClient: PublicClient;
  wallet: (r: RoleName) => WalletClient;
  sender: TxSender;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function stats(xs: number[]): Stats {
  if (xs.length === 0) return { n: 0, avg: 0, p95: 0 };
  const s = [...xs].sort((a, b) => a - b);
  const avg = s.reduce((a, b) => a + b, 0) / s.length;
  // en yakın sıra yöntemi (nearest-rank)
  const p95 = s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)];
  return { n: s.length, avg, p95 };
}

const randomNonce = () => BigInt("0x" + randomBytes(32).toString("hex"));

function revertReason(e: unknown): string {
  if (e instanceof BaseError) {
    const r = e.walk((x) => x instanceof ContractFunctionRevertedError);
    if (r instanceof ContractFunctionRevertedError && r.data) {
      return `${r.data.errorName}(${(r.data.args ?? []).map(String).join(", ")})`;
    }
    return e.shortMessage;
  }
  return String(e);
}

const offerJson = (o: Offer) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v)]));

export async function runScenario(
  ctx: ScenarioContext,
  p: ScenarioParams,
  emit: (e: ScenarioEvent) => void,
  cutSignal?: () => boolean,
): Promise<RunResult> {
  const { net, deployment: d, publicClient, sender } = ctx;
  const setup = d.setup;
  if (!setup) throw new Error("Kurulum yok: npm run setup");
  const address = d.address;
  const chainId = d.chainId;
  const roles = net.roles;
  const firstTx = sender.records.length;
  const c = { address, abi: monadChargeAbi } as const;

  // ---------------- 1. Teklifler ----------------
  const now = BigInt(Math.floor(Date.now() / 1000));
  const mkOffer = (stationId: string, price: string): Offer => ({
    stationId: BigInt(stationId),
    fleet: p.fleet ?? roles.fleet.address,
    vehicle: roles.vehicle.address,
    pricePerWh: BigInt(price),
    maxWh: BigInt(p.maxWh),
    expiry: now + 600n,
    nonce: randomNonce(),
  });

  if (p.tryRejectedOffer) {
    const offer2 = mkOffer(setup.station2Id, setup.price2);
    const sig2 = await signOffer(roles.operator2, chainId, address, offer2);
    let reason = "";
    try {
      await publicClient.simulateContract({
        ...c,
        functionName: "openSession",
        args: [offer2, sig2, BigInt(p.sessionDurationSec)],
        account: roles.vehicle,
      });
      reason = "beklenmedik şekilde kabul edildi";
    } catch (e) {
      reason = revertReason(e);
    }
    emit({ type: "offer", operator: 2, offer: offerJson(offer2), signature: sig2, accepted: false, reason });
  }

  const offer1 = mkOffer(setup.station1Id, setup.price1);
  const sig1 = await signOffer(roles.operator1, chainId, address, offer1);
  // Önce eth_call ile dene: politika/kasa eksikse okunur nedenle dur, zincire başarısız işlem gönderme.
  try {
    await publicClient.simulateContract({
      ...c,
      functionName: "openSession",
      args: [offer1, sig1, BigInt(p.sessionDurationSec)],
      account: roles.vehicle,
    });
  } catch (e) {
    const reason = revertReason(e);
    emit({ type: "offer", operator: 1, offer: offerJson(offer1), signature: sig1, accepted: false, reason });
    throw new Error(`Operatör 1 teklifi açılamadı: ${reason}. Filo kasasını ve politikasını kontrol edin.`);
  }
  emit({ type: "offer", operator: 1, offer: offerJson(offer1), signature: sig1, accepted: true });

  // ---------------- 2. Teminat kilidi (araç gönderir) ----------------
  const open = await sender.write(
    ctx.wallet("vehicle"),
    { ...c, functionName: "openSession", args: [offer1, sig1, BigInt(p.sessionDurationSec)] },
    "open",
    "Teklif kabulü ve teminat kilidi",
  );
  const [opened] = parseEventLogs({ abi: monadChargeAbi, logs: open.receipt.logs, eventName: "SessionOpened" });
  const sessionId = opened.args.sessionId;
  const price = BigInt(setup.price1);
  emit({
    type: "sessionOpened",
    sessionId: sessionId.toString(),
    collateral: opened.args.collateral.toString(),
    pricePerWh: price.toString(),
    maxWh: String(p.maxWh),
  });

  // ---------------- 3. Operatör mahsup kuyruğu ----------------
  const receipts = new Map<number, { st: Hex; vh: Hex }>();
  const queue: number[] = [];
  let settledWh = 0;
  let queuedWh = 0;
  let workerBusy = false;
  const settleRecords: TxRecord[] = [];

  const worker = async () => {
    if (workerBusy) return;
    workerBusy = true;
    try {
      while (queue.length > 0) {
        const wh = queue.shift()!;
        const sigs = receipts.get(wh)!;
        const { record } = await sender.write(
          ctx.wallet("operator1"),
          { ...c, functionName: "settle", args: [sessionId, BigInt(wh), sigs.st, sigs.vh] },
          "settle",
          `Mahsup ${wh} Wh`,
        );
        settleRecords.push(record);
        settledWh = wh;
      }
    } finally {
      workerBusy = false;
    }
  };
  let workerPromise: Promise<void> = Promise.resolve();
  let workerError: unknown;
  const kick = () => {
    if (!workerBusy) workerPromise = worker().catch((e) => void (workerError = e));
  };

  // ---------------- 4. Çift imzalı şarj (gerçek zamanlı oynatma) ----------------
  const { trace, station } = p;
  const SUB = 10;
  let jointWh = 0;
  let cutIndex: number | undefined;
  let cutAtMs = 0;
  const lastTick = trace.length - 1;

  for (let i = 1; i <= lastTick; i++) {
    for (let k = 1; k <= SUB; k++) {
      await sleep(station.tickMs / SUB);
      const delivered = whAt(trace, station.tickMs, (i - 1 + k / SUB) * station.tickMs);
      emit({
        type: "meter",
        deliveredWh: delivered,
        jointWh,
        settledWh,
        unsignedWh: delivered - jointWh,
        vehicleSigning: true,
        charging: true,
      });
    }
    const wh = trace[i];
    const cutNow = p.cutAfterReceipt !== undefined ? i > p.cutAfterReceipt : (cutSignal?.() ?? false) || i === lastTick;
    if (cutNow) {
      cutIndex = i - 1;
      break;
    }
    const st = await signMeter(roles.station1, chainId, address, sessionId, BigInt(wh));
    const vh = await signMeter(roles.vehicle, chainId, address, sessionId, BigInt(wh));
    receipts.set(wh, { st, vh });
    jointWh = wh;
    emit({ type: "receipt", index: i, wh, stationSigned: true, vehicleSigned: true });
    if (p.mode === "A" || wh - queuedWh >= p.thresholdWh) {
      queue.push(wh);
      queuedWh = wh;
      kick();
    }
    if (p.cutAfterReceipt !== undefined && i === p.cutAfterReceipt) {
      cutIndex = i;
      break;
    }
  }
  if (cutIndex === undefined) cutIndex = lastTick - 1;

  // Kesinti: araç bundan sonra imzalamaz.
  cutAtMs = performance.now();
  emit({ type: "cut", lastJointWh: jointWh });

  // ---------------- 5. Simüle istasyon: kesme gecikmesi dahil sınırda duruş ----------------
  const stop = stationStop(trace, cutIndex, station);
  const steps = Math.max(1, Math.round(stop.stopAfterMs / (station.tickMs / SUB)));
  let unsignedReceiptShown = false;
  for (let k = 1; k <= steps; k++) {
    await sleep(stop.stopAfterMs / steps);
    const dt = (k * stop.stopAfterMs) / steps;
    const delivered = Math.min(stop.stopWh, whAt(trace, station.tickMs, cutIndex * station.tickMs + dt));
    if (!unsignedReceiptShown && dt >= station.tickMs) {
      unsignedReceiptShown = true;
      emit({ type: "receipt", index: cutIndex + 1, wh: trace[cutIndex + 1], stationSigned: true, vehicleSigned: false });
    }
    emit({
      type: "meter",
      deliveredWh: delivered,
      jointWh,
      settledWh,
      unsignedWh: delivered - jointWh,
      vehicleSigning: false,
      charging: k < steps,
    });
  }
  emit({
    type: "stationStop",
    ...stop,
    boundWh: stop.lastJointWh + station.maxUnsignedWh,
    cutLatencyMs: stop.stopAfterMs,
  });

  // Kuyruk boşalana kadar bekle (mod A'da kesintiden sonra da sürebilir).
  while (workerBusy || queue.length > 0) {
    await workerPromise;
    if (workerError) throw workerError;
    if (queue.length > 0) kick();
  }
  if (workerError) throw workerError;

  // ---------------- 6. Tek taraflı tahsilat ve filo iadesi ----------------
  let collectionEndMs = 0;
  const withdraw = async () => {
    const { record, receipt } = await sender.write(
      ctx.wallet("operator1"),
      { ...c, functionName: "withdrawCredit", args: [sessionId] },
      "withdraw",
      "Operatör alacağını çeker",
    );
    const [w] = parseEventLogs({ abi: monadChargeAbi, logs: receipt.logs, eventName: "CreditWithdrawn" });
    emit({ type: "withdrawn", amount: w.args.amount.toString() });
    collectionEndMs = record.receiptAtMs;
  };

  if (p.mode === "A" && settledWh > 0) await withdraw(); // her şey zaten mahsup edildi

  const claimWh = jointWh;
  const claimSigs = claimWh > settledWh ? receipts.get(claimWh)! : { st: "0x" as Hex, vh: "0x" as Hex };
  await sender.write(
    ctx.wallet("operator1"),
    { ...c, functionName: "startClose", args: [sessionId, BigInt(claimWh), claimSigs.st, claimSigs.vh] },
    "startClose",
    `Tek taraflı kapanış talebi ${claimWh} Wh`,
  );
  const s = await publicClient.readContract({ ...c, functionName: "getSession", args: [sessionId] });
  const disputeEndsAt = Number(s.disputeEndsAt);
  emit({ type: "closing", disputeEndsAt, windowSec: d.disputeWindow, claimedWh: claimWh });

  // İtiraz penceresinin dolmasını zincir saatine göre bekle.
  for (;;) {
    // Anvil otomatik madencilikte boş blok üretmez; yerelde saati ilerletmek için boş blok kazılır.
    if (net.name === "local") await publicClient.request({ method: "evm_mine" } as never);
    const b = await publicClient.getBlock({ blockTag: "latest" });
    if (Number(b.timestamp) >= disputeEndsAt) break;
    await sleep(Math.min(1000, Math.max(200, (disputeEndsAt - Number(b.timestamp)) * 1000 - 200)));
  }
  let fin: Awaited<ReturnType<TxSender["write"]>> | undefined;
  for (let attempt = 0; ; attempt++) {
    try {
      fin = await sender.write(
        ctx.wallet("operator1"),
        { ...c, functionName: "finalizeClose", args: [sessionId] },
        "finalize",
        "Pencere doldu: hesaplaşma ve filo iadesi",
      );
      break;
    } catch (e) {
      if (attempt >= 10) throw e;
      await sleep(500); // tahmin aşamasında DisputeWindowOpen dönebilir; bir sonraki bloğu bekle
    }
  }
  const [closed] = parseEventLogs({ abi: monadChargeAbi, logs: fin!.receipt.logs, eventName: "SessionClosed" });
  emit({
    type: "closed",
    finalWh: closed.args.finalWh.toString(),
    paid: closed.args.paid.toString(),
    refunded: closed.args.refunded.toString(),
  });
  if (p.mode === "B" || settledWh === 0) await withdraw();

  // ---------------- 7. Ölçümler ----------------
  await sender.settleFinality();
  const txs = sender.records.slice(firstTx);
  const fees: Record<string, bigint> = {};
  const payers: Record<string, bigint> = {};
  const nameOf = (a: string) =>
    (Object.entries(roles).find(([, acc]) => acc.address.toLowerCase() === a.toLowerCase())?.[0] ?? a) as string;
  let total = 0n;
  for (const t of txs) {
    const f = BigInt(t.feeWei);
    total += f;
    fees[t.kind] = (fees[t.kind] ?? 0n) + f;
    payers[nameOf(t.from)] = (payers[nameOf(t.from)] ?? 0n) + f;
  }
  const fin2 = txs.filter((t) => t.finalityMs !== undefined).map((t) => t.finalityMs!);
  const openRec = open.record;
  const lastSettle = settleRecords[settleRecords.length - 1];
  const x = 1 + settleRecords.length;
  const { trace: _t, ...rest } = p;
  const result: RunResult = {
    mode: p.mode,
    network: net.name,
    chainId,
    contract: address,
    sessionId: sessionId.toString(),
    params: { ...rest, traceTicks: trace.length - 1 },
    settleCount: settleRecords.filter((r) => r.status === "success").length,
    receiptMs: stats(txs.map((t) => t.receiptMs)),
    settleReceiptMs: stats(settleRecords.map((t) => t.receiptMs)),
    finalityMs: fin2.length === txs.length ? stats(fin2) : null,
    totalFeeWei: total.toString(),
    feeByKind: Object.fromEntries(Object.entries(fees).map(([k, v]) => [k, v.toString()])),
    feeByPayer: Object.fromEntries(Object.entries(payers).map(([k, v]) => [k, v.toString()])),
    collectionMs: collectionEndMs - cutAtMs,
    lastJointWh: stop.lastJointWh,
    deliveredWh: stop.stopWh,
    uncollectableWh: stop.stopWh - Number(closed.args.finalWh),
    finalSettledWh: Number(closed.args.finalWh),
    refundedWei: closed.args.refunded.toString(),
    disputeWindowSec: d.disputeWindow,
    chain: {
      x,
      monadMs: lastSettle ? lastSettle.receiptAtMs - openRec.receiptAtMs : 0,
      l1ModelSec: 12 * (x - 1),
    },
    txs,
  };
  emit({ type: "done", result });
  return result;
}

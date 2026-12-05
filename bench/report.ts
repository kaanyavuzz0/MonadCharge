// Benchmark JSON'unu Markdown tabloya çevirir.
import { formatEther } from "viem";
import type { RunResult } from "../client/scenario";
import type { StationParams, TraceSpec } from "../client/trace";

export interface BenchFile {
  startedAt: string;
  finishedAt: string;
  network: string;
  chainId: number;
  contract: string;
  /** Ölçümün yapıldığı RPC'nin ana makinesi (yol ve sorgu yazılmaz; API anahtarı taşıyabilir). */
  rpcHost?: string;
  trace: { spec: TraceSpec; cumulativeWh: number[] };
  station: StationParams;
  runs: RunResult[];
}

const s = (ms: number) => (ms / 1000).toFixed(3);
const mon = (wei: string) => Number(formatEther(BigInt(wei))).toFixed(6);

export function renderMarkdown(f: BenchFile, explorer?: string): string {
  const cols = f.runs.map((r) => `Mod ${r.mode}${r.mode === "A" ? " (her fiş)" : ` (eşik ${r.params.thresholdWh} Wh)`}`);
  const row = (label: string, fn: (r: RunResult) => string) => `| ${label} | ${f.runs.map(fn).join(" | ")} |`;
  const lines = [
    `# MonadCharge benchmark: ${f.network} (chain ${f.chainId})`,
    "",
    `- Kontrat: \`${f.contract}\`${explorer ? ` ([MonadScan](${explorer}/address/${f.contract}))` : ""}`,
    `- Koşu: ${f.startedAt} → ${f.finishedAt}`,
    `- RPC: ${f.rpcHost ?? "?"} (makbuz süreleri bu uç noktaya göre ölçüldü)`,
    `- Sayaç izi: tohum ${f.trace.spec.seed}, ${f.trace.spec.ticks} periyot × ${f.station.tickMs} ms, ortalama ${f.trace.spec.meanWhPerTick} ± ${f.trace.spec.jitterWh} Wh/periyot`,
    `- Kesinti: ${f.runs[0]?.params.cutAfterReceipt}. fişten sonra araç imzayı keser. İstasyon: imza zaman aşımı ${f.station.sigTimeoutMs} ms + kesme ${f.station.actuationMs} ms, imzasız sınır ${f.station.maxUnsignedWh} Wh`,
    `- Maliyet kapsamı iki modda aynı: açılış + mahsuplar + startClose + finalizeClose + withdrawCredit. Ücret = gas limiti × efektif gas fiyatı`,
    "",
    `| Metrik | ${cols.join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    row("Başarılı mahsup sayısı", (r) => String(r.settleCount)),
    row("Toplam işlem", (r) => String(r.txs.length)),
    row("**Tahsil edilemeyen Wh**", (r) => `**${r.uncollectableWh}**`),
    row("**Toplam ücret (MON)**", (r) => `**${mon(r.totalFeeWei)}**`),
    row("**Operatör tahsilat süresi (sn)**", (r) => `**${s(r.collectionMs)}**`),
    row("Makbuz gecikmesi ort. / p95 (sn), tüm işlemler", (r) => `${s(r.receiptMs.avg)} / ${s(r.receiptMs.p95)}`),
    row("Makbuz gecikmesi ort. / p95 (sn), mahsup", (r) => `${s(r.settleReceiptMs.avg)} / ${s(r.settleReceiptMs.p95)}`),
    row("Kesinleşme (finalized) ort. / p95 (sn)", (r) =>
      r.finalityMs ? `${s(r.finalityMs.avg)} / ${s(r.finalityMs.p95)}` : "ölçülecek",
    ),
    row("Son ortak fiş / verilen / tahsil edilen Wh", (r) => `${r.lastJointWh} / ${r.deliveredWh} / ${r.finalSettledWh}`),
    row("İtiraz penceresi (sn)", (r) => String(r.disputeWindowSec)),
    row("Filo iadesi (MON)", (r) => mon(r.refundedWei)),
    row("Ücret: araç / operatör (MON)", (r) => `${mon(r.feeByPayer.vehicle ?? "0")} / ${mon(r.feeByPayer.operator1 ?? "0")}`),
    "",
    "## Ethereum L1 karşılaştırması (model, ölçüm değil)",
    "",
    "Başlangıç: açılış makbuzu. Bitiş: son mahsup makbuzu. X bu aralıktaki sıralı işlem sayısıdır (açılış + mahsuplar).",
    "L1 modeli: her işlem bir öncekinin makbuzunu bekler ve art arda slotlara girer, yani süre 12 × (X − 1) sn.",
    "Monad değeri aynı başlangıç ve bitiş noktaları arasında ölçülür. Mod A'da süreyi sayaç periyodu belirler; mahsup bir sonraki fişe yetişir.",
    "",
    `| | ${cols.join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    row("X", (r) => String(r.chain.x)),
    row("Monad, ölçülen (sn)", (r) => s(r.chain.monadMs)),
    row("Ethereum L1 modeli (sn)", (r) => String(r.chain.l1ModelSec)),
    "",
    "## İşlemler",
    "",
  ];
  for (const r of f.runs) {
    lines.push(`### Mod ${r.mode} (oturum ${r.sessionId})`, "", "| Tür | Makbuz (ms) | Kesinleşme (ms) | Gas limiti | Ücret (MON) | İşlem |", "| --- | --- | --- | --- | --- | --- |");
    for (const t of r.txs) {
      lines.push(
        `| ${t.kind} | ${t.receiptMs.toFixed(0)} | ${t.finalityMs?.toFixed(0) ?? "ölçülecek"} | ${t.gasLimit} | ${mon(t.feeWei)} | ${t.url ? `[${t.hash.slice(0, 10)}…](${t.url})` : `\`${t.hash.slice(0, 10)}…\``} |`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

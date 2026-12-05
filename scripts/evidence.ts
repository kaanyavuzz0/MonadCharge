// Testnet kanıtını docs/testnet-evidence.md dosyasına derler: npm run evidence
// Kaynaklar: deployments/10143.json, bench/results/latest-testnet.json, bench/results/demo-testnet-latest.json
// Ölçülmemiş alanlar "ölçülecek" olarak yazılır.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { formatEther } from "viem";
import type { Deployment } from "../client/net";
import type { RunResult } from "../client/scenario";
import type { BenchFile } from "../bench/report";

const EXPLORER = process.env.EXPLORER_URL || "https://testnet.monadscan.com";
const read = <T>(p: string): T | null => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null);
const dep = read<Deployment>("deployments/10143.json");
const bench = read<BenchFile>("bench/results/latest-testnet.json");
const demo = read<{ finishedAt: string; result: RunResult }>("bench/results/demo-testnet-latest.json");

const TBD = "ölçülecek";
const tx = (h?: string) => (h ? `[\`${h.slice(0, 10)}…${h.slice(-6)}\`](${EXPLORER}/tx/${h})` : TBD);
const mon = (w?: string) => (w === undefined ? TBD : Number(formatEther(BigInt(w))).toFixed(6));
const sec = (ms?: number) => (ms === undefined ? TBD : (ms / 1000).toFixed(3));
const A = bench?.runs.find((r) => r.mode === "A");
const B = bench?.runs.find((r) => r.mode === "B");

const L: string[] = [
  "# Monad Testnet kanıtı",
  "",
  "> Bu dosya `npm run evidence` ile üretilir. Ham veriler: `deployments/10143.json`, `bench/results/latest-testnet.json`, `bench/results/demo-testnet-latest.json`.",
  "",
  "## Kontrat",
  "",
  "| | |",
  "| --- | --- |",
  `| Ağ | Monad Testnet (chain ID 10143) |`,
  `| Adres | ${dep ? `[\`${dep.address}\`](${EXPLORER}/address/${dep.address})` : TBD} |`,
  `| Dağıtım işlemi | ${tx(dep?.deployTx)} |`,
  `| Dağıtım bloğu | ${dep?.deployBlock ?? TBD} |`,
  `| İtiraz penceresi | ${dep ? `${dep.disputeWindow} sn` : TBD} |`,
  `| Dağıtım zamanı | ${dep?.deployedAt ?? TBD} |`,
  "",
];
if (dep?.setup) {
  L.push("### Kurulum işlemleri", "", "| Adım | İşlem |", "| --- | --- |");
  for (const t of dep.setup.txs) L.push(`| ${t.label} | ${tx(t.hash)} |`);
  L.push(
    "",
    `Operatör 1 fiyatı ${dep.setup.price1} wei/Wh, Operatör 2 fiyatı ${dep.setup.price2} wei/Wh, filo tavanı ${dep.setup.maxPricePerWh} wei/Wh, araç günlük limiti ${mon(dep.setup.vehicleDailyCap)} MON.`,
    "",
  );
}

L.push(
  "## Benchmark: eşik bazlı mahsup ile her fişin zincire yazılması",
  "",
  bench
    ? `Koşu: ${bench.startedAt} → ${bench.finishedAt}. Aynı sayaç izi (tohum ${bench.trace.spec.seed}) ve aynı kesinti anı (${A?.params.cutAfterReceipt ?? B?.params.cutAfterReceipt}. fişten sonra). RPC: ${bench.rpcHost ?? "?"} (makbuz ve kesinleşme süreleri bu uç noktaya göre ölçüldü). Ayrıntılı işlem listesi: [bench/results/latest-testnet.md](../bench/results/latest-testnet.md).`
    : "Henüz testnet koşusu yok: `npm run bench -- --network testnet`.",
  "",
  "| Metrik | Eski ölçüm (önceki prototip) | Mod A: her fiş | Mod B: eşik |",
  "| --- | --- | --- | --- |",
  `| Başarılı mahsup | 10 | ${A?.settleCount ?? TBD} | ${B?.settleCount ?? TBD} |`,
  `| **Tahsil edilemeyen Wh** | — | **${A?.uncollectableWh ?? TBD}** | **${B?.uncollectableWh ?? TBD}** |`,
  `| **Toplam ücret (MON)** | 0,07744 | **${mon(A?.totalFeeWei)}** | **${mon(B?.totalFeeWei)}** |`,
  `| **Operatör tahsilat süresi (sn)** | — | **${sec(A?.collectionMs)}** | **${sec(B?.collectionMs)}** |`,
  `| Makbuz ort. (sn) | 0,443 | ${sec(A?.receiptMs.avg)} | ${sec(B?.receiptMs.avg)} |`,
  `| Makbuz p95 (sn) | — | ${sec(A?.receiptMs.p95)} | ${sec(B?.receiptMs.p95)} |`,
  `| Mahsup makbuzu ort. / p95 (sn) | — | ${A ? `${sec(A.settleReceiptMs.avg)} / ${sec(A.settleReceiptMs.p95)}` : TBD} | ${B ? `${sec(B.settleReceiptMs.avg)} / ${sec(B.settleReceiptMs.p95)}` : TBD} |`,
  `| Kesinleşme ort. / p95 (sn) | — | ${A?.finalityMs ? `${sec(A.finalityMs.avg)} / ${sec(A.finalityMs.p95)}` : TBD} | ${B?.finalityMs ? `${sec(B.finalityMs.avg)} / ${sec(B.finalityMs.p95)}` : TBD} |`,
  `| Toplam işlem (aynı kapsam) | — | ${A?.txs.length ?? TBD} | ${B?.txs.length ?? TBD} |`,
  "",
  "**Eski ölçüm:** önceki prototipe (`MonadCharge-kontrat.zip`, alan sürümü 1) aittir. Sözleşme, maliyet kapsamı ve ölçüm yöntemi farklı olduğundan yeni sonuçlarla birebir karşılaştırılamaz; yalnızca referans olarak gösterilir. Yeni sürümün bütün sayıları bu depodaki koşulardan gelir.",
  "",
  "### Ethereum L1 modeli (ölçüm değil)",
  "",
  "İşlemler öncekinin makbuzunu bekler ve art arda slotlara girerse ilk ve son işlem arasındaki süre 12 × (X − 1) sn olur. X = açılış + mahsup sayısı. Monad değeri aynı başlangıç ve bitiş noktaları arasında ölçülür: açılış makbuzundan son mahsup makbuzuna kadar.",
  "",
  "| | Mod A | Mod B |",
  "| --- | --- | --- |",
  `| X | ${A?.chain.x ?? TBD} | ${B?.chain.x ?? TBD} |`,
  `| Monad, ölçülen (sn) | ${sec(A?.chain.monadMs)} | ${sec(B?.chain.monadMs)} |`,
  `| Ethereum L1 modeli (sn) | ${A?.chain.l1ModelSec ?? TBD} | ${B?.chain.l1ModelSec ?? TBD} |`,
  "",
  "## Demo koşusu (90 saniyelik kayıt için)",
  "",
);
if (demo) {
  const r = demo.result;
  const start = r.txs.find((t) => t.kind === "startClose");
  const fin = r.txs.find((t) => t.kind === "finalize");
  L.push(
    `Bitiş: ${demo.finishedAt}, oturum #${r.sessionId}, mod ${r.mode}. İtiraz penceresi ${r.disputeWindowSec} sn. Gerçek süre (startClose makbuzundan finalizeClose makbuzuna): ${start && fin ? sec(fin.receiptAtMs - start.receiptAtMs) : TBD} sn.`,
    "",
    "| Adım | Gönderen | Makbuz (ms) | Ücret (MON) | İşlem |",
    "| --- | --- | --- | --- | --- |",
    ...r.txs.map((t) => `| ${t.label} | ${t.from.slice(0, 8)}… | ${t.receiptMs.toFixed(0)} | ${mon(t.feeWei)} | ${tx(t.hash)} |`),
    "",
    `Tahsil edilemeyen: ${r.uncollectableWh} Wh · filo iadesi ${mon(r.refundedWei)} MON · operatör tahsilat süresi ${sec(r.collectionMs)} sn.`,
  );
} else L.push("Henüz testnet demo koşusu yok: `npm run demo -- --network testnet`.");
L.push("");

writeFileSync("docs/testnet-evidence.md", L.join("\n"));
console.log("docs/testnet-evidence.md yazıldı");

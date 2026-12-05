// Tek ekran demo: sunucudan SSE olaylarını alır, anahtar tutmaz.
import type { RunResult, ScenarioEvent } from "../client/scenario";
import type { TxRecord } from "../client/tx";
import { chainFor, FleetWallet } from "./wallet";

type Cfg = {
  network: string;
  chainId: number;
  contract: string;
  contractUrl?: string;
  explorer?: string;
  disputeWindow: number;
  setup: { price1: string; price2: string; station1Id: string; station2Id: string; operator1Id: string; operator2Id: string };
  roles: Record<string, string>;
  fleet: string;
  usingEnvFleet: boolean;
  rpcUrl: string;
  policy: { maxPricePerWh: string; dailyCap: string; active: boolean };
  allowed: { operator1: boolean; operator2: boolean };
  remainingToday: string;
  fleetBalance: string;
  station: { tickMs: number; sigTimeoutMs: number; actuationMs: number; maxUnsignedWh: number };
  thresholdWh: number;
  bench: { startedAt: string; network: string; runs: Omit<RunResult, "txs">[] } | null;
  previousDemo: { finishedAt: string; result: RunResult } | null;
  running: boolean;
};

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;
const WEI = 10n ** 18n;
const mon = (wei: string | bigint, dp = 6) => {
  const w = BigInt(wei);
  const whole = w / WEI;
  const frac = (w % WEI).toString().padStart(18, "0").slice(0, dp);
  return `${whole}.${frac}`;
};
/** wei/Wh → MON/kWh */
const perKwh = (weiPerWh: string) => `${mon(BigInt(weiPerWh) * 1000n, 4)} MON/kWh`;
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const secs = (ms: number) => `${(ms / 1000).toFixed(2)} sn`;
const roleOf = (cfg: Cfg, addr: string) =>
  Object.entries(cfg.roles).find(([, a]) => a.toLowerCase() === addr.toLowerCase())?.[0] ?? short(addr);
const ROLE_TR: Record<string, string> = {
  vehicle: "Araç",
  operator1: "Operatör 1",
  operator2: "Operatör 2",
  fleet: "Filo",
  deployer: "Dağıtıcı",
};

let cfg: Cfg;
let collateral = 0n;
let price = 0n;
let countdownTimer: number | undefined;
let lastSettledWh = 0;
let fleetWallet: FleetWallet | undefined;
/** MetaMask bağlıysa koşular ve politika okumaları bu filo adresini kullanır. */
const fleetQs = () => (fleetWallet?.address ? `fleet=${fleetWallet.address}` : "");

function dl(el: HTMLElement, rows: [string, string][]) {
  el.querySelector("dl")!.innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
}

function link(url: string | undefined, text: string) {
  return url ? `<a href="${url}" target="_blank" rel="noopener">${text}</a>` : `<span class="mono">${text}</span>`;
}

async function loadConfig() {
  cfg = await (await fetch(`/api/config?${fleetQs()}`)).json();
  $("#net").textContent = cfg.network === "testnet" ? `Monad Testnet · ${cfg.chainId}` : `Yerel Anvil · ${cfg.chainId}`;
  const c = $<HTMLAnchorElement>("#contract");
  c.textContent = short(cfg.contract);
  if (cfg.contractUrl) c.href = cfg.contractUrl;
  dl($("#policy"), [
    ["Filo", `${short(cfg.fleet)} ${cfg.usingEnvFleet ? "(.env)" : "(MetaMask)"}`],
    ["Durum", cfg.policy.active ? "etkin" : "politika yok"],
    ["Fiyat tavanı", perKwh(cfg.policy.maxPricePerWh)],
    ["Araç günlük limiti", `${mon(cfg.policy.dailyCap, 4)} MON`],
    ["Bugün kalan (UTC)", `${mon(cfg.remainingToday, 4)} MON`],
    [
      "İzinli operatörler",
      [cfg.allowed.operator1 && `#${cfg.setup.operator1Id}`, cfg.allowed.operator2 && `#${cfg.setup.operator2Id}`]
        .filter(Boolean)
        .join(", ") || "yok",
    ],
    ["Filo kasası (serbest)", `${mon(cfg.fleetBalance, 4)} MON`],
    ["Oturumu açabilen", `yalnızca araç ${short(cfg.roles.vehicle)}`],
  ]);
  for (const [id, p, st] of [
    ["#offer1", cfg.setup.price1, cfg.setup.station1Id],
    ["#offer2", cfg.setup.price2, cfg.setup.station2Id],
  ] as const) {
    if ($(id).classList.contains("accepted") || $(id).classList.contains("rejected")) continue; // koşunun teklifi ekranda kalsın
    dl($(id), [
      ["Wh fiyatı", perKwh(p)],
      ["İstasyon", `#${st}`],
      ["Azami enerji", "2 000 Wh"],
      ["İmza", "EIP-712 Offer"],
    ]);
  }
  $("#unsignedLabel").textContent = `0 / ${cfg.station.maxUnsignedWh} Wh`;
  renderCompare();
  if (cfg.previousDemo) {
    const r = cfg.previousDemo.result;
    const fin = r.txs.find((t) => t.kind === "finalize");
    const start = r.txs.find((t) => t.kind === "startClose");
    if (fin && start) {
      $("#prevDemo").innerHTML = `Önceden sonuçlanmış örnek (${new Date(cfg.previousDemo.finishedAt).toLocaleString("tr-TR")}): ${link(start.url, "startClose")} → ${link(fin.url, "finalizeClose")}, gerçek süre ${secs(fin.receiptAtMs - start.receiptAtMs)} (itiraz penceresi ${r.disputeWindowSec} sn). Filo iadesi ${mon(r.refundedWei)} MON.`;
    }
  }
  setRunning(cfg.running);
  void renderWallet();
}

let runInProgress = false;
/** MetaMask filosu bağlıyken eksik kurulum varsa koşu başlatılamaz. */
let fleetNotReady = false;
function setRunning(on: boolean) {
  runInProgress = on;
  $<HTMLButtonElement>("#runA").disabled = on || fleetNotReady;
  $<HTMLButtonElement>("#runB").disabled = on || fleetNotReady;
}

function resetUi() {
  $("#wh").textContent = "0";
  $("#jointWh").textContent = "0 Wh";
  $("#settledWh").textContent = "0 Wh";
  $("#receipts").innerHTML = "";
  $("#txs tbody").innerHTML = "";
  $("#closing").hidden = true;
  $("#chargeState").textContent = "Hazır";
  $("#chargeState").className = "state";
  $("#dotVehicle").className = "dot";
  $("#dotStation").className = "dot";
  $("#vehicleNote").textContent = "Aynı fişi imzalar";
  for (const id of ["#offer1", "#offer2"]) {
    $(id).classList.remove("accepted", "rejected");
    const v = $(id).querySelector(".verdict")!;
    v.className = "verdict muted";
    v.textContent = "Bekleniyor";
  }
  collateral = 0n;
  lastSettledWh = 0;
  updateEscrow(0, false);
  if (countdownTimer) clearInterval(countdownTimer);
}

function updateEscrow(settledWh: number, closed: boolean, refunded?: string) {
  const paid = price * BigInt(settledWh);
  const locked = closed ? 0n : collateral - paid;
  const pct = collateral > 0n ? Number((paid * 10000n) / collateral) / 100 : 0;
  ($("#escrowBar .paid") as HTMLElement).style.width = `${pct}%`;
  ($("#escrowBar .locked") as HTMLElement).style.width = `${closed ? 0 : 100 - pct}%`;
  dl($("#escrow"), [
    ["Kilitli teminat", collateral ? `${mon(collateral)} MON` : "–"],
    ["Operatör alacağı (mahsup)", `${mon(paid)} MON`],
    ["Hâlâ kilitli", `${mon(locked)} MON`],
    ["Filo iadesi", refunded ? `${mon(refunded)} MON` : "kapanışta"],
    ["Fiyat (açılışta sabit)", price ? perKwh(price.toString()) : "–"],
  ]);
}

function addTx(r: TxRecord) {
  const tr = document.createElement("tr");
  const kindTr: Record<string, string> = {
    open: "Açılış + teminat",
    settle: "Mahsup",
    startClose: "Tek taraflı kapanış",
    dispute: "İtiraz",
    finalize: "Hesaplaşma + iade",
    withdraw: "Alacak çekimi",
    closeWithApproval: "Normal kapanış",
  };
  tr.innerHTML = `<td>${kindTr[r.kind] ?? r.kind}<br><small>${r.label}</small></td><td>${ROLE_TR[roleOf(cfg, r.from)] ?? roleOf(cfg, r.from)}</td><td>${r.receiptMs.toFixed(0)} ms</td><td class="fin">${r.finalityMs !== undefined ? r.finalityMs.toFixed(0) + " ms" : cfg.network === "testnet" ? "…" : "–"}</td><td>${mon(r.feeWei)}</td><td>${link(r.url, cfg.network === "testnet" ? "MonadScan ↗" : short(r.hash))}</td>`;
  $("#txs tbody").prepend(tr);
}

function blink(id: string, cls: string) {
  const d = $(id);
  d.className = `dot ${cls}`;
  void d.offsetWidth;
  d.classList.add("blink");
}

function onEvent(e: ScenarioEvent | { type: "reset" } | { type: "error"; msg: string }) {
  switch (e.type) {
    case "reset":
      resetUi();
      setRunning(true);
      break;
    case "offer": {
      const el = $(e.operator === 1 ? "#offer1" : "#offer2");
      const v = el.querySelector(".verdict")!;
      dl(el, [
        ["Wh fiyatı", perKwh(e.offer.pricePerWh)],
        ["İstasyon", `#${e.offer.stationId}`],
        ["Azami enerji", `${e.offer.maxWh} Wh`],
        ["Son geçerlilik", new Date(Number(e.offer.expiry) * 1000).toLocaleTimeString("tr-TR")],
        ["Nonce", `<span class="mono">${e.offer.nonce.slice(0, 8)}…</span>`],
        ["İmza", `<span class="mono">${e.signature.slice(0, 10)}…</span>`],
      ]);
      if (e.accepted) {
        el.classList.add("accepted");
        v.className = "verdict ok";
        v.textContent = "Politikaya uygun: araç kabul ediyor";
      } else {
        el.classList.add("rejected");
        v.className = "verdict no";
        v.innerHTML = `Reddedildi (zincir üstü kontrol, eth_call): <span class="mono">${e.reason}</span>`;
      }
      break;
    }
    case "tx":
      addTx(e.record);
      break;
    case "sessionOpened":
      collateral = BigInt(e.collateral);
      price = BigInt(e.pricePerWh);
      $("#offer1 .verdict").textContent = `Teminat kilitlendi · oturum #${e.sessionId}`;
      updateEscrow(0, false);
      $<HTMLButtonElement>("#cut").disabled = false;
      $("#chargeState").textContent = "Şarj ediliyor";
      $("#chargeState").className = "state on";
      break;
    case "meter": {
      $("#wh").textContent = Math.floor(e.deliveredWh).toLocaleString("tr-TR");
      $("#jointWh").textContent = `${e.jointWh} Wh`;
      $("#settledWh").textContent = `${e.settledWh} Wh`;
      const bound = cfg.station.maxUnsignedWh;
      const u = Math.max(0, e.unsignedWh);
      const fill = $("#unsignedFill");
      fill.style.width = `${Math.min(100, (u / bound) * 100)}%`;
      fill.className = u >= bound ? "full" : "";
      $("#unsignedLabel").textContent = `${Math.floor(u)} / ${bound} Wh`;
      lastSettledWh = e.settledWh;
      updateEscrow(e.settledWh, false);
      break;
    }
    case "receipt": {
      blink("#dotStation", "ok");
      blink("#dotVehicle", e.vehicleSigned ? "ok" : "off");
      const li = document.createElement("li");
      li.innerHTML = `<span>#${e.index} · ${e.wh} Wh</span><span>istasyon <b class="v">✓</b> · araç ${e.vehicleSigned ? '<b class="v">✓</b>' : '<b class="x">✗</b>'}</span>`;
      $("#receipts").prepend(li);
      break;
    }
    case "cut":
      $<HTMLButtonElement>("#cut").disabled = true;
      $("#dotVehicle").className = "dot off";
      $("#vehicleNote").textContent = `İmza kesildi · son ortak fiş ${e.lastJointWh} Wh`;
      break;
    case "stationStop":
      $("#chargeState").textContent = `Durdu: ${e.reason === "bound" ? "imzasız sınıra ulaşıldı" : "araç imzası gelmedi"} · imzasız ${e.unsignedWh} Wh ≤ ${cfg.station.maxUnsignedWh} Wh sınır · kesme gecikmesi ${secs(e.cutLatencyMs)}`;
      $("#chargeState").className = "state stop";
      $("#wh").textContent = e.stopWh.toLocaleString("tr-TR");
      break;
    case "closing": {
      $("#closing").hidden = false;
      $("#windowLabel").textContent = `İtiraz penceresi: ${e.windowSec} sn (gerçek süre)`;
      const fresh = e.claimedWh > lastSettledWh;
      $("#closingText").innerHTML = `Operatör, ${fresh ? `zincire henüz yazılmamış son ortak fişi (<b>${e.claimedWh} Wh</b>; zincirde ${lastSettledWh} Wh)` : `zincirde mahsup edilmiş son ortak değeri (<b>${e.claimedWh} Wh</b>)`} tek taraflı kapanış talebiyle sundu. Pencere boyunca herkes daha yüksek ve geçerli bir çift imzalı fiş sunabilir. Pencere dolunca hesaplaşma yapılır ve kullanılmayan teminat filoya bir kez iade edilir.`;
      const end = e.disputeEndsAt * 1000;
      countdownTimer = window.setInterval(() => {
        const left = Math.max(0, end - Date.now());
        $("#countdown").textContent = left > 0 ? `${Math.ceil(left / 1000)} sn` : "doldu";
      }, 200);
      break;
    }
    case "closed":
      if (countdownTimer) clearInterval(countdownTimer);
      $("#countdown").textContent = "kapandı";
      updateEscrow(Number(e.finalWh), true, e.refunded);
      $("#closingText").innerHTML += `<br><b>Hesaplaşma:</b> ${e.finalWh} Wh → operatöre ${mon(e.paid)} MON, filoya iade ${mon(e.refunded)} MON.`;
      break;
    case "withdrawn":
      $("#closingText").innerHTML += `<br><b>Operatör çekti:</b> ${mon(e.amount)} MON.`;
      break;
    case "done": {
      setRunning(false);
      const r = e.result;
      $("#closingText").innerHTML += `<br><b>Tahsil edilemeyen:</b> ${r.uncollectableWh} Wh · <b>toplam ücret:</b> ${mon(r.totalFeeWei)} MON · <b>tahsilat süresi:</b> ${secs(r.collectionMs)}`;
      void loadConfig();
      break;
    }
    case "error":
      setRunning(false);
      $("#chargeState").textContent = `Hata: ${e.msg}`;
      $("#chargeState").className = "state stop";
      break;
  }
  // kesinleşme süresi sonradan dolar; tabloyu tazele
  if (e.type === "done") {
    const byHash = new Map(e.result.txs.map((t) => [t.hash, t]));
    $("#txs tbody").innerHTML = "";
    [...byHash.values()].forEach(addTx);
  }
}

function renderCompare() {
  const b = cfg.bench;
  if (!b || b.runs.length === 0) return;
  $("#benchSrc").textContent = `${b.network} · ${new Date(b.startedAt).toLocaleString("tr-TR")} · aynı iz, aynı kesinti`;
  const A = b.runs.find((r) => r.mode === "A");
  const B = b.runs.find((r) => r.mode === "B");
  const runs = [A, B].filter(Boolean) as Omit<RunResult, "txs">[];
  const head = runs.map((r) => `<div class="h">Mod ${r.mode} · ${r.mode === "A" ? "her fiş" : `eşik ${r.params.thresholdWh} Wh`}</div>`).join("");
  const row = (k: string, f: (r: Omit<RunResult, "txs">) => string) =>
    `<div class="k">${k}</div>${runs.map((r) => `<div class="v">${f(r)}</div>`).join("")}`;
  const maxL1 = Math.max(...runs.map((r) => Math.max(r.chain.l1ModelSec, r.chain.monadMs / 1000)), 1);
  const bars = runs
    .map(
      (r) => `<div class="hbar"><span>Mod ${r.mode} · Monad</span><div class="track"><div class="fill" style="width:${((r.chain.monadMs / 1000) / maxL1) * 100}%"></div></div><span>${(r.chain.monadMs / 1000).toFixed(1)} sn</span></div>
      <div class="hbar"><span>Mod ${r.mode} · L1 modeli</span><div class="track"><div class="fill l1" style="width:${(r.chain.l1ModelSec / maxL1) * 100}%"></div></div><span>${r.chain.l1ModelSec} sn</span></div>`,
    )
    .join("");
  $("#compareBody").className = "";
  $("#compareBody").innerHTML = `<div class="cmp"><div></div>${head}
    ${row("Tahsil edilemeyen Wh", (r) => `${r.uncollectableWh} Wh`)}
    ${row("Toplam ücret", (r) => `${mon(r.totalFeeWei, 5)} MON`)}
    ${row("Tahsilat süresi", (r) => secs(r.collectionMs))}
    ${row("Başarılı mahsup", (r) => String(r.settleCount))}
    ${row("Makbuz ort. / p95", (r) => `${(r.receiptMs.avg / 1000).toFixed(2)} / ${(r.receiptMs.p95 / 1000).toFixed(2)} sn`)}
    ${row("Kesinleşme ort.", (r) => (r.finalityMs ? `${(r.finalityMs.avg / 1000).toFixed(2)} sn` : "ölçülecek"))}
  </div>
  <div class="note">Açılış makbuzundan son mahsup makbuzuna kadar geçen süre. Ethereum L1 değeri bir modeldir: 12 × (X − 1) sn, X = açılış + mahsup sayısı.</div>
  ${bars}`;
}

$("#runA").onclick = () => {
  $("#modeLabel").textContent = "A · her fiş";
  void fetch(`/api/run?mode=A&${fleetQs()}`, { method: "POST" });
};
$("#runB").onclick = () => {
  $("#modeLabel").textContent = `B · eşik ${cfg.thresholdWh} Wh`;
  void fetch(`/api/run?mode=B&${fleetQs()}`, { method: "POST" });
};
$("#cut").onclick = () => fetch("/api/cut", { method: "POST" });

// ---------------- MetaMask filo cüzdanı ----------------

const COLLATERAL_WH = 2_000n;

function walletLog(html: string, err = false) {
  const li = document.createElement("li");
  if (err) li.className = "err";
  li.innerHTML = `${new Date().toLocaleTimeString("tr-TR")} · ${html}`;
  $("#walletLog").prepend(li);
}

/** "0.01" gibi ondalık MON değerini wei'ye çevirir. */
function toWei(v: string): bigint {
  const t = v.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,18})?$/.test(t)) throw new Error(`Geçersiz miktar: ${v}`);
  const [w, f = ""] = t.split(".");
  return BigInt(w) * WEI + BigInt(f.padEnd(18, "0"));
}

async function renderWallet() {
  if (!fleetWallet?.address) return;
  $("#walletBody").hidden = false;
  $("#walletAddr").textContent = `${fleetWallet.address} · ${cfg.network === "testnet" ? "Monad Testnet" : "yerel Anvil"}`;
  try {
    $("#wBal").textContent = `${mon(await fleetWallet.balance(), 4)} MON`;
  } catch {
    $("#wBal").textContent = "okunamadı";
  }
  $("#wVault").textContent = `${mon(cfg.fleetBalance, 4)} MON`;
  $("#wPolicy").textContent = cfg.policy.active
    ? `${perKwh(cfg.policy.maxPricePerWh)} · ${mon(cfg.policy.dailyCap, 3)} MON/gün`
    : "yok";
  $("#wAllow").innerHTML = `Op1 ${cfg.allowed.operator1 ? "✓" : "✗"} · Op2 ${cfg.allowed.operator2 ? "✓" : "✗"}`;
  const need = COLLATERAL_WH * BigInt(cfg.setup.price1);
  const missing: string[] = [];
  if (!cfg.policy.active) missing.push("politika");
  if (!cfg.allowed.operator1) missing.push("Operatör 1 izni");
  if (BigInt(cfg.fleetBalance) < need) missing.push(`kasada en az ${mon(need, 4)} MON`);
  const r = $("#walletReady");
  r.className = `ready ${missing.length ? "no" : "ok"}`;
  r.textContent = missing.length ? `Eksik: ${missing.join(", ")}` : "Hazır: demo bu filoyla çalışır";
  fleetNotReady = missing.length > 0;
  setRunning(runInProgress);
  $("#modeLabel").textContent = fleetNotReady ? "önce filo kurulumu" : $("#modeLabel").textContent;
}

async function walletAction(label: string, fn: () => Promise<string[]>) {
  if (!fleetWallet?.address) {
    walletLog("Önce MetaMask'ı bağlayın", true);
    return;
  }
  const buttons = ["#deposit", "#policyBtn", "#withdrawBtn"].map((id) => $<HTMLButtonElement>(id));
  buttons.forEach((b) => (b.disabled = true));
  walletLog(`${label}: MetaMask onayı bekleniyor…`);
  try {
    const hashes = await fn();
    walletLog(`${label} tamam: ${hashes.map((h) => link(fleetWallet!.txUrl(h), short(h))).join(", ")}`);
  } catch (e) {
    const msg = (e as { shortMessage?: string; message?: string }).shortMessage ?? (e as Error).message ?? String(e);
    walletLog(`${label} başarısız: ${msg}`, true);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    await loadConfig();
  }
}

$("#connect").onclick = async () => {
  try {
    if (!FleetWallet.available()) throw new Error("MetaMask bulunamadı. Demoyu MetaMask kurulu Chrome'da açın.");
    fleetWallet ??= new FleetWallet(chainFor(cfg.network, cfg.rpcUrl), cfg.contract as `0x${string}`, cfg.explorer);
    await fleetWallet.connect();
    $("#connect").textContent = "Bağlandı";
    $<HTMLButtonElement>("#connect").disabled = true;
    fleetWallet.onChange(() => location.reload());
    walletLog(`Bağlandı: ${short(fleetWallet.address!)}`);
    await loadConfig();
  } catch (e) {
    $("#walletBody").hidden = false;
    walletLog(`Bağlantı başarısız: ${(e as Error).message}`, true);
  }
};

$("#deposit").onclick = () =>
  walletAction("Kasaya yatırma", async () => [await fleetWallet!.deposit(toWei(($("#depAmt") as HTMLInputElement).value))]);

$("#policyBtn").onclick = () =>
  walletAction("Politika ve izinler", async () => {
    const vehicle = cfg.roles.vehicle as `0x${string}`;
    const maxPricePerWh = toWei(($("#capPrice") as HTMLInputElement).value) / 1000n; // MON/kWh → wei/Wh
    const dailyCap = toWei(($("#capDaily") as HTMLInputElement).value);
    const out = [await fleetWallet!.setPolicy(vehicle, maxPricePerWh, dailyCap)];
    if (!cfg.allowed.operator1) out.push(await fleetWallet!.allowOperator(vehicle, BigInt(cfg.setup.operator1Id)));
    if (!cfg.allowed.operator2) out.push(await fleetWallet!.allowOperator(vehicle, BigInt(cfg.setup.operator2Id)));
    return out;
  });

$("#withdrawBtn").onclick = () =>
  walletAction("Kasadan çekme", async () => {
    const v = ($("#wdAmt") as HTMLInputElement).value.trim();
    const amount = v === "" ? BigInt(cfg.fleetBalance) : toWei(v);
    return [await fleetWallet!.withdraw(amount)];
  });

await loadConfig();
updateEscrow(0, false);
const es = new EventSource("/api/events");
es.onmessage = (m) => onEvent(JSON.parse(m.data));

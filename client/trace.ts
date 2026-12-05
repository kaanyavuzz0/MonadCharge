// Deterministik sayaç izi ve simüle istasyonun duruş kuralı.

/** mulberry32: küçük, tohumlanabilir PRNG. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface TraceSpec {
  seed: number;
  ticks: number;
  /** Bir sayaç periyodunda ortalama enerji (Wh). 1 sn periyotta 25 Wh ≈ 90 kW DC hızlı şarj. */
  meanWhPerTick: number;
  jitterWh: number;
}

export const DEFAULT_TRACE: TraceSpec = { seed: 10143, ticks: 40, meanWhPerTick: 25, jitterWh: 5 };

/** Kümülatif Wh dizisi: trace[0] = 0, trace[i] = i. periyodun sonundaki sayaç değeri. */
export function makeTrace(spec: TraceSpec = DEFAULT_TRACE): number[] {
  const rnd = mulberry32(spec.seed);
  const out = [0];
  for (let i = 1; i <= spec.ticks; i++) {
    const inc = Math.round(spec.meanWhPerTick + (rnd() * 2 - 1) * spec.jitterWh);
    out.push(out[i - 1] + Math.max(1, inc));
  }
  return out;
}

export interface StationParams {
  tickMs: number;
  /** Araç imzası bu süre içinde gelmezse istasyon durdurma komutu verir. */
  sigTimeoutMs: number;
  /** Durdurma komutundan akımın kesilmesine kadar geçen süre. */
  actuationMs: number;
  /** Son ortak fişten sonra verilebilecek en fazla imzasız Wh (kesin sınır). */
  maxUnsignedWh: number;
}

export const DEFAULT_STATION: StationParams = { tickMs: 1000, sigTimeoutMs: 400, actuationMs: 200, maxUnsignedWh: 60 };

export interface StopResult {
  lastJointWh: number;
  stopWh: number;
  unsignedWh: number;
  /** Kesintiden (son ortak fişten) akımın kesilmesine kadar geçen simüle süre. */
  stopAfterMs: number;
  reason: "bound" | "timeout";
}

/** Trace üzerinde t (ms, 0 = başlangıç) anındaki kümülatif Wh (periyot içinde doğrusal). */
export function whAt(trace: number[], tickMs: number, t: number): number {
  const i = Math.floor(t / tickMs);
  if (i >= trace.length - 1) return trace[trace.length - 1];
  const frac = (t - i * tickMs) / tickMs;
  return trace[i] + (trace[i + 1] - trace[i]) * frac;
}

/**
 * Araç, `cutIndex` numaralı fişten sonra imzalamayı keser. İstasyon bir sonraki fişi (cutIndex + 1) imzalar,
 * araç imzası `sigTimeoutMs` içinde gelmezse durdurur; akım `actuationMs` sonra kesilir.
 * İmzasız enerji hiçbir durumda `maxUnsignedWh` sınırını aşmaz: sınıra ulaşan istasyon hemen keser.
 */
export function stationStop(trace: number[], cutIndex: number, p: StationParams): StopResult {
  const lastJointWh = trace[cutIndex];
  const cutT = cutIndex * p.tickMs;
  const commandT = (cutIndex + 1) * p.tickMs + p.sigTimeoutMs + p.actuationMs;
  const boundWh = lastJointWh + p.maxUnsignedWh;
  // Sınıra ulaşılan ilk anı bul (1 ms çözünürlük)
  for (let t = cutT; t <= commandT; t += 1) {
    if (whAt(trace, p.tickMs, t) >= boundWh) {
      return { lastJointWh, stopWh: boundWh, unsignedWh: p.maxUnsignedWh, stopAfterMs: t - cutT, reason: "bound" };
    }
  }
  const stopWh = Math.floor(whAt(trace, p.tickMs, commandT));
  return { lastJointWh, stopWh, unsignedWh: stopWh - lastJointWh, stopAfterMs: commandT - cutT, reason: "timeout" };
}

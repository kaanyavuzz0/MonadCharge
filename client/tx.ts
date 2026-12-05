// Ölçümlü işlem gönderimi.
// - Makbuz gecikmesi: imzalı işlemin eth_sendRawTransaction ile gönderildiği andan RPC'nin makbuzu
//   döndürdüğü ana kadar geçen süre (hazırlık, gas tahmini ve nonce sorgusu hariç).
// - Kesinleşme: aynı gönderim anından, `finalized` etiketli bloğun işlemin bloğuna ulaştığı ana kadar.
// - Ücret: gas limiti × efektif gas fiyatı (Monad gas limiti üzerinden ücretlendirir).
import {
  encodeDeployData,
  encodeFunctionData,
  type Abi,
  type Address,
  type Hex,
  type PublicClient,
  type TransactionReceipt,
  type WalletClient,
} from "viem";
import { performance } from "node:perf_hooks";
import { optionalEnv } from "./env";

export type TxKind =
  | "deploy"
  | "setup"
  | "open"
  | "settle"
  | "startClose"
  | "dispute"
  | "finalize"
  | "closeWithApproval"
  | "withdraw";

export interface TxRecord {
  kind: TxKind;
  label: string;
  from: Address;
  hash: Hex;
  status: "success" | "reverted";
  block: string;
  sentAtIso: string;
  /** performance.now() zaman damgaları (ms); yalnızca aynı süreç içinde karşılaştırılabilir. */
  sentAtMs: number;
  receiptAtMs: number;
  receiptMs: number;
  finalityMs?: number;
  gasLimit: string;
  gasUsed: string;
  effectiveGasPrice: string;
  feeWei: string;
  url?: string;
}

const GAS_BUFFER_PCT = BigInt(optionalEnv("GAS_BUFFER_PCT") ?? "10");
const RECEIPT_POLL_MS = Number(optionalEnv("RECEIPT_POLL_MS") ?? "50");
const FINALITY_POLL_MS = Number(optionalEnv("FINALITY_POLL_MS") ?? "150");
const FINALITY_TIMEOUT_MS = Number(optionalEnv("FINALITY_TIMEOUT_MS") ?? "20000");

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** `finalized` bloğunu izler; işlemlerin kesinleşme anını kaydeder. Desteklenmiyorsa ölçüm boş kalır. */
export class FinalityWatcher {
  private pending: { block: bigint; since: number; resolve: (t: number) => void }[] = [];
  private running = false;
  supported: boolean | undefined;

  /** @param enabled Yerel Anvil'de `finalized` genesis'te kaldığı için kapatılır. */
  constructor(
    private client: PublicClient,
    enabled = true,
    private timeoutMs = FINALITY_TIMEOUT_MS,
  ) {
    if (!enabled) this.supported = false;
  }

  waitFor(block: bigint): Promise<number | undefined> {
    if (this.supported === false) return Promise.resolve(undefined);
    return new Promise((resolve) => {
      this.pending.push({ block, since: performance.now(), resolve });
      if (!this.running) void this.loop();
    });
  }

  private async loop() {
    this.running = true;
    let failures = 0;
    while (this.pending.length > 0) {
      try {
        const b = await this.client.getBlock({ blockTag: "finalized" });
        this.supported = true;
        failures = 0;
        const now = performance.now();
        const done = this.pending.filter((p) => p.block <= b.number);
        const expired = this.pending.filter((p) => p.block > b.number && now - p.since > this.timeoutMs);
        this.pending = this.pending.filter((p) => p.block > b.number && now - p.since <= this.timeoutMs);
        done.forEach((p) => p.resolve(now));
        expired.forEach((p) => p.resolve(Number.NaN));
      } catch {
        if (++failures >= 5) {
          this.supported = false;
          this.pending.forEach((p) => p.resolve(Number.NaN));
          this.pending = [];
        }
      }
      await sleep(FINALITY_POLL_MS);
    }
    this.running = false;
  }
}

export class TxSender {
  readonly records: TxRecord[] = [];
  private finalityJobs: Promise<void>[] = [];

  constructor(
    private client: PublicClient,
    private finality: FinalityWatcher,
    private urlFor: (hash: string) => string | undefined,
    private onRecord?: (r: TxRecord) => void,
  ) {}

  async write(
    wallet: WalletClient,
    p: { address: Address; abi: Abi; functionName: string; args: readonly unknown[]; value?: bigint },
    kind: TxKind,
    label: string,
  ): Promise<{ record: TxRecord; receipt: TransactionReceipt }> {
    const data = encodeFunctionData({ abi: p.abi, functionName: p.functionName, args: p.args } as never);
    return this.send(wallet, { to: p.address, data, value: p.value }, kind, label);
  }

  async deploy(wallet: WalletClient, abi: Abi, bytecode: Hex, args: readonly unknown[]) {
    const data = encodeDeployData({ abi, bytecode, args } as never);
    return this.send(wallet, { to: undefined, data }, "deploy", "MonadCharge dağıtımı");
  }

  private async send(
    wallet: WalletClient,
    tx: { to: Address | undefined; data: Hex; value?: bigint },
    kind: TxKind,
    label: string,
  ) {
    const account = wallet.account!;
    const est = await this.client.estimateGas({ account, to: tx.to, data: tx.data, value: tx.value });
    const gas = (est * (100n + GAS_BUFFER_PCT)) / 100n;
    const request = await wallet.prepareTransactionRequest({
      account,
      chain: wallet.chain,
      to: tx.to ?? null,
      data: tx.data,
      value: tx.value,
      gas,
    } as never);
    const serialized = await wallet.signTransaction(request as never);

    const sentAtIso = new Date().toISOString();
    const sentAtMs = performance.now();
    const hash = await this.client.sendRawTransaction({ serializedTransaction: serialized });
    let receipt: TransactionReceipt | undefined;
    while (!receipt) {
      try {
        receipt = await this.client.getTransactionReceipt({ hash });
      } catch {
        await sleep(RECEIPT_POLL_MS);
      }
    }
    const receiptAtMs = performance.now();

    const record: TxRecord = {
      kind,
      label,
      from: account.address,
      hash,
      status: receipt.status,
      block: receipt.blockNumber.toString(),
      sentAtIso,
      sentAtMs,
      receiptAtMs,
      receiptMs: receiptAtMs - sentAtMs,
      gasLimit: gas.toString(),
      gasUsed: receipt.gasUsed.toString(),
      effectiveGasPrice: receipt.effectiveGasPrice.toString(),
      feeWei: (gas * receipt.effectiveGasPrice).toString(),
      url: this.urlFor(hash),
    };
    this.records.push(record);
    this.finalityJobs.push(
      this.finality.waitFor(receipt.blockNumber).then((t) => {
        if (t !== undefined && !Number.isNaN(t)) record.finalityMs = t - sentAtMs;
      }),
    );
    this.onRecord?.(record);
    if (receipt.status !== "success") throw new Error(`${label} geri döndü (revert): ${hash}`);
    return { record, receipt };
  }

  /** Bekleyen kesinleşme ölçümlerini en fazla `timeoutMs` kadar bekler. */
  async settleFinality(timeoutMs = 15_000) {
    await Promise.race([Promise.all(this.finalityJobs), sleep(timeoutMs)]);
  }
}

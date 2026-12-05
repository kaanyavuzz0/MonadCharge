// MetaMask (EIP-1193) ile filo cüzdanı. Anahtar MetaMask'ta kalır; her işlemi kullanıcı MetaMask'ta onaylar.
// Yalnızca filo işlemleri: kasaya yatırma, politika, operatör izni, serbest bakiyeyi çekme.
import {
  createPublicClient,
  createWalletClient,
  custom,
  getAddress,
  type Address,
  type Chain,
  type Hex,
  type PublicClient,
  type WalletClient,
} from "viem";
import { foundry, monadTestnet } from "viem/chains";
import { monadChargeAbi } from "../client/generated/MonadCharge";

type Eip1193 = {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, fn: (...a: unknown[]) => void): void;
};

declare global {
  interface Window {
    ethereum?: Eip1193;
  }
}

export function chainFor(network: string, rpcUrl: string): Chain {
  if (network === "testnet") return monadTestnet;
  return { ...foundry, rpcUrls: { default: { http: [rpcUrl] } } };
}

export class FleetWallet {
  address?: Address;
  private wallet?: WalletClient;
  private reader?: PublicClient;

  constructor(
    private chain: Chain,
    private contract: Address,
    private explorer?: string,
  ) {}

  static available() {
    return typeof window !== "undefined" && !!window.ethereum;
  }

  private get eth(): Eip1193 {
    if (!window.ethereum) throw new Error("MetaMask bulunamadı. Chrome'a MetaMask eklentisini kurun ve sayfayı yenileyin.");
    return window.ethereum;
  }

  async connect(): Promise<Address> {
    const accounts = (await this.eth.request({ method: "eth_requestAccounts" })) as string[];
    if (!accounts?.length) throw new Error("MetaMask hesap vermedi");
    await this.ensureChain();
    this.address = getAddress(accounts[0]);
    const transport = custom(this.eth);
    this.wallet = createWalletClient({ account: this.address, chain: this.chain, transport });
    this.reader = createPublicClient({ chain: this.chain, transport });
    return this.address;
  }

  /** MetaMask'ı doğru ağa geçirir; ağ tanımlı değilse ekler (Monad Testnet 10143). */
  async ensureChain() {
    const chainId = `0x${this.chain.id.toString(16)}`;
    try {
      await this.eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId }] });
    } catch (e) {
      const code = (e as { code?: number; data?: { originalError?: { code?: number } } }).code ??
        (e as { data?: { originalError?: { code?: number } } }).data?.originalError?.code;
      if (code !== 4902) throw e;
      if (this.chain.id !== monadTestnet.id) {
        throw new Error(
          "Bu demo yerel Anvil ağında çalışıyor; MetaMask HTTPS olmayan yerel ağı ekleyemez. " +
            "Demoyu `npm run demo -- --network testnet` ile başlatın.",
        );
      }
      await this.eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId,
            chainName: this.chain.name,
            nativeCurrency: this.chain.nativeCurrency,
            rpcUrls: this.chain.rpcUrls.default.http,
            blockExplorerUrls: this.explorer ? [this.explorer] : undefined,
          },
        ],
      });
    }
    const now = (await this.eth.request({ method: "eth_chainId" })) as string;
    if (parseInt(now, 16) !== this.chain.id) {
      throw new Error(`MetaMask ağı ${parseInt(now, 16)}, beklenen ${this.chain.id}. Ağı değiştirmeyi onaylayın.`);
    }
  }

  onChange(fn: () => void) {
    this.eth.on?.("accountsChanged", fn);
    this.eth.on?.("chainChanged", fn);
  }

  async balance(): Promise<bigint> {
    return this.reader!.getBalance({ address: this.address! });
  }

  txUrl(hash: string) {
    return this.explorer ? `${this.explorer}/tx/${hash}` : undefined;
  }

  /** İşlemi MetaMask'a gönderir ve makbuzu bekler. */
  private async write(functionName: string, args: readonly unknown[], value?: bigint): Promise<Hex> {
    if (!this.wallet || !this.address) throw new Error("Önce MetaMask'ı bağlayın");
    await this.ensureChain();
    const hash = await this.wallet.writeContract({
      address: this.contract,
      abi: monadChargeAbi,
      functionName,
      args,
      value,
      account: this.address,
      chain: this.chain,
    } as never);
    const r = await this.reader!.waitForTransactionReceipt({ hash });
    if (r.status !== "success") throw new Error(`İşlem geri döndü: ${hash}`);
    return hash;
  }

  deposit(amountWei: bigint) {
    return this.write("deposit", [], amountWei);
  }

  setPolicy(vehicle: Address, maxPricePerWh: bigint, dailyCap: bigint) {
    return this.write("setPolicy", [vehicle, maxPricePerWh, dailyCap, true]);
  }

  allowOperator(vehicle: Address, operatorId: bigint, allowed = true) {
    return this.write("setOperatorAllowed", [vehicle, operatorId, allowed]);
  }

  withdraw(amountWei: bigint) {
    return this.write("withdraw", [amountWei]);
  }
}

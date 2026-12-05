// Ağ ve rol hesapları. Yalnızca yerel Anvil (31337) ve Monad Testnet (10143) desteklenir.
import { createPublicClient, createWalletClient, http, nonceManager, type Address, type Chain } from "viem";
import { mnemonicToAccount, privateKeyToAccount, type LocalAccount } from "viem/accounts";
import { foundry, monadTestnet } from "viem/chains";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { env, explorerUrl, MONAD_TESTNET_CHAIN_ID, optionalEnv, rpcUrl } from "./env";

export type NetworkName = "local" | "testnet";

export const ROLE_NAMES = ["deployer", "fleet", "vehicle", "operator1", "station1", "operator2", "station2"] as const;
export type RoleName = (typeof ROLE_NAMES)[number];
export type Roles = Record<RoleName, LocalAccount>;

const ROLE_ENV: Record<RoleName, string> = {
  deployer: "DEPLOYER_PRIVATE_KEY",
  fleet: "FLEET_PRIVATE_KEY",
  vehicle: "VEHICLE_PRIVATE_KEY",
  operator1: "OPERATOR1_PRIVATE_KEY",
  station1: "STATION1_SIGNER_PRIVATE_KEY",
  operator2: "OPERATOR2_PRIVATE_KEY",
  station2: "STATION2_SIGNER_PRIVATE_KEY",
};
export const roleEnvName = (r: RoleName) => ROLE_ENV[r];

/** Anvil'in herkese açık test anımsatıcısı; yalnızca yerel 31337 ağı için. */
const ANVIL_MNEMONIC = "test test test test test test test test test test test junk";

export interface Network {
  name: NetworkName;
  chain: Chain;
  rpcUrl: string;
  /** İşlem bağlantısı için taban adres; yerel ağda yok. */
  explorer?: string;
  roles: Roles;
}

export function parseNetworkArg(argv = process.argv): NetworkName {
  const i = argv.indexOf("--network");
  const v = i >= 0 ? argv[i + 1] : optionalEnv("NETWORK") ?? "local";
  if (v !== "local" && v !== "testnet") throw new Error(`Bilinmeyen ağ: ${v} (local | testnet)`);
  return v;
}

export function loadNetwork(name: NetworkName): Network {
  if (name === "local") {
    const roles = Object.fromEntries(
      ROLE_NAMES.map((r, i) => [r, mnemonicToAccount(ANVIL_MNEMONIC, { addressIndex: i })]),
    ) as unknown as Roles;
    return { name, chain: foundry, rpcUrl: optionalEnv("LOCAL_RPC_URL") ?? "http://127.0.0.1:8545", roles };
  }
  const roles = Object.fromEntries(
    ROLE_NAMES.map((r) => [r, privateKeyToAccount(env(ROLE_ENV[r]) as `0x${string}`, { nonceManager })]),
  ) as unknown as Roles;
  return { name, chain: monadTestnet, rpcUrl: rpcUrl(), explorer: explorerUrl(), roles };
}

export function clients(net: Network) {
  const transport = http(net.rpcUrl, { retryCount: 3, retryDelay: 150 });
  const publicClient = createPublicClient({ chain: net.chain, transport, pollingInterval: 100 });
  const wallet = (r: RoleName) => createWalletClient({ account: net.roles[r], chain: net.chain, transport });
  return { publicClient, wallet };
}

/** RPC'nin beklenen zinciri döndürdüğünü doğrular; aksi hâlde hiçbir işlem gönderilmez. */
export async function assertChain(net: Network) {
  const { publicClient } = clients(net);
  const id = await publicClient.getChainId();
  const expected = net.name === "testnet" ? MONAD_TESTNET_CHAIN_ID : foundry.id;
  if (id !== expected) throw new Error(`RPC chainId=${id}, beklenen ${expected}. İşlem gönderilmedi.`);
}

export const txUrl = (net: Network, hash: string) => (net.explorer ? `${net.explorer}/tx/${hash}` : undefined);
export const addressUrl = (net: Network, a: string) => (net.explorer ? `${net.explorer}/address/${a}` : undefined);

// ------------------------------------------------------------------
// Dağıtım kaydı: deployments/<chainId>.json
// ------------------------------------------------------------------

export interface Deployment {
  chainId: number;
  network: NetworkName;
  address: Address;
  deployTx: `0x${string}`;
  deployBlock: string;
  disputeWindow: number;
  deployedAt: string;
  setup?: {
    operator1Id: string;
    station1Id: string;
    operator2Id: string;
    station2Id: string;
    price1: string;
    price2: string;
    maxPricePerWh: string;
    vehicleDailyCap: string;
    txs: { label: string; hash: string }[];
  };
}

export const deploymentPath = (chainId: number) => `deployments/${chainId}.json`;

export function readDeployment(net: Network): Deployment {
  const p = deploymentPath(net.chain.id);
  if (!existsSync(p)) throw new Error(`${p} yok. Önce: npm run deploy -- --network ${net.name}`);
  return JSON.parse(readFileSync(p, "utf8"));
}

export function writeDeployment(d: Deployment) {
  mkdirSync("deployments", { recursive: true });
  writeFileSync(deploymentPath(d.chainId), JSON.stringify(d, null, 2) + "\n");
}

import "dotenv/config";

/** Yalnızca Monad Testnet'e izin verilir; başka bir zincir kimliği hata verir. */
export const MONAD_TESTNET_CHAIN_ID = 10143;

export function env(name: string, fallback?: string): string {
  const v = process.env[name];
  if (v !== undefined && v !== "") return v;
  if (fallback !== undefined) return fallback;
  throw new Error(`Ortam değişkeni eksik: ${name} (.env.example dosyasına bakın)`);
}

export function optionalEnv(name: string): string | undefined {
  const v = process.env[name];
  return v === undefined || v === "" ? undefined : v;
}

export const rpcUrl = () => env("MONAD_RPC_URL", "https://testnet-rpc.monad.xyz");
export const explorerUrl = () => env("EXPLORER_URL", "https://testnet.monadscan.com");

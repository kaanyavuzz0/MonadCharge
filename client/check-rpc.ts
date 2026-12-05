// RPC bağlantısını ve zincir kimliğini doğrular: npm run check:rpc
import { createPublicClient, http } from "viem";
import { monadTestnet } from "viem/chains";
import { MONAD_TESTNET_CHAIN_ID, rpcUrl } from "./env";

const client = createPublicClient({ chain: monadTestnet, transport: http(rpcUrl()) });
const chainId = await client.getChainId();
const block = await client.getBlockNumber();
if (chainId !== MONAD_TESTNET_CHAIN_ID) {
  throw new Error(`Beklenen chain ID ${MONAD_TESTNET_CHAIN_ID}, RPC ${chainId} döndürdü`);
}
console.log(`RPC tamam: chainId=${chainId} blok=${block}`);

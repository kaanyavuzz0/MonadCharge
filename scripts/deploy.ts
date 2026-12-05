// MonadCharge dağıtımı: npm run deploy -- --network local|testnet
// İtiraz penceresi DISPUTE_WINDOW_SECONDS (varsayılan 30 sn; kontrat sınırı 30 sn – 1 gün).
import { monadChargeAbi, monadChargeBytecode } from "../client/generated/MonadCharge";
import { makeContext } from "../client/context";
import { parseNetworkArg, writeDeployment } from "../client/net";
import { optionalEnv } from "../client/env";

const name = parseNetworkArg();
const ctx = await makeContext(name, undefined, false);
const window = Number(optionalEnv("DISPUTE_WINDOW_SECONDS") ?? "30");
const { record, receipt } = await ctx.sender.deploy(ctx.wallet("deployer"), monadChargeAbi, monadChargeBytecode, [
  BigInt(window),
]);
if (!receipt.contractAddress) throw new Error("Kontrat adresi yok");
writeDeployment({
  chainId: ctx.net.chain.id,
  network: name,
  address: receipt.contractAddress,
  deployTx: record.hash,
  deployBlock: receipt.blockNumber.toString(),
  disputeWindow: window,
  deployedAt: new Date().toISOString(),
});
console.log(`MonadCharge: ${receipt.contractAddress}`);
console.log(`Dağıtım işlemi: ${record.url ?? record.hash}`);
console.log(`Ücret: ${record.feeWei} wei, makbuz ${record.receiptMs.toFixed(0)} ms`);
process.exit(0);

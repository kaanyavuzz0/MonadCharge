// Rol cüzdanlarına dağıtıcıdan gas için MON gönderir. Yalnızca Monad Testnet (10143) veya yerel Anvil (31337).
// npm run fund -- --network testnet
import { formatEther, parseEther } from "viem";
import { assertChain, clients, loadNetwork, parseNetworkArg, txUrl, type RoleName } from "../client/net";
import { optionalEnv } from "../client/env";

const net = loadNetwork(parseNetworkArg());
await assertChain(net);
const { publicClient, wallet } = clients(net);
const targets: [RoleName, bigint][] = [
  ["fleet", parseEther(optionalEnv("FUND_FLEET_MON") ?? "0.1")],
  ["vehicle", parseEther(optionalEnv("FUND_VEHICLE_MON") ?? "0.1")],
  ["operator1", parseEther(optionalEnv("FUND_OPERATOR1_MON") ?? "0.6")],
  ["operator2", parseEther(optionalEnv("FUND_OPERATOR2_MON") ?? "0.05")],
];
const deployer = net.roles.deployer;
const bal0 = await publicClient.getBalance({ address: deployer.address });
console.log(`Dağıtıcı ${deployer.address}: ${formatEther(bal0)} MON`);
for (const [role, target] of targets) {
  const a = net.roles[role].address;
  const bal = await publicClient.getBalance({ address: a });
  if (bal >= target) {
    console.log(`${role.padEnd(10)} ${a} ${formatEther(bal)} MON (yeterli)`);
    continue;
  }
  const hash = await wallet("deployer").sendTransaction({ account: deployer, chain: net.chain, to: a, value: target - bal });
  await publicClient.waitForTransactionReceipt({ hash });
  console.log(`${role.padEnd(10)} ${a} +${formatEther(target - bal)} MON  ${txUrl(net, hash) ?? hash}`);
}
process.exit(0);

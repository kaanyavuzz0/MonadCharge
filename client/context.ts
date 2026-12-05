// Ortak çalışma bağlamı: ağ, istemciler, ölçümlü gönderici.
import { assertChain, clients, loadNetwork, readDeployment, txUrl, type NetworkName } from "./net";
import { FinalityWatcher, TxSender, type TxRecord } from "./tx";
import type { ScenarioContext } from "./scenario";

export async function makeContext(
  name: NetworkName,
  onRecord?: (r: TxRecord) => void,
  needDeployment = true,
): Promise<ScenarioContext> {
  const net = loadNetwork(name);
  await assertChain(net);
  const { publicClient, wallet } = clients(net);
  const sender = new TxSender(publicClient, new FinalityWatcher(publicClient, net.name === "testnet"), (h) => txUrl(net, h), onRecord);
  const deployment = needDeployment ? readDeployment(net) : (undefined as never);
  return { net, deployment, publicClient, wallet, sender };
}

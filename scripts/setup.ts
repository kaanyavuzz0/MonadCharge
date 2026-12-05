// Operatörleri, istasyonları, filo kasasını ve politikayı kurar: npm run setup -- --network local|testnet
// Operatör 1: tavanın altında fiyat. Operatör 2: tavanın üstünde fiyat (demoda reddedilir).
import { parseEther, parseEventLogs, type TransactionReceipt } from "viem";
import { monadChargeAbi } from "../client/generated/MonadCharge";
import { makeContext } from "../client/context";
import { parseNetworkArg, writeDeployment, type RoleName } from "../client/net";
import { optionalEnv } from "../client/env";

const ctx = await makeContext(parseNetworkArg());
const d = ctx.deployment;
const roles = ctx.net.roles;
const c = { address: d.address, abi: monadChargeAbi } as const;

const PRICE1 = BigInt(optionalEnv("PRICE1_WEI_PER_WH") ?? "1000000000000"); // 1e12 wei/Wh = 0,001 MON/kWh
const PRICE2 = BigInt(optionalEnv("PRICE2_WEI_PER_WH") ?? "3000000000000");
const MAX_PRICE = BigInt(optionalEnv("MAX_PRICE_WEI_PER_WH") ?? "2000000000000");
const DAILY_CAP = parseEther(optionalEnv("VEHICLE_DAILY_CAP_MON") ?? "0.05");
const DEPOSIT = parseEther(optionalEnv("FLEET_DEPOSIT_MON") ?? "0.03");

const txs: { label: string; hash: string }[] = [];
async function w(role: RoleName, functionName: string, args: unknown[], label: string, value?: bigint) {
  const r = await ctx.sender.write(ctx.wallet(role), { ...c, functionName, args, value }, "setup", label);
  txs.push({ label, hash: r.record.hash });
  console.log(`✓ ${label}  ${r.record.url ?? r.record.hash}`);
  return r.receipt;
}
function operatorId(receipt: TransactionReceipt) {
  const [ev] = parseEventLogs({ abi: monadChargeAbi, logs: receipt.logs, eventName: "OperatorRegistered" });
  return ev.args.operatorId.toString();
}
function stationId(receipt: TransactionReceipt) {
  const [ev] = parseEventLogs({ abi: monadChargeAbi, logs: receipt.logs, eventName: "StationRegistered" });
  return ev.args.stationId.toString();
}

const op1 = operatorId(
  await w("operator1", "registerOperator", [roles.operator1.address, roles.operator1.address], "Operatör 1 kaydı"),
);
const st1 = stationId(await w("operator1", "registerStation", [BigInt(op1), roles.station1.address], "İstasyon 1 kaydı"));
const op2 = operatorId(
  await w("operator2", "registerOperator", [roles.operator2.address, roles.operator2.address], "Operatör 2 kaydı"),
);
const st2 = stationId(await w("operator2", "registerStation", [BigInt(op2), roles.station2.address], "İstasyon 2 kaydı"));

await w("fleet", "deposit", [], "Filo kasasına yatırım", DEPOSIT);
await w("fleet", "setPolicy", [roles.vehicle.address, MAX_PRICE, DAILY_CAP, true], "Araç politikası");
await w("fleet", "setOperatorAllowed", [roles.vehicle.address, BigInt(op1), true], "Operatör 1 izni");
await w("fleet", "setOperatorAllowed", [roles.vehicle.address, BigInt(op2), true], "Operatör 2 izni");

d.setup = {
  operator1Id: op1,
  station1Id: st1,
  operator2Id: op2,
  station2Id: st2,
  price1: PRICE1.toString(),
  price2: PRICE2.toString(),
  maxPricePerWh: MAX_PRICE.toString(),
  vehicleDailyCap: DAILY_CAP.toString(),
  txs,
};
writeDeployment(d);
console.log("Kurulum deployments dosyasına yazıldı.");
process.exit(0);

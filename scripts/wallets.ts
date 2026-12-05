// Eksik rol anahtarlarını (dağıtıcı dahil) üretip .env'e yazar. Yalnızca testnet içindir; anahtarlar ekrana yazılmaz, yalnızca adresler.
// npm run wallets
import { existsSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { ROLE_NAMES, roleEnvName } from "../client/net";

if (!existsSync(".env")) copyFileSync(".env.example", ".env");
let text = readFileSync(".env", "utf8");
const valid = (k: string) => {
  const m = text.match(new RegExp(`^${k}=(0x[0-9a-fA-F]{64})\\s*$`, "m"));
  return m !== null && !/^0x0+$/.test(m[1]);
};

let changed = false;
for (const r of ROLE_NAMES) {
  const k = roleEnvName(r);
  if (valid(k)) {
    console.log(`${r.padEnd(10)} tanımlı`);
    continue;
  }
  const pk = generatePrivateKey();
  const line = `${k}=${pk}`;
  text = new RegExp(`^${k}=.*$`, "m").test(text) ? text.replace(new RegExp(`^${k}=.*$`, "m"), line) : `${text}\n${line}\n`;
  changed = true;
  console.log(`${r.padEnd(10)} ${privateKeyToAccount(pk).address}  (yeni üretildi)`);
}
if (changed) {
  writeFileSync(".env", text);
  console.log("Yeni anahtarlar .env dosyasına yazıldı (.env git'e girmez).");
}
const deployer = privateKeyToAccount(text.match(/^DEPLOYER_PRIVATE_KEY=(0x[0-9a-fA-F]{64})/m)![1] as `0x${string}`);
console.log(`
Dağıtıcı adresi (testnet faucet'ten MON gönderin): ${deployer.address}`);

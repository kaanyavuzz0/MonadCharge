// Eksik rol anahtarlarını üretip .env'e ekler (testnet içindir; anahtarlar ekrana yazılmaz, yalnızca adresler).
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
  if (r === "deployer") continue;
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
if (!valid("DEPLOYER_PRIVATE_KEY")) {
  console.log("DEPLOYER_PRIVATE_KEY tanımlı değil: testnet MON ile fonlanmış bir TEST cüzdanının anahtarını .env'e girin.");
}

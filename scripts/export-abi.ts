// forge build çıktısından ABI ve bytecode'u TypeScript modülüne yazar: npm run abi
import { readFileSync, writeFileSync } from "node:fs";

const artifact = JSON.parse(readFileSync("out/MonadCharge.sol/MonadCharge.json", "utf8"));
const out = `// Otomatik üretildi: npm run abi (forge build çıktısından). Elle düzenlemeyin.
export const monadChargeAbi = ${JSON.stringify(artifact.abi, null, 2)} as const;

export const monadChargeBytecode = "${artifact.bytecode.object}" as const;
`;
writeFileSync("client/generated/MonadCharge.ts", out);
console.log(`client/generated/MonadCharge.ts yazıldı (${artifact.abi.length} ABI öğesi)`);

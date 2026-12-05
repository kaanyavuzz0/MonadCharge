# MonadCharge

Elektrikli dağıtım filoları için Monad Testnet (chain ID 10143) üzerinde teminatlı, enerjiye göre ödemeli şarj.

MonadCharge, **Plug & Charge (ISO 15118) ile uyumlu bir katmandır**. Plug & Charge aracın kimliğini ve şarj yetkisini çözer. MonadCharge ise teminatı, enerjiye göre ödemeyi ve oturum kapanışını üstlenir. Ajanın anahtarı ele geçirilse bile kontrat, filonun fiyat tavanını, günlük bütçesini ve operatör iznini uygular.

> Hackathon prototipidir, denetlenmemiştir. Yalnızca testnet için kullanın.

## Gereksinimler

| Araç | Sürüm |
| --- | --- |
| [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `anvil`, `cast`) | 1.5.1-stable |
| Node.js | ≥ 20 (20.16 ile doğrulandı) |
| npm | ≥ 10 |

Kilitli bağımlılıklar:

- `lib/forge-std`: v1.9.7 (git alt modülü, `foundry.lock`)
- `lib/openzeppelin-contracts`: v5.0.2 (git alt modülü, `foundry.lock`)
- npm paketleri: `package-lock.json` içinde ve `--save-exact` ile sabitlendi (viem 2.58.10, typescript 5.9.3, tsx 4.23.15, vite 5.4.21)

## Yerel çalıştırma

```bash
git clone --recurse-submodules https://github.com/kaanyavuzz0/MonadCharge.git
cd MonadCharge
git checkout codex/monadcharge
git submodule update --init --recursive   # klonlarken --recurse-submodules kullanılmadıysa
npm ci

forge build          # kontratı derle
forge test -vv       # Solidity testleri  (npm test)
npm run typecheck    # TypeScript tür kontrolü
```

Testnet ayarları:

```bash
cp .env.example .env       # değerleri doldurun; .env git'e girmez
npm run check:rpc          # RPC'nin chain ID 10143 döndürdüğünü doğrular
```

## Depo yapısı

| Yol | İçerik |
| --- | --- |
| `src/` | Solidity kontratı |
| `test/` | Foundry testleri |
| `script/` | Foundry dağıtım betiği |
| `client/` | TypeScript + viem istemcisi |
| `docs/` | Ölçüm ve kanıt kayıtları |

Başlangıç test sonuçları: [docs/baseline-tests.md](docs/baseline-tests.md)

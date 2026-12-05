// EIP-712 alanı ve tipleri; kontrattaki OFFER/METER/CLOSE tip özetleriyle birebir aynıdır.
import type { Address, Hex } from "viem";
import type { LocalAccount } from "viem/accounts";

export const domain = (chainId: number, verifyingContract: Address) =>
  ({ name: "MonadCharge", version: "2", chainId, verifyingContract }) as const;

export const offerTypes = {
  Offer: [
    { name: "stationId", type: "uint256" },
    { name: "fleet", type: "address" },
    { name: "vehicle", type: "address" },
    { name: "pricePerWh", type: "uint256" },
    { name: "maxWh", type: "uint256" },
    { name: "expiry", type: "uint256" },
    { name: "nonce", type: "uint256" },
  ],
} as const;

export const meterTypes = {
  MeterReading: [
    { name: "sessionId", type: "uint256" },
    { name: "cumulativeWh", type: "uint256" },
  ],
} as const;

export const closeTypes = {
  CloseApproval: [
    { name: "sessionId", type: "uint256" },
    { name: "finalWh", type: "uint256" },
  ],
} as const;

export interface Offer {
  stationId: bigint;
  fleet: Address;
  vehicle: Address;
  pricePerWh: bigint;
  maxWh: bigint;
  expiry: bigint;
  nonce: bigint;
}

export const signOffer = (signer: LocalAccount, chainId: number, contract: Address, offer: Offer): Promise<Hex> =>
  signer.signTypedData({ domain: domain(chainId, contract), types: offerTypes, primaryType: "Offer", message: offer });

export const signMeter = (
  signer: LocalAccount,
  chainId: number,
  contract: Address,
  sessionId: bigint,
  cumulativeWh: bigint,
): Promise<Hex> =>
  signer.signTypedData({
    domain: domain(chainId, contract),
    types: meterTypes,
    primaryType: "MeterReading",
    message: { sessionId, cumulativeWh },
  });

export const signClose = (
  signer: LocalAccount,
  chainId: number,
  contract: Address,
  sessionId: bigint,
  finalWh: bigint,
): Promise<Hex> =>
  signer.signTypedData({
    domain: domain(chainId, contract),
    types: closeTypes,
    primaryType: "CloseApproval",
    message: { sessionId, finalWh },
  });

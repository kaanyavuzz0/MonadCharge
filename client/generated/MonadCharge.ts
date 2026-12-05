// Otomatik üretildi: npm run abi (forge build çıktısından). Elle düzenlemeyin.
export const monadChargeAbi = [
  {
    "type": "constructor",
    "inputs": [
      {
        "name": "disputeWindow",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "CLOSE_TYPEHASH",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "DISPUTE_WINDOW",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "MAX_DISPUTE_WINDOW",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "MAX_SESSION_DURATION",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "METER_TYPEHASH",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "MIN_DISPUTE_WINDOW",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "MIN_SESSION_DURATION",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "OFFER_TYPEHASH",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "closeDigest",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "finalWh",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "closeWithApproval",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "finalWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "stationSig",
        "type": "bytes",
        "internalType": "bytes"
      },
      {
        "name": "vehicleSig",
        "type": "bytes",
        "internalType": "bytes"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "currentDay",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "deposit",
    "inputs": [],
    "outputs": [],
    "stateMutability": "payable"
  },
  {
    "type": "function",
    "name": "dispute",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "cumulativeWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "stationSig",
        "type": "bytes",
        "internalType": "bytes"
      },
      {
        "name": "vehicleSig",
        "type": "bytes",
        "internalType": "bytes"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "eip712Domain",
    "inputs": [],
    "outputs": [
      {
        "name": "fields",
        "type": "bytes1",
        "internalType": "bytes1"
      },
      {
        "name": "name",
        "type": "string",
        "internalType": "string"
      },
      {
        "name": "version",
        "type": "string",
        "internalType": "string"
      },
      {
        "name": "chainId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "verifyingContract",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "salt",
        "type": "bytes32",
        "internalType": "bytes32"
      },
      {
        "name": "extensions",
        "type": "uint256[]",
        "internalType": "uint256[]"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "finalizeClose",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "fleetBalance",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "fleetDailyCap",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "fleetReservedOnDay",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getSession",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "tuple",
        "internalType": "struct MonadCharge.Session",
        "components": [
          {
            "name": "fleet",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "day",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "operatorId",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "vehicle",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "openedAt",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "stationId",
            "type": "uint32",
            "internalType": "uint32"
          },
          {
            "name": "stationSigner",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "expiresAt",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "payout",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "disputeEndsAt",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "status",
            "type": "uint8",
            "internalType": "enum MonadCharge.Status"
          },
          {
            "name": "pricePerWh",
            "type": "uint128",
            "internalType": "uint128"
          },
          {
            "name": "maxWh",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "settledWh",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "closingWh",
            "type": "uint64",
            "internalType": "uint64"
          },
          {
            "name": "collateral",
            "type": "uint192",
            "internalType": "uint192"
          },
          {
            "name": "withdrawn",
            "type": "uint256",
            "internalType": "uint256"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "lockedCollateral",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "meterDigest",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "cumulativeWh",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "nonceUsed",
    "inputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "offerDigest",
    "inputs": [
      {
        "name": "offer",
        "type": "tuple",
        "internalType": "struct MonadCharge.Offer",
        "components": [
          {
            "name": "stationId",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "fleet",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "vehicle",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "pricePerWh",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "maxWh",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "expiry",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "nonce",
            "type": "uint256",
            "internalType": "uint256"
          }
        ]
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bytes32",
        "internalType": "bytes32"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "openSession",
    "inputs": [
      {
        "name": "offer",
        "type": "tuple",
        "internalType": "struct MonadCharge.Offer",
        "components": [
          {
            "name": "stationId",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "fleet",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "vehicle",
            "type": "address",
            "internalType": "address"
          },
          {
            "name": "pricePerWh",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "maxWh",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "expiry",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "nonce",
            "type": "uint256",
            "internalType": "uint256"
          }
        ]
      },
      {
        "name": "operatorSig",
        "type": "bytes",
        "internalType": "bytes"
      },
      {
        "name": "duration",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "outputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "operatorAllowed",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "operatorCount",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "operators",
    "inputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "owner",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "payout",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "offerSigner",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "policies",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "maxPricePerWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "dailyCap",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "registerOperator",
    "inputs": [
      {
        "name": "payout",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "offerSigner",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "registerStation",
    "inputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "meterSigner",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "stationId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "remainingToday",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "vehicle",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "sessionCount",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "setFleetDailyCap",
    "inputs": [
      {
        "name": "dailyCap",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "setOperatorAllowed",
    "inputs": [
      {
        "name": "vehicle",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "operatorId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "allowed",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "setPolicy",
    "inputs": [
      {
        "name": "vehicle",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "maxPricePerWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "dailyCap",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "settle",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "cumulativeWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "stationSig",
        "type": "bytes",
        "internalType": "bytes"
      },
      {
        "name": "vehicleSig",
        "type": "bytes",
        "internalType": "bytes"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "startClose",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "cumulativeWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "stationSig",
        "type": "bytes",
        "internalType": "bytes"
      },
      {
        "name": "vehicleSig",
        "type": "bytes",
        "internalType": "bytes"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "stationCount",
    "inputs": [],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "stations",
    "inputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "meterSigner",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "updateOperator",
    "inputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "payout",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "offerSigner",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "updateStation",
    "inputs": [
      {
        "name": "stationId",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "meterSigner",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "internalType": "bool"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "vehicleReservedOnDay",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      },
      {
        "name": "",
        "type": "uint64",
        "internalType": "uint64"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "withdraw",
    "inputs": [
      {
        "name": "amount",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "withdrawCredit",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "amount",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "withdrawable",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "event",
    "name": "CloseDisputed",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "by",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "claimedWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "CloseStarted",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "by",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "claimedWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "disputeEndsAt",
        "type": "uint64",
        "indexed": false,
        "internalType": "uint64"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "CreditWithdrawn",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "payout",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "amount",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "EIP712DomainChanged",
    "inputs": [],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "FleetDailyCapSet",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "dailyCap",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "FleetDeposit",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "amount",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "FleetWithdraw",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "amount",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "OperatorAllowed",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "vehicle",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "operatorId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "allowed",
        "type": "bool",
        "indexed": false,
        "internalType": "bool"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "OperatorRegistered",
    "inputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "owner",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "payout",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      },
      {
        "name": "offerSigner",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "OperatorUpdated",
    "inputs": [
      {
        "name": "operatorId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "payout",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      },
      {
        "name": "offerSigner",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "indexed": false,
        "internalType": "bool"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "PolicySet",
    "inputs": [
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "vehicle",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "maxPricePerWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "dailyCap",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "active",
        "type": "bool",
        "indexed": false,
        "internalType": "bool"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "SessionClosed",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "finalWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "paid",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "refunded",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "unilateral",
        "type": "bool",
        "indexed": false,
        "internalType": "bool"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "SessionOpened",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "fleet",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "vehicle",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "stationId",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "pricePerWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "maxWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "collateral",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "expiresAt",
        "type": "uint64",
        "indexed": false,
        "internalType": "uint64"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "Settled",
    "inputs": [
      {
        "name": "sessionId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "cumulativeWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "deltaWh",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "credited",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "StationRegistered",
    "inputs": [
      {
        "name": "stationId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "operatorId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "meterSigner",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "StationUpdated",
    "inputs": [
      {
        "name": "stationId",
        "type": "uint256",
        "indexed": true,
        "internalType": "uint256"
      },
      {
        "name": "meterSigner",
        "type": "address",
        "indexed": false,
        "internalType": "address"
      },
      {
        "name": "active",
        "type": "bool",
        "indexed": false,
        "internalType": "bool"
      }
    ],
    "anonymous": false
  },
  {
    "type": "error",
    "name": "DisputeWindowClosed",
    "inputs": []
  },
  {
    "type": "error",
    "name": "DisputeWindowOpen",
    "inputs": [
      {
        "name": "endsAt",
        "type": "uint64",
        "internalType": "uint64"
      }
    ]
  },
  {
    "type": "error",
    "name": "FleetDailyCapExceeded",
    "inputs": [
      {
        "name": "requested",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "remaining",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "InsufficientFleetBalance",
    "inputs": [
      {
        "name": "required",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "available",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "InvalidDisputeWindow",
    "inputs": []
  },
  {
    "type": "error",
    "name": "InvalidDuration",
    "inputs": []
  },
  {
    "type": "error",
    "name": "InvalidOfferSignature",
    "inputs": []
  },
  {
    "type": "error",
    "name": "InvalidShortString",
    "inputs": []
  },
  {
    "type": "error",
    "name": "InvalidStationSignature",
    "inputs": []
  },
  {
    "type": "error",
    "name": "InvalidVehicleSignature",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NonceAlreadyUsed",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NotOfferVehicle",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NotOperatorOwner",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NotPayout",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NotSessionParty",
    "inputs": []
  },
  {
    "type": "error",
    "name": "NothingToWithdraw",
    "inputs": []
  },
  {
    "type": "error",
    "name": "OfferExpired",
    "inputs": []
  },
  {
    "type": "error",
    "name": "OperatorInactive",
    "inputs": []
  },
  {
    "type": "error",
    "name": "OperatorNotAllowed",
    "inputs": []
  },
  {
    "type": "error",
    "name": "PolicyInactive",
    "inputs": []
  },
  {
    "type": "error",
    "name": "PriceAbovePolicy",
    "inputs": [
      {
        "name": "price",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "maxPrice",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "ReadingAboveLimit",
    "inputs": [
      {
        "name": "submittedWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "maxWh",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "ReentrancyGuardReentrantCall",
    "inputs": []
  },
  {
    "type": "error",
    "name": "SessionAlreadyClosed",
    "inputs": []
  },
  {
    "type": "error",
    "name": "SessionExpired",
    "inputs": []
  },
  {
    "type": "error",
    "name": "SessionNotActive",
    "inputs": []
  },
  {
    "type": "error",
    "name": "SessionNotClosing",
    "inputs": []
  },
  {
    "type": "error",
    "name": "StaleReading",
    "inputs": [
      {
        "name": "submittedWh",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "currentWh",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "StationInactive",
    "inputs": []
  },
  {
    "type": "error",
    "name": "StringTooLong",
    "inputs": [
      {
        "name": "str",
        "type": "string",
        "internalType": "string"
      }
    ]
  },
  {
    "type": "error",
    "name": "TransferFailed",
    "inputs": []
  },
  {
    "type": "error",
    "name": "ValueTooLarge",
    "inputs": []
  },
  {
    "type": "error",
    "name": "VehicleDailyCapExceeded",
    "inputs": [
      {
        "name": "requested",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "remaining",
        "type": "uint256",
        "internalType": "uint256"
      }
    ]
  },
  {
    "type": "error",
    "name": "ZeroAddress",
    "inputs": []
  },
  {
    "type": "error",
    "name": "ZeroAmount",
    "inputs": []
  }
] as const;

export const monadChargeBytecode = "0x61018060405234801562000011575f80fd5b5060405162003bbc38038062003bbc833981016040819052620000349162000200565b604080518082018252600b81526a4d6f6e616443686172676560a81b602080830191909152825180840190935260018352601960f91b90830152906200007b825f6200017d565b610120526200008c8160016200017d565b61014052815160208084019190912060e052815190820120610100524660a0526200011960e05161010051604080517f8b73c3c69bb8fe3d512ecc4cf759cc79239f7b179b0ffacaa9a75d522b39400f60208201529081019290925260608201524660808201523060a08201525f9060c00160405160208183030381529060405280519060200120905090565b60805250503060c0526001600255601e6001600160401b03821610806200014b5750620151806001600160401b038216115b156200016a576040516310034a8b60e01b815260040160405180910390fd5b6001600160401b0316610160526200040b565b5f6020835110156200019c576200019483620001b5565b9050620001af565b81620001a98482620002cd565b5060ff90505b92915050565b5f80829050601f81511115620001eb578260405163305a27a960e01b8152600401620001e2919062000399565b60405180910390fd5b8051620001f882620003e7565b179392505050565b5f6020828403121562000211575f80fd5b81516001600160401b038116811462000228575f80fd5b9392505050565b634e487b7160e01b5f52604160045260245ffd5b600181811c908216806200025857607f821691505b6020821081036200027757634e487b7160e01b5f52602260045260245ffd5b50919050565b601f821115620002c857805f5260205f20601f840160051c81016020851015620002a45750805b601f840160051c820191505b81811015620002c5575f8155600101620002b0565b50505b505050565b81516001600160401b03811115620002e957620002e96200022f565b6200030181620002fa845462000243565b846200027d565b602080601f83116001811462000337575f84156200031f5750858301515b5f19600386901b1c1916600185901b17855562000391565b5f85815260208120601f198616915b82811015620003675788860151825594840194600190910190840162000346565b50858210156200038557878501515f19600388901b60f8161c191681555b505060018460011b0185555b505050505050565b5f602080835283518060208501525f5b81811015620003c757858101830151858201604001528201620003a9565b505f604082860101526040601f19601f8301168501019250505092915050565b8051602080830151919081101562000277575f1960209190910360031b1b16919050565b60805160a05160c05160e0516101005161012051610140516101605161374e6200046e5f395f818161095c015261169501525f612aaa01525f612a7e01525f612d7701525f612d4f01525f612caa01525f612cd401525f612cfe015261374e5ff3fe60806040526004361061026a575f3560e01c80637d9802861161014a578063d0e30db0116100be578063ef6f886a11610078578063ef6f886a146108cf578063f0653d5f146108ee578063f11988e01461090d578063f4a309c71461092c578063f585dc571461094b578063f9c0eac31461097e575f80fd5b8063d0e30db0146107cd578063d9cdf609146107d5578063da36d3db146107f4578063dc416eee14610809578063e238b50d14610828578063e28d490614610847575f80fd5b80639a93e86f1161010f5780639a93e86f146106ff578063b61f882a1461073b578063be1c5a5d1461075a578063cbeab51614610785578063cd8cd4ad14610799578063ce49f361146107ae575f80fd5b80637d9802861461062257806380cbc6fa1461063757806384b0196e1461064d578063885077ea1461067457806392f859db14610693575f80fd5b8063402ff0db116101e1578063661c0d99116101a6578063661c0d991461055057806368e8af611461057b5780636d5b9d0a146105ba57806372143e28146105d957806373cd8336146105f85780637c6f31581461060d575f80fd5b8063402ff0db1461048757806341729204146104b35780634270e644146104d25780634e46c77d146105055780635c9302c914610524575f80fd5b80632530a82d116102325780632530a82d146103b657806328167119146103d55780632df0c40b1461040b5780632e1a7d4d1461042a57806335b442e3146104495780633e48f6f814610468575f80fd5b806302b0038b1461026e578063187a7b8f146102b45780631fe1283914610319578063208e24fc1461033a578063212fbe991461036d575b5f80fd5b348015610279575f80fd5b506102a17f2bbccd594a8e7fbc460e0c8bf237b45b2ff32ed08fc5ae4a509e65851c8e97a881565b6040519081526020015b60405180910390f35b3480156102bf575f80fd5b506102fc6102ce366004612fb2565b600b60209081525f928352604080842090915290825290208054600182015460029092015490919060ff1683565b6040805193845260208401929092521515908201526060016102ab565b348015610324575f80fd5b50610338610333366004613027565b61099d565b005b348015610345575f80fd5b506102a17f5701b41da4460be4b4137c0f7e980df279358b3252a2f7c6b25d5568f79e023181565b348015610378575f80fd5b506103a66103873660046130a3565b600f60209081525f928352604080842090915290825290205460ff1681565b60405190151581526020016102ab565b3480156103c1575f80fd5b506102a16103d03660046130ef565b610b2f565b3480156103e0575f80fd5b506102a16103ef366004613152565b600e60209081525f928352604080842090915290825290205481565b348015610416575f80fd5b50610338610425366004613189565b610ec6565b348015610435575f80fd5b506103386104443660046131c2565b610f3a565b348015610454575f80fd5b506102a16104633660046131d9565b611005565b348015610473575f80fd5b506102a16104823660046131c2565b61113b565b348015610492575f80fd5b506104a66104a13660046131c2565b6111f4565b6040516102ab919061322e565b3480156104be575f80fd5b506102a16104cd3660046130a3565b6113cc565b3480156104dd575f80fd5b506102a17f9a905dfef82257ca9543926c4cb0ffd1aeac108556a9844020e8f6c01d4cdce281565b348015610510575f80fd5b5061033861051f3660046131c2565b611431565b34801561052f575f80fd5b506105386114eb565b6040516001600160401b0390911681526020016102ab565b34801561055b575f80fd5b506102a161056a3660046133a2565b60096020525f908152604090205481565b348015610586575f80fd5b506103a66105953660046133bb565b600c60209081525f938452604080852082529284528284209052825290205460ff1681565b3480156105c5575f80fd5b506103386105d4366004613027565b6114fe565b3480156105e4575f80fd5b506102a16105f33660046133f4565b611757565b348015610603575f80fd5b506102a160055481565b348015610618575f80fd5b506102a160035481565b34801561062d575f80fd5b5061053861012c81565b348015610642575f80fd5b506105386201518081565b348015610658575f80fd5b5061066161178e565b6040516102ab9796959493929190613451565b34801561067f575f80fd5b5061033861068e3660046131c2565b6117d0565b34801561069e575f80fd5b506106da6106ad3660046131c2565b60076020525f9081526040902080546001909101546001600160a01b03811690600160a01b900460ff1683565b604080519384526001600160a01b0390921660208401521515908201526060016102ab565b34801561070a575f80fd5b506102a16107193660046134e8565b600d60209081525f938452604080852082529284528284209052825290205481565b348015610746575f80fd5b5061033861075536600461351f565b61181e565b348015610765575f80fd5b506102a16107743660046133a2565b600a6020525f908152604090205481565b348015610790575f80fd5b50610538601e81565b3480156107a4575f80fd5b5061053861a8c081565b3480156107b9575f80fd5b506102a16107c8366004612fb2565b6118e9565b610338611a2a565b3480156107e0575f80fd5b506103386107ef366004613557565b611aa4565b3480156107ff575f80fd5b506102a160045481565b348015610814575f80fd5b50610338610823366004613027565b611b82565b348015610833575f80fd5b506102a16108423660046130a3565b611d66565b348015610852575f80fd5b5061089a6108613660046131c2565b60066020525f90815260409020805460018201546002909201546001600160a01b0391821692821691811690600160a01b900460ff1684565b6040516102ab94939291906001600160a01b039485168152928416602084015292166040820152901515606082015260800190565b3480156108da575f80fd5b506102a16108e93660046131c2565b611dab565b3480156108f9575f80fd5b50610338610908366004613027565b611eb2565b348015610918575f80fd5b506102a16109273660046131c2565b612019565b348015610937575f80fd5b506102a1610946366004612fb2565b61205e565b348015610956575f80fd5b506105387f000000000000000000000000000000000000000000000000000000000000000081565b348015610989575f80fd5b50610338610998366004613587565b612155565b5f8681526008602052604090206002600382810154600160e01b900460ff16908111156109cc576109cc6131fa565b146109ea57604051634c034de360e11b815260040160405180910390fd5b6003810154600160a01b90046001600160401b03164210610a1e576040516321ad1e7f60e11b815260040160405180910390fd5b60058101546001600160401b03168611610a6857600581015460405163d4d299eb60e01b8152600481018890526001600160401b0390911660248201526044015b60405180910390fd5b6004810154600160801b90046001600160401b0316861115610aba57600481810154604051630390bed760e31b8152918201889052600160801b90046001600160401b03166024820152604401610a5f565b610ad181610ac88989611d66565b8787878761225b565b60058101805467ffffffffffffffff19166001600160401b038816179055604051868152339088907f38174002d14f8a966be6797ceacacfbc72bc8d490755cf5032e1a2bda8da6a209060200160405180910390a350505050505050565b5f610b4060608601604087016133a2565b6001600160a01b0316336001600160a01b031614610b71576040516305c5b1b760e51b815260040160405180910390fd5b61012c6001600160401b0383161080610b94575061a8c06001600160401b038316115b15610bb257604051637616640160e01b815260040160405180910390fd5b8460a00135421115610bd757604051639cb1308760e01b815260040160405180910390fd5b60608501351580610bea57506080850135155b15610c0857604051631f2a200560e01b815260040160405180910390fd5b6001600160801b0360608601351180610c2b57506001600160401b036080860135115b15610c4957604051632ad907fb60e01b815260040160405180910390fd5b5f805f610c5788888861237b565b9250925092505f80610c698a86612519565b9150915060055f8154610c7b906135da565b91829055505f81815260086020908152604091829020929850610ca2918d01908d016133a2565b81546001600160a01b0319166001600160a01b0391909116178155610ccd60608c0160408d016133a2565b816001015f6101000a8154816001600160a01b0302191690836001600160a01b0316021790555084816002015f6101000a8154816001600160a01b0302191690836001600160a01b0316021790555083816003015f6101000a8154816001600160a01b0302191690836001600160a01b0316021790555085815f01601c6101000a81548163ffffffff021916908363ffffffff1602179055508a5f013581600101601c6101000a81548163ffffffff021916908363ffffffff1602179055508a60600135816004015f6101000a8154816001600160801b0302191690836001600160801b031602179055508a608001358160040160106101000a8154816001600160401b0302191690836001600160401b03160217905550828160050160086101000a8154816001600160c01b0302191690836001600160c01b0316021790555081815f0160146101000a8154816001600160401b0302191690836001600160401b03160217905550428160010160146101000a8154816001600160401b0302191690836001600160401b031602179055508742610e6b91906135f2565b6002820180546001600160401b0392909216600160a01b0267ffffffffffffffff60a01b1990921691909117905560038101805460ff60e01b1916600160e01b179055610eb88782612753565b505050505050949350505050565b335f818152600c602090815260408083206001600160a01b038816808552908352818420878552835292819020805460ff191686151590811790915590519081528593917f0f665e9317d1c0f9c66cc7957649a80d7b138880a314456f4b023cc23fc5f50c910160405180910390a4505050565b610f4261280b565b805f03610f6257604051631f2a200560e01b815260040160405180910390fd5b335f9081526009602052604090205480821115610f9c576040516308b9c6ed60e31b81526004810183905260248101829052604401610a5f565b610fa68282613619565b335f81815260096020526040902091909155610fc29083612833565b60405182815233907f1b536652165ef86a1a308284a4c04153e5c812fac323464195628f3f95acafaa9060200160405180910390a2506110026001600255565b50565b5f828152600660205260408120546001600160a01b0316331461103b57604051637bd68ded60e11b815260040160405180910390fd5b6001600160a01b0382166110625760405163d92e233d60e01b815260040160405180910390fd5b60045463ffffffff1161108857604051632ad907fb60e01b815260040160405180910390fd5b60045f8154611096906135da565b9182905550604080516060810182528581526001600160a01b03858116602080840182815260018587018181525f898152600785528890209651875591519501805491511515600160a01b026001600160a81b03199092169590941694909417939093179091559151918252919250849183917f716932f62fd931dc1117da343411dc9a6f073c03e538894aadf1b392979deb3d91015b60405180910390a392915050565b5f8181526008602052604081206001600382810154600160e01b900460ff169081111561116a5761116a6131fa565b1415801561119857506002600382810154600160e01b900460ff1690811115611195576111956131fa565b14155b156111a557505f92915050565b60048101546111ce906001600160801b03811690600160c01b90046001600160401b031661362c565b60058201546111ed9190600160401b90046001600160c01b0316613619565b9392505050565b60408051610220810182525f80825260208201819052918101829052606081018290526080810182905260a0810182905260c0810182905260e08101829052610100810182905261012081018290526101408101829052610160810182905261018081018290526101a081018290526101c081018290526101e081018290526102008101919091525f8281526008602090815260409182902082516102208101845281546001600160a01b038082168352600160a01b8083046001600160401b0390811696850196909652600160e01b9283900463ffffffff90811697850197909752600185015480831660608601528181048716608086015283900490961660a0840152600284015480821660c0850152869004851660e08401526003808501549182166101008501529581049094166101208301529093919261014085019291900460ff169081111561134b5761134b6131fa565b600381111561135c5761135c6131fa565b815260048201546001600160801b03811660208301526001600160401b03600160801b820481166040840152600160c01b90910481166060830152600583015490811660808301526001600160c01b03600160401b9091041660a082015260069091015460c09091015292915050565b604080517f5701b41da4460be4b4137c0f7e980df279358b3252a2f7c6b25d5568f79e02316020820152908101839052606081018290525f90611428906080015b604051602081830303815290604052805190602001206128a8565b90505b92915050565b5f8181526008602052604090206002600382810154600160e01b900460ff1690811115611460576114606131fa565b1461147e57604051634c034de360e11b815260040160405180910390fd5b6003810154600160a01b90046001600160401b03164210156114ca576003810154604051630a5185c360e11b8152600160a01b9091046001600160401b03166004820152602401610a5f565b60058101546114e790829084906001600160401b031660016128d4565b5050565b5f6114f96201518042613643565b905090565b5f8681526008602052604090206001600382810154600160e01b900460ff169081111561152d5761152d6131fa565b1461154b576040516327406db960e01b815260040160405180910390fd5b60018101546001600160a01b03163314801590611572575080546001600160a01b03163314155b801561158b575060038101546001600160a01b03163314155b80156115a4575060028101546001600160a01b03163314155b156115c257604051630af625f560e01b815260040160405180910390fd5b6004810154600160c01b90046001600160401b0316861461168f576004810154600160c01b90046001600160401b031686101561162f5760048181015460405163d4d299eb60e01b8152918201889052600160c01b90046001600160401b03166024820152604401610a5f565b6004810154600160801b90046001600160401b031686111561168157600481810154604051630390bed760e31b8152918201889052600160801b90046001600160401b03166024820152604401610a5f565b61168f81610ac88989611d66565b5f6116ba7f0000000000000000000000000000000000000000000000000000000000000000426135f2565b6003830180546005850180546001600160401b038c811667ffffffffffffffff19909216919091179091558316600160a01b810268ffffffffffffffffff60a01b1990921691909117600160e11b17909155604080518a8152602081019290925291925033918a917f2318ebff92bd7e407db77ca24412c37a5d2eedbfd3d0b7ab88801726444cc00b910160405180910390a35050505050505050565b5f61142b7f2bbccd594a8e7fbc460e0c8bf237b45b2ff32ed08fc5ae4a509e65851c8e97a88360405160200161140d929190613662565b5f6060805f805f606061179f612a77565b6117a7612aa3565b604080515f80825260208201909252600f60f81b9b939a50919850469750309650945092509050565b335f818152600a602052604090819020839055517f9af536710e7910890c214d32ea9c595b56a484f2ad011aeaf4985886fd94c526906118139084815260200190565b60405180910390a250565b6001600160a01b0384166118455760405163d92e233d60e01b815260040160405180910390fd5b60408051606080820183528582526020808301868152851515848601818152335f818152600b86528881206001600160a01b038e1680835290875290899020975188559351600188015590516002909601805460ff1916961515969096179095558551898152928301889052948201949094527f66cfffa9ce0fc6999e01b49da84868fd12caca3338ce3f7697af5d30e846c086910160405180910390a350505050565b5f6001600160a01b038316158061190757506001600160a01b038216155b156119255760405163d92e233d60e01b815260040160405180910390fd5b60035463ffffffff1161194b57604051632ad907fb60e01b815260040160405180910390fd5b60035f8154611959906135da565b918290555060408051608081018252338082526001600160a01b0387811660208085018281528984168688018181526001606089018181525f8c8152600687528b902099518a549089166001600160a01b0319918216178b559451918a0180549289169290951691909117909355516002909701805492511515600160a01b026001600160a81b031990931697909516969096171790925584519081529081019290925292935083917f7027908fabe6ba3809fa28ac62fc9645f79bafb77b28ead891dc55e66e13b676910161112d565b345f03611a4a57604051631f2a200560e01b815260040160405180910390fd5b335f9081526009602052604081208054349290611a689084906136d3565b909155505060405134815233907fd459c06036546276c894fd5e3af184801f1efa258ed9db12c2ffdef1015481a59060200160405180910390a2565b5f838152600760209081526040808320805484526006909252909120546001600160a01b03163314611ae957604051637bd68ded60e11b815260040160405180910390fd5b6001600160a01b038316611b105760405163d92e233d60e01b815260040160405180910390fd5b6001810180546001600160a01b0385166001600160a81b03199091168117600160a01b8515159081029190911790925560408051918252602082019290925285917fe586f1b916e5ee7d5bedb2d5970b6e8a4815d41ea3768e9038e8d23faa6bb7e7910160405180910390a250505050565b5f8681526008602052604090206001600382810154600160e01b900460ff1690811115611bb157611bb16131fa565b14611bcf576040516327406db960e01b815260040160405180910390fd5b6002810154600160a01b90046001600160401b0316421115611c0457604051630fe82d2560e11b815260040160405180910390fd5b6004810154600160c01b90046001600160401b03168611611c555760048181015460405163d4d299eb60e01b8152918201889052600160c01b90046001600160401b03166024820152604401610a5f565b6004810154600160801b90046001600160401b0316861115611ca757600481810154604051630390bed760e31b8152918201889052600160801b90046001600160401b03166024820152604401610a5f565b611cb581610ac88989611d66565b60048101545f90611cd690600160c01b90046001600160401b031688613619565b6004830180546001600160401b038a16600160c01b026001600160c01b038216811790925591925089917f0b88c5bd74fc625a4f651904bf835063c6a449220be319924685261fb7709dd5918a918591611d3e916001600160801b039182169116178261362c565b6040805193845260208401929092529082015260600160405180910390a25050505050505050565b604080517f9a905dfef82257ca9543926c4cb0ffd1aeac108556a9844020e8f6c01d4cdce26020820152908101839052606081018290525f906114289060800161140d565b5f611db461280b565b5f82815260086020526040902060038101546001600160a01b03163314611dee57604051630caff0ab60e31b815260040160405180910390fd5b60068101546004820154611e1c906001600160801b03811690600160c01b90046001600160401b031661362c565b611e269190613619565b9150815f03611e4857604051630686827b60e51b815260040160405180910390fd5b81816006015f828254611e5b91906136d3565b90915550611e6b90503383612833565b604051828152339084907f38521cb171ce3ae65b7ea59ea8264d8ceb45090af51e4b0c41fd8d95c5cc6d279060200160405180910390a350611ead6001600255565b919050565b5f8681526008602052604090206003810154600160e01b900460ff166001816003811115611ee257611ee26131fa565b14158015611f0257506002816003811115611eff57611eff6131fa565b14155b15611f20576040516327406db960e01b815260040160405180910390fd5b5f6002826003811115611f3557611f356131fa565b14611f54576004830154600160c01b90046001600160401b0316611f63565b60058301546001600160401b03165b6001600160401b0316905080881015611f995760405163d4d299eb60e01b81526004810189905260248101829052604401610a5f565b6004830154600160801b90046001600160401b0316881115611feb57600483810154604051630390bed760e31b81529182018a9052600160801b90046001600160401b03166024820152604401610a5f565b61200283611ff98b8b6113cc565b8989898961225b565b61200e838a8a5f6128d4565b505050505050505050565b5f81815260086020526040812060068101546004820154612054906001600160801b03811690600160c01b90046001600160401b031661362c565b6111ed9190613619565b5f806120686114eb565b6001600160a01b038086165f818152600b6020908152604080832094891680845294825280832060010154938352600d82528083209483529381528382206001600160401b038616835290529182205492935091908183116120ca575f6120d4565b6120d48284613619565b6001600160a01b0388165f908152600a6020526040902054909150801561214a576001600160a01b0388165f908152600e602090815260408083206001600160401b03891684529091528120549081831161212f575f612139565b6121398284613619565b905083811015612147578093505b50505b509695505050505050565b5f84815260066020526040902080546001600160a01b0316331461218c57604051637bd68ded60e11b815260040160405180910390fd5b6001600160a01b03841615806121a957506001600160a01b038316155b156121c75760405163d92e233d60e01b815260040160405180910390fd5b6001810180546001600160a01b038681166001600160a01b03199092168217909255600283018054851515600160a01b81026001600160a81b03199092169488169485179190911790915560408051928352602083019390935281830152905186917fc98f60ffbbfca065d707b4faa94d4088b5ce6c6d251e396f7212183501732e5f919081900360600190a25050505050565b5f61229d85858080601f0160208091040260200160405190810160405280939291908181526020018383808284375f920191909152508a93925050612ad09050565b50909150506001600160a01b03811615806122c8575060028701546001600160a01b03828116911614155b156122e65760405163eeef315360e01b815260040160405180910390fd5b5f61232884848080601f0160208091040260200160405190810160405280939291908181526020018383808284375f920191909152508b93925050612ad09050565b50909150506001600160a01b0381161580612353575060018801546001600160a01b03828116911614155b15612371576040516373afeab760e11b815260040160405180910390fd5b5050505050505050565b82355f908152600760205260408120600181015482918291600160a01b900460ff166123b95760405162a5d09960e01b815260040160405180910390fd5b80545f818152600660205260409020600281015491955090600160a01b900460ff166123f8576040516331d897cb60e01b815260040160405180910390fd5b5f858152600f6020908152604080832060c08c0135845290915290205460ff161561243557604051623f613760e71b815260040160405180910390fd5b5f61248088888080601f0160208091040260200160405190810160405280939291908181526020018383808284375f9201919091525061247a92508d91506117579050565b90612ad0565b50909150506001600160a01b03811615806124ab575060028201546001600160a01b03828116911614155b156124c95760405163a2fb840f60e01b815260040160405180910390fd5b505f858152600f6020908152604080832060c0909b0135835299905297909720805460ff191660019081179091559081015496015492966001600160a01b03968716969390931694509192505050565b5f8080600b8161252f60408801602089016133a2565b6001600160a01b03166001600160a01b031681526020019081526020015f205f86604001602081019061256291906133a2565b6001600160a01b0316815260208101919091526040015f20600281015490915060ff166125a257604051631ea4813d60e21b815260040160405180910390fd5b600c5f6125b560408801602089016133a2565b6001600160a01b03166001600160a01b031681526020019081526020015f205f8660400160208101906125e891906133a2565b6001600160a01b0316815260208082019290925260409081015f90812087825290925290205460ff1661262e57604051638a10919360e01b815260040160405180910390fd5b80546060860135111561266457805460405163fadbb9e360e01b8152606087013560048201526024810191909152604401610a5f565b6126766060860135608087013561362c565b92506126806114eb565b91506126b161269560408701602088016133a2565b6126a560608801604089016133a2565b83600101548587612b19565b5f6009816126c56040890160208a016133a2565b6001600160a01b03166001600160a01b031681526020019081526020015f2054905083811015612712576040516308b9c6ed60e31b81526004810185905260248101829052604401610a5f565b61271c8482613619565b60095f61272f60408a0160208b016133a2565b6001600160a01b0316815260208101919091526040015f2055509194909350915050565b6001810154815460048301546005840154600285015460408051600160e01b870463ffffffff1681526001600160801b0385166020820152600160801b9094046001600160401b0390811691850191909152600160401b9092046001600160c01b03166060840152600160a01b90041660808201526001600160a01b03928316929091169084907f702565cbcf63a57940e8b061255760b5587fb9791807e04cb6a83f02ca0ad3f39060a00160405180910390a45050565b600280540361282d57604051633ee5aeb560e01b815260040160405180910390fd5b60028055565b5f826001600160a01b0316826040515f6040518083038185875af1925050503d805f811461287c576040519150601f19603f3d011682016040523d82523d5f602084013e612881565b606091505b50509050806128a3576040516312171d8360e31b815260040160405180910390fd5b505050565b5f61142b6128b4612c9e565b8360405161190160f01b8152600281019290925260228201526042902090565b6004840180546001600160c01b0316600160c01b6001600160401b038516021790556003808501805460ff60e01b1916600160e01b83021790555060048401545f90612929906001600160801b03168461362c565b60058601549091505f9061294e908390600160401b90046001600160c01b0316613619565b86546001600160a01b03165f9081526009602052604081208054929350839290919061297b9084906136d3565b909155505085546001600160a01b038082165f908152600d6020908152604080832060018c01549094168352928152828220600160a01b9094046001600160401b0316825292909252812080548392906129d6908490613619565b909155505085546001600160a01b0381165f908152600e60209081526040808320600160a01b9094046001600160401b031683529290529081208054839290612a20908490613619565b90915550506040805185815260208101849052908101829052831515606082015285907e247623c2d10b27fe60da54a7a3967173c32a46571d5114b4ff1e535f82d7eb9060800160405180910390a2505050505050565b60606114f97f00000000000000000000000000000000000000000000000000000000000000005f612dc7565b60606114f97f00000000000000000000000000000000000000000000000000000000000000006001612dc7565b5f805f8351604103612b07576020840151604085015160608601515f1a612af988828585612e70565b955095509550505050612b12565b505081515f91506002905b9250925092565b6001600160a01b038086165f908152600d6020908152604080832093881683529281528282206001600160401b038616835290529081205490818511612b5f575f612b69565b612b698286613619565b905080831115612b9657604051632ed1af8f60e21b81526004810184905260248101829052604401610a5f565b6001600160a01b0387165f908152600a6020908152604080832054600e83528184206001600160401b0389168552909252909120548115612c18575f818311612bdf575f612be9565b612be98284613619565b905080861115612c1657604051630c6af5a560e41b81526004810187905260248101829052604401610a5f565b505b612c2285856136d3565b6001600160a01b03808b165f908152600d60209081526040808320938d1683529281528282206001600160401b038b16835290522055612c6285826136d3565b6001600160a01b039099165f908152600e602090815260408083206001600160401b039099168352979052959095209790975550505050505050565b5f306001600160a01b037f000000000000000000000000000000000000000000000000000000000000000016148015612cf657507f000000000000000000000000000000000000000000000000000000000000000046145b15612d2057507f000000000000000000000000000000000000000000000000000000000000000090565b6114f9604080517f8b73c3c69bb8fe3d512ecc4cf759cc79239f7b179b0ffacaa9a75d522b39400f60208201527f0000000000000000000000000000000000000000000000000000000000000000918101919091527f000000000000000000000000000000000000000000000000000000000000000060608201524660808201523060a08201525f9060c00160405160208183030381529060405280519060200120905090565b606060ff8314612de157612dda83612f38565b905061142b565b818054612ded906136e6565b80601f0160208091040260200160405190810160405280929190818152602001828054612e19906136e6565b8015612e645780601f10612e3b57610100808354040283529160200191612e64565b820191905f5260205f20905b815481529060010190602001808311612e4757829003601f168201915b5050505050905061142b565b5f80807f7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0841115612ea957505f91506003905082612f2e565b604080515f808252602082018084528a905260ff891692820192909252606081018790526080810186905260019060a0016020604051602081039080840390855afa158015612efa573d5f803e3d5ffd5b5050604051601f1901519150506001600160a01b038116612f2557505f925060019150829050612f2e565b92505f91508190505b9450945094915050565b60605f612f4483612f75565b6040805160208082528183019092529192505f91906020820181803683375050509182525060208101929092525090565b5f60ff8216601f81111561142b57604051632cd44ac360e21b815260040160405180910390fd5b80356001600160a01b0381168114611ead575f80fd5b5f8060408385031215612fc3575f80fd5b612fcc83612f9c565b9150612fda60208401612f9c565b90509250929050565b5f8083601f840112612ff3575f80fd5b5081356001600160401b03811115613009575f80fd5b602083019150836020828501011115613020575f80fd5b9250929050565b5f805f805f806080878903121561303c575f80fd5b863595506020870135945060408701356001600160401b0380821115613060575f80fd5b61306c8a838b01612fe3565b90965094506060890135915080821115613084575f80fd5b5061309189828a01612fe3565b979a9699509497509295939492505050565b5f80604083850312156130b4575f80fd5b50508035926020909101359150565b5f60e082840312156130d3575f80fd5b50919050565b80356001600160401b0381168114611ead575f80fd5b5f805f806101208587031215613103575f80fd5b61310d86866130c3565b935060e08501356001600160401b03811115613127575f80fd5b61313387828801612fe3565b9094509250613147905061010086016130d9565b905092959194509250565b5f8060408385031215613163575f80fd5b61316c83612f9c565b9150612fda602084016130d9565b80358015158114611ead575f80fd5b5f805f6060848603121561319b575f80fd5b6131a484612f9c565b9250602084013591506131b96040850161317a565b90509250925092565b5f602082840312156131d2575f80fd5b5035919050565b5f80604083850312156131ea575f80fd5b82359150612fda60208401612f9c565b634e487b7160e01b5f52602160045260245ffd5b6004811061322a57634e487b7160e01b5f52602160045260245ffd5b9052565b81516001600160a01b031681526102208101602083015161325a60208401826001600160401b03169052565b506040830151613272604084018263ffffffff169052565b50606083015161328d60608401826001600160a01b03169052565b5060808301516132a860808401826001600160401b03169052565b5060a08301516132c060a084018263ffffffff169052565b5060c08301516132db60c08401826001600160a01b03169052565b5060e08301516132f660e08401826001600160401b03169052565b50610100838101516001600160a01b031690830152610120808401516001600160401b031690830152610140808401516133328285018261320e565b5050610160838101516001600160801b031690830152610180808401516001600160401b03908116918401919091526101a0808501518216908401526101c080850151909116908301526101e0808401516001600160c01b03169083015261020092830151929091019190915290565b5f602082840312156133b2575f80fd5b61142882612f9c565b5f805f606084860312156133cd575f80fd5b6133d684612f9c565b92506133e460208501612f9c565b9150604084013590509250925092565b5f60e08284031215613404575f80fd5b61142883836130c3565b5f81518084525f5b8181101561343257602081850181015186830182015201613416565b505f602082860101526020601f19601f83011685010191505092915050565b60ff60f81b881681525f602060e0602084015261347160e084018a61340e565b8381036040850152613483818a61340e565b606085018990526001600160a01b038816608086015260a0850187905284810360c0860152855180825260208088019350909101905f5b818110156134d6578351835292840192918401916001016134ba565b50909c9b505050505050505050505050565b5f805f606084860312156134fa575f80fd5b61350384612f9c565b925061351160208501612f9c565b91506131b9604085016130d9565b5f805f8060808587031215613532575f80fd5b61353b85612f9c565b935060208501359250604085013591506131476060860161317a565b5f805f60608486031215613569575f80fd5b8335925061357960208501612f9c565b91506131b96040850161317a565b5f805f806080858703121561359a575f80fd5b843593506135aa60208601612f9c565b92506135b860408601612f9c565b91506131476060860161317a565b634e487b7160e01b5f52601160045260245ffd5b5f600182016135eb576135eb6135c6565b5060010190565b6001600160401b03818116838216019080821115613612576136126135c6565b5092915050565b8181038181111561142b5761142b6135c6565b808202811582820484141761142b5761142b6135c6565b5f8261365d57634e487b7160e01b5f52601260045260245ffd5b500490565b5f610100820190508382528235602083015261368060208401612f9c565b60018060a01b0380821660408501528061369c60408701612f9c565b166060850152505060608301356080830152608083013560a083015260a083013560c083015260c083013560e08301529392505050565b8082018082111561142b5761142b6135c6565b600181811c908216806136fa57607f821691505b6020821081036130d357634e487b7160e01b5f52602260045260245ffdfea264697066735822122052b61057862724a30d44f574485d3be274d3f9544e0edea26f6c93a2c2a5b86064736f6c63430008180033" as const;

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

/// Kullanım (anahtar ortam değişkeninden okunur, komut satırına yazılmaz):
///   forge script script/Deploy.s.sol --rpc-url $MONAD_RPC_URL --broadcast --private-key $DEPLOYER_PRIVATE_KEY
/// İtiraz penceresi DISPUTE_WINDOW_SECONDS ile ayarlanır (varsayılan 120 sn, sınır 30 sn – 1 gün).
contract Deploy is Script {
    function run() external returns (MonadCharge hub) {
        uint64 window = uint64(vm.envOr("DISPUTE_WINDOW_SECONDS", uint256(120)));
        vm.startBroadcast();
        hub = new MonadCharge(window);
        vm.stopBroadcast();
        console.log("MonadCharge:", address(hub));
        console.log("DISPUTE_WINDOW:", window);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {MonadCharge} from "../src/MonadCharge.sol";

/// forge script script/Deploy.s.sol --rpc-url monad_testnet --broadcast --private-key $PRIVATE_KEY
contract Deploy is Script {
    function run() external {
        vm.startBroadcast();
        MonadCharge hub = new MonadCharge();
        vm.stopBroadcast();
        console.log("MonadCharge:", address(hub));
    }
}

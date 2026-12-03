// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
interface IConsumer { function rawFulfillRandomness(uint256 id, uint256 word) external; }
/// @notice Local tests only. Never deploy as real prize randomness.
contract MockRouter {
    uint256 public requestFee;
    uint256 public nextId = 1;
    mapping(uint256 => address) public consumer;
    function requestRandomness(uint32) external payable returns (uint256 id) { id = nextId++; consumer[id] = msg.sender; }
    function fulfill(uint256 id, uint256 word) external { IConsumer(consumer[id]).rawFulfillRandomness(id, word); }
}

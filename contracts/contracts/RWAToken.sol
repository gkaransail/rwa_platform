// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title RWAToken
 * @notice ERC-20 security token representing fractional ownership of a real-world asset.
 *
 * Key properties:
 *  - Only whitelisted (KYC-verified) addresses can hold or transfer tokens.
 *  - Owner (issuer) controls minting, burning, whitelist, and pause.
 *  - On-chain asset metadata: name, description, location, USD valuation.
 *  - Total token supply is capped at deployment time to represent the asset.
 */
contract RWAToken is ERC20, Ownable, Pausable {

    // ── Asset metadata ────────────────────────────────────────────────────

    string public assetName;
    string public assetDescription;
    string public assetLocation;
    uint256 public assetValueUSD;   // total asset value in USD cents (e.g. 1_000_000_00 = $1,000,000)
    uint256 public totalTokenSupply; // hard cap — tokens representing 100% of the asset

    // ── Compliance ────────────────────────────────────────────────────────

    mapping(address => bool) public whitelist;

    // ── Events ────────────────────────────────────────────────────────────

    event Whitelisted(address indexed account, bool status);
    event AssetDetailsUpdated(string name, string description, uint256 valueUSD);
    event Minted(address indexed to, uint256 amount);
    event Burned(address indexed from, uint256 amount);

    // ── Constructor ───────────────────────────────────────────────────────

    constructor(
        string memory _tokenName,
        string memory _tokenSymbol,
        string memory _assetName,
        string memory _assetDescription,
        string memory _assetLocation,
        uint256 _assetValueUSD,
        uint256 _totalTokenSupply
    ) ERC20(_tokenName, _tokenSymbol) Ownable(msg.sender) {
        assetName        = _assetName;
        assetDescription = _assetDescription;
        assetLocation    = _assetLocation;
        assetValueUSD    = _assetValueUSD;
        totalTokenSupply = _totalTokenSupply;

        // Deployer is whitelisted by default so they can receive minted tokens
        whitelist[msg.sender] = true;
        emit Whitelisted(msg.sender, true);
    }

    // ── Whitelist management ──────────────────────────────────────────────

    function setWhitelist(address account, bool status) external onlyOwner {
        whitelist[account] = status;
        emit Whitelisted(account, status);
    }

    function setWhitelistBatch(address[] calldata accounts, bool status) external onlyOwner {
        for (uint256 i = 0; i < accounts.length; i++) {
            whitelist[accounts[i]] = status;
            emit Whitelisted(accounts[i], status);
        }
    }

    // ── Token operations ──────────────────────────────────────────────────

    function mint(address to, uint256 amount) external onlyOwner {
        require(whitelist[to], "RWAToken: recipient not whitelisted");
        require(totalSupply() + amount <= totalTokenSupply, "RWAToken: cap exceeded");
        _mint(to, amount);
        emit Minted(to, amount);
    }

    function burn(address from, uint256 amount) external onlyOwner {
        _burn(from, amount);
        emit Burned(from, amount);
    }

    // ── Transfer restriction ──────────────────────────────────────────────

    // Overrides ERC-20 internal hook so every mint/transfer/burn goes through here.
    // Mints (from == 0) and burns (to == 0) skip the whitelist check.
    function _update(address from, address to, uint256 value) internal override whenNotPaused {
        if (from != address(0) && to != address(0)) {
            require(whitelist[from], "RWAToken: sender not whitelisted");
            require(whitelist[to],   "RWAToken: recipient not whitelisted");
        }
        super._update(from, to, value);
    }

    // ── Admin ─────────────────────────────────────────────────────────────

    function pause()   external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    function updateAssetDetails(
        string calldata _name,
        string calldata _description,
        uint256 _valueUSD
    ) external onlyOwner {
        assetName        = _name;
        assetDescription = _description;
        assetValueUSD    = _valueUSD;
        emit AssetDetailsUpdated(_name, _description, _valueUSD);
    }

    // ── View helpers ──────────────────────────────────────────────────────

    /// @notice Price per token in USD cents based on current asset valuation.
    function tokenValueUSD() external view returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) return 0;
        return assetValueUSD / supply;
    }

    /// @notice Ownership percentage for an address (in basis points, 100 bp = 1%).
    function ownershipBps(address account) external view returns (uint256) {
        uint256 supply = totalSupply();
        if (supply == 0) return 0;
        return (balanceOf(account) * 10_000) / supply;
    }
}

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RWAToken", function () {
  let token;
  let owner, investor1, investor2, stranger;

  const ASSET_VALUE_USD  = 3_500_000_00n; // $3.5M in cents
  const TOTAL_TOKENS     = ethers.parseUnits("1000000", 18);
  const MINT_AMOUNT      = ethers.parseUnits("100000", 18);

  beforeEach(async () => {
    [owner, investor1, investor2, stranger] = await ethers.getSigners();
    const RWAToken = await ethers.getContractFactory("RWAToken");
    token = await RWAToken.deploy(
      "Marina Bay Residences Token",
      "MBRT",
      "Marina Bay Residences — Unit 2401",
      "Luxury 3-bed apartment",
      "Marina Bay, Singapore",
      ASSET_VALUE_USD,
      TOTAL_TOKENS,
    );
  });

  // ── Deployment ────────────────────────────────────────────────────────────

  describe("Deployment", () => {
    it("sets token name and symbol", async () => {
      expect(await token.name()).to.equal("Marina Bay Residences Token");
      expect(await token.symbol()).to.equal("MBRT");
    });

    it("sets asset metadata", async () => {
      expect(await token.assetName()).to.equal("Marina Bay Residences — Unit 2401");
      expect(await token.assetValueUSD()).to.equal(ASSET_VALUE_USD);
      expect(await token.totalTokenSupply()).to.equal(TOTAL_TOKENS);
    });

    it("whitelists the owner on deploy", async () => {
      expect(await token.whitelist(owner.address)).to.be.true;
    });

    it("starts with zero circulating supply", async () => {
      expect(await token.totalSupply()).to.equal(0n);
    });
  });

  // ── Whitelist ─────────────────────────────────────────────────────────────

  describe("Whitelist", () => {
    it("owner can whitelist an address", async () => {
      await token.setWhitelist(investor1.address, true);
      expect(await token.whitelist(investor1.address)).to.be.true;
    });

    it("owner can batch-whitelist", async () => {
      await token.setWhitelistBatch([investor1.address, investor2.address], true);
      expect(await token.whitelist(investor1.address)).to.be.true;
      expect(await token.whitelist(investor2.address)).to.be.true;
    });

    it("non-owner cannot whitelist", async () => {
      await expect(token.connect(investor1).setWhitelist(investor2.address, true))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });

    it("emits Whitelisted event", async () => {
      await expect(token.setWhitelist(investor1.address, true))
        .to.emit(token, "Whitelisted")
        .withArgs(investor1.address, true);
    });
  });

  // ── Minting ───────────────────────────────────────────────────────────────

  describe("Minting", () => {
    beforeEach(async () => {
      await token.setWhitelist(investor1.address, true);
    });

    it("owner can mint to whitelisted address", async () => {
      await token.mint(investor1.address, MINT_AMOUNT);
      expect(await token.balanceOf(investor1.address)).to.equal(MINT_AMOUNT);
    });

    it("cannot mint to non-whitelisted address", async () => {
      await expect(token.mint(stranger.address, MINT_AMOUNT))
        .to.be.revertedWith("RWAToken: recipient not whitelisted");
    });

    it("cannot exceed total token cap", async () => {
      const overCap = TOTAL_TOKENS + 1n;
      await expect(token.mint(investor1.address, overCap))
        .to.be.revertedWith("RWAToken: cap exceeded");
    });

    it("non-owner cannot mint", async () => {
      await expect(token.connect(investor1).mint(investor1.address, MINT_AMOUNT))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });

    it("emits Minted event", async () => {
      await expect(token.mint(investor1.address, MINT_AMOUNT))
        .to.emit(token, "Minted")
        .withArgs(investor1.address, MINT_AMOUNT);
    });
  });

  // ── Transfer restrictions ─────────────────────────────────────────────────

  describe("Transfer restrictions", () => {
    beforeEach(async () => {
      await token.setWhitelist(investor1.address, true);
      await token.mint(investor1.address, MINT_AMOUNT);
    });

    it("whitelisted investor can transfer to another whitelisted address", async () => {
      await token.setWhitelist(investor2.address, true);
      await token.connect(investor1).transfer(investor2.address, ethers.parseUnits("1000", 18));
      expect(await token.balanceOf(investor2.address)).to.equal(ethers.parseUnits("1000", 18));
    });

    it("cannot transfer to non-whitelisted address", async () => {
      await expect(token.connect(investor1).transfer(stranger.address, ethers.parseUnits("1000", 18)))
        .to.be.revertedWith("RWAToken: recipient not whitelisted");
    });

    it("removing from whitelist blocks future transfers", async () => {
      await token.setWhitelist(investor2.address, true);
      await token.setWhitelist(investor2.address, false);
      await expect(token.connect(investor1).transfer(investor2.address, ethers.parseUnits("100", 18)))
        .to.be.revertedWith("RWAToken: recipient not whitelisted");
    });
  });

  // ── Burning ───────────────────────────────────────────────────────────────

  describe("Burning", () => {
    beforeEach(async () => {
      await token.setWhitelist(investor1.address, true);
      await token.mint(investor1.address, MINT_AMOUNT);
    });

    it("owner can burn tokens from any holder", async () => {
      await token.burn(investor1.address, MINT_AMOUNT);
      expect(await token.balanceOf(investor1.address)).to.equal(0n);
    });

    it("non-owner cannot burn", async () => {
      await expect(token.connect(investor1).burn(investor1.address, MINT_AMOUNT))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });
  });

  // ── Pause ─────────────────────────────────────────────────────────────────

  describe("Pause", () => {
    beforeEach(async () => {
      await token.setWhitelist(investor1.address, true);
      await token.setWhitelist(investor2.address, true);
      await token.mint(investor1.address, MINT_AMOUNT);
    });

    it("owner can pause and unpause", async () => {
      await token.pause();
      expect(await token.paused()).to.be.true;
      await token.unpause();
      expect(await token.paused()).to.be.false;
    });

    it("transfers are blocked when paused", async () => {
      await token.pause();
      await expect(token.connect(investor1).transfer(investor2.address, ethers.parseUnits("100", 18)))
        .to.be.revertedWithCustomError(token, "EnforcedPause");
    });

    it("transfers resume after unpause", async () => {
      await token.pause();
      await token.unpause();
      await token.connect(investor1).transfer(investor2.address, ethers.parseUnits("100", 18));
      expect(await token.balanceOf(investor2.address)).to.equal(ethers.parseUnits("100", 18));
    });
  });

  // ── View helpers ──────────────────────────────────────────────────────────

  describe("View helpers", () => {
    beforeEach(async () => {
      await token.setWhitelist(investor1.address, true);
      await token.mint(investor1.address, MINT_AMOUNT); // 100,000 of 1,000,000
    });

    it("tokenValueUSD returns per-token value", async () => {
      // $3,500,000 / 100,000 tokens = $35 per token (3500 cents)
      const val = await token.tokenValueUSD();
      expect(val).to.equal(ASSET_VALUE_USD / ethers.parseUnits("100000", 18));
    });

    it("ownershipBps returns correct basis points", async () => {
      // investor1 holds 100,000 / 100,000 = 100% = 10,000 bps
      expect(await token.ownershipBps(investor1.address)).to.equal(10_000n);
    });
  });

  // ── Asset metadata update ──────────────────────────────────────────────────

  describe("Asset metadata", () => {
    it("owner can update asset details", async () => {
      await token.updateAssetDetails("New Name", "New Description", 4_000_000_00n);
      expect(await token.assetName()).to.equal("New Name");
      expect(await token.assetValueUSD()).to.equal(4_000_000_00n);
    });

    it("emits AssetDetailsUpdated", async () => {
      await expect(token.updateAssetDetails("New Name", "Desc", 4_000_000_00n))
        .to.emit(token, "AssetDetailsUpdated");
    });

    it("non-owner cannot update asset details", async () => {
      await expect(token.connect(investor1).updateAssetDetails("Hack", "Hack", 1n))
        .to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });
  });
});

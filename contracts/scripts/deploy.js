const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  // ── Token parameters ────────────────────────────────────────────────────
  const tokenName       = "Marina Bay Residences Token";
  const tokenSymbol     = "MBRT";
  const assetName       = "Marina Bay Residences — Unit 2401";
  const assetDesc       = "Luxury 3-bedroom apartment in the Marina Bay financial district. 1,850 sq ft. Estimated rental yield 4.8% p.a.";
  const assetLocation   = "Marina Bay, Singapore";
  const assetValueUSD   = 3_500_000_00n;  // $3,500,000.00 in cents
  const totalTokens     = ethers.parseUnits("1000000", 18); // 1,000,000 tokens = 100% ownership

  const RWAToken = await ethers.getContractFactory("RWAToken");
  const token = await RWAToken.deploy(
    tokenName,
    tokenSymbol,
    assetName,
    assetDesc,
    assetLocation,
    assetValueUSD,
    totalTokens,
  );

  await token.waitForDeployment();
  const address = await token.getAddress();

  console.log("\n✅ RWAToken deployed to:", address);
  console.log("   Token name:   ", tokenName);
  console.log("   Token symbol: ", tokenSymbol);
  console.log("   Asset value:  $" + Number(assetValueUSD) / 100);
  console.log("   Total tokens: ", ethers.formatUnits(totalTokens, 18));

  // ── Export ABI + address for frontend ──────────────────────────────────
  const artifactPath = path.join(__dirname, "../artifacts/contracts/RWAToken.sol/RWAToken.json");
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const exportPath = path.join(__dirname, "../../frontend/src/abi/RWAToken.json");
    fs.mkdirSync(path.dirname(exportPath), { recursive: true });
    fs.writeFileSync(exportPath, JSON.stringify({ address, abi: artifact.abi }, null, 2));
    console.log("\n📦 ABI + address exported to frontend/src/abi/RWAToken.json");
  }

  // ── Mint initial allocation to deployer (10% = 100,000 tokens) ─────────
  const initialMint = ethers.parseUnits("100000", 18);
  const mintTx = await token.mint(deployer.address, initialMint);
  await mintTx.wait();
  console.log("\n🪙 Minted", ethers.formatUnits(initialMint, 18), "tokens to deployer");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

# RWA Tokenization Platform — Learning Guide

This project tokenizes a **real-world asset (RWA)** — a property — as an ERC-20 token on Ethereum. Investors buy tokens representing fractional ownership. Only KYC-verified (whitelisted) addresses can hold or transfer the token.

It is intentionally small so you can read every line of code in a single sitting.

---

## What you will learn

| Topic | Where |
|---|---|
| What a smart contract is and how to write one in Solidity | `contracts/contracts/RWAToken.sol` |
| How ERC-20 tokens work | same file — inherits OpenZeppelin's ERC-20 |
| How to test a contract | `contracts/test/RWAToken.test.js` |
| How to deploy a contract to a local blockchain | `contracts/scripts/deploy.js` |
| How a React frontend talks to a smart contract | `frontend/src/hooks/useRWAToken.js` |
| How to connect MetaMask to a web app | `frontend/src/hooks/useWallet.js` |

---

## The big picture — how the pieces connect

```
┌──────────────────────────────────────────────────────┐
│                   Your Browser                        │
│                                                       │
│  ┌─────────────┐       ┌──────────────────────────┐  │
│  │   React UI   │──────▶│  ethers.js (JavaScript)  │  │
│  │  (frontend/) │       │  reads/writes contract   │  │
│  └─────────────┘       └──────────┬───────────────┘  │
│                                   │ JSON-RPC calls    │
└───────────────────────────────────┼──────────────────┘
                                    │
                         ┌──────────▼───────────┐
                         │  MetaMask (wallet)    │
                         │  signs transactions   │
                         └──────────┬────────────┘
                                    │
                         ┌──────────▼───────────┐
                         │  Ethereum Node        │
                         │  (Hardhat local /     │
                         │   Sepolia testnet)    │
                         └──────────┬────────────┘
                                    │
                         ┌──────────▼───────────┐
                         │  RWAToken.sol         │
                         │  (the smart contract) │
                         │  lives on-chain,      │
                         │  holds all state      │
                         └──────────────────────┘
```

---

## Prerequisites — install these first

| Tool | Why you need it | Install |
|---|---|---|
| Node.js ≥ 18 | runs Hardhat and the frontend dev server | https://nodejs.org |
| MetaMask browser extension | your wallet — signs transactions | https://metamask.io |
| Git | version control | https://git-scm.com |

You do **not** need real ETH. Everything runs locally with fake test ETH.

---

## Quick start — get it running in 5 minutes

```bash
# 1. Install contract dependencies
cd contracts && npm install

# 2. Install frontend dependencies
cd ../frontend && npm install

# 3. Open THREE terminal tabs

# Tab 1 — start the local Ethereum blockchain
cd contracts && npx hardhat node

# Tab 2 — deploy the contract (also exports ABI to frontend)
cd contracts && npm run deploy:local

# Tab 3 — start the frontend
cd frontend && npm run dev
```

Then open **http://localhost:5174** in your browser.

**Connect MetaMask to the local node:**
1. MetaMask → Networks → Add network manually
2. RPC URL: `http://127.0.0.1:8545`  Chain ID: `31337`
3. Import account using private key:
   `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
   *(This is Hardhat's test account #0 — never use on mainnet)*

---

## Read the code in this order

Read these files one by one. Each one builds on the previous.

### Step 1 — The smart contract (start here)
**`contracts/contracts/RWAToken.sol`**

This is the heart of the whole project. A smart contract is a program that lives on the blockchain permanently. Once deployed, no one can change it (unless you built in upgrade mechanisms — we didn't).

Key things to understand as you read it:
- `pragma solidity ^0.8.20` — the version of Solidity (the language)
- `contract RWAToken is ERC20, Ownable, Pausable` — we inherit three pre-built contracts from OpenZeppelin instead of writing everything from scratch
- `mapping(address => bool) public whitelist` — a mapping is like a dictionary/object. Every Ethereum address either is or isn't on the whitelist
- `onlyOwner` — a modifier that makes a function only callable by the deployer
- `_update()` — we override this ERC-20 internal function to inject our whitelist check into *every* token movement (mint, transfer, burn)

```
Things to look up if unfamiliar:
  - What is an Ethereum address? (42-char hex string like 0xAbCd...)
  - What is a mapping in Solidity?
  - What does "inherit" mean in OOP? (same concept here)
  - What is a transaction? (any state-changing call costs gas/ETH)
```

---

### Step 2 — The tests
**`contracts/test/RWAToken.test.js`**

Tests prove the contract does exactly what you expect — and nothing else. Run them with `npm test` inside `contracts/`.

The test file is also the best place to understand *what the contract can do* because each test demonstrates one behaviour:

```js
it("cannot mint to non-whitelisted address", async () => {
  await expect(token.mint(stranger.address, MINT_AMOUNT))
    .to.be.revertedWith("RWAToken: recipient not whitelisted")
})
```

Read the test descriptions top to bottom — they read like a spec sheet.

Key things to understand:
- `beforeEach` — runs before every single test, re-deploys a fresh contract so tests don't affect each other
- `ethers.getSigners()` — gives you test wallets (owner, investor1, etc.)
- `expect(...).to.be.revertedWith(...)` — asserts the contract threw an error

---

### Step 3 — The deploy script
**`contracts/scripts/deploy.js`**

This script deploys (publishes) the contract to the blockchain. Run once per environment (local, testnet, mainnet).

Key things to understand:
- `ethers.getContractFactory("RWAToken")` — loads the compiled contract
- `RWAToken.deploy(...)` — sends a special transaction that creates the contract on-chain
- `token.waitForDeployment()` — waits for the blockchain to confirm the contract exists
- At the end, it writes the contract address + ABI to `frontend/src/abi/RWAToken.json` so the UI knows where to find the contract

```
What is an ABI?
  ABI = Application Binary Interface.
  It's a JSON description of all the functions in your contract.
  The frontend uses it to know how to call each function correctly.
  Without the ABI, the frontend wouldn't know what arguments each function takes.
```

---

### Step 4 — Hardhat config
**`contracts/hardhat.config.js`**

Short file, but important. It tells Hardhat:
- Which version of Solidity to compile with
- What networks exist (local node, Sepolia testnet)
- Where to find private keys and API keys (from `.env` — never commit this file)

---

### Step 5 — Wallet hook (how MetaMask connects)
**`frontend/src/hooks/useWallet.js`**

This is where the browser talks to MetaMask. `window.ethereum` is the object MetaMask injects into every page.

```js
await window.ethereum.request({ method: 'eth_requestAccounts' })
```
That one line is what triggers the "Connect wallet" popup in MetaMask.

After connection, `BrowserProvider` (from ethers.js) wraps `window.ethereum` so we can call it using a nice API instead of raw JSON-RPC.

Key things to understand:
- `provider` — read-only connection to the blockchain (can read data, can't sign)
- `signer` — the connected wallet, can sign and send transactions
- The `useEffect` hooks listen for MetaMask events: if the user switches accounts or chains, the app updates automatically

---

### Step 6 — Contract hook (how the UI calls the contract)
**`frontend/src/hooks/useRWAToken.js`**

This is the bridge between React and the deployed contract.

```js
const c = new Contract(contractAddress, RWAArtifact.abi, signer || provider)
```
This line creates a JavaScript object that mirrors the contract. Calling `c.mint(address, amount)` actually sends a transaction to the blockchain.

Key things to understand:
- **Reading** (view functions like `balanceOf`) — free, instant, no MetaMask popup
- **Writing** (state-changing functions like `mint`, `transfer`) — costs gas, triggers MetaMask popup to confirm
- `tx.wait()` — waits for the transaction to be mined (included in a block)
- The `withTx` helper wraps every write call: shows pending state, waits for confirmation, then refreshes the UI

---

### Step 7 — UI components (read in this order)

| File | What it renders |
|---|---|
| `frontend/src/main.jsx` | entry point, mounts the React app |
| `frontend/src/App.jsx` | root layout — wires hooks to components |
| `frontend/src/components/Header.jsx` | top bar with wallet connect button |
| `frontend/src/components/AssetCard.jsx` | asset name, value, issuance progress bar |
| `frontend/src/components/PortfolioCard.jsx` | your token balance and ownership % |
| `frontend/src/components/TransferPanel.jsx` | send tokens to another investor |
| `frontend/src/components/AdminPanel.jsx` | mint, burn, whitelist, pause (owner only) |

`App.jsx` is the best place to see how everything is composed:
```jsx
const wallet = useWallet()         // ← MetaMask connection
const rwa    = useRWAToken(...)    // ← contract data + actions

// Then passes them as props to components:
<AssetCard asset={rwa.asset} />
<AdminPanel onMint={rwa.mint} />   // only rendered if rwa.isOwner === true
```

---

### Step 8 — The ABI file
**`frontend/src/abi/RWAToken.json`**

Auto-generated by `deploy.js`. Contains two things:
1. `address` — where the contract lives on-chain
2. `abi` — the full interface description of the contract

If you redeploy the contract, this file is overwritten with the new address automatically.

---

## Key concepts glossary

| Term | Plain English |
|---|---|
| **Smart contract** | A program deployed to a blockchain. Its code and data are public and permanent. No one can take it down. |
| **ERC-20** | The standard interface that all fungible tokens follow. Defines `transfer`, `balanceOf`, `approve`, etc. Every token (USDC, LINK, etc.) implements this. |
| **Whitelist** | A list of approved addresses. In RWA tokens, this represents "passed KYC". Only whitelisted addresses can receive or send tokens. |
| **Gas** | The fee you pay to run code on Ethereum. Measured in ETH. Reading data is free; writing data costs gas. |
| **Hardhat** | A local Ethereum simulator for development. Runs entirely on your machine, gives you 20 fake accounts with 10,000 ETH each. |
| **ABI** | The "menu" of a contract — lists every function and what arguments it takes. Required to call the contract from JavaScript. |
| **ethers.js** | The JavaScript library that handles encoding/decoding contract calls, managing wallets, and talking to Ethereum nodes. |
| **Transaction** | Any state-changing action (mint, transfer, whitelist). Must be signed by a wallet and paid for with gas. Irreversible once confirmed. |
| **Provider** | A read-only connection to the blockchain. |
| **Signer** | A wallet that can sign transactions. |
| **Deployment** | The act of publishing your contract to the blockchain. Happens once. After this, the contract has a permanent address. |
| **Testnet** | A public Ethereum network that uses worthless ETH for testing. Sepolia is the main one. |
| **OpenZeppelin** | A library of audited, production-ready Solidity contracts. We use their ERC20, Ownable, and Pausable. Never write these from scratch. |

---

## Project file tree

```
rwa_platform/
│
├── contracts/                        ← Hardhat project (blockchain side)
│   ├── contracts/
│   │   └── RWAToken.sol              ← THE contract (read this first)
│   ├── scripts/
│   │   └── deploy.js                 ← deploys the contract, exports ABI
│   ├── test/
│   │   └── RWAToken.test.js          ← 26 tests covering all behaviour
│   ├── hardhat.config.js             ← network config (local + Sepolia)
│   └── package.json                  ← Hardhat + OpenZeppelin deps
│
└── frontend/                         ← React app (browser side)
    ├── src/
    │   ├── main.jsx                  ← entry point, renders <App />
    │   ├── App.jsx                   ← root: wires hooks → components
    │   ├── index.css                 ← all styles (dark theme)
    │   ├── abi/
    │   │   └── RWAToken.json         ← auto-written by deploy.js
    │   ├── hooks/
    │   │   ├── useWallet.js          ← MetaMask connect / disconnect
    │   │   └── useRWAToken.js        ← reads + writes the contract
    │   └── components/
    │       ├── Header.jsx            ← wallet button + chain badge
    │       ├── AssetCard.jsx         ← asset info + issuance bar
    │       ├── PortfolioCard.jsx     ← your balance + ownership %
    │       ├── TransferPanel.jsx     ← send tokens form
    │       └── AdminPanel.jsx        ← owner-only controls
    ├── index.html
    ├── vite.config.js                ← Vite bundler config
    └── package.json                  ← React + ethers.js deps
```

---

## Experiments to try

Once it's running, try these to cement your understanding:

1. **Mint tokens to a second address** — open AdminPanel, whitelist a new MetaMask account, then mint tokens to it. Switch accounts in MetaMask and see the balance update.

2. **Try to transfer to a non-whitelisted address** — it should fail with "recipient not whitelisted". Check the MetaMask error.

3. **Pause the contract** — click Pause in AdminPanel. Try to transfer tokens. See it fail. Unpause and try again.

4. **Read the contract on-chain** — go to http://localhost:8545 won't work, but you can query it from your browser console:
   ```js
   // Open browser console on http://localhost:5174
   // The contract is already loaded — just inspect window
   ```

5. **Change the asset value** — use "Update Asset Details" in AdminPanel to update the USD valuation. Watch the token price per unit change.

6. **Write a new test** — add a test to `RWAToken.test.js` and run `npm test`. Try: "investor cannot burn their own tokens".

---

## Deploying to Sepolia testnet (real public network, still free)

1. Get free Sepolia ETH from https://sepoliafaucet.com
2. Create a `.env` file inside `contracts/`:
   ```
   SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
   DEPLOYER_PRIVATE_KEY=0xYOUR_PRIVATE_KEY
   ETHERSCAN_API_KEY=YOUR_KEY
   ```
3. Run: `npm run deploy:sepolia`
4. Your contract is now live on a public network — anyone can interact with it

> ⚠️ Never commit `.env` to Git. It is in `.gitignore` for this reason.

---

## What to build next

| Feature | What to learn |
|---|---|
| Dividend distribution | Send ETH proportionally to all token holders |
| ERC-1400 standard | The proper security token standard used by institutions |
| NFT per asset (ERC-721) | Represent each unique property as an NFT instead of fungible tokens |
| On-chain KYC oracle | Replace manual whitelist with Chainlink oracle reading a KYC provider |
| Upgradeable contracts | Use OpenZeppelin's proxy pattern so you can fix bugs after deployment |
| Subgraph (The Graph) | Index contract events into a queryable database for the frontend |

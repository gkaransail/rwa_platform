const CHAIN_NAMES = {
  1:       'Ethereum Mainnet',
  11155111: 'Sepolia Testnet',
  31337:   'Hardhat Local',
}

export default function Header({ address, chainId, connecting, onConnect, onDisconnect, hasMetaMask }) {
  const short = address ? `${address.slice(0,6)}…${address.slice(-4)}` : null
  const chain  = chainId ? (CHAIN_NAMES[chainId] || `Chain ${chainId}`) : null

  return (
    <header className="header">
      <div className="header-brand">
        <span className="header-logo">⬡</span>
        <span className="header-title">RWA Platform</span>
        <span className="header-sub">Real-World Asset Tokenization</span>
      </div>
      <div className="header-wallet">
        {address ? (
          <div className="wallet-connected">
            {chain && <span className="chain-badge">{chain}</span>}
            <span className="wallet-address">{short}</span>
            <button className="btn-ghost btn-sm" onClick={onDisconnect}>Disconnect</button>
          </div>
        ) : (
          <button
            className="btn-primary"
            onClick={onConnect}
            disabled={connecting || !hasMetaMask}
          >
            {!hasMetaMask ? 'Install MetaMask' : connecting ? 'Connecting…' : 'Connect Wallet'}
          </button>
        )}
      </div>
    </header>
  )
}

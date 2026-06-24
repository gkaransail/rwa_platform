import { useWallet }   from './hooks/useWallet'
import { useRWAToken } from './hooks/useRWAToken'
import Header          from './components/Header'
import AssetCard       from './components/AssetCard'
import PortfolioCard   from './components/PortfolioCard'
import TransferPanel   from './components/TransferPanel'
import AdminPanel      from './components/AdminPanel'

export default function App() {
  const wallet = useWallet()
  const rwa    = useRWAToken(wallet.provider, wallet.signer, wallet.address)

  const noContract = !rwa.contractAddress

  return (
    <div className="app">
      <Header
        address={wallet.address}
        chainId={wallet.chainId}
        connecting={wallet.connecting}
        onConnect={wallet.connect}
        onDisconnect={wallet.disconnect}
        hasMetaMask={wallet.hasMetaMask}
      />

      <main className="main">
        {wallet.error && <div className="notice bear">{wallet.error}</div>}
        {rwa.error    && <div className="notice bear">{rwa.error}</div>}

        {noContract && (
          <div className="notice info">
            ⚠ No contract address configured. Deploy the contract and run{' '}
            <code>npm run deploy:local</code> — the address will be auto-written to{' '}
            <code>frontend/src/abi/RWAToken.json</code>.
          </div>
        )}

        {rwa.loading && (
          <div className="loading-row">
            <div className="spinner" /> Loading asset data…
          </div>
        )}

        <div className="layout">
          {/* Left column */}
          <div className="col-main">
            <AssetCard asset={rwa.asset} isPaused={rwa.isPaused} />

            {wallet.address && rwa.asset && (
              <PortfolioCard
                balance={rwa.balance}
                asset={rwa.asset}
                ownershipBps={rwa.ownershipBps}
              />
            )}

            {wallet.address && rwa.asset && !rwa.isOwner && (
              <TransferPanel
                balance={rwa.balance}
                asset={rwa.asset}
                onTransfer={rwa.transfer}
                txPending={rwa.txPending}
              />
            )}
          </div>

          {/* Right column — admin only */}
          {rwa.isOwner && (
            <div className="col-side">
              <AdminPanel
                asset={rwa.asset}
                isPaused={rwa.isPaused}
                onMint={rwa.mint}
                onBurn={rwa.burn}
                onSetWhitelist={rwa.setWhitelist}
                onPause={rwa.pause}
                onUnpause={rwa.unpause}
                onUpdateAsset={rwa.updateAssetDetails}
                txPending={rwa.txPending}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

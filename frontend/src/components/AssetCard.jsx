const fmt$ = (v) => v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function AssetCard({ asset, isPaused }) {
  if (!asset) return (
    <div className="card asset-card empty">
      <div className="empty-hint">Connect wallet and set a contract address to view asset details.</div>
    </div>
  )

  const pctIssued = asset.totalTokenSupply > 0
    ? ((parseFloat(asset.totalSupply) / parseFloat(asset.totalTokenSupply)) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="card asset-card">
      <div className="asset-header">
        <div>
          <div className="asset-name">{asset.assetName}</div>
          <div className="asset-location">📍 {asset.assetLoc}</div>
        </div>
        <div className="asset-token-badge">
          <span className="token-symbol">{asset.symbol}</span>
          {isPaused && <span className="badge-paused">PAUSED</span>}
        </div>
      </div>

      <p className="asset-desc">{asset.assetDesc}</p>

      <div className="asset-stats">
        <div className="stat">
          <div className="stat-label">Total Asset Value</div>
          <div className="stat-value value-xl">{fmt$(asset.assetValueUSD)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Token Price</div>
          <div className="stat-value">{fmt$(asset.tokenValueUSD)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Tokens Issued</div>
          <div className="stat-value">{Number(asset.totalSupply).toLocaleString()}</div>
          <div className="stat-sub">of {Number(asset.totalTokenSupply).toLocaleString()} ({pctIssued}%)</div>
        </div>
        <div className="stat">
          <div className="stat-label">Token Name</div>
          <div className="stat-value">{asset.name}</div>
        </div>
      </div>

      {/* Issuance progress bar */}
      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>
          <span>Issuance progress</span>
          <span>{pctIssued}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${Math.min(pctIssued, 100)}%` }} />
        </div>
      </div>

      <div className="asset-contract">
        Contract: <code>{asset.contractAddress}</code>
      </div>
    </div>
  )
}

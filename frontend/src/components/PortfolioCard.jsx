const fmt$ = (v) => v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function PortfolioCard({ balance, asset, ownershipBps }) {
  if (!balance || !asset) return null

  const tokenBal    = parseFloat(balance.formatted)
  const valueUSD    = tokenBal * (asset.tokenValueUSD || 0)
  const ownershipPct = ownershipBps ? (Number(ownershipBps) / 100).toFixed(2) : '0.00'

  return (
    <div className="card portfolio-card">
      <div className="section-title">Your Holdings</div>

      <div className="portfolio-stats">
        <div className="stat">
          <div className="stat-label">Token Balance</div>
          <div className="stat-value value-xl">{tokenBal.toLocaleString()}</div>
          <div className="stat-sub">{asset.symbol}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Portfolio Value</div>
          <div className="stat-value value-xl bull">{fmt$(valueUSD)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Ownership</div>
          <div className="stat-value">{ownershipPct}%</div>
          <div className="stat-sub">{Number(ownershipBps)} basis points</div>
        </div>
        <div className="stat">
          <div className="stat-label">KYC Status</div>
          <div className={`stat-value ${balance.onWhitelist ? 'bull' : 'bear'}`}>
            {balance.onWhitelist ? '✓ Whitelisted' : '✗ Not whitelisted'}
          </div>
        </div>
      </div>
    </div>
  )
}

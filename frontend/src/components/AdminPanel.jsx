import { useState } from 'react'
import { isAddress } from 'ethers'

function Section({ title, children }) {
  const [open, setOpen] = useState(true)
  return (
    <div className="admin-section">
      <button className="admin-section-toggle" onClick={() => setOpen(o => !o)}>
        <span>{title}</span><span>{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="admin-section-body">{children}</div>}
    </div>
  )
}

export default function AdminPanel({ asset, isPaused, onMint, onBurn, onSetWhitelist, onPause, onUnpause, onUpdateAsset, txPending }) {
  // Mint state
  const [mintTo, setMintTo]       = useState('')
  const [mintAmt, setMintAmt]     = useState('')
  const [mintDone, setMintDone]   = useState(false)

  // Burn state
  const [burnFrom, setBurnFrom]   = useState('')
  const [burnAmt, setBurnAmt]     = useState('')
  const [burnDone, setBurnDone]   = useState(false)

  // Whitelist state
  const [wlAddr, setWlAddr]       = useState('')
  const [wlStatus, setWlStatus]   = useState(true)
  const [wlDone, setWlDone]       = useState(false)

  // Asset update state
  const [newName, setNewName]     = useState(asset?.assetName || '')
  const [newDesc, setNewDesc]     = useState(asset?.assetDesc || '')
  const [newVal, setNewVal]       = useState(asset?.assetValueUSD?.toString() || '')
  const [assetDone, setAssetDone] = useState(false)

  async function handleMint(e) {
    e.preventDefault()
    const ok = await onMint(mintTo, mintAmt)
    if (ok) { setMintDone(true); setMintTo(''); setMintAmt('') }
  }

  async function handleBurn(e) {
    e.preventDefault()
    const ok = await onBurn(burnFrom, burnAmt)
    if (ok) { setBurnDone(true); setBurnFrom(''); setBurnAmt('') }
  }

  async function handleWhitelist(e) {
    e.preventDefault()
    const ok = await onSetWhitelist(wlAddr, wlStatus)
    if (ok) { setWlDone(true); setWlAddr('') }
  }

  async function handleUpdateAsset(e) {
    e.preventDefault()
    const ok = await onUpdateAsset(newName, newDesc, parseFloat(newVal))
    if (ok) setAssetDone(true)
  }

  return (
    <div className="card admin-panel">
      <div className="section-title">🔐 Admin Panel <span className="badge-owner">Owner</span></div>

      {/* Pause / Unpause */}
      <div className="admin-pause-row">
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Contract Status</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            {isPaused ? '⏸ Transfers are currently PAUSED' : '▶ Transfers are active'}
          </div>
        </div>
        {isPaused
          ? <button className="btn-primary" onClick={onUnpause} disabled={txPending}>Unpause</button>
          : <button className="btn-secondary" onClick={onPause}   disabled={txPending}>Pause All Transfers</button>
        }
      </div>

      {/* Mint */}
      <Section title="Mint Tokens">
        {mintDone && <div className="notice bull">✓ Tokens minted successfully!</div>}
        <form onSubmit={handleMint} className="form-stack">
          <div className="form-group">
            <label>Recipient (must be whitelisted)</label>
            <input value={mintTo} onChange={e => { setMintTo(e.target.value); setMintDone(false) }} placeholder="0x…" />
          </div>
          <div className="form-group">
            <label>Amount ({asset?.symbol})</label>
            <input type="number" min="0" step="any" value={mintAmt}
              onChange={e => { setMintAmt(e.target.value); setMintDone(false) }} placeholder="0.00" />
          </div>
          <button type="submit" className="btn-primary"
            disabled={txPending || !isAddress(mintTo) || !parseFloat(mintAmt)}>
            {txPending ? 'Minting…' : 'Mint Tokens'}
          </button>
        </form>
      </Section>

      {/* Burn */}
      <Section title="Burn Tokens">
        {burnDone && <div className="notice bear">✓ Tokens burned.</div>}
        <form onSubmit={handleBurn} className="form-stack">
          <div className="form-group">
            <label>Burn from address</label>
            <input value={burnFrom} onChange={e => { setBurnFrom(e.target.value); setBurnDone(false) }} placeholder="0x…" />
          </div>
          <div className="form-group">
            <label>Amount ({asset?.symbol})</label>
            <input type="number" min="0" step="any" value={burnAmt}
              onChange={e => { setBurnAmt(e.target.value); setBurnDone(false) }} placeholder="0.00" />
          </div>
          <button type="submit" className="btn-secondary btn-danger"
            disabled={txPending || !isAddress(burnFrom) || !parseFloat(burnAmt)}>
            {txPending ? 'Burning…' : 'Burn Tokens'}
          </button>
        </form>
      </Section>

      {/* Whitelist */}
      <Section title="Manage Whitelist (KYC)">
        {wlDone && <div className="notice bull">✓ Whitelist updated!</div>}
        <form onSubmit={handleWhitelist} className="form-stack">
          <div className="form-group">
            <label>Investor Address</label>
            <input value={wlAddr} onChange={e => { setWlAddr(e.target.value); setWlDone(false) }} placeholder="0x…" />
          </div>
          <div className="form-group">
            <label>Action</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <label className="radio-label">
                <input type="radio" checked={wlStatus} onChange={() => setWlStatus(true)} />
                <span className="bull">✓ Approve (whitelist)</span>
              </label>
              <label className="radio-label">
                <input type="radio" checked={!wlStatus} onChange={() => setWlStatus(false)} />
                <span className="bear">✗ Revoke</span>
              </label>
            </div>
          </div>
          <button type="submit" className={wlStatus ? 'btn-primary' : 'btn-secondary btn-danger'}
            disabled={txPending || !isAddress(wlAddr)}>
            {txPending ? 'Updating…' : wlStatus ? 'Approve Investor' : 'Revoke Access'}
          </button>
        </form>
      </Section>

      {/* Update asset */}
      <Section title="Update Asset Details">
        {assetDone && <div className="notice bull">✓ Asset details updated!</div>}
        <form onSubmit={handleUpdateAsset} className="form-stack">
          <div className="form-group">
            <label>Asset Name</label>
            <input value={newName} onChange={e => { setNewName(e.target.value); setAssetDone(false) }} />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={newDesc} rows={3} onChange={e => { setNewDesc(e.target.value); setAssetDone(false) }} />
          </div>
          <div className="form-group">
            <label>Asset Value (USD)</label>
            <input type="number" min="0" step="0.01" value={newVal}
              onChange={e => { setNewVal(e.target.value); setAssetDone(false) }} placeholder="3500000" />
          </div>
          <button type="submit" className="btn-primary"
            disabled={txPending || !newName || !parseFloat(newVal)}>
            {txPending ? 'Updating…' : 'Update Details'}
          </button>
        </form>
      </Section>
    </div>
  )
}

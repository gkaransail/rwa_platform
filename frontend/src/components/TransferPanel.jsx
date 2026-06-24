import { useState } from 'react'
import { isAddress } from 'ethers'

export default function TransferPanel({ balance, asset, onTransfer, txPending }) {
  const [to, setTo]         = useState('')
  const [amount, setAmount] = useState('')
  const [done, setDone]     = useState(false)

  const maxBal = parseFloat(balance?.formatted || '0')
  const valid  = isAddress(to) && parseFloat(amount) > 0 && parseFloat(amount) <= maxBal

  async function handleSubmit(e) {
    e.preventDefault()
    const ok = await onTransfer(to, amount)
    if (ok) { setDone(true); setTo(''); setAmount('') }
  }

  if (!balance?.onWhitelist) return (
    <div className="card">
      <div className="section-title">Transfer Tokens</div>
      <div className="notice bear">Your address is not whitelisted. Contact the issuer to complete KYC.</div>
    </div>
  )

  return (
    <div className="card">
      <div className="section-title">Transfer Tokens</div>
      {done && <div className="notice bull">✓ Transfer successful!</div>}

      <form onSubmit={handleSubmit} className="form-stack">
        <div className="form-group">
          <label>Recipient Address</label>
          <input
            value={to}
            onChange={e => { setTo(e.target.value); setDone(false) }}
            placeholder="0x…"
            className={to && !isAddress(to) ? 'input-error' : ''}
          />
          {to && !isAddress(to) && <span className="field-error">Invalid address</span>}
        </div>

        <div className="form-group">
          <label>Amount ({asset?.symbol})</label>
          <div style={{ position: 'relative' }}>
            <input
              type="number"
              value={amount}
              min="0"
              step="any"
              onChange={e => { setAmount(e.target.value); setDone(false) }}
              placeholder="0.00"
            />
            <button
              type="button"
              className="input-max-btn"
              onClick={() => setAmount(balance.formatted)}
            >MAX</button>
          </div>
          <span className="field-hint">Balance: {Number(balance.formatted).toLocaleString()} {asset?.symbol}</span>
        </div>

        <button type="submit" className="btn-primary" disabled={!valid || txPending}>
          {txPending ? 'Sending…' : 'Send Tokens'}
        </button>
      </form>
    </div>
  )
}

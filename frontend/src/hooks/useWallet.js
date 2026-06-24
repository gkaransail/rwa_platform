import { useState, useEffect, useCallback } from 'react'
import { BrowserProvider } from 'ethers'

export function useWallet() {
  const [provider, setProvider]   = useState(null)
  const [signer, setSigner]       = useState(null)
  const [address, setAddress]     = useState(null)
  const [chainId, setChainId]     = useState(null)
  const [connecting, setConnecting] = useState(false)
  const [error, setError]         = useState(null)

  const hasMetaMask = typeof window !== 'undefined' && Boolean(window.ethereum)

  const connect = useCallback(async () => {
    if (!hasMetaMask) {
      setError('MetaMask not found. Install it from metamask.io')
      return
    }
    setConnecting(true); setError(null)
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' })
      const p = new BrowserProvider(window.ethereum)
      const s = await p.getSigner()
      const a = await s.getAddress()
      const n = await p.getNetwork()
      setProvider(p); setSigner(s); setAddress(a); setChainId(Number(n.chainId))
    } catch (e) {
      setError(e.message)
    } finally {
      setConnecting(false)
    }
  }, [hasMetaMask])

  const disconnect = useCallback(() => {
    setProvider(null); setSigner(null); setAddress(null); setChainId(null)
  }, [])

  // Auto-reconnect if already authorized
  useEffect(() => {
    if (!hasMetaMask) return
    window.ethereum.request({ method: 'eth_accounts' }).then(accounts => {
      if (accounts.length > 0) connect()
    })
  }, [connect, hasMetaMask])

  // Listen for account/chain changes
  useEffect(() => {
    if (!hasMetaMask) return
    const onAccountsChanged = (accounts) => {
      if (accounts.length === 0) disconnect()
      else connect()
    }
    const onChainChanged = () => connect()

    window.ethereum.on('accountsChanged', onAccountsChanged)
    window.ethereum.on('chainChanged', onChainChanged)
    return () => {
      window.ethereum.removeListener('accountsChanged', onAccountsChanged)
      window.ethereum.removeListener('chainChanged', onChainChanged)
    }
  }, [connect, disconnect, hasMetaMask])

  return { provider, signer, address, chainId, connecting, error, connect, disconnect, hasMetaMask }
}

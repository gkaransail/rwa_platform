import { useState, useEffect, useCallback } from 'react'
import { Contract, formatUnits, parseUnits, isAddress } from 'ethers'
import RWAArtifact from '../abi/RWAToken.json'

export function useRWAToken(provider, signer, address) {
  const [contract, setContract]   = useState(null)
  const [asset, setAsset]         = useState(null)
  const [balance, setBalance]     = useState(null)
  const [isOwner, setIsOwner]     = useState(false)
  const [isPaused, setIsPaused]   = useState(false)
  const [ownershipBps, setOwnershipBps] = useState(0n)
  const [loading, setLoading]     = useState(false)
  const [txPending, setTxPending] = useState(false)
  const [error, setError]         = useState(null)

  const contractAddress = RWAArtifact.address

  // Build contract instance
  useEffect(() => {
    if (!contractAddress || !provider) { setContract(null); return }
    try {
      const c = new Contract(contractAddress, RWAArtifact.abi, signer || provider)
      setContract(c)
    } catch (e) {
      setError('Failed to connect to contract: ' + e.message)
    }
  }, [contractAddress, provider, signer])

  const refresh = useCallback(async () => {
    if (!contract) return
    setLoading(true); setError(null)
    try {
      const [
        name, symbol, assetName, assetDesc, assetLoc,
        assetValueUSD, totalTokenSupply, totalSupply,
        tokenValueUSD, ownerAddr, paused,
      ] = await Promise.all([
        contract.name(),
        contract.symbol(),
        contract.assetName(),
        contract.assetDescription(),
        contract.assetLocation(),
        contract.assetValueUSD(),
        contract.totalTokenSupply(),
        contract.totalSupply(),
        contract.tokenValueUSD(),
        contract.owner(),
        contract.paused(),
      ])

      setAsset({
        name, symbol, assetName, assetDesc, assetLoc,
        assetValueUSD: Number(assetValueUSD) / 100,         // to dollars
        tokenValueUSD: Number(tokenValueUSD) / 100,
        totalTokenSupply: formatUnits(totalTokenSupply, 18),
        totalSupply: formatUnits(totalSupply, 18),
        ownerAddr,
        contractAddress,
      })
      setIsPaused(paused)

      if (address) {
        const [bal, bps, onWhitelist] = await Promise.all([
          contract.balanceOf(address),
          contract.ownershipBps(address),
          contract.whitelist(address),
        ])
        setBalance({ raw: bal, formatted: formatUnits(bal, 18), onWhitelist })
        setOwnershipBps(bps)
        setIsOwner(ownerAddr.toLowerCase() === address.toLowerCase())
      }
    } catch (e) {
      setError('Failed to load contract data: ' + e.message)
    } finally {
      setLoading(false)
    }
  }, [contract, address, contractAddress])

  useEffect(() => { refresh() }, [refresh])

  // ── Write functions ──────────────────────────────────────────────────────

  const withTx = async (fn) => {
    setTxPending(true); setError(null)
    try {
      const tx = await fn()
      await tx.wait()
      await refresh()
      return true
    } catch (e) {
      setError(e.reason || e.message)
      return false
    } finally {
      setTxPending(false)
    }
  }

  const mint = (to, amount) =>
    withTx(() => contract.mint(to, parseUnits(amount, 18)))

  const burn = (from, amount) =>
    withTx(() => contract.burn(from, parseUnits(amount, 18)))

  const setWhitelist = (account, status) =>
    withTx(() => contract.setWhitelist(account, status))

  const transfer = (to, amount) =>
    withTx(() => contract.connect(signer).transfer(to, parseUnits(amount, 18)))

  const pause   = () => withTx(() => contract.pause())
  const unpause = () => withTx(() => contract.unpause())

  const updateAssetDetails = (name, desc, valueUSD) =>
    withTx(() => contract.updateAssetDetails(name, desc, BigInt(Math.round(valueUSD * 100))))

  return {
    contract, asset, balance, isOwner, isPaused, ownershipBps,
    loading, txPending, error, refresh,
    mint, burn, setWhitelist, transfer, pause, unpause, updateAssetDetails,
    contractAddress,
  }
}

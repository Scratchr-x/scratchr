'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CaretDown, Check, Clock, Copy, SignOut, Wallet, X } from '@phosphor-icons/react';
import { formatUnits, type Address } from 'viem';
import { chain, demo, ensureChain, publicClient, wallet } from '@/lib/chain';
import { networks } from '@/lib/networks';
import { solanaBalance } from '@/lib/solana';
import type { NetworkId } from '@/lib/model';
import NetworkMark from './NetworkMark';

type WalletDetails = { key: string; balance?: bigint; chainId?: number; balanceError?: string; networkError?: string };
export default function WalletControls({ network, available, account, solAccount, busy, onConnect, onDisconnect, onSelectNetwork, onNotice }: {
 network: NetworkId; available: NetworkId[]; account?: Address; solAccount?: string; busy: boolean;
 onConnect: () => void; onDisconnect: () => void; onSelectNetwork: (network: NetworkId) => void; onNotice: (message: string) => void;
}) {
 const [panel, setPanel] = useState<'account' | 'network' | null>(null);
 const [details, setDetails] = useState<WalletDetails>();
 const [switching, setSwitching] = useState(false); const [error, setError] = useState('');
 const dialog = useRef<HTMLDialogElement>(null);
 const solana = network === 'solana';
 // Each network keeps its own wallet connection; the header shows the one for the selected deck's network.
 const active = solana ? solAccount : account;
 const key = `${network}:${active || ''}`;
 const info = details?.key === key ? details : undefined;
 const { name: networkName, symbol, decimals } = networks[network];
 const shortAddress = active ? `${active.slice(0, solana ? 4 : 6)}…${active.slice(-4)}` : '';
 const close = () => { setPanel(null); setError(''); };
 useEffect(() => {
  if (panel && (panel === 'network' || active)) dialog.current?.showModal();
  else dialog.current?.close();
 }, [panel, active]);
 useEffect(() => {
  if (!panel || !active) return;
  let cancelled = false;
  const provider = solana ? undefined : window.ethereum;
  const load = async () => {
   setDetails({ key });
   const [balance, walletChain] = await Promise.allSettled([
    solana ? solanaBalance(active) : publicClient.getBalance({ address: active as Address }),
    solana ? Promise.resolve(undefined) : Promise.resolve().then(() => wallet().getChainId())
   ]);
   if (cancelled) return;
   setDetails({ key,
    balance: balance.status === 'fulfilled' ? balance.value : undefined,
    chainId: walletChain.status === 'fulfilled' ? walletChain.value : undefined,
    balanceError: balance.status === 'rejected' ? 'Balance unavailable. Please try again later.' : undefined,
    networkError: walletChain.status === 'rejected' ? 'Wallet network unavailable.' : undefined
   });
  };
  void load(); provider?.on?.('chainChanged', load);
  return () => { cancelled = true; provider?.removeListener?.('chainChanged', load); };
 }, [panel, active, key, solana]);
 const copyAddress = async () => {
  if (!active) return;
  try { await navigator.clipboard.writeText(active); onNotice('Wallet address copied.'); }
  catch { setError('Could not copy the address. Please copy it from your wallet.'); }
 };
 const switchNetwork = async () => {
  setSwitching(true); setError('');
  try { await ensureChain(); setDetails(previous => previous?.key === key ? { ...previous, chainId: chain.id } : previous); onNotice(`Wallet switched to ${networkName}.`); }
  catch (e) { setError(e instanceof Error ? e.message : 'Could not switch the wallet network.'); }
  finally { setSwitching(false); }
 };
 const wrongChain = !solana && info?.chainId !== undefined && info.chainId !== chain.id;
 return <div className="wallet-controls">
  <button className="wallet-network-button" aria-label={`Network: ${networkName}`} title={networkName} aria-haspopup="dialog" onClick={() => { setError(''); setPanel('network'); }}>
   <NetworkMark network={network} /><span>{networkName}</span><CaretDown weight="bold" />
  </button>
  <button className={`wallet-button ${active ? 'connected-wallet' : ''}`} disabled={busy} aria-haspopup={active ? 'dialog' : undefined} onClick={active ? () => { setError(''); setPanel('account'); } : onConnect}>
   <Wallet /><span>{active ? shortAddress : 'Connect wallet'}</span>{active && <CaretDown weight="bold" />}
  </button>
  <dialog ref={dialog} className="wallet-dialog" aria-label={panel === 'network' ? 'Choose a network' : 'Your wallet'} onCancel={close} onClick={event => { if (event.target === dialog.current) close(); }}>
   <div className="wallet-dialog-top">{panel === 'network' ? <h2 className="wallet-dialog-title">{available.length > 1 ? 'Choose a network' : 'Network'}</h2> : <button className="wallet-dialog-network" aria-label={`Network: ${networkName}. Change network`} onClick={() => { setError(''); setPanel('network'); }}><NetworkMark network={network} /><span>{networkName}</span><CaretDown /></button>}<button className="icon-button" aria-label="Close wallet dialog" onClick={close}><X size={23} /></button></div>
   {panel === 'account' && active ? <>
    <div className="wallet-avatar" aria-hidden="true"><Wallet weight="duotone" /></div>
    <div className="wallet-address"><h2>{shortAddress}</h2><button className="icon-button" aria-label="Copy wallet address" onClick={copyAddress}><Copy /></button></div>
    <div className="wallet-balance" aria-live="polite"><strong>{info?.balance === undefined ? info?.balanceError ? 'Unavailable' : 'Loading…' : formatUnits(info.balance, decimals)}<small>{info?.balance !== undefined && ` ${symbol}`}</small></strong><span>{networkName} balance</span></div>
    {info?.balanceError && <p className="wallet-inline-message">{info.balanceError}</p>}
    {info?.networkError && <p className="wallet-inline-message">{info.networkError}</p>}
    {wrongChain && <div className="wallet-network-warning"><p>Your wallet is on a different network. The balance above is for {networkName}.</p><button className="secondary" disabled={switching || busy} onClick={switchNetwork}>{switching ? 'Switching…' : `Switch to ${networkName}`}</button></div>}
    {solana && <p className="wallet-demo-note">Read from Solana Devnet. Devnet SOL has no monetary value. Set your wallet to Devnet to see the same balance there.</p>}
    {demo && <p className="wallet-demo-note">Demo cards and rewards are simulated. This is your actual network balance.</p>}
    <div className="wallet-menu"><button className="wallet-menu-row" disabled><span className="wallet-menu-icon"><Clock /></span><span>Activity</span><small>Soon</small></button><button className="wallet-menu-row" disabled={busy || switching} onClick={() => { close(); onDisconnect(); }}><span className="wallet-menu-icon"><SignOut /></span><span>Disconnect</span><ArrowUpRight /></button></div>
   </> : <div className="wallet-network-panel"><p>{available.length > 1 ? 'Each deck lives on one network. Its card purchases and rewards belong to that network, and each network uses its own wallet.' : `This deployment uses ${networkName}. All card purchases and rewards belong to this network.`}</p>
    {available.map(id => <button key={id} className="wallet-network-choice" aria-pressed={id === network} disabled={busy} onClick={() => { if (id !== network) { setError(''); onSelectNetwork(id); } }}><NetworkMark network={id} /><div><strong>{networks[id].name}</strong><span>{networks[id].detail}</span></div>{id === network && <Check weight="bold" />}</button>)}
    {demo && <p className="wallet-demo-note">Demo mode is active. Cards and rewards stay in this browser.</p>}{!solana && account && wrongChain && <button className="primary" disabled={switching || busy} onClick={switchNetwork}>{switching ? 'Switching…' : 'Switch wallet network'}</button>}{account && !solana && info?.networkError && <p className="wallet-inline-message">{info.networkError}</p>}</div>}
   {error && <p className="error" role="alert">{error}</p>}
  </dialog>
 </div>;
}

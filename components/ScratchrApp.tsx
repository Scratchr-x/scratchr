'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, ArrowRight, Wallet, X, Check, Sparkle, Sun, Moon, ShieldCheck, Cards, WarningCircle, ArrowClockwise } from '@phosphor-icons/react';
import { BaseError, isAddress, parseEther, type Address } from 'viem';
import { chain, demo, readSnapshot, transact, wallet } from '@/lib/chain';
import { currency, deckInk, winOdds, maxPrize, demoSeries, refreshDemoSeries, withBuiltInDemoDecks, seriesNetwork, initialAdmin, money, type NetworkId, type Series, type Ticket } from '@/lib/model';
import { networks } from '@/lib/networks';
import { connectSolana, findSolanaWallet } from '@/lib/solana';
import { CardFace, ScratchCard } from './ScratchCard';
import DeckSelect from './DeckSelect';
import OddsDetails from './OddsDetails';
import WalletControls from './WalletControls';
import BrandLogo from './BrandLogo';
import CardFan from './CardFan';
import NftMediaLink from './NftMediaLink';
import DeckRow from './DeckRow';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
const AdminStudio = dynamic(() => import('./AdminStudio'), { loading: () => <div className="shop-skeleton" aria-label="Loading admin studio"><div /><div /></div> });
const zeroAddress = '0x0000000000000000000000000000000000000000';
const readableError = (e: unknown) => e instanceof BaseError ? e.shortMessage : e instanceof Error ? e.message : 'Something went wrong. Please try again.';
function randomBelow(max: number) { const values = new Uint32Array(1); const limit = Math.floor(4294967296 / max) * max; do { crypto.getRandomValues(values); } while (values[0] >= limit); return values[0] % max; }

export default function ScratchrApp() {
 const logoPage = usePathname() === '/logo';
 const [series, setSeries] = useState<Series[]>(demo ? structuredClone(demoSeries) : []);
 const [tickets, setTickets] = useState<Ticket[]>([]); const [account, setAccount] = useState<Address>(); const [solAccount, setSolAccount] = useState<string>();
 const [owner, setOwner] = useState(initialAdmin); const [pendingOwner, setPendingOwner] = useState(zeroAddress);
 const [inviteOnly, setInviteOnly] = useState(false); const [allowed, setAllowed] = useState(false);
 const [oracleFee, setOracleFee] = useState(0n); const [selected, setSelected] = useState(1);
 const [view, setView] = useState<'shop' | 'cards' | 'studio' | 'manage'>('shop'); const [filter, setFilter] = useState('All cards');
 const [busy, setBusy] = useState(''); const [error, setError] = useState(''); const [loading, setLoading] = useState(!demo);
 const [toast, setToast] = useState(''); const [hash, setHash] = useState(''); const [help, setHelp] = useState(false); const [archive, setArchive] = useState(false);
 const [active, setActive] = useState<number>(); const [complete, setComplete] = useState(false); const [transferTo, setTransferTo] = useState('');
 const [showOdds, setShowOdds] = useState(false);
 const [demoQuantity, setDemoQuantity] = useState(1);
 const [theme, setTheme] = useState<'light' | 'dark'>('dark');
 const reduce = useReducedMotion(); const dialog = useRef<HTMLDialogElement>(null);
 const mediaLinkOpened = useRef(false);
 const accountRef = useRef<Address | undefined>(undefined); const refreshing = useRef(false); const revision = useRef(0); const actionLock = useRef(false);
 // Temporarily hide the third demo deck from discovery without removing its cards or admin access.
 const visibleSeries = series.filter(s => !demo || s.id !== 3);
 const showDemoStudioLink = false;
 const current = visibleSeries.find(s => s.id === selected && !s.cancelled) || visibleSeries.find(s => !s.cancelled);
 const odds = current ? winOdds(current) : undefined;
 // The active network follows the selected deck. Solana decks exist only as simulated demo decks.
 const network: NetworkId = current ? seriesNetwork(current) : 'robinhood'; const unit = networks[network].symbol;
 const availableNetworks = (['robinhood', 'solana'] as const).filter(id => id === 'robinhood' || visibleSeries.some(s => !s.cancelled && seriesNetwork(s) === id));
 const walletAccount = network === 'solana' ? solAccount : account; const anyAccount = account || solAccount;
 // Demo cards live in this browser, not in a wallet, so they stay reachable without one.
 const canSeeCards = !!anyAccount || (demo && tickets.length > 0);
 const demoLimit = Math.max(0, Math.min(10, current ? current.supply - current.sold : 0));
 const quantity = Math.min(demoQuantity, Math.max(1, demoLimit));
 const activeTicket = tickets.find(t => t.id === active); const activeSeries = series.find(s => s.id === activeTicket?.seriesId);
 const isOwner = account?.toLowerCase() === owner.toLowerCase(); const canAccept = !!account && account.toLowerCase() === pendingOwner.toLowerCase();
 useEffect(() => {
  if (!account || demo || mediaLinkOpened.current) return;
  const query = new URLSearchParams(window.location.search);
  const requested = query.get('card');
  if (!requested || !/^[1-9]\d{0,15}$/.test(requested) || query.get('chainId') !== String(chain.id) || query.get('contract')?.toLowerCase() !== (process.env.NEXT_PUBLIC_SCRATCHR_ADDRESS || '').toLowerCase()) return;
  const ticket = tickets.find(t => String(t.id) === requested);
  if (!ticket) return;
  mediaLinkOpened.current = true; setView('cards'); setFilter('All cards'); setActive(ticket.id); setComplete(ticket.revealed);
 }, [account, tickets]);
 const refresh = useCallback(async () => {
  if (demo || refreshing.current) return;
  refreshing.current = true; const version = revision.current;
  try {
   const snapshot = await readSnapshot(accountRef.current);
   if (version === revision.current) { setSeries(snapshot.series); setTickets(snapshot.tickets); setOwner(snapshot.owner); setPendingOwner(snapshot.pendingOwner); setOracleFee(snapshot.oracleFee); setInviteOnly(snapshot.inviteOnly); setAllowed(snapshot.allowed); setLoading(false); }
  } catch (e) { if (version === revision.current) { setError(readableError(e)); setLoading(false); } }
  finally { refreshing.current = false; }
 }, []);
 useEffect(() => {
  // Storage can be blocked entirely; the wallet listeners below must still be registered.
  try { setTheme(localStorage.getItem('scratchr-theme') === 'light' ? 'light' : 'dark'); } catch { setTheme('dark'); }
  if (demo) {
   try { const state = JSON.parse(localStorage.getItem('scratchr-demo-v1') || 'null'); if (state && Array.isArray(state.series) && Array.isArray(state.tickets) && state.series.every((s: Series) => typeof s.price === 'string' && Array.isArray(s.tiers))) { setSeries(withBuiltInDemoDecks(state.series.map((s: Series) => refreshDemoSeries(s, state.tickets)))); setTickets(state.tickets); } } catch { localStorage.removeItem('scratchr-demo-v1'); }
  }
  const change = (...args: unknown[]) => { const addresses = args[0] as string[]; const next = addresses?.[0]; revision.current++; accountRef.current = next && isAddress(next) ? next as Address : undefined; setAccount(accountRef.current); if (!demo) setTickets([]); setActive(undefined); setView('shop'); };
  const chainChange = () => { setToast('Wallet network changed. Transactions will request the configured Scratchr network.'); };
  const solanaWallet = findSolanaWallet(); const solanaChange = (...args: unknown[]) => { const key = args[0] as { toString(): string } | null | undefined; setSolAccount(key ? key.toString() : undefined); };
  window.ethereum?.on?.('accountsChanged', change); window.ethereum?.on?.('chainChanged', chainChange); solanaWallet?.on?.('accountChanged', solanaChange);
  return () => { window.ethereum?.removeListener?.('accountsChanged', change); window.ethereum?.removeListener?.('chainChanged', chainChange); solanaWallet?.removeListener?.('accountChanged', solanaChange); };
 // Wallet callbacks only use refs and setters; wallet access is explicitly requested by Connect wallet.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);
 useEffect(() => { accountRef.current = account; revision.current++; refresh(); if (!demo) { const interval = setInterval(refresh, 8000); return () => clearInterval(interval); } }, [account, refresh]);
 useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
 useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4500); return () => clearTimeout(t); }, [toast]);
 useEffect(() => {
  if (active !== undefined || help || showOdds) { dialog.current?.showModal(); } else dialog.current?.close();
 }, [active, help, showOdds]);
 const persist = (s: Series[], t: Ticket[]) => { setSeries(s); setTickets(t); try { localStorage.setItem('scratchr-demo-v1', JSON.stringify({ series: s, tickets: t })); } catch { setToast('Browser storage is full. Demo changes last for this session.'); } };
 const run = async (label: string, fn: () => Promise<void>) => {
  if (actionLock.current) return; actionLock.current = true; setBusy(label); setError(''); setHash('');
  try { await fn(); return true; } catch (e) { setError(readableError(e)); return false; } finally { actionLock.current = false; setBusy(''); }
 };
 const connect = () => run('Connecting wallet', async () => {
  if (network === 'solana') { setSolAccount(await connectSolana()); setToast('Solana wallet connected. Solana decks are simulated; no SOL is spent.'); return; }
  const [a] = await wallet().requestAddresses(); if (!a) throw new Error('No wallet account was selected.'); setAccount(a); setToast(demo ? 'Wallet connected. This preview still uses local demo cards.' : 'Wallet connected.'); });
 const disconnect = () => {
  if (network === 'solana') { void findSolanaWallet()?.disconnect?.().catch(() => undefined); setSolAccount(undefined); if (!account) { close(); setView('shop'); } setToast('Solana wallet disconnected from Scratchr.'); return; }
  revision.current++; accountRef.current = undefined; setAccount(undefined); if (!demo) setTickets([]); close(); setView('shop'); setToast('Disconnected from Scratchr.');
 };
 const selectNetwork = (id: NetworkId) => {
  const decks = visibleSeries.filter(s => !s.cancelled && seriesNetwork(s) === id); const deck = decks.find(s => !s.archived) || decks[0];
  if (!deck) { setToast(`No decks on ${networks[id].name} yet.`); return; }
  setSelected(deck.id); setToast(`Showing ${networks[id].name} decks.`);
 };
 const transaction = async (name: string, args: readonly unknown[] = [], value = 0n) => { if (!account) throw new Error('Connect your wallet first.'); const tx = await transact(account, name, args, value); setHash(tx); await refresh(); };
 const buy = () => { if (!current) return; run('Buying card', async () => {
  if (demo) {
   const s = structuredClone(current); if (s.archived || s.sold >= s.supply) throw new Error('This series is sold out.');
   if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10 || quantity > s.supply - s.sold) throw new Error('Choose 1 to 10 cards, up to the remaining supply.');
   const firstId = Math.max(0, ...tickets.map(t => t.id)) + 1;
   const bought: Ticket[] = [];
   for (let i = 0; i < quantity; i++) {
    let draw = randomBelow(s.supply - s.sold); let prize = '0';
    for (const tier of s.tiers) { const left = tier.remaining ?? tier.count; if (draw < left) { prize = tier.amount; tier.remaining = left - 1; break; } draw -= left; }
    const seed = new Uint32Array(2); crypto.getRandomValues(seed);
    bought.push({ id: firstId + i, seriesId: s.id, prize, seed: ((BigInt(seed[0]) << 32n) | BigInt(seed[1])).toString(), revealed: false, claimed: false });
    s.sold++;
   }
   s.archived = s.sold === s.supply;
   s.reserve = money(parseEther(s.reserve) + parseEther(s.price) * BigInt(quantity));
   s.earnedFees = money(parseEther(s.earnedFees) + (parseEther(s.price) * BigInt(s.feeBps) / 10000n) * BigInt(quantity));
   persist(series.map(v => v.id === s.id ? s : v), [...tickets, ...bought]); setComplete(false);
   if (quantity === 1) setActive(firstId); else { setFilter('All cards'); setView('cards'); }
   setToast(quantity === 1 ? `Demo card ready. No ${currency(s)} was spent.` : `${quantity} demo cards ready. Find them in My cards. No ${currency(s)} was spent.`);
  } else { await transaction('buy', [BigInt(current.id)], parseEther(current.price) + oracleFee); setView('cards'); setToast('Purchase confirmed. Waiting for the verified random draw.'); }
 }); };
 const reveal = (id: number) => run('Confirming reveal', async () => { if (demo) persist(series, tickets.map(t => t.id === id ? { ...t, revealed: true } : t)); else await transaction('reveal', [BigInt(id)]); });
 const claim = (ids: number[]) => run('Claiming rewards', async () => {
  if (demo) {
   const s = structuredClone(series); const t = structuredClone(tickets);
   for (const id of ids) { const card = t.find(c => c.id === id)!; const set = s.find(v => v.id === card.seriesId)!;
    if (!card.revealed || card.claimed || parseEther(card.prize) <= 0n) throw new Error('This card is not claimable.');
    if (parseEther(set.reserve) < parseEther(card.prize)) throw new Error('Prize funding pending. The admin must top up this series.');
    set.reserve = money(parseEther(set.reserve) - parseEther(card.prize)); set.liability = money(parseEther(set.liability) - parseEther(card.prize)); card.claimed = true;
   } persist(s, t); setToast('Demo reward claimed. Nothing was transferred on any network.');
  } else { await transaction('claim', [ids.map(BigInt)]); setToast('Rewards sent to your wallet.'); }
 });
 const adminAction = async (name: string, args: readonly unknown[], value = 0n) => {
  return run('Updating series', async () => {
   if (name !== 'acceptOwnership' && !isOwner) throw new Error('Connect the current admin wallet to manage series.');
   if (!demo) { await transaction(name, args, value); setToast('On-chain update confirmed.'); return; }
   const id = Number(args[0]); const sets = structuredClone(series); const s = sets.find(v => v.id === id); if (!s) throw new Error('Series not found.');
   if (name === 'updateSeriesArtwork') { if (s.cancelled) throw new Error('This series is cancelled.'); s.artwork = args[1] as string; s.background = args[2] as string; s.metadataURI = args[3] as string; s.lightBackground = args[4] as string; }
   if (name === 'archive') { s.archived = true; s.liability = money(parseEther(s.liability) - s.tiers.reduce((total, t) => total + parseEther(t.amount) * BigInt(t.remaining ?? t.count), 0n)); }
   if (name === 'cancelUnstarted') { if (s.sold > 0) throw new Error('Sold series cannot be cancelled.'); s.cancelled = true; s.archived = true; s.reserve = '0'; s.liability = '0'; }
   if (name === 'fund') s.reserve = money(parseEther(s.reserve) + value);
   if (name === 'withdrawReserveSurplus') { if (!s.archived || parseEther(s.reserve) <= parseEther(s.liability)) throw new Error('No excess reserve.'); s.reserve = s.liability; s.earnedFees = '0'; }
   if (name === 'withdrawFees') { const amount = args[1] as bigint; if (parseEther(s.reserve) < parseEther(s.liability) + amount) throw new Error('Fees locked by prize reserve.'); s.reserve = money(parseEther(s.reserve) - amount); s.earnedFees = money(parseEther(s.earnedFees) - amount); }
   persist(sets, tickets); setToast('Demo series updated.');
  });
 };
 const create = async (s: Omit<Series, 'id'>, funding: bigint) => run('Creating series', async () => {
  if (demo) { persist([...series, { ...s, id: Math.max(0, ...series.map(s => s.id)) + 1, tiers: s.tiers.map(t => ({ ...t, remaining: t.count })) }], tickets); setToast('Demo series created.'); }
  else {
   const input = { name: s.name.trim(), artwork: s.artwork, background: s.background, lightBackground: s.lightBackground || '', metadataURI: s.metadataURI, color: s.color, supply: BigInt(s.supply), price: parseEther(s.price), feeBps: s.feeBps, x: Math.round(s.x), y: Math.round(s.y), width: Math.round(s.width), height: Math.round(s.height) };
   await transaction('createSeries', [input, s.tiers.map(t => parseEther(t.amount)), s.tiers.map(t => BigInt(t.count))], funding); setToast('Series created and initial reserve funded.');
  }
 });
 const claimable = tickets.filter(t => t.revealed && !t.claimed && Number(t.prize) > 0);
 // Rewards are totalled per currency and never summed across networks.
 const claimTotals = (['ETH', 'SOL'] as const).map(symbol => ({ symbol, total: claimable.filter(t => { const s = series.find(v => v.id === t.seriesId); return !!s && currency(s) === symbol; }).reduce((a, t) => a + parseEther(t.prize), 0n) })).filter((entry, _, all) => entry.total > 0n || (entry.symbol === 'ETH' && all.every(other => other.total === 0n)));
 const unscratched = tickets.filter(t => !t.revealed && t.id !== active);
 const cardGroups = [
  { label: 'All cards', cards: tickets },
  { label: 'Unscratched', cards: tickets.filter(t => !t.revealed) },
  { label: 'Rewards', cards: claimable },
  { label: 'Revealed', cards: tickets.filter(t => t.revealed) },
  { label: 'Non-winning', cards: tickets.filter(t => t.revealed && parseEther(t.prize) === 0n) }
 ];
 const filtered = cardGroups.find(group => group.label === filter)?.cards ?? [];
 const close = () => { setActive(undefined); setHelp(false); setShowOdds(false); setComplete(false); setTransferTo(''); };
 const open = (id: number) => { setActive(id); setComplete(tickets.find(t => t.id === id)?.revealed || false); setTransferTo(''); };
 const switchView = (v: typeof view) => { if (logoPage) window.history.pushState(null, '', '/'); setView(v); setError(''); };
 return <MotionConfig reducedMotion="user"><div className="app-shell">
  <header className="site-header"><button className="wordmark" onClick={() => switchView('shop')} aria-label="Scratchr home"><BrandLogo /></button><nav aria-label="Main navigation"><button className={!logoPage && view === 'shop' ? 'selected' : ''} onClick={() => switchView('shop')}>Explore</button>{canSeeCards && <button className={!logoPage && view === 'cards' ? 'selected' : ''} onClick={() => switchView('cards')}>My cards{tickets.length > 0 && <span className="count">{tickets.length}</span>}</button>}{!isOwner && ((demo && showDemoStudioLink) || canAccept) && <button className={!logoPage && view === 'studio' ? 'selected' : ''} onClick={() => switchView('studio')}>{demo ? 'Demo studio' : 'Admin invitation'}</button>}</nav><div className="header-actions"><button className="icon-button theme-toggle" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} onClick={() => { const next = theme === 'light' ? 'dark' : 'light'; setTheme(next); localStorage.setItem('scratchr-theme', next); }}>{theme === 'light' ? <Moon /> : <Sun />}</button><WalletControls network={network} available={availableNetworks} account={account} solAccount={solAccount} busy={!!busy} onConnect={connect} onDisconnect={disconnect} onSelectNetwork={selectNetwork} onNotice={setToast} /></div></header>
  {isOwner && <nav className="admin-navigation" aria-label="Administration"><span><ShieldCheck />Administration{demo ? ' · Demo' : ''}</span><button className={!logoPage && view === 'studio' ? 'active' : ''} aria-current={!logoPage && view === 'studio' ? 'page' : undefined} onClick={() => switchView('studio')}>Create series</button><button className={!logoPage && view === 'manage' ? 'active' : ''} aria-current={!logoPage && view === 'manage' ? 'page' : undefined} onClick={() => switchView('manage')}>Manage series</button></nav>}
  {demo && <div className="demo-ribbon">A hands-on demo. Cards and rewards are simulated. <button onClick={() => setHelp(true)}>How it works <ArrowUpRight /></button></div>}
  {busy && <div className="transaction-banner" role="status"><span className="loading-line" />{busy}{!demo && '. Confirm in your wallet and wait for the receipt.'}</div>}
  {error && <div className="global-error" role="alert"><WarningCircle /><span>{error}</span><button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}><X /></button>{!demo && <button className="text-button" onClick={refresh}>Retry <ArrowClockwise /></button>}</div>}
  {hash && <a className="receipt-link" href={`${chain.blockExplorers.default.url}/tx/${hash}`} target="_blank" rel="noreferrer">View confirmed transaction <ArrowUpRight /></a>}
  <main>
  <AnimatePresence mode="wait" initial={false}><motion.div key={logoPage ? 'logo' : view} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : .24 }}>
   {logoPage && <section className="logo-stage" aria-label="Scratchr logo concept"><h1 className="sr-only">Scratchr logo</h1><img src="/brand/scratchr-logo.svg" width="1000" height="231" alt="Scratchr: a bold S scratched to reveal the Robinhood feather, beside the scratchr wordmark" /><a className="logo-download" href="/brand/scratchr-logo.svg" download>Download SVG <ArrowUpRight /></a></section>}
   {!logoPage && view === 'shop' && <>
    {loading ? <div className="shop-skeleton" aria-label="Loading collections"><div /><div /></div> : !current ? <div className="empty"><Cards size={48} /><h1>The first deck is on its way.</h1><p>{isOwner ? 'Create a series in the admin studio to get started.' : 'No series has been published yet.'}</p>{isOwner && <button className="primary" onClick={() => switchView('studio')}>Create series</button>}</div> : <>
    <section className={`hero net-${network}`} style={{ backgroundImage: (theme === 'light' && current.lightBackground ? current.lightBackground : current.background) ? `url(${JSON.stringify(theme === 'light' && current.lightBackground ? current.lightBackground : current.background)})` : undefined }}>
     <div className="hero-inner"><motion.div className="hero-copy" initial={false} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, ease: [.16, 1, .3, 1] }}><span className="overline">A LITTLE LUCK, ON CHAIN.</span><h1>A little scratch.<br />A big possibility.</h1><p className="hero-description">{current.tagline || `Pick a card. Reveal eight amounts. Match three to win ${unit}.`}</p>
      <div className="prize-panel"><DeckSelect series={visibleSeries} current={current} onChange={setSelected} /><div className="jackpot"><span>TOP PRIZE</span><strong>{maxPrize(current)} <small>{unit}</small></strong></div><div className="prize-panel-bottom"><div><span>PER CARD</span><strong>{current.price} {unit}</strong></div><div><span>CARDS LEFT</span><strong>{current.supply - current.sold}<small> / {current.supply}</small></strong></div></div><div className="deck-odds"><div><span>CURRENT WIN CHANCE</span><strong>{odds?.chance === null || odds?.chance === undefined ? 'Unavailable' : `${odds.chance.toLocaleString('en-US', { maximumFractionDigits: 3 })}%`}</strong></div><p>{odds?.winners === null ? 'Remaining prize counts unavailable.' : `${odds?.winners} winning cards / ${odds?.cards} remaining`}<small>Any prize, including prizes below the card price.</small></p></div><button className="odds-panel-button" onClick={() => setShowOdds(true)}>Odds &amp; Payouts <ArrowUpRight /></button></div>
      <div className={demo ? 'demo-purchase' : undefined}>
      {demo && <div className="demo-quantity" role="group" aria-label="Number of demo cards"><button aria-label="Buy fewer demo cards" disabled={!!busy || current.archived || quantity <= 1} onClick={() => setDemoQuantity(quantity - 1)}>−</button><span aria-live="polite" aria-atomic="true"><span className="sr-only">Demo card quantity: </span>{quantity}</span><button aria-label="Buy more demo cards" disabled={!!busy || current.archived || quantity >= demoLimit} onClick={() => setDemoQuantity(quantity + 1)}>+</button></div>}
      <button className="primary buy-button" style={{ backgroundColor: current.color, color: deckInk(current.color) }} disabled={!!busy || current.archived || current.pendingRequest !== '0' || (!demo && !!account && inviteOnly && !allowed && !isOwner)} onClick={!demo && !account ? connect : buy}>{current.sold === current.supply ? 'Sold out' : current.archived ? 'Archived' : current.pendingRequest !== '0' ? 'Random draw pending' : !demo && account && inviteOnly && !allowed && !isOwner ? 'Invitation required' : !demo && !account ? 'Connect to buy' : demo ? 'Buy demo card' : 'Buy a card'}<ArrowUpRight weight="bold" /></button>
      </div>
      <button className="secondary cards-link-button" disabled={!!busy} onClick={walletAccount || canSeeCards ? () => switchView('cards') : connect}>{walletAccount || canSeeCards ? 'View my cards' : 'Connect wallet'}{walletAccount || canSeeCards ? <Cards /> : <Wallet />}</button>
      <button className="fairness-link" onClick={() => setHelp(true)}><ShieldCheck />{demo ? 'Explore the rules' : 'Finite prizes. Verified randomness.'}<ArrowUpRight /></button>
     </motion.div><div className="hero-visual" aria-hidden="true"><CardFan key={current.id} series={current} /><div className="visual-caption"><Sparkle weight="fill" /><span>Eight reveals. Three matches. One moment.</span></div></div>
     </div>
    </section>
    <section className="collections page-container"><div className="section-title"><h2>{archive ? 'The archive.' : 'Find your lucky deck.'}</h2><button className="text-button" onClick={() => setArchive(v => !v)}>{archive ? 'Active collections' : 'View archive'} <ArrowRight /></button></div>
     <div className="collection-list">{visibleSeries.filter(s => !s.cancelled && s.archived === archive).map(s => <DeckRow key={s.id} series={s} current={s.id === current.id} onSelect={() => { setSelected(s.id); window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' }); }} />)}{!visibleSeries.some(s => !s.cancelled && s.archived === archive) && <div className="empty compact"><h3>{archive ? 'No archived decks yet.' : 'No active decks.'}</h3><p>{archive ? 'Sold-out collections will appear here.' : 'New collections will appear when published.'}</p></div>}</div>
    </section><section className="how-strip page-container"><div><Wallet /><h3>Make it yours.</h3><p>Buy a randomly assigned NFT card.</p></div><div><Sparkle /><h3>Scratch for the moment.</h3><p>Reveal all eight amounts. Match three.</p></div><div><ArrowUpRight /><h3>Claim your {unit}.</h3><p>Keep your card. Collect your reward.</p></div></section>
    </>}
   </>}
   {!logoPage && view === 'cards' && <section className="inventory page-container">{!canSeeCards ? <div className="empty"><Wallet size={48} /><h1>Connect to view your cards.</h1><p>Connect your wallet to access My cards, including demo cards.</p><button className="primary" disabled={!!busy} onClick={connect}>Connect wallet <ArrowUpRight /></button></div> : <><div className="section-title"><div><h1>Your little possibilities.</h1><p>Unscratched cards, revealed moments, and rewards to collect.</p></div><button className="secondary" disabled={!!busy || demo} onClick={refresh}><ArrowClockwise />Refresh</button></div><div className="reward-summary"><div><span>READY TO CLAIM</span><strong>{claimTotals.map(({ symbol, total }, i) => <span className="reward-amount" key={symbol}>{i > 0 && ' + '}{money(total)} <small>{symbol}</small></span>)}</strong></div><button className="primary" disabled={!!busy || !claimable.length} onClick={() => claim(claimable.slice(0, 50).map(t => t.id))}>Claim {claimable.length > 50 ? 'first 50' : 'all rewards'}<ArrowUpRight /></button></div>
    {!demo && series.some(s => s.pendingRequest !== '0') && <div className="notice">A purchase is waiting for oracle fulfillment. New cards appear automatically after delivery. A stopped relayer can delay this; the same request must be retried.</div>}
    <div className="tabs" role="group" aria-label="Filter cards">{cardGroups.map(({ label, cards }) => <button key={label} className={filter === label ? 'active' : ''} onClick={() => setFilter(label)}>{label === 'Unscratched' && <Sparkle weight="fill" aria-hidden="true" />}{label}<span className="tab-count">{cards.length.toLocaleString('en-US')}</span></button>)}</div>
    {!filtered.length ? <div className="empty"><Cards size={48} /><h2>{!demo && !account ? 'Your cards live in your wallet.' : 'A clean slate. A little luck awaits.'}</h2><p>{!demo && !account ? 'Connect your wallet to see the NFTs you own.' : 'Find a deck and add your first card, or try another filter.'}</p><button className="primary" onClick={!demo && !account ? connect : () => switchView('shop')}>{!demo && !account ? 'Connect wallet' : 'Explore cards'} <ArrowUpRight /></button></div> : <div className="inventory-grid">{filtered.map(t => { const s = series.find(s => s.id === t.seriesId); if (!s) return null; return <article key={t.id} className="inventory-card"><button className="card-open" aria-label={`Open ${s.name} card ${t.id}`} onClick={() => open(t.id)}><CardFace series={s} index={t.id - 1} />{t.revealed && <div className="ticket-result"><span>{Number(t.prize) > 0 ? t.claimed ? 'Reward claimed' : 'You matched three' : 'No match this time'}</span><strong>{Number(t.prize) > 0 ? `${t.prize} ${currency(s)}` : 'Keep the card.'}</strong></div>}</button><div className="inventory-card-info"><div><strong>{s.name}</strong><span>Card #{t.id}</span></div><button className="secondary" onClick={() => open(t.id)}>{t.revealed ? 'View card' : 'Scratch'}<ArrowUpRight /></button></div><NftMediaLink series={s} ticket={t} demo={demo} /></article>; })}</div>}
   </>} </section>}
   {!logoPage && ((view === 'studio' && (demo || isOwner || canAccept)) || (view === 'manage' && isOwner)) && <div className="page-container"><AdminStudio key={view} mode={view === 'manage' ? 'manage' : 'create'} series={series} demo={demo} busy={!!busy} onCreate={create} onAction={adminAction} pendingOwner={pendingOwner} canAccept={canAccept} isOwner={!!isOwner} /></div>}
  </motion.div></AnimatePresence>
  </main>
  <footer className="page-container"><span className="footer-logo"><BrandLogo /></span><a href="/logo" aria-current={logoPage ? 'page' : undefined}>Logo</a><button onClick={() => setHelp(true)}>How it works</button><a href={networks.robinhood.docs} target="_blank" rel="noreferrer">Robinhood Chain <ArrowUpRight /></a>{availableNetworks.includes('solana') && <a href={networks.solana.docs} target="_blank" rel="noreferrer">Solana <ArrowUpRight /></a>}<span className="footer-note">{demo ? 'Demo only. No monetary value.' : chain.testnet ? 'Testnet ETH has no monetary value.' : 'Play responsibly. Prizes depend on series funding.'}</span></footer>
  <dialog ref={dialog} className={`scratch-dialog ${help ? 'help-dialog' : showOdds ? 'odds-dialog' : ''}`} onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }} aria-label={help ? 'How Scratchr works' : showOdds ? 'Odds and payouts' : 'Scratch your card'}><button className="dialog-close icon-button" aria-label="Close dialog" onClick={close}><X size={24} /></button>
   {showOdds && current ? <OddsDetails series={current} decks={visibleSeries} onChange={setSelected} container={dialog.current} demo={demo} /> : help ? <div className="help-content"><ShieldCheck size={44} /><h2>A little luck.<br />Clear rules.</h2><p>Each NFT contains eight amounts. Three identical amounts win that amount once. Other values are decoys.</p><dl><div><dt>Exact prize counts</dt><dd>Each random draw removes one outcome from a finite deck. Odds change as cards are sold.</dd></div><div><dt>Public on-chain results</dt><dd>After the oracle allocates your card, its result can be inspected on-chain. The foil is a visual reveal, not encryption.</dd></div><div><dt>Funding and claims</dt><dd>Series may start with 50% funding. Early rewards can wait for an admin top-up. Fees remain locked until full prize commitments are covered.</dd></div><div><dt>Transfer your NFT</dt><dd>The current NFT owner holds any unclaimed reward. A revealed or claimed result stays with the card.</dd></div><div><dt>Costs</dt><dd>A purchase includes the card price, oracle fee and wallet gas. Reveal, claim and transfer also require gas.</dd></div></dl>{current && <details open><summary>{current.name}: prize distribution</summary><ul>{current.tiers.map(t => <li key={t.amount}>{t.amount} {unit}: {t.remaining ?? t.count} remaining of {t.count} winning cards</li>)}</ul><p>Reserve: {current.reserve} {unit}. Maximum remaining commitment: {current.liability} {unit}.</p>{!demo && <p>Current oracle fee: {money(oracleFee)} ETH.</p>}</details>}<button className="primary" onClick={close}>Got it <Check /></button></div> : activeTicket && activeSeries && <div className="scratch-dialog-layout"><ScratchCard key={activeTicket.id} series={activeSeries} ticket={activeTicket} onComplete={() => { setComplete(true); if (!activeTicket.revealed) reveal(activeTicket.id); }} /><div className="scratch-story"><span className="overline">{demo ? 'DEMO CARD' : `CARD #${activeTicket.id}`}</span><AnimatePresence mode="wait">{complete ? <motion.div key="result" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .4 }}><div className={`result-mark ${Number(activeTicket.prize) > 0 ? 'win' : ''}`}>{Number(activeTicket.prize) > 0 ? <Sparkle weight="fill" /> : <Cards />}</div><h2>{Number(activeTicket.prize) > 0 ? 'Three of a kind.' : 'Not this time.'}</h2><p>{Number(activeTicket.prize) > 0 ? 'That little scratch found something good.' : 'No matching triple. Your NFT is still yours to keep.'}</p>{Number(activeTicket.prize) > 0 && <div className="won-amount">{activeTicket.prize}<span>{currency(activeSeries)}</span></div>}{activeTicket.claimed ? <div className="claimed-label"><Check /> Reward claimed</div> : !activeTicket.revealed ? <><p className="helper">Confirm the reveal transaction before claiming.</p><button className="primary" disabled={!!busy} onClick={() => reveal(activeTicket.id)}>Confirm reveal</button></> : Number(activeTicket.prize) > 0 ? <><button className="primary" disabled={!!busy || parseEther(activeSeries.reserve) < parseEther(activeTicket.prize)} onClick={() => claim([activeTicket.id])}>Claim reward <ArrowUpRight /></button>{parseEther(activeSeries.reserve) < parseEther(activeTicket.prize) && <p className="notice">Funding pending. Your reward remains attached to this NFT until the admin tops up the reserve.</p>}</> : <button className="primary" onClick={() => { close(); switchView('shop'); }}>Find another card <ArrowUpRight /></button>}{canSeeCards && unscratched.length > 0 && <button className="secondary unscratched-link" onClick={() => { close(); setFilter('Unscratched'); switchView('cards'); }}><Cards /><span>View unscratched cards</span><strong>{unscratched.length}</strong><ArrowUpRight /></button>}{demo && <p className="helper">Demo rewards have no monetary value.</p>}</motion.div> : <motion.div key="instructions" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><div className="result-mark"><Sparkle /></div><h2>The good part<br />is underneath.</h2><p>Drag your finger or cursor across the foil. Reveal every amount and look for three that match.</p><div className="scratch-instructions"><span>8 amounts</span><ArrowRight /><span>3 matches</span><ArrowRight /><span>Your prize</span></div><p className="helper">Prefer a click? Use “Auto scratch” below the card.</p></motion.div>}</AnimatePresence>
    <details className="transfer-panel"><summary>Transfer this NFT</summary><p className="helper">The recipient receives the card and its unclaimed prize rights.</p><label>Recipient address<input value={transferTo} onChange={e => setTransferTo(e.target.value)} placeholder="0x…" /></label><button className="secondary" disabled={demo || !!busy || !isAddress(transferTo) || transferTo === zeroAddress} onClick={() => run('Transferring NFT', async () => { await transaction('safeTransferFrom', [account, transferTo, BigInt(activeTicket.id)]); close(); setToast('NFT transferred with its remaining claim rights.'); })}>Transfer NFT <ArrowUpRight /></button>{demo && <p className="helper">Transfers require a deployed contract.</p>}</details>
   </div></div>}
   {error && <p className="error dialog-error" role="alert">{error}</p>}
  </dialog>
  <AnimatePresence>{toast && <motion.div className="toast" role="status" initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}><Check /><span>{toast}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => setToast('')}><X /></button></motion.div>}</AnimatePresence>
 </div></MotionConfig>;
}

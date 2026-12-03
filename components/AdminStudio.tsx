'use client';
import { useEffect, useRef, useState } from 'react';
import { parseEther, isAddress } from 'viem';
import { Plus, Trash, ArrowUpRight, Archive, ShieldCheck, FloppyDisk, X } from '@phosphor-icons/react';
import ArtworkPreview from './ArtworkPreview';
import SeriesArtworkEditor from './SeriesArtworkEditor';
import ArtworkFields from './ArtworkFields';
import { permanentURL, inspectImage, readImageFile } from '@/lib/artwork';
import { nftMetadataTemplate } from '@/lib/chain';
import { currency, deckInk, economics, money, type NetworkId, type Series, type Tier } from '@/lib/model';
import { networks } from '@/lib/networks';

type Draft = { name: string; network: NetworkId; artwork: string; background: string; lightBackground: string; metadataURI: string; color: string; supply: number; price: string; fee: number; funding: number; x: number; y: number; width: number; height: number; tiers: Tier[] };
const blank: Draft = { name: 'Fresh Fortune', network: 'robinhood', artwork: '', background: '', lightBackground: '', metadataURI: '', color: '#c3f53c', supply: 400, price: '0.002', fee: 10, funding: 50, x: 8, y: 57, width: 84, height: 24, tiers: [{ amount: '0.1', count: 1 }, { amount: '0.01', count: 12 }, { amount: '0.001', count: 100 }] };

export default function AdminStudio({ series, demo, busy, onCreate, onAction, pendingOwner, canAccept, isOwner, mode = 'create' }: {
 mode?: 'create' | 'manage';
 series: Series[]; demo: boolean; busy: boolean; pendingOwner: string; canAccept: boolean; isOwner: boolean;
 onCreate: (s: Omit<Series, 'id'>, funding: bigint) => Promise<boolean | void>;
 onAction: (name: string, args: readonly unknown[], value?: bigint) => Promise<boolean | void>;
}) {
 const [draft, setDraft] = useState<Draft>(blank); const [error, setError] = useState(''); const [saved, setSaved] = useState(false); const [nextAdmin, setNextAdmin] = useState(''); const [player, setPlayer] = useState('');
 const [archiveId, setArchiveId] = useState<number>();
 const [archiving, setArchiving] = useState(false);
 const archiveDialog = useRef<HTMLDialogElement>(null);
 const archiveCancel = useRef<HTMLButtonElement>(null);
 const archiveSeries = series.find(s => s.id === archiveId);
 useEffect(() => {
  if (archiveId !== undefined) { archiveDialog.current?.showModal(); archiveCancel.current?.focus(); }
  else archiveDialog.current?.close();
 }, [archiveId]);
 const dismissArchive = () => { if (!busy && !archiving) setArchiveId(undefined); };
 const [funds, setFunds] = useState<Record<number, string>>({});
 useEffect(() => { try { const v = localStorage.getItem('scratchr-draft-v1'); if (v) { const parsed = JSON.parse(v); if (parsed && typeof parsed.name === 'string' && Array.isArray(parsed.tiers)) setDraft({ ...blank, ...parsed }); } } catch { localStorage.removeItem('scratchr-draft-v1'); } }, []);
 const edit = <K extends keyof Draft>(key: K, value: Draft[K]) => { setDraft(d => ({ ...d, [key]: value })); setError(''); setSaved(false); };
 let summary: ReturnType<typeof economics> | undefined;
 let validation = '';
 try { summary = economics(draft.supply, draft.price, Math.round(draft.fee * 100), draft.tiers, draft.funding); } catch (e) { validation = (e as Error).message; }
 // Only the local demo can place a deck on Solana; the deployed contract is Robinhood Chain only.
 const network: NetworkId = demo && draft.network === 'solana' ? 'solana' : 'robinhood'; const unit = networks[network].symbol;
 const preview = { ...draft, network, id: 0, feeBps: Math.round(draft.fee * 100), x: draft.x * 100, y: draft.y * 100, width: draft.width * 100, height: draft.height * 100, reserve: '0', liability: '0', earnedFees: '0', sold: 0, pendingRequest: '0', archived: false, cancelled: false } satisfies Series;
 const file = async (f: File | undefined, key: 'artwork' | 'background' | 'lightBackground') => {
  if (!f) return;
  try { edit(key, await readImageFile(f, key === 'artwork')); }
  catch (e) { setError((e as Error).message); }
 };
 const create = async () => {
  try {
   if (!summary || !summary.viable) throw new Error(validation || 'Net ticket revenue must cover every prize.');
   if (!draft.name.trim() || draft.name.length > 80) throw new Error('Enter a series name of 1 to 80 characters.');
   if (network === 'solana' && [draft.price, ...draft.tiers.map(t => t.amount)].some(amount => !/^\d+(\.\d{1,9})?$/.test(amount))) throw new Error('SOL amounts support at most 9 decimals.');
   if (!/^#[0-9a-f]{6}$/i.test(draft.color)) throw new Error('Choose a valid card color.');
   for (const k of ['x','y','width','height'] as const) if (!Number.isFinite(draft[k])) throw new Error('Invalid scratch area.');
   if (draft.width < 30 || draft.height < 15 || draft.x < 0 || draft.y < 0 || draft.x + draft.width > 100 || draft.y + draft.height > 100) throw new Error('Scratch area must fit inside the card, with at least 30% width and 15% height.');
   const metadataURI = demo ? draft.metadataURI : nftMetadataTemplate(window.location.origin);
   if (!demo && ![draft.artwork, draft.background, metadataURI].every(permanentURL)) throw new Error('Live series need HTTPS image URLs and an HTTPS site address for automatic NFT metadata.');
   if (!demo && draft.lightBackground && !permanentURL(draft.lightBackground)) throw new Error('Use an HTTPS URL for the light background.');
   if (draft.lightBackground) await inspectImage(draft.lightBackground, false);
   if (draft.artwork) await inspectImage(draft.artwork, true); if (draft.background) await inspectImage(draft.background, false);
   const { id: _id, ...s } = preview; void _id;
   const success = await onCreate({ ...s, metadataURI, reserve: money(summary.initialFunding), liability: money(summary.prizes) }, summary.initialFunding);
   if (success === false) return;
   localStorage.removeItem('scratchr-draft-v1'); setSaved(false);
  } catch (e) { setError((e as Error).message); }
 };
 const action = async (name: string, args: readonly unknown[], value?: bigint) => { try { setError(''); return await onAction(name, args, value); } catch (e) { setError((e as Error).message); return false; } };
 return <section className="studio"><div className="section-title"><div><span className="overline">{demo ? 'LOCAL DEMO STUDIO' : 'OWNER STUDIO'}</span><h1>{mode === 'manage' ? 'Manage series.' : 'Make the next lucky card.'}</h1><p>{mode === 'manage' ? 'Update artwork. Manage reserves and access.' : 'Set the supply. Balance the prizes. Give it a face.'}</p></div><ShieldCheck size={36} /></div>
  {demo && <div className="notice">Preview only. Changes stay in this browser and grant no blockchain permissions.</div>}
  {!isOwner && !demo ? <div className="empty"><h2>Accept your admin invitation</h2><p>The current owner has nominated {pendingOwner}.</p><button className="primary" disabled={busy || !canAccept} onClick={() => action('acceptOwnership', [])}>Accept ownership</button></div> : <>
  {mode === 'create' && <div className="studio-grid"><form className="studio-form" onSubmit={e => { e.preventDefault(); create(); }}>
   <h2>Series details</h2><label>Series name<input value={draft.name} maxLength={80} onChange={e => edit('name', e.target.value)} required /></label>
   {demo && <label>Network<select value={network} onChange={e => edit('network', e.target.value === 'solana' ? 'solana' : 'robinhood')}>{(['robinhood', 'solana'] as const).map(id => <option key={id} value={id}>{networks[id].name} ({networks[id].symbol})</option>)}</select></label>}
   <div className="form-row"><label>Card count<input type="number" min={1} max={100000} value={draft.supply} onChange={e => edit('supply', e.target.valueAsNumber)} required /></label><label>Price per card ({unit})<input inputMode="decimal" value={draft.price} onChange={e => edit('price', e.target.value)} required /></label></div>
   <div className="form-row"><label>Treasury share (%)<input type="number" min={0} max={50} step="0.01" value={draft.fee} onChange={e => edit('fee', e.target.valueAsNumber)} /></label><label>Initial prize funding (%)<input type="number" min={50} max={100} value={draft.funding} onChange={e => edit('funding', e.target.valueAsNumber)} /></label></div>
   <div className="form-heading"><h2>Prize distribution</h2><button type="button" className="text-button" disabled={draft.tiers.length >= 16} onClick={() => edit('tiers', [...draft.tiers, { amount: '0.002', count: 1 }])}><Plus /> Add prize</button></div>
   {draft.tiers.map((t, i) => <div className="prize-row" key={i}><label>Prize ({unit})<input inputMode="decimal" value={t.amount} onChange={e => edit('tiers', draft.tiers.map((v, j) => j === i ? { ...v, amount: e.target.value } : v))} /></label><label>Winning cards<input type="number" min={1} value={t.count} onChange={e => edit('tiers', draft.tiers.map((v, j) => j === i ? { ...v, count: e.target.valueAsNumber } : v))} /></label><button type="button" className="icon-button" aria-label={`Remove prize ${i + 1}`} onClick={() => edit('tiers', draft.tiers.filter((_, j) => j !== i))}><Trash /></button></div>)}
   <h2>Artwork &amp; metadata</h2>
   <ArtworkFields values={draft} onChange={edit} onFile={file} idPrefix="create" />
   <label className="color-label">Flat placeholder color<input type="color" value={draft.color} onChange={e => edit('color', e.target.value)} /></label>
   <details><summary>Scratch area placement</summary><p className="helper">Percentages of the full card. Preview updates immediately.</p><div className="geometry">{(['x','y','width','height'] as const).map(k => <label key={k}>{k === 'x' ? 'Left' : k === 'y' ? 'Top' : k === 'width' ? 'Width' : 'Height'} (%)<input type="number" min={0} max={100} step="0.1" value={draft[k]} onChange={e => edit(k, e.target.valueAsNumber)} /></label>)}</div></details>
   {(error || validation) && <p className="error" role="alert">{error || validation}</p>}
   <div className="form-row actions"><button className="primary" disabled={busy || !summary?.viable}>Create series <ArrowUpRight /></button><button type="button" className="secondary" onClick={() => { try { localStorage.setItem('scratchr-draft-v1', JSON.stringify(draft)); setSaved(true); } catch { setError('Draft is too large to save. Use image URLs instead of uploaded previews.'); } }}><FloppyDisk /> {saved ? 'Draft saved' : 'Save draft'}</button></div>
   <button type="button" className="text-button" onClick={() => { if (confirm('Delete this local draft?')) { localStorage.removeItem('scratchr-draft-v1'); setDraft(blank); setSaved(false); } }}>Delete local draft</button>
  </form><aside className="studio-preview"><ArtworkPreview series={preview} className="create-artwork-preview" /><div className="funding-summary"><h2>The numbers, upfront.</h2>{summary ? <><section className="sellout-summary" aria-label="Full sellout projection"><span className="overline">IF EVERY CARD SELLS</span><div><span>Total card sales</span><strong>{money(summary.revenue)} <small>{unit}</small></strong></div><div className="sellout-earnings"><span>Total treasury earnings</span><strong>{money(summary.revenue - summary.prizes)} <small>{unit}</small><span className="treasury-margin">{(Number((summary.revenue - summary.prizes) * 10000n / summary.revenue) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}% of sales</span></strong></div><p>Sales minus all prizes. Includes the treasury share and remaining surplus. Excludes gas and operating costs; returned initial funding is not earnings.</p></section><dl><div><dt>Treasury share</dt><dd>{money(summary.fees)} {unit}</dd></div><div><dt>Total prize commitment</dt><dd>{money(summary.prizes)} {unit}</dd></div><div><dt>Surplus after treasury &amp; prizes</dt><dd>{money(summary.margin)} {unit}</dd></div><div><dt>Winning / losing cards</dt><dd>{summary.winners} / {summary.losses}</dd></div><div className="total"><dt>Fund on creation</dt><dd>{money(summary.initialFunding)} {unit}</dd></div></dl><p className={summary.viable ? 'positive' : 'error'}>{summary.viable ? 'Net sales cover the full prize distribution.' : 'Increase the price or reduce prizes.'}</p>{summary.deficit > 0n && <div className="notice">{money(summary.deficit)} {unit} remains unfunded. Early claims may wait for a top-up. Treasury withdrawals stay locked until all potential prizes are covered.</div>}</> : <p className="error">{validation}</p>}</div></aside></div>}
  {mode === 'manage' && isOwner && <>
  {error && <p className="error" role="alert">{error}</p>}<div className="manage-list">{series.filter(s => !s.cancelled).map(s => {
   const reserve = parseEther(s.reserve), liability = parseEther(s.liability), earned = parseEther(s.earnedFees); const withdrawable = reserve > liability ? (reserve - liability < earned ? reserve - liability : earned) : 0n;
   return <div className="managed-series" id={`managed-series-${s.id}`} key={s.id}>
    <div className="series-color-identity" style={{ backgroundColor: s.color, color: deckInk(s.color) }} aria-label={`${s.name}, series ${s.id}, color ${s.color}`}>
     <span>DECK COLOR</span><strong aria-hidden="true">#{String(s.id).padStart(2, '0')}</strong><code>{s.color.toUpperCase()}</code>
    </div>
    <div className="managed-series-content"><div className="manage-row">
     <div className="series-overview">
      <div className="series-heading"><div><span className="overline">SERIES #{s.id}</span><h3>{s.name}</h3></div><span className={`series-state ${s.archived ? 'is-archived' : ''}`}><span aria-hidden="true" />{s.sold === s.supply ? 'Sold out' : s.archived ? 'Archived' : 'Active'}</span></div>
      <dl className="series-metrics">
       <div><dt>Cards sold</dt><dd>{s.sold.toLocaleString('en-US')} <small>/ {s.supply.toLocaleString('en-US')}</small></dd><div className="series-sales-track" aria-hidden="true"><span style={{ transform: `scaleX(${s.supply > 0 ? Math.min(1, s.sold / s.supply) : 0})` }} /></div></div>
       <div><dt>Series balance</dt><dd>{s.reserve} <small>{currency(s)}</small></dd></div>
       <div><dt>Prize commitments</dt><dd>{s.liability} <small>{currency(s)}</small></dd></div>
      </dl>
     </div>
     <div className="series-operations">
      <div className="series-fund-group"><label>Top-up amount <span>{currency(s)}</span><input value={funds[s.id] || ''} inputMode="decimal" placeholder="0.01" aria-label={`Top-up amount in ${currency(s)} for ${s.name}`} onChange={e => setFunds(v => ({ ...v, [s.id]: e.target.value }))} /></label><button className="primary" disabled={busy} onClick={() => { try { const amount = parseEther(funds[s.id] || '0'); if (amount <= 0n) throw new Error('Enter a positive top-up.'); action('fund', [BigInt(s.id)], amount); } catch (e) { setError((e as Error).message); } }}>Add funds <Plus /></button></div>
      <div className="series-withdraw-group"><span className="series-action-label">AVAILABLE TREASURY FEES</span><strong>{money(withdrawable)} <small>{currency(s)}</small></strong><div><button className="secondary" disabled={busy || !withdrawable} onClick={() => action('withdrawFees', [BigInt(s.id), withdrawable])}>Withdraw fees <ArrowUpRight /></button><button className="secondary" disabled={busy || !s.archived || reserve <= liability} onClick={() => action('withdrawReserveSurplus', [BigInt(s.id)])}>Recover excess</button></div></div>
      <div className="series-lifecycle"><button className="secondary" aria-label={`Archive ${s.name}`} disabled={busy || s.archived || s.pendingRequest !== '0'} onClick={() => { setError(''); setArchiveId(s.id); }}><Archive />Archive series</button>{s.sold === 0 && s.pendingRequest === '0' && <button className="secondary" aria-label={`Cancel ${s.name}`} disabled={busy} onClick={() => { if (confirm(`Cancel ${s.name} and return its funding? On-chain history remains.`)) action('cancelUnstarted', [BigInt(s.id)]); }}><Trash />Cancel series</button>}</div>
     </div>
     <p className="series-control-note">{s.pendingRequest !== '0' ? 'Random draw pending. Archiving unlocks after delivery.' : !withdrawable ? 'Treasury fees unlock only when the reserve covers all prize commitments.' : 'Withdrawals preserve existing prize commitments.'} Excess funds can be recovered after archiving.</p>
    </div>
    <SeriesArtworkEditor key={`${s.id}:${s.artwork}:${s.background}:${s.lightBackground}:${s.metadataURI}`} series={s} demo={demo} busy={busy} onSave={args => action('updateSeriesArtwork', args)} />
    </div>
   </div>;
  })}</div>
  <div className="ownership"><h2>Test player access</h2><p>Testnet purchases are invitation-only. Mainnet purchases are public. Revoking access does not remove existing NFT or claim rights.</p><div className="form-row"><label>Player wallet address<input value={player} placeholder="0x…" onChange={e => setPlayer(e.target.value)} /></label><div className="manage-controls"><button className="secondary" disabled={demo || busy || !isAddress(player)} onClick={() => action('setPlayerAccess', [player, true])}>Allow player</button><button className="secondary" disabled={demo || busy || !isAddress(player)} onClick={() => action('setPlayerAccess', [player, false])}>Revoke</button></div></div></div>
  <div className="ownership"><h2>Admin ownership</h2><p>Only the current owner can nominate a replacement. The new wallet must accept.</p><div className="form-row"><label>New admin address<input value={nextAdmin} placeholder="0x…" onChange={e => setNextAdmin(e.target.value)} /></label><button className="secondary" disabled={demo || busy || !isAddress(nextAdmin)} onClick={() => action('transferOwnership', [nextAdmin])}>Nominate admin</button></div>{pendingOwner !== '0x0000000000000000000000000000000000000000' && <p>Pending owner: {pendingOwner}</p>}</div>
  </>}
  </>}
 <dialog ref={archiveDialog} className="scratch-dialog archive-confirm-dialog" aria-labelledby="archive-dialog-title" aria-describedby="archive-dialog-description" aria-busy={archiving} onCancel={event => { event.preventDefault(); dismissArchive(); }} onClick={event => { if (event.target === archiveDialog.current) dismissArchive(); }}>
  <button className="dialog-close icon-button" aria-label="Close archive confirmation" disabled={busy || archiving} onClick={dismissArchive}><X size={24} /></button>
  {archiveSeries && <>
   <div className="archive-dialog-symbol"><Archive weight="light" /></div>
   <span className="overline">{demo ? 'DEMO SERIES' : 'MANAGE SERIES'} · #{archiveSeries.id}</span>
   <h2 id="archive-dialog-title">Archive this deck?</h2>
   <div className="archive-deck-name"><span className="deck-swatch" style={{ backgroundColor: archiveSeries.color }} aria-hidden="true" /><strong>{archiveSeries.name}</strong><span>{archiveSeries.sold} / {archiveSeries.supply} sold</span></div>
   <p id="archive-dialog-description">New sales stop permanently. This deck cannot be reopened.</p>
   <div className="archive-rights"><ShieldCheck /><p>Purchased NFTs stay in their owners’ wallets. Existing prize and claim rights are preserved.</p></div>
   {demo && <p className="archive-demo-note">Demo only. No blockchain transaction.</p>}
   {error && <p className="error" role="alert">{error}</p>}
   <div className="archive-dialog-actions"><button ref={archiveCancel} className="secondary" disabled={busy || archiving} onClick={dismissArchive}>Go back</button><button className="primary" disabled={busy || archiving || !isOwner || archiveSeries.archived || archiveSeries.cancelled || archiveSeries.pendingRequest !== '0'} onClick={async () => {
    if (archiving || busy) return;
    setArchiving(true);
    try { const success = await action('archive', [BigInt(archiveSeries.id)]); if (success !== false) setArchiveId(undefined); else setError('Archiving could not be confirmed. Review the transaction status before trying again.'); }
    finally { setArchiving(false); }
   }}>{archiving ? 'Archiving…' : 'Archive series'}<Archive /></button></div>
  </>}
 </dialog>
 </section>;
}

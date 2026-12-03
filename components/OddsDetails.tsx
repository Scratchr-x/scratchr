'use client';
import { useState } from 'react';
import DeckSelect from './DeckSelect';
import { parseEther } from 'viem';
import { currency, deckInk, money, winOdds, type Series } from '@/lib/model';

const count = (value: number) => value.toLocaleString('en-US');
const percent = (value: number) => `${value.toLocaleString('en-US', { maximumFractionDigits: 3 })}%`;
const oneIn = (cards: number, winners: number | null, available = true) => available && cards > 0 && winners !== null && winners > 0 ? `1 in ${(cards / winners).toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '—';

export default function OddsDetails({ series, decks, onChange, container, demo }: { series: Series; decks: Series[]; onChange: (id: number) => void; container: HTMLElement | null; demo: boolean }) {
 const [remaining, setRemaining] = useState(false);
 const unit = currency(series);
 const originalWinners = series.tiers.reduce((sum, tier) => sum + tier.count, 0);
 const prizes = series.tiers.reduce((sum, tier) => sum + parseEther(tier.amount) * BigInt(tier.count), 0n);
 const revenue = parseEther(series.price) * BigInt(series.supply);
 const payoutHundredths = revenue > 0n ? prizes * 10000n / revenue : null;
 const payout = payoutHundredths === null ? '—' : `${payoutHundredths / 100n}.${(payoutHundredths % 100n).toString().padStart(2, '0')}%`;
 const live = winOdds(series);
 const cards = remaining ? live.cards : series.supply;
 const winners = remaining ? live.winners : originalWinners;
 const available = !remaining || live.chance !== null;
 const chance = (winning: number | null) => available && cards > 0 && winning !== null ? percent(winning / cards * 100) : '—';
 const reserve = parseEther(series.reserve);
 const fees = parseEther(series.earnedFees);
 const prizeReserve = reserve > fees ? reserve - fees : 0n;
 const liability = parseEther(series.liability);
 return <div className="odds-content">
  <span className="overline">ODDS & PAYOUTS{demo ? ' · DEMO' : ''}</span>
  <div className="odds-deck-select"><DeckSelect series={decks} current={series} onChange={onChange} container={container} /></div>
  <p className="odds-intro">Eight amounts. Match three identical amounts to win that prize once.</p>
  <div className="odds-switch" role="group" aria-label="Prize distribution">
   {[false, true].map(value => <button key={String(value)} aria-pressed={remaining === value} onClick={() => setRemaining(value)} style={remaining === value ? { backgroundColor: series.color, color: deckInk(series.color) } : undefined}>{value ? 'Remaining prizes' : 'Original distribution'}</button>)}
  </div>
  <h3>Prize structure</h3>
  <div className="odds-table-wrap"><table className="odds-table"><caption className="sr-only">{remaining ? 'Remaining' : 'Original'} prize distribution for {series.name}</caption><thead><tr><th scope="col">Prize</th><th scope="col">Winning cards</th><th scope="col">Odds</th><th scope="col">Chance</th></tr></thead><tbody>
   {series.tiers.map(tier => { const winning = remaining ? live.winners === null ? null : tier.remaining ?? tier.count : tier.count; return <tr key={tier.amount}><th scope="row">{tier.amount} {unit}</th><td>{winning === null ? 'Unavailable' : count(winning)}</td><td>{oneIn(cards, winning, available)}</td><td>{chance(winning)}</td></tr>; })}
  </tbody><tfoot><tr><th scope="row">Any prize</th><td>{winners === null ? 'Unavailable' : count(winners)}</td><td>{oneIn(cards, winners, available)}</td><td>{chance(winners)}</td></tr></tfoot></table></div>
  {remaining && !available && <p className="helper">Current odds are unavailable for closed decks or incomplete remaining prize data.</p>}
  <section className="odds-summary" aria-label="Deck summary"><h3>Deck at a glance</h3><dl>
   <div><dt>Ticket price</dt><dd>{series.price} {unit}</dd></div>
   <div><dt>Total cards</dt><dd>{count(series.supply)}</dd></div>
   <div><dt>Cards remaining</dt><dd>{count(live.cards)}</dd></div>
   <div><dt>Total winning cards</dt><dd>{count(originalWinners)}</dd></div>
   <div><dt>Winning cards remaining</dt><dd>{live.winners === null ? 'Unavailable' : count(live.winners)}</dd></div>
   <div><dt>Planned prize pool</dt><dd>{money(prizes)} {unit}</dd></div>
   <div><dt>Prize payout</dt><dd>{payout}</dd></div>
   <div><dt>Original overall odds</dt><dd>{oneIn(series.supply, originalWinners)}</dd></div>
  </dl></section>
  <section className="odds-funding" aria-label="Current funding"><h3>Current funding{demo ? ' · Simulated' : ''}</h3><dl>
   <div><dt>Series balance, including fees</dt><dd>{series.reserve} {unit}</dd></div>
   <div><dt>Balance excluding treasury fees</dt><dd>{money(prizeReserve)} {unit}</dd></div>
   <div><dt>Outstanding prize commitments</dt><dd>{series.liability} {unit}</dd></div>
  </dl><p>{prizeReserve < liability ? 'The reserve does not fully cover outstanding prizes. Winners may need to wait for sales or an admin top-up before claiming.' : 'The balance excluding treasury fees currently covers outstanding prize commitments.'}</p></section>
  <p className="odds-footnote">Odds include any prize, even prizes below the ticket price. Prize payout is the original planned prize pool divided by gross sales if every card sells; it is not a guaranteed return. Each draw removes one outcome, so remaining odds change as cards sell. Archived unsold prizes are no longer available.{demo ? ' Demo balances and rewards have no monetary value.' : ' Oracle fees and network gas are additional costs.'}</p>
 </div>;
}

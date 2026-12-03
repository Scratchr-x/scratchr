'use client';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { CardFace } from './ScratchCard';
import { currency, maxPrize, seriesNetwork, solanaWash, type Series } from '@/lib/model';
import { networks } from '@/lib/networks';

export default function DeckRow({ series, current, onSelect }: { series: Series; current: boolean; onSelect: () => void }) {
 const reduce = useReducedMotion();
 const x = useSpring(0, { stiffness: 220, damping: 32 });
 const y = useSpring(0, { stiffness: 220, damping: 32 });
 const light = useSpring(0, { stiffness: 180, damping: 28 });
 const turn = useSpring(0, { stiffness: 160, damping: 26 });
 const reset = () => { light.set(0); turn.set(0); };
 return <button className={`collection-row ${current ? 'current' : ''}`} onClick={onSelect} style={{ backgroundColor: series.color, backgroundImage: seriesNetwork(series) === 'solana' ? solanaWash : undefined }} onPointerMove={event => {
  if (reduce || event.pointerType !== 'mouse') return;
  const bounds = event.currentTarget.getBoundingClientRect();
  const pointerX = event.clientX - bounds.left;
  const pointerY = event.clientY - bounds.top;
  if (light.get() === 0) { x.jump(pointerX - 260); y.jump(pointerY - 200); }
  x.set(pointerX - 260); y.set(pointerY - 200); light.set(1);
  turn.set((Math.max(0, Math.min(1, pointerX / bounds.width)) - .5) * 8);
 }} onPointerLeave={reset} onPointerCancel={reset}>
  <motion.span className="deck-pointer-light" aria-hidden="true" style={{ x, y, opacity: reduce ? 0 : light }} />
  <span className="collection-name">{series.name}<small>{networks[seriesNetwork(series)].short} · {series.sold === series.supply ? 'SOLD OUT' : `${series.supply - series.sold} cards remaining`}</small></span>
  <motion.div className="mini-fan" aria-hidden="true" style={{ rotate: reduce ? 0 : turn }}><CardFace series={series} small /><CardFace series={series} small /></motion.div>
  <div className="collection-stat"><span>TOP PRIZE</span><strong>{maxPrize(series)} {currency(series)}</strong></div>
  <div className="collection-stat"><span>PER CARD</span><strong>{series.price} {currency(series)}</strong></div>
  <span className="collection-cta">View deck <ArrowUpRight /></span>
 </button>;
}

'use client';
import { useEffect, useRef, useState } from 'react';
import BrandLogo from './BrandLogo';
import { cardBackground, currency, maxPrize, seriesNetwork, slots, type Series, type Ticket } from '@/lib/model';
import NetworkMark from './NetworkMark';
import { ArrowUpRight, Check, Sparkle } from '@phosphor-icons/react';

export function CardFace({ series, index = 0, small = false }: { series: Series; index?: number; small?: boolean }) {
 const jackpot = maxPrize(series);
 return <div className={`card-face ${series.artwork ? 'has-artwork' : ''} ${small ? 'small' : ''}`} style={{ backgroundColor: series.color, backgroundImage: cardBackground(series) }}>
  <div className="card-top"><BrandLogo />{seriesNetwork(series) === 'solana' ? <NetworkMark network="solana" /> : <ArrowUpRight weight="bold" />}</div>
  <div className="card-title">{series.name}</div><div className="card-prize"><span>WIN UP TO</span><strong>{jackpot}</strong><span>{currency(series)}</span></div>
  <div className="card-cover-preview" style={{ left: `${series.x / 100}%`, top: `${series.y / 100}%`, width: `${series.width / 100}%`, height: `${series.height / 100}%` }}><div className="foil-pattern" /><span>GOOD THINGS<br />UNDER HERE.</span></div>
  <div className="card-bottom"><span>MATCH 3 TO WIN</span><span>#{String(index + 1).padStart(3, '0')}</span></div>
 </div>;
}
export function ScratchCard({ series, ticket, onComplete }: { series: Series; ticket: Ticket; onComplete: () => void }) {
 const canvas = useRef<HTMLCanvasElement>(null);
 const debris = useRef<HTMLDivElement>(null); const lastFlake = useRef(0);
 const pressed = useRef(false); const previous = useRef<{ x: number; y: number } | null>(null);
 const finished = useRef(false); const lastMeasure = useRef(0);
 const [progress, setProgress] = useState(ticket.revealed ? 100 : 0);
 const values = slots(ticket); const won = Number(ticket.prize) > 0;
 const finish = () => {
  if (finished.current) return;
  finished.current = true; setProgress(100);
  canvas.current?.getContext('2d')?.clearRect(0, 0, 640, 360);
  onComplete();
 };
 useEffect(() => {
  const c = canvas.current; if (!c) return;
  const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return;
  if (ticket.revealed) { finished.current = true; return; }
  const g = ctx.createLinearGradient(0, 0, 640, 360);
  g.addColorStop(0, '#bbc9cf'); g.addColorStop(.18, '#eee6ef'); g.addColorStop(.36, '#e1f0eb'); g.addColorStop(.52, '#faf1df'); g.addColorStop(.7, '#d1cfe8'); g.addColorStop(.87, '#f3e5e8'); g.addColorStop(1, '#bfd9d4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 360);
  ctx.save(); ctx.strokeStyle = '#9c91a5'; ctx.globalAlpha = .12; ctx.lineWidth = 2;
  for (let x = -360; x < 640; x += 22) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 360, 360); ctx.stroke(); }
  ctx.restore();
  // Stable visual grain; the financial result comes exclusively from the contract.
  for (let i = 0; i < 6000; i++) { ctx.fillStyle = i % 2 ? '#ffffff38' : '#82778c16'; ctx.fillRect((i * 71) % 640, (i * 113) % 360, 2, 1); }
  ctx.strokeStyle = '#685c761f'; ctx.lineWidth = 1;
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) ctx.strokeRect(col * 160 + 10, row * 180 + 10, 140, 160);
  ctx.fillStyle = '#263b2d'; ctx.textAlign = 'center'; ctx.font = '700 27px sans-serif'; ctx.fillText('A LITTLE SCRATCH.', 320, 164); ctx.fillText('A BIG POSSIBILITY.', 320, 203);
 }, [ticket.id, ticket.revealed]);
 const measure = () => {
  const ctx = canvas.current?.getContext('2d'); if (!ctx || finished.current) return;
  const { data } = ctx.getImageData(0, 0, 640, 360); let cleared = 0, sampled = 0;
  for (let y = 0; y < 360; y += 5) for (let x = 0; x < 640; x += 5) {
   const erased = data[(y * 640 + x) * 4 + 3] < 40;
   ++sampled; if (erased) ++cleared;
  }
  const percentage = Math.floor(cleared / sampled * 100); setProgress(percentage);
  if (percentage >= 80) finish();
 };
 useEffect(() => {
  const layer = debris.current;
  return () => { layer?.getAnimations({ subtree: true }).forEach(animation => animation.cancel()); layer?.replaceChildren(); };
 }, []);
 // Decorative foil fragments only; never used to determine a prize.
 const shed = (x: number, y: number) => {
  const layer = debris.current;
  if (!layer || matchMedia('(prefers-reduced-motion: reduce)').matches || performance.now() - lastFlake.current < 24) return;
  lastFlake.current = performance.now();
  const colors = ['#f1e5ed', '#d6e8df', '#e7dff4', '#f5ecd5', '#c5d9dd'];
  for (let i = 0; i < 4; i++) {
   if (layer.childElementCount >= 80) break;
   const flake = document.createElement('i'); const drift = (Math.random() - .5) * 110;
   const fall = 75 + Math.random() * 90; const spin = (Math.random() - .5) * 440;
   flake.className = 'foil-flake'; flake.style.left = `${x}px`; flake.style.top = `${y}px`;
   flake.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
   flake.style.width = `${6 + Math.random() * 6}px`; flake.style.height = `${4 + Math.random() * 5}px`;
   layer.appendChild(flake);
   const animation = flake.animate([
    { transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0 },
    { transform: `translate(${drift * .35}px, -12px) rotate(${spin * .3}deg)`, opacity: 1, offset: .25 },
    { transform: `translate(${drift * .8}px, ${fall * .65}px) rotate(${spin * .8}deg)`, opacity: .85, offset: .8 },
    { transform: `translate(${drift}px, ${fall}px) rotate(${spin}deg)`, opacity: 0, offset: 1 }
   ], { duration: 1250 + Math.random() * 350, easing: 'cubic-bezier(.25,.1,.65,1)' });
   animation.onfinish = () => flake.remove();
  }
 };
 const scratch = (e: React.PointerEvent<HTMLCanvasElement>) => {
  if (!pressed.current || finished.current) return;
  const c = canvas.current!; const bounds = c.getBoundingClientRect(); const ctx = c.getContext('2d'); if (!ctx) return;
  const point = { x: (e.clientX - bounds.left) / bounds.width * 640, y: (e.clientY - bounds.top) / bounds.height * 360 };
  const px = Math.max(0, Math.min(639, Math.round(point.x))); const py = Math.max(0, Math.min(359, Math.round(point.y)));
  if (ctx.getImageData(px, py, 1, 1).data[3] > 40) {
   const cardBounds = debris.current?.getBoundingClientRect();
   if (cardBounds) shed(e.clientX - cardBounds.left, e.clientY - cardBounds.top);
  }
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 80; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(previous.current?.x ?? point.x, previous.current?.y ?? point.y); ctx.lineTo(point.x, point.y); ctx.stroke();
  ctx.beginPath(); ctx.arc(point.x, point.y, 40, 0, Math.PI * 2); ctx.fill(); previous.current = point;
  if (performance.now() - lastMeasure.current > 90) { lastMeasure.current = performance.now(); measure(); }
 };
 return <div className="scratch-experience">
  <div className={`play-card ${series.artwork ? 'has-artwork' : ''}`} style={{ backgroundColor: series.color, backgroundImage: cardBackground(series) }}>
   <div className="card-top"><BrandLogo />{seriesNetwork(series) === 'solana' ? <NetworkMark network="solana" /> : <Sparkle weight="fill" />}</div><h3>{series.name}</h3><p>Match three amounts.<br />Make one yours.</p>
   <div className="scratch-zone" style={{ left: `${series.x / 100}%`, top: `${series.y / 100}%`, width: `${series.width / 100}%`, height: `${series.height / 100}%` }}>
    <div className="numbers" aria-hidden={progress < 100}>{values.map((v, i) => <div key={i} className={progress === 100 && won && v === ticket.prize ? 'matched' : ''}><strong>{v}</strong><span>{currency(series)}</span>{progress === 100 && won && v === ticket.prize && <Check weight="bold" />}</div>)}</div>
    {!ticket.revealed && <canvas ref={canvas} width={640} height={360} aria-label="Scratch coating. Drag to reveal, or use Auto scratch below." onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pressed.current = true; previous.current = null; scratch(e); }} onPointerMove={scratch} onPointerUp={() => { pressed.current = false; previous.current = null; measure(); }} onPointerCancel={() => { pressed.current = false; previous.current = null; measure(); }} />}
   </div><div className="foil-debris" ref={debris} aria-hidden="true" /><div className="card-bottom"><span>MATCH 3 TO WIN</span><span>#{ticket.id}</span></div>
  </div>
  <div className="scratch-progress"><div><span>{progress === 100 ? 'All revealed' : 'Keep scratching'}</span><strong>{progress}%</strong></div><div className="progress-track" role="progressbar" aria-label="Card scratched" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${progress / 100})` }} /></div></div>
  <button className="secondary auto-scratch" onClick={finish} disabled={progress === 100}>Auto scratch <Sparkle /></button>
  {progress === 100 && <p className="sr-only" role="status">{won ? `Three matching amounts: ${ticket.prize} ${currency(series)}.` : 'No matching triple.'}</p>}
 </div>;
}

import { formatEther, parseEther } from 'viem';
export type Tier = { amount: string; count: number; remaining?: number };
// A deck belongs to one network. Absent means Robinhood Chain, which keeps on-chain series and older saved demos valid.
export type NetworkId = 'robinhood' | 'solana';
export type Series = {
 id: number; name: string; artwork: string; background: string; lightBackground?: string; metadataURI: string; color: string;
 network?: NetworkId; tagline?: string;
 supply: number; sold: number; price: string; feeBps: number; reserve: string; liability: string; earnedFees: string;
 pendingRequest: string; x: number; y: number; width: number; height: number; archived: boolean; cancelled: boolean; tiers: Tier[];
};
export type Ticket = { id: number; seriesId: number; prize: string; seed: string; revealed: boolean; claimed: boolean };
export const initialAdmin = '0x21807c26Bbc2D525e00Ae076c69b0EA3A59C2db0';
export const seriesNetwork = (series: Pick<Series, 'network'>): NetworkId => series.network === 'solana' ? 'solana' : 'robinhood';
export const currency = (series: Pick<Series, 'network'>) => seriesNetwork(series) === 'solana' ? 'SOL' : 'ETH';
// Flat cards on Solana use its green-to-violet wash; supplied artwork always wins.
export const solanaWash = 'linear-gradient(160deg,#14f195 0%,#62e3c0 48%,#b79cff 100%)';
export const cardBackground = (series: Pick<Series, 'artwork' | 'network'>) => series.artwork ? `url(${JSON.stringify(series.artwork)})` : seriesNetwork(series) === 'solana' ? solanaWash : undefined;
// Draft amounts are rendered while they are being typed, so an unparsable value counts as zero instead of throwing.
const amountOrZero = (value: string) => { try { return parseEther(value); } catch { return 0n; } };
export function maxPrize(series: Series) { return series.tiers.reduce((best, tier) => amountOrZero(tier.amount) > amountOrZero(best) ? tier.amount : best, '0'); }
export function winOdds(series: Series) {
 const cards = series.supply - series.sold;
 const known = series.sold === 0 || series.tiers.every(t => t.remaining !== undefined);
 const winners = known ? series.tiers.reduce((sum, t) => sum + (t.remaining ?? t.count), 0) : null;
 const chance = cards > 0 && !series.archived && !series.cancelled && winners !== null ? winners / cards * 100 : null;
 return { cards, winners, chance };
}
export function deckInk(color: string) {
 const luminance = (hex: string) => {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
 };
 if (!/^#[0-9a-f]{6}$/i.test(color)) return '#18251c';
 const bg = luminance(color);
 for (const ink of ['#18251c', '#edf3e7']) {
  const fg = luminance(ink);
  if ((Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05) >= 4.5) return ink;
 }
 return bg > .181 ? '#030503' : '#fefffc';
}
export function money(value: string | bigint) { return typeof value === 'bigint' ? formatEther(value) : value; }
export function economics(supply: number, price: string, feeBps: number, tiers: Tier[], fundingPercent: number) {
 if (!Number.isSafeInteger(supply) || supply < 1 || supply > 100000) throw new Error('Card count must be 1 to 100,000.');
 if (!Number.isInteger(feeBps) || feeBps < 0 || feeBps > 5000) throw new Error('Treasury share must be 0 to 50%.');
 if (!Number.isInteger(fundingPercent) || fundingPercent < 50 || fundingPercent > 100) throw new Error('Initial funding must be 50 to 100%.');
 if (!tiers.length || tiers.length > 16) throw new Error('Add 1 to 16 prize tiers.');
 const toWei = (s: string) => { if (!/^(0|[1-9]\d*)(\.\d{1,18})?$/.test(s)) throw new Error('Enter an amount with at most 18 decimals.'); return parseEther(s); };
 const unit = toWei(price); if (unit <= 0n) throw new Error('Price must be greater than zero.');
 let winners = 0; let prizes = 0n; const amounts = new Set<string>();
 for (const t of tiers) {
  const amount = toWei(t.amount);
  if (amount <= 0n || !Number.isSafeInteger(t.count) || t.count < 1) throw new Error('Each prize needs a positive amount and whole card count.');
  if (amounts.has(amount.toString())) throw new Error('Combine duplicate prize amounts.');
  amounts.add(amount.toString()); winners += t.count; prizes += amount * BigInt(t.count);
 }
 if (winners > supply) throw new Error('Winning cards exceed the series size.');
 const revenue = unit * BigInt(supply); const fees = unit * BigInt(feeBps) / 10000n * BigInt(supply);
 // Match the contract coverage calculation; earned fees round down independently per ticket.
 const net = revenue * BigInt(10000 - feeBps) / 10000n;
 const initialFunding = (prizes * BigInt(fundingPercent) + 99n) / 100n;
 return { revenue, fees, net, prizes, initialFunding, margin: net - prizes, winners, losses: supply - winners, viable: net >= prizes, deficit: prizes - initialFunding };
}
const sample = (id: number, name: string, color: string, price: string, tiers: Tier[], supply = 400): Series => {
 const feeBps = 1000, e = economics(supply, price, feeBps, tiers, 50);
 return { id, name, color, price, tiers: tiers.map(t => ({ ...t, remaining: t.count })), supply, sold: 0, feeBps, reserve: money(e.initialFunding), liability: money(e.prizes), earnedFees: '0', pendingRequest: '0', artwork: '', background: '', metadataURI: '', x: 800, y: 5700, width: 8400, height: 2400, archived: false, cancelled: false };
};
export const demoSeries: Series[] = [
 { ...sample(1, 'The Sheriff’s Vault', '#c3f53c', '0.01', [{ amount: '0.05', count: 1417 }, { amount: '0.10', count: 470 }], 15000), artwork: '/cards/the-sheriffs-vault.webp', background: '/cards/the-sheriffs-vault-bg.webp', lightBackground: '/cards/the-sheriffs-vault-bg-l.webp' },
 { ...sample(2, 'Marshland Escape', '#87bda0', '0.005', [{ amount: '0.025', count: 1360 }, { amount: '0.05', count: 410 }, { amount: '0.25', count: 30 }], 16100), artwork: '/cards/marshland-escape.webp', background: '/cards/marshland-escape-bg.webp', lightBackground: '/cards/marshland-escape-bg-l.webp' },
 sample(3, 'Pocket Change', '#e5e99c', '0.001', [{ amount: '0.05', count: 1 }, { amount: '0.005', count: 20 }, { amount: '0.001', count: 150 }]),
 // Solana demo deck. Simulated like every demo deck: no Solana program exists and no SOL moves.
 { ...sample(4, 'Sherwood Sanctuary', '#14f195', '0.07', [{ amount: '7', count: 12 }, { amount: '1.4', count: 64 }, { amount: '0.70', count: 244 }, { amount: '0.35', count: 814 }], 12000), artwork: '/cards/sherwood-sanctuary.webp', background: '/cards/sherwood-sanctuary-bg.webp', lightBackground: '/cards/sherwood-sanctuary-bg-l.webp', network: 'solana', tagline: 'Scratch for a chance to turn 0.07 SOL into up to 7 SOL. One scratch, up to 100X your ticket.' }
];
// Decks added to the built-in demo after someone already saved local demo state.
const addedDemoDecks = demoSeries.filter(s => s.id > 3);
// Bundled deck art moved from PNG/JPEG to WebP copies of the same size; saved demos still point at the old files.
const bundledArt = (url?: string) => url?.replace(/^(\/cards\/(?:the-sheriffs-vault|marshland-escape|sherwood-sanctuary)(?:-bg(?:-l)?)?)\.(?:png|jpg)$/, '$1.webp');
export function withBuiltInDemoDecks(saved: Series[]): Series[] {
 const result: Series[] = saved.map(s => ({ ...s, artwork: bundledArt(s.artwork) ?? '', background: bundledArt(s.background) ?? '', lightBackground: bundledArt(s.lightBackground) }));
 for (const deck of addedDemoDecks) {
  const index = result.findIndex(s => s.name === deck.name && seriesNetwork(s) === seriesNetwork(deck));
  // A locally created series may already hold this id; the built-in deck then takes the next free one.
  if (index < 0) result.push({ ...structuredClone(deck), id: result.some(s => s.id === deck.id) ? Math.max(...result.map(s => s.id)) + 1 : deck.id });
  else if (!result[index].artwork && !result[index].background) result[index] = { ...result[index], artwork: deck.artwork, background: deck.background, lightBackground: deck.lightBackground, tagline: deck.tagline };
 }
 return result;
}
// Only the original local demo is migrated; purchased cards keep their allocated prizes.
// Saved demo state from the retired preview host pointed at absolute URLs there; the same files ship in /public.
const retiredDemoHost = /^https:\/\/jazz-scratchr\.vercel\.app(?=\/cards\/)/;
export function refreshDemoSeries(saved: Series, tickets: Ticket[]): Series {
 if (saved.id !== 1 && saved.id !== 2) return saved;
 const current = demoSeries[saved.id - 1];
 const series = { ...saved, artwork: bundledArt(saved.artwork.replace(retiredDemoHost, '')) ?? '', background: bundledArt(saved.background.replace(retiredDemoHost, '')) ?? '', lightBackground: bundledArt(saved.lightBackground) };
 const oldArtwork = series.artwork === '/cards/the-sheriffs-vault-bg.webp' && series.background === '/cards/the-sheriffs-vault.webp';
 const withLight = !series.lightBackground && series.background === current.background ? { ...series, lightBackground: current.lightBackground } : series;
 const updated = series.name === 'The Green Room' || (series.id === 2 && series.name === 'After Hours') || oldArtwork ? { ...series, name: current.name, artwork: current.artwork, background: current.background, lightBackground: current.lightBackground } : withLight;
 const originalPrice = series.id === 1 ? '0.002' : '0.005';
 if (updated.supply !== 400 || updated.price !== originalPrice || ![current.name, "The Sheriff's Vault"].includes(updated.name)) return updated;
 const owned = tickets.filter(t => t.seriesId === series.id);
 const tiers = current.tiers.map(tier => ({ ...tier, remaining: tier.count - owned.filter(t => parseEther(t.prize) === parseEther(tier.amount)).length }));
 const oldPool = series.tiers.reduce((total, tier) => total + parseEther(tier.amount) * BigInt(tier.count), 0n);
 const newPool = tiers.reduce((total, tier) => total + parseEther(tier.amount) * BigInt(tier.count), 0n);
 const remainingPool = updated.archived ? 0n : tiers.reduce((total, tier) => total + parseEther(tier.amount) * BigInt(tier.remaining), 0n);
 const owed = owned.filter(t => !t.claimed).reduce((total, t) => total + parseEther(t.prize), 0n);
 return { ...updated, supply: current.supply, price: current.price, tiers,
  reserve: money(parseEther(series.reserve) + (newPool - oldPool) / 2n), liability: money(remainingPool + owed) };
}

export function slots(ticket: Ticket): string[] {
 // Seed only arranges already allocated values. This is not prize randomness.
 let seed = BigInt(ticket.seed); const next = () => { seed = (seed * 6364136223846793005n + 1442695040888963407n) & ((1n << 64n) - 1n); return seed; };
 const won = parseEther(ticket.prize) > 0n;
 const result: string[] = won ? [ticket.prize, ticket.prize, ticket.prize] : [];
 const used = new Set(result);
 for (let i = 1; result.length < 8; ++i) {
  const amount = formatEther(BigInt(i) * 100000000000000n);
  if (!used.has(amount)) { result.push(amount); used.add(amount); }
 }
 for (let i = result.length - 1; i > 0; --i) { const j = Number(next() % BigInt(i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
 return result;
}

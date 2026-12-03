import 'server-only';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { BaseError, ContractFunctionRevertedError, isAddress, type Abi, type Address } from 'viem';
import { chain, contractAddress, demo, publicClient } from './chain';
import { scratchrAbi } from './abi';
import { deckInk, money, type Series, type Ticket } from './model';
import type { NftAssets, NftCard } from './nft-render';

export class NftMediaError extends Error {
 constructor(message: string, public status: number) { super(message); }
}
export function nftOrigin(requestURL: string) {
 return new URL(process.env.NEXT_PUBLIC_SITE_URL || requestURL).origin;
}
export async function readNft(chainId: string, address: string, tokenId: string): Promise<NftCard> {
 if (!/^\d+$/.test(chainId) || Number(chainId) !== chain.id || !isAddress(address) || !/^[1-9]\d{0,15}$/.test(tokenId) || BigInt(tokenId) > BigInt(Number.MAX_SAFE_INTEGER)) throw new NftMediaError('Unknown NFT.', 404);
 const supported = [contractAddress, ...(process.env.NFT_ADDITIONAL_CONTRACTS || '').split(',').map(value => value.trim())].filter(value => isAddress(value)).map(value => value.toLowerCase());
 if (!supported.includes(address.toLowerCase())) throw new NftMediaError(demo ? 'No live NFT contract is configured.' : 'Unknown NFT contract.', demo ? 503 : 404);
 const blockNumber = await publicClient.getBlockNumber();
 const read = (functionName: string, args: readonly unknown[]) => publicClient.readContract({ address: address as Address, abi: scratchrAbi as Abi, functionName, args, blockNumber });
 try { await read('ownerOf', [BigInt(tokenId)]); }
 catch (e) { if (e instanceof BaseError && e.walk(cause => cause instanceof ContractFunctionRevertedError) instanceof ContractFunctionRevertedError) throw new NftMediaError('NFT not minted.', 404); throw e; }
 const t = await read('tickets', [BigInt(tokenId)]) as [bigint, bigint, bigint, boolean, boolean];
 const [stored, tiers] = await Promise.all([read('getSeries', [t[0]]), read('getTiers', [t[0]])]);
 const s = stored as Omit<Series, 'id' | 'tiers' | 'supply' | 'sold' | 'price' | 'reserve' | 'liability' | 'earnedFees' | 'pendingRequest'> & { supply: bigint; sold: bigint; price: bigint; reserve: bigint; liability: bigint; earnedFees: bigint; pendingRequest: bigint };
 const series: Series = { ...s, id: Number(t[0]), supply: Number(s.supply), sold: Number(s.sold), price: money(s.price), reserve: money(s.reserve), liability: money(s.liability), earnedFees: money(s.earnedFees), pendingRequest: String(s.pendingRequest), tiers: (tiers as { amount: bigint; total: bigint; remaining: bigint }[]).filter(tier => tier.amount > 0n).map(tier => ({ amount: money(tier.amount), count: Number(tier.total), remaining: Number(tier.remaining) })) };
 const ticket: Ticket = { id: Number(tokenId), seriesId: Number(t[0]), prize: money(t[1]), seed: String(t[2]), revealed: t[3], claimed: t[4] };
 return { series, ticket };
}
async function publicFile(filePath: string, maxBytes: number) {
 const root = await realpath(path.join(process.cwd(), 'public'));
 const target = await realpath(path.resolve(root, '.' + filePath));
 if (!target.startsWith(root + path.sep)) throw new NftMediaError('Invalid asset path.', 400);
 if ((await stat(target)).size > maxBytes) throw new NftMediaError('NFT asset exceeds the size limit.', 422);
 return readFile(target);
}
function rasterMime(data: Uint8Array) {
 if (data[0] === 137 && data[1] === 80 && data[2] === 78 && data[3] === 71) return 'image/png';
 if (data[0] === 255 && data[1] === 216 && data[2] === 255) return 'image/jpeg';
 if (Buffer.from(data.subarray(0, 4)).toString() === 'RIFF' && Buffer.from(data.subarray(8, 12)).toString() === 'WEBP') return 'image/webp';
 throw new NftMediaError('Card artwork must be PNG, JPEG or WebP.', 422);
}
export async function nftAssets(card: NftCard, origin: string): Promise<NftAssets> {
 const [logo, font] = await Promise.all([
  publicFile(card.series.artwork || ['#edf3e7', '#fefffc'].includes(deckInk(card.series.color)) ? '/brand/scratchr-logo.svg' : '/brand/scratchr-logo-light.svg', 512 * 1024),
  publicFile('/fonts/geist-latin.woff2', 512 * 1024)
 ]);
 let artwork = '';
 if (card.series.artwork) {
  const url = new URL(card.series.artwork);
  if (url.protocol !== 'https:' || url.username || url.password) throw new NftMediaError('Use an HTTPS artwork URL.', 422);
  let data: Uint8Array;
  if (url.origin === origin) {
   data = await publicFile(decodeURIComponent(url.pathname), 2 * 1024 * 1024);
  } else {
   // Owner artwork must be explicitly allowlisted; never fetch arbitrary on-chain URLs.
   const allowed = (process.env.NFT_ASSET_HOSTS || '').split(',').map(host => host.trim().toLowerCase()).filter(Boolean);
   if (!allowed.includes(url.host.toLowerCase())) throw new NftMediaError('Artwork host is not enabled for NFT rendering.', 422);
   const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000), cache: 'no-store' });
   if (!response.ok || !response.body) throw new NftMediaError('Artwork is unavailable.', 503);
   const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
   while (true) { const next = await reader.read(); if (next.done) break; size += next.value.byteLength; if (size > 2 * 1024 * 1024) { await reader.cancel(); throw new NftMediaError('Card artwork exceeds 2 MB.', 422); } chunks.push(next.value); }
   data = Buffer.concat(chunks);
  }
  artwork = `data:${rasterMime(data)};base64,${Buffer.from(data).toString('base64')}`;
 }
 return { artwork, logo: `data:image/svg+xml;base64,${logo.toString('base64')}`, font: `data:font/woff2;base64,${font.toString('base64')}` };
}

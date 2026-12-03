import { createHash } from 'node:crypto';
import { nftAssets, nftOrigin, readNft, NftMediaError } from '@/lib/nft-server';
import { nftHtml, nftSvg, nftPlayerScript } from '@/lib/nft-render';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{ chainId: string; address: string; asset: string }> }) {
 const { chainId, address, asset } = await context.params;
 const match = /^([1-9]\d{0,15})\.(json|svg|html)$/.exec(asset);
 const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
 if (!match) return new Response('Unknown NFT media.', { status: 404, headers });
 try {
  const card = await readNft(chainId, address, match[1]);
  const origin = nftOrigin(request.url);
  const base = `${origin}/api/nft/${chainId}/${address.toLowerCase()}/${match[1]}`;
  if (match[2] === 'json') return Response.json({
   name: `${card.series.name} #${card.ticket.id}`,
   description: 'Scratchr NFT scratch card. Match three amounts to win the allocated prize. Results are public on-chain after allocation. Reveal and claim transactions require the current owner on Scratchr.',
   image: `${base}.svg`, animation_url: `${base}.html`, external_url: `${origin}/?card=${card.ticket.id}&contract=${address.toLowerCase()}&chainId=${chainId}`,
   attributes: [
    { trait_type: 'Series', value: card.series.name },
    { trait_type: 'Card number', value: card.ticket.id },
    { trait_type: 'On-chain reveal', value: card.ticket.revealed ? 'Revealed' : 'Unrevealed' },
    { trait_type: 'Reward claimed', value: card.ticket.claimed ? 'Yes' : 'No' }
   ]
  }, { headers });
  const assets = await nftAssets(card, origin);
  if (match[2] === 'svg') return new Response(nftSvg(card, assets), { headers: { ...headers, 'Content-Type': 'image/svg+xml; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; sandbox" } });
  const link = `${origin}/?card=${card.ticket.id}&contract=${address.toLowerCase()}&chainId=${chainId}`;
  const hash = createHash('sha256').update(nftPlayerScript).digest('base64');
  return new Response(nftHtml(card, assets, link), { headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; script-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox` } });
 } catch (e) {
  return new Response(e instanceof NftMediaError ? e.message : 'NFT media is temporarily unavailable.', { status: e instanceof NftMediaError ? e.status : 503, headers });
 }
}

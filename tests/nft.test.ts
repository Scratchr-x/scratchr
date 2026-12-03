import test from 'node:test';
import assert from 'node:assert/strict';
import { demoSeries, type Ticket } from '../lib/model';
import { nftHtml, nftSvg, nftPlayerScript } from '../lib/nft-render';
const assets = { artwork: '', logo: 'data:image/svg+xml;base64,PHN2Zy8+', font: 'data:font/woff2;base64,AA==' };
const ticket: Ticket = { id: 12, seriesId: 1, prize: '0.001', seed: '12345', revealed: false, claimed: false };
test('NFT media escapes owner-controlled strings without introducing executable markup', () => {
 const series = { ...demoSeries[0], name: '</script><script>alert("x")</script>&' };
 const original = structuredClone(ticket);
 const svg = nftSvg({ series, ticket }, assets);
 const html = nftHtml({ series, ticket }, assets, 'https://example.com/?card=12');
 assert.ok(!svg.includes('<script>'));
 assert.ok(!html.includes('<script>alert('));
 assert.ok(svg.includes('&lt;/script&gt;'));
 assert.equal(html.split('<script>').length, 2);
 assert.ok(html.includes(nftPlayerScript));
 assert.deepEqual(ticket, original);
});
test('revealed and claimed NFTs retain their allocated display result', () => {
 const card = { series: demoSeries[0], ticket: { ...ticket, revealed: true, claimed: true } };
 const svg = nftSvg(card, assets);
 const html = nftHtml(card, assets, 'https://example.com');
 assert.ok(svg.includes('REWARD CLAIMED'));
 assert.ok(!svg.includes('GOOD THINGS'));
 assert.ok(html.includes('data-revealed="true"'));
 assert.ok(html.includes('0.001 ETH · Reward claimed'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckInk, winOdds, economics, slots, demoSeries, type Series } from '../lib/model';
test('ETH accounting is exact and initial funding rounds up', () => {
 const e = economics(3, '0.000000000000000003', 1000, [{ amount: '0.000000000000000005', count: 1 }], 50);
 assert.equal(e.prizes, 5n); assert.equal(e.initialFunding, 3n); assert.equal(e.revenue, 9n); assert.equal(e.viable, true);
});
test('Reject invalid supply, duplicate tiers, excessive winners and invalid decimals', () => {
 for (const f of [() => economics(1.5,'1',1000,[{amount:'1',count:1}],50), () => economics(2,'1',1000,[{amount:'1',count:1},{amount:'1.0',count:1}],50), () => economics(2,'1',1000,[{amount:'1',count:3}],50), () => economics(2,'1e-3',1000,[{amount:'1',count:1}],50), () => economics(2,'1',1000,[{amount:'1',count:1}],49)]) assert.throws(f);
 assert.equal(economics(2,'0.1',1000,[{amount:'1',count:1}],50).viable,false);
});
test('Winning layouts have exactly one triple; losing layouts have no triple, across many seeds', () => {
 for (let seed=0; seed<1000; seed++) for (const prize of ['0','0.001','0.0001','0.1']) {
  const values=slots({id:seed,seriesId:1,prize,seed:String(seed),revealed:false,claimed:false});
  const counts=new Map<string,number>(); for(const v of values) counts.set(v,(counts.get(v)||0)+1);
  assert.equal(values.length,8); assert.equal([...counts.values()].filter(v=>v>=3).length,prize==='0'?0:1);
  if(prize!=='0') assert.equal(counts.get(prize),3);
 }
});
test('Every demo series covers prizes after treasury deductions',()=>{ for(const s of demoSeries) assert.equal(economics(s.supply,s.price,s.feeBps,s.tiers,50).viable,true); });

test('Win odds use remaining outcomes, including zero wins and unavailable inventory', () => {
 // A fixed 400-card deck, independent of the shipped demo decks.
 const s: Series = { ...structuredClone(demoSeries[0]), supply: 400, sold: 0, tiers: [{ amount: '0.1', count: 1, remaining: 1 }, { amount: '0.01', count: 12, remaining: 12 }, { amount: '0.001', count: 100, remaining: 100 }] };
 assert.ok(Math.abs(winOdds(s).chance! - 28.25) < 1e-10);
 s.sold = 100; s.tiers = s.tiers.map(t => ({ ...t, remaining: t.amount === '0.001' ? 40 : 0 }));
 assert.equal(winOdds(s).chance, 40 / 300 * 100);
 s.tiers.forEach(t => t.remaining = 0); assert.equal(winOdds(s).chance, 0);
 s.sold = s.supply; assert.equal(winOdds(s).chance, null);
 s.sold = 1; delete s.tiers[0].remaining; assert.equal(winOdds(s).chance, null);
 s.archived = true; assert.equal(winOdds(s).chance, null);
});
test('Deck labels remain readable on both light and dark artwork colors', () => {
 assert.equal(deckInk('#c3f53c'), '#18251c');
 assert.equal(deckInk('#101810'), '#edf3e7');
 assert.equal(deckInk('invalid'), '#18251c');
});

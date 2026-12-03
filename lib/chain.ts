import { createPublicClient, createWalletClient, custom, defineChain, http, isAddress, type Address, type EIP1193Provider, type Abi } from 'viem';
import { scratchrAbi } from './abi';
import { money, type Series, type Ticket } from './model';
const network = process.env.NEXT_PUBLIC_NETWORK || 'testnet';
if (!['testnet', 'mainnet'].includes(network)) throw new Error('NEXT_PUBLIC_NETWORK must be testnet or mainnet.');
export const chain = defineChain({ id: network === 'mainnet' ? 4663 : 46630, name: `Robinhood Chain${network === 'mainnet' ? '' : ' Testnet'}`, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: { default: { http: [process.env.NEXT_PUBLIC_RPC_URL || `https://rpc.${network}.chain.robinhood.com`] } }, blockExplorers: { default: { name: 'Blockscout', url: `https://explorer.${network}.chain.robinhood.com` } }, testnet: network !== 'mainnet' });
const configured = process.env.NEXT_PUBLIC_SCRATCHR_ADDRESS || '';
if (configured && !isAddress(configured)) throw new Error('Invalid NEXT_PUBLIC_SCRATCHR_ADDRESS.');
export const contractAddress = configured as Address;
export const demo = !configured;
export const publicClient = createPublicClient({ chain, transport: http() });
export type WalletProvider = EIP1193Provider & { on?: (event: string, handler: (...args: unknown[]) => void) => void; removeListener?: (event: string, handler: (...args: unknown[]) => void) => void };
declare global { interface Window { ethereum?: WalletProvider } }
export function wallet() {
 if (!window.ethereum) throw new Error('Install an Ethereum wallet such as MetaMask to connect.');
 return createWalletClient({ chain, transport: custom(window.ethereum) });
}
export async function ensureChain() {
 const w = wallet();
 try { await w.switchChain({ id: chain.id }); } catch (e) {
  const err = e as { code?: number; cause?: { code?: number } };
  if (err.code !== 4902 && err.cause?.code !== 4902) throw e;
  await w.addChain({ chain }); await w.switchChain({ id: chain.id });
 }
}
export async function readSnapshot(account?: Address) {
 const read = (functionName: string, args?: readonly unknown[]) => publicClient.readContract({ address: contractAddress, abi: scratchrAbi as Abi, functionName, args });
 const [count, owner, pendingOwner, router, inviteOnly] = await Promise.all([read('seriesCount'), read('owner'), read('pendingOwner'), read('router'), read('inviteOnly')]);
 if (Number(count) > 1000) throw new Error('This deployment needs a paginated series indexer (over 1,000 series).');
 const series: Series[] = await Promise.all(Array.from({ length: Number(count) }, async (_, i) => {
  const [s, tiers] = await Promise.all([read('getSeries', [BigInt(i + 1)]), read('getTiers', [BigInt(i + 1)])]);
  const row = s as Omit<Series, 'id' | 'tiers' | 'supply' | 'sold' | 'price' | 'reserve' | 'liability' | 'earnedFees' | 'pendingRequest'> & { supply: bigint; sold: bigint; price: bigint; reserve: bigint; liability: bigint; earnedFees: bigint; pendingRequest: bigint };
  return { ...row, id: i + 1, supply: Number(row.supply), sold: Number(row.sold), price: money(row.price), reserve: money(row.reserve), liability: money(row.liability), earnedFees: money(row.earnedFees), pendingRequest: row.pendingRequest.toString(), tiers: (tiers as { amount: bigint; remaining: bigint; total: bigint }[]).filter(t => t.amount > 0n).map(t => ({ amount: money(t.amount), count: Number(t.total), remaining: Number(t.remaining) })) };
 }));
 const tickets: Ticket[] = [];
 if (account) {
  const balance = Number(await read('balanceOf', [account]));
  if (balance > 1000) throw new Error('This wallet needs a paginated NFT indexer (over 1,000 cards).');
  const rows = await Promise.all(Array.from({ length: balance }, async (_, i) => {
   const id = await read('tokenOfOwnerByIndex', [account, BigInt(i)]) as bigint;
   const t = await read('tickets', [id]) as [bigint, bigint, bigint, boolean, boolean];
   return { id: Number(id), seriesId: Number(t[0]), prize: money(t[1]), seed: t[2].toString(), revealed: t[3], claimed: t[4] };
  })); tickets.push(...rows);
 }
 const oracleFee = await publicClient.readContract({ address: router as Address, abi: [{ type: 'function', name: 'requestFee', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] }], functionName: 'requestFee' });
 const allowed = account ? await read('allowedPlayers', [account]) as boolean : false;
 return { inviteOnly: inviteOnly as boolean, allowed, series, tickets, owner: owner as Address, pendingOwner: pendingOwner as Address, oracleFee };
}
export async function transact(account: Address, functionName: string, args: readonly unknown[] = [], value = 0n) {
 await ensureChain();
 const { request } = await publicClient.simulateContract({ account, address: contractAddress, abi: scratchrAbi as Abi, functionName, args, value });
 const hash = await wallet().writeContract(request);
 const receipt = await publicClient.waitForTransactionReceipt({ hash });
 if (receipt.status !== 'success') throw new Error('The transaction reverted. No change was applied.');
 return hash;
}
export function nftMetadataTemplate(origin: string) {
 const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || origin).origin;
 return `${site}/api/nft/${chain.id}/${contractAddress || 'demo'}/{id}.json`;
}

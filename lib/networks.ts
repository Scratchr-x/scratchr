import { chain } from './chain';
import type { NetworkId } from './model';

// Solana decks are demo-only: the site reads a Devnet balance and never sends a Solana transaction.
export const solanaCluster = 'devnet';
export const solanaRpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
export const networks: Record<NetworkId, { name: string; short: string; symbol: string; decimals: number; detail: string; docs: string }> = {
 robinhood: { name: chain.testnet ? 'Robinhood Testnet' : 'Robinhood Chain', short: 'Robinhood', symbol: 'ETH', decimals: 18, detail: `Chain ID ${chain.id} · ETH`, docs: 'https://docs.robinhood.com/chain/' },
 solana: { name: 'Solana Devnet', short: 'Solana', symbol: 'SOL', decimals: 9, detail: 'Devnet · SOL', docs: 'https://solana.com/docs' }
};

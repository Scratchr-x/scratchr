import { solanaRpcUrl } from './networks';

type SolanaKey = { toString(): string };
export type SolanaProvider = {
 publicKey?: SolanaKey | null;
 connect: (options?: { onlyIfTrusted?: boolean }) => Promise<unknown>;
 disconnect?: () => Promise<void>;
 on?: (event: string, handler: (...args: unknown[]) => void) => void;
 removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
};
declare global { interface Window { phantom?: { solana?: SolanaProvider }; solana?: SolanaProvider; solflare?: SolanaProvider; backpack?: SolanaProvider } }

export const isSolanaAddress = (value: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value);
export const findSolanaWallet = (): SolanaProvider | undefined => typeof window === 'undefined' ? undefined : window.phantom?.solana || window.solflare || window.backpack || window.solana;
export function solanaWallet() {
 const provider = findSolanaWallet();
 if (!provider) throw new Error('Install a Solana wallet such as Phantom to connect.');
 return provider;
}
export async function connectSolana() {
 const provider = solanaWallet();
 const result = await provider.connect() as { publicKey?: SolanaKey } | boolean | undefined;
 const key = (typeof result === 'object' && result?.publicKey) || provider.publicKey;
 const address = key?.toString() || '';
 if (!isSolanaAddress(address)) throw new Error('No Solana account was selected.');
 return address;
}
// Read-only JSON-RPC call; lamports are integers and stay below 2^53.
export async function solanaBalance(address: string) {
 if (!isSolanaAddress(address)) throw new Error('Invalid Solana address.');
 const response = await fetch(solanaRpcUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getBalance', params: [address, { commitment: 'confirmed' }] }) });
 if (!response.ok) throw new Error('Solana balance unavailable.');
 const lamports = (await response.json())?.result?.value;
 if (!Number.isSafeInteger(lamports) || lamports < 0) throw new Error('Solana balance unavailable.');
 return BigInt(lamports);
}

import type { NetworkId } from '@/lib/model';

export default function NetworkMark({ network }: { network: NetworkId }) {
 return network === 'solana'
  ? <span className="network-monogram solana" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 4.6h12.3l-2.7 2.8H4.5z" /><path d="M4.5 10.6h12.3l2.7 2.8H7.2z" /><path d="M7.2 16.6h12.3l-2.7 2.8H4.5z" /></svg></span>
  : <span className="network-monogram" aria-hidden="true">R</span>;
}

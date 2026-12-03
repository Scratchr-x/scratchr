'use client';
import { useEffect, useState } from 'react';
import { chain, nftMetadataTemplate } from '@/lib/chain';
import { type Series, type Ticket } from '@/lib/model';
import { nftHtml } from '@/lib/nft-render';
import { loadNftPreviewAssets } from '@/lib/nft-preview';

export default function NftMediaLink({ series, ticket, demo }: { series: Series; ticket: Ticket; demo: boolean }) {
 const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL || '');
 useEffect(() => { setOrigin(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin); }, []);
 const [opening, setOpening] = useState(false); const [error, setError] = useState('');
 const preview = async () => {
  const tab = window.open('', '_blank');
  if (!tab) { setError('Allow a new tab to open the NFT preview.'); return; }
  tab.opener = null; setOpening(true); setError('');
  try {
   const assets = await loadNftPreviewAssets(series);
   const url = URL.createObjectURL(new Blob([nftHtml({ series, ticket }, assets, window.location.origin, true)], { type: 'text/html' }));
   tab.location.replace(url); setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { tab.close(); setError((e as Error).message); } finally { setOpening(false); }
 };
 return <div className="nft-media-link">{demo ? <button className="text-button" disabled={opening} onClick={preview}>{opening ? 'Preparing preview…' : 'Interactive NFT preview ↗'}</button> : <a href={origin ? nftMetadataTemplate(origin).replace('{id}.json', `${ticket.id}.html`) : undefined} target="_blank" rel="noreferrer">Interactive NFT ↗ <span className="sr-only">Card {ticket.id} on chain {chain.id}</span></a>}{error && <p className="error" role="alert">{error}</p>}</div>;
}

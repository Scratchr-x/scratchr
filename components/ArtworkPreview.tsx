'use client';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { CardFace } from './ScratchCard';
import type { Series } from '@/lib/model';
import { nftHtml } from '@/lib/nft-render';
import { loadNftPreviewAssets } from '@/lib/nft-preview';

function NftArtworkPreview({ series }: { series: Series }) {
 const [preview, setPreview] = useState({ html: '', error: '' });
 useEffect(() => {
  let active = true;
  setPreview({ html: '', error: '' });
  const timer = window.setTimeout(() => {
   loadNftPreviewAssets(series).then(assets => {
    // A fixed sample illustrates the media; it never represents a minted NFT or allocated prize.
    const ticket = { id: 1, seriesId: series.id, prize: '0', seed: '0', revealed: false, claimed: false };
    if (active) setPreview({ html: nftHtml({ series, ticket }, assets, window.location.origin, true), error: '' });
   }).catch((error: Error) => { if (active) setPreview({ html: '', error: error.message }); });
  }, 300);
  return () => { active = false; window.clearTimeout(timer); };
 }, [series.id, series.name, series.artwork, series.color, series.x, series.y, series.width, series.height, series.tiers]);
 return preview.html ? <iframe title={`${series.name} interactive NFT sample`} srcDoc={preview.html} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" /> : <p className={preview.error ? 'error' : 'helper'} role="status">{preview.error || 'Preparing NFT preview…'}</p>;
}

export default function ArtworkPreview({ series, className = '' }: { series: Series; className?: string }) {
 const previewId = useId();
 const [previewTab, setPreviewTab] = useState<'website' | 'nft'>('website');
 return <div className={`series-artwork-preview ${className}`} style={{ '--preview-dark-bg': series.background ? `url(${JSON.stringify(series.background)})` : 'none', '--preview-light-bg': (series.lightBackground || series.background) ? `url(${JSON.stringify(series.lightBackground || series.background)})` : 'none' } as CSSProperties}>
  <div className="artwork-preview-tabs" role="tablist" aria-label="Artwork preview">
   {(['website', 'nft'] as const).map((tab, index) => <button key={tab} type="button" role="tab" id={`${previewId}-${tab}`} aria-selected={previewTab === tab} aria-controls={`${previewId}-panel`} tabIndex={previewTab === tab ? 0 : -1} onClick={() => setPreviewTab(tab)} onKeyDown={event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
    setPreviewTab(next === 0 ? 'website' : 'nft');
    (event.currentTarget.parentElement?.children[next] as HTMLButtonElement)?.focus();
   }}>{tab === 'website' ? 'Website' : 'NFT'}</button>)}
  </div>
  <div className="artwork-preview-panel" id={`${previewId}-panel`} role="tabpanel" aria-labelledby={`${previewId}-${previewTab}`} tabIndex={0}>
   {previewTab === 'website' ? <svg className="series-artwork-canvas" viewBox="0 0 220 391.111111" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${series.name} website preview`}><foreignObject width="220" height="391.111111"><CardFace series={series} /></foreignObject></svg> : <NftArtworkPreview series={series} />}
  </div>
  <p className="artwork-preview-caption">{previewTab === 'website' ? 'Card appearance on Scratchr.' : 'Sample #001 · Actual NFTs display their token number.'}</p>
 </div>;
}

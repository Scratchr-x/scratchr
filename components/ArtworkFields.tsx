'use client';
import { useEffect, useState } from 'react';
import { demo, nftMetadataTemplate } from '@/lib/chain';

type ImageKey = 'artwork' | 'background' | 'lightBackground';
type Artwork = Record<ImageKey | 'metadataURI', string>;
export default function ArtworkFields({ values, onChange, onFile, idPrefix }: {
 values: Artwork;
 onChange: (key: keyof Artwork, value: string) => void;
 onFile: (file: File | undefined, key: ImageKey) => void;
 idPrefix: string;
}) {
 const [metadataURL, setMetadataURL] = useState('');
 useEffect(() => { if (!demo) setMetadataURL(nftMetadataTemplate(window.location.origin)); }, []);
 return <div className="artwork-fields">
  <div className="artwork-methods"><p><strong>Publish</strong>Enter hosted HTTPS URLs.</p><p><strong>Preview</strong>Choose local files. No upload.</p></div>
  {([
   { key: 'artwork', title: 'Card artwork', size: '1080 × 1920 px', ratio: '9:16', hint: 'Keep the scratch area in its original position.' },
   { key: 'background', title: 'Dark theme background', size: '2560 × 1440 px', ratio: '16:9', hint: 'Edges may be cropped on different screens.' },
   { key: 'lightBackground', title: 'Light theme background', size: '2560 × 1440 px', ratio: '16:9', hint: 'Optional. Uses the dark background when empty.' }
  ] as const).map((field, index) => <section className="artwork-field-section" key={field.key} aria-labelledby={`${idPrefix}-${field.key}-title`}>
   <header className="artwork-section-heading"><div><span className="artwork-section-number">0{index + 1}</span><h3 id={`${idPrefix}-${field.key}-title`}>{field.title}</h3></div><span className="artwork-size">{field.size}<span>{field.ratio}</span></span></header>
   <p className="helper" id={`${idPrefix}-${field.key}-help`}>Exact size required. PNG, JPEG or WebP · Max 2 MB. {field.hint}</p>
   <label>Hosted image URL<input value={(values[field.key] || '').startsWith('data:') ? '' : (values[field.key] || '')} placeholder={`https://your-domain.com/decks/${field.key === 'artwork' ? 'card' : 'background'}.webp`} onChange={event => onChange(field.key, event.target.value)} aria-describedby={`${idPrefix}-${field.key}-help`} /></label>
   <label className="file-label">Local preview<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => onFile(event.target.files?.[0], field.key)} aria-describedby={`${idPrefix}-${field.key}-help`} /></label>
   {(values[field.key] || '').startsWith('data:') && <p className="artwork-preview-note" role="status">Local preview selected. Enter a hosted URL before saving live changes.</p>}
  </section>)}
  <section className="artwork-field-section" aria-labelledby={`${idPrefix}-metadata-title`}>
   <header className="artwork-section-heading"><div><span className="artwork-section-number">04</span><h3 id={`${idPrefix}-metadata-title`}>NFT metadata</h3></div><span className="artwork-size">JSON · SVG · HTML</span></header>
   <p className="helper" id={`${idPrefix}-metadata-help`}>Generated per NFT: a static card preview and an interactive HTML card. No JSON file to prepare.</p>
   <label>Automatic metadata address<input value={metadataURL} readOnly placeholder={demo ? 'Available after a live contract is configured' : 'Generated from your site address'} aria-describedby={`${idPrefix}-metadata-help`} /></label>
  </section>
  <details className="artwork-publish-help"><summary>Publishing from public</summary><p>Copy files into public/decks and publish the site. Use https://your-domain.com/decks/filename without public in the URL. Local preview replaces the current image; restore its hosted URL before live saving.</p></details>
 </div>;
}

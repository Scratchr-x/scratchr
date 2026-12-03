'use client';
import { useState } from 'react';
import ArtworkPreview from './ArtworkPreview';
import ArtworkFields from './ArtworkFields';
import { permanentURL, inspectImage, readImageFile } from '@/lib/artwork';
import { nftMetadataTemplate } from '@/lib/chain';
import type { Series } from '@/lib/model';

export default function SeriesArtworkEditor({ series, demo, busy, onSave }: {
 series: Series; demo: boolean; busy: boolean;
 onSave: (args: readonly unknown[]) => Promise<boolean | void>;
}) {
 const [images, setImages] = useState({ artwork: series.artwork, background: series.background, lightBackground: series.lightBackground || '', metadataURI: series.metadataURI });
 const [error, setError] = useState(''); const [saving, setSaving] = useState(false); const [saved, setSaved] = useState(false);
 const edit = (key: keyof typeof images, value: string) => { setImages(previous => ({ ...previous, [key]: value })); setSaved(false); setError(''); };
 const file = async (value: File | undefined, key: 'artwork' | 'background' | 'lightBackground') => {
  if (!value) return;
  setSaving(true);
  try { edit(key, await readImageFile(value, key === 'artwork')); }
  catch (e) { setError((e as Error).message); } finally { setSaving(false); }
 };
 const save = async () => {
  setSaving(true); setSaved(false); setError('');
  try {
   const metadataURI = demo ? images.metadataURI : nftMetadataTemplate(window.location.origin);
   if (!demo && ![images.artwork, images.background, metadataURI].every(permanentURL)) throw new Error('Use HTTPS image URLs (up to 2,048 characters) and an HTTPS site address for automatic NFT metadata.');
   if (!demo && images.lightBackground && !permanentURL(images.lightBackground)) throw new Error('Use an HTTPS URL for the light background.');
   if (images.lightBackground) await inspectImage(images.lightBackground, false);
   if (images.artwork) await inspectImage(images.artwork, true);
   if (images.background) await inspectImage(images.background, false);
   const success = await onSave([BigInt(series.id), images.artwork, images.background, metadataURI, images.lightBackground]);
   if (success !== false) setSaved(true);
  } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
 };
 return <details className="series-artwork-editor"><summary>Edit artwork</summary><div className="series-artwork-layout"><form onSubmit={e => { e.preventDefault(); save(); }}>
  <p className="helper">Updates apply to all cards, including those already sold. Prize rules and claim rights stay unchanged.</p>
  <fieldset disabled={busy || saving}>
   <ArtworkFields values={images} onChange={edit} onFile={file} idPrefix={`series-${series.id}`} />
   <button className="secondary" type="submit">{saving ? 'Saving artwork…' : demo ? 'Save demo artwork' : 'Save artwork on-chain'}</button>
  </fieldset>
  {error && <p className="error" role="alert">{error}</p>}{saved && <p className="positive" role="status">Artwork updated.</p>}
 </form><ArtworkPreview series={{ ...series, ...images }} /></div></details>;
}

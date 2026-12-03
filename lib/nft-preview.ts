import { deckInk, type Series } from './model';

async function dataURL(url: string) {
 const response = await fetch(url);
 if (!response.ok) throw new Error('An image or font could not be loaded. Use a local preview file or an image hosted on your site.');
 const blob = await response.blob();
 return new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Preview asset could not be read.')); reader.readAsDataURL(blob); });
}
export async function loadNftPreviewAssets(series: Pick<Series, 'artwork' | 'color'>) {
 const whiteLogo = !!series.artwork || ['#edf3e7', '#fefffc'].includes(deckInk(series.color));
 const [logo, font, artwork] = await Promise.all([
  dataURL(`/brand/scratchr-logo${whiteLogo ? '' : '-light'}.svg`),
  dataURL('/fonts/geist-latin.woff2'),
  series.artwork ? dataURL(series.artwork) : Promise.resolve('')
 ]);
 return { logo, font, artwork };
}

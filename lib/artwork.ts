export const imageRequirements = {
 card: 'Exactly 1080 × 1920 px (9:16). PNG, JPEG or WebP, up to 2 MB.',
 background: 'Exactly 2560 × 1440 px (16:9). PNG, JPEG or WebP, up to 2 MB.'
};
export const permanentURL = (value: string) => {
 try { const url = new URL(value); return value.startsWith('https://') && url.protocol === 'https:' && value.length <= 2048; } catch { return false; }
};
export async function inspectImage(url: string, portrait: boolean) {
 await new Promise<void>((resolve, reject) => {
  const image = new Image();
  image.onload = () => {
   const width = portrait ? 1080 : 2560, height = portrait ? 1920 : 1440;
   if (image.naturalWidth !== width || image.naturalHeight !== height) reject(new Error(`${portrait ? 'Card image' : 'Theme background'} must be exactly ${width} × ${height} px. Selected image: ${image.naturalWidth} × ${image.naturalHeight} px.`));
   else resolve();
  };
  image.onerror = () => reject(new Error('The image could not be loaded. Check its public URL.'));
  image.src = url;
 });
}
export async function readImageFile(file: File, portrait: boolean) {
 if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) throw new Error('Use PNG, JPEG or WebP up to 2 MB.');
 const url = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('The file could not be read.')); reader.readAsDataURL(file); });
 await inspectImage(url, portrait);
 return url;
}

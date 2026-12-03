// Writes a WebP copy next to every PNG/JPEG in public/cards, at the same pixel size.
// The site serves the WebP; the original stays as the editable master. Run: node scripts/optimize-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = 'public/cards';
for (const file of fs.readdirSync(dir).filter(name => /\.(png|jpe?g)$/i.test(name)).sort()) {
 const source = path.join(dir, file);
 const target = source.replace(/\.(png|jpe?g)$/i, '.webp');
 // Card faces are shown small, backgrounds sit behind a scrim; both tolerate moderate compression.
 const quality = /-bg(-l)?\./.test(file) ? 72 : 80;
 await sharp(source).webp({ quality, effort: 6 }).toFile(target);
 const before = fs.statSync(source).size, after = fs.statSync(target).size;
 console.log(`${file} ${(before / 1024).toFixed(0)} KB -> ${path.basename(target)} ${(after / 1024).toFixed(0)} KB`);
}

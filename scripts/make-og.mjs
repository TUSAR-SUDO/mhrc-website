// Makes the 1200x630 social share image (public/og-image.png) from an SVG.
// Run from mhrc-website: node scripts/make-og.mjs
import sharp from 'sharp';
import path from 'node:path';

const out = path.resolve(import.meta.dirname, '../public/og-image.png');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FDF5E8"/>
  <path d="M1060 90A235 235 0 1 0 1060 520A205 205 0 1 1 1060 90Z" transform="translate(140 0)" fill="#F6BC01" opacity="0.9"/>

  <rect x="80" y="78" width="396" height="46" rx="23" fill="#181A1F"/>
  <text x="104" y="109" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" letter-spacing="2" fill="#FDF5E8">NABH ACCREDITED EYE HOSPITAL</text>

  <text x="80" y="238" font-family="Georgia, 'Times New Roman', serif" font-size="76" font-weight="700" fill="#181A1F">Moon Eye Hospital</text>
  <text x="80" y="316" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="400" fill="#181A1F">&amp; Research Centre</text>

  <text x="80" y="422" font-family="Georgia, 'Times New Roman', serif" font-size="38" font-style="italic" fill="#181A1F">Better Vision, Brighter Lives</text>

  <rect x="80" y="486" width="10" height="10" transform="rotate(45 85 491)" fill="#F6BC01"/>
  <text x="104" y="502" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="600" fill="#181A1F">Old Town, Bhubaneswar · 24/7 Eye Trauma Emergency</text>

  <rect x="0" y="604" width="1200" height="26" fill="#1BA4E3"/>
  <rect x="0" y="594" width="1200" height="10" fill="#F6BC01"/>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(out);
console.log('Wrote', out);

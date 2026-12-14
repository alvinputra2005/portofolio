import fs from 'node:fs/promises';
import sharp from 'sharp';

// Use the same portrait as the public hero, cropped closely for browser tabs.
const portrait = await sharp('public/images/alvin-hero-framed.webp')
  .extract({left: 220, top: 0, width: 450, height: 450})
  .flatten({background: '#e8f3fb'})
  .extend({top: 16, bottom: 16, left: 16, right: 16, background: '#e8f3fb'})
  .resize(256, 256)
  .png()
  .toBuffer();

const tabPortrait = await sharp(portrait).resize(128,128).webp({quality:82}).toBuffer();
await fs.writeFile('src/app/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><clipPath id="round"><rect width="256" height="256" rx="48"/></clipPath></defs><image width="256" height="256" clip-path="url(#round)" href="data:image/webp;base64,${tabPortrait.toString('base64')}"/></svg>\n`);
await sharp(portrait).resize(180, 180).png().toFile('src/app/apple-icon.png');
console.log('Tab and Apple icons generated from the hero portrait.');

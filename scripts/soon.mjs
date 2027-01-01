// Copies the pictures of the "coming soon" cars into the site and switches their lines in /studio/cars/index.json on.
// node scripts/soon.mjs <folder with slug.webp files>     A car without a picture keeps "thumb": null and is not shown.
import fs from 'fs'; import path from 'path';
const from = process.argv[2], root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/studio/cars'), file = root + '/index.json';
const j = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0; fs.mkdirSync(root + '/soon', { recursive:true });
for (const c of j.cars) if (c.status === 'soon'){ const src = from && path.join(from, c.slug + '.webp'), to = `${root}/soon/${c.slug}.webp`; if (src && fs.existsSync(src)) fs.copyFileSync(src, to); c.thumb = fs.existsSync(to) ? (n++, `/studio/cars/soon/${c.slug}.webp`) : null; }
fs.writeFileSync(file, `{ "play": ${j.play !== false}, "cars": [\n` + j.cars.map(c => '  ' + JSON.stringify(c)).join(',\n') + '\n] }\n'); console.log(`${n} coming-soon cars have a picture`);

// Takes the garage pictures of the live cars: the studio's own drawing of each car, in the studio's own scene. Run it again whenever a scene, a car picture or a finish changes.
// node scripts/deck.mjs [scene] [address]      scene: a folder in /studio/scenes, without it the default one. address: where the site is running, http://localhost:8822
// Needs playwright. How the car is dressed for its picture is "deck" in its car.json, for example "deck": { "colour": "polar" }.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const need = createRequire(import.meta.url); let pw; try { pw = need('playwright'); } catch (e) { pw = need((process.env.NODE_TOOLS || '/opt/npm-tools/node_modules') + '/playwright'); }
const [scene, base = 'http://localhost:8822'] = process.argv.slice(2), root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../public/studio/cars'), file = root + '/index.json', j = JSON.parse(fs.readFileSync(file, 'utf8'));
const b = await pw.chromium.launch({ args:['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
for (const c of j.cars.filter(x => x.status === 'live')){ const p = await b.newPage({ viewport:{ width:1440, height:900 } }); await p.goto(`${base}/studio/real/?play=0&car=${c.slug}${scene ? '&scene=' + scene : ''}`); await p.waitForFunction('window.__ready', null, { timeout:90000 });
  const url = await p.evaluate(async () => { const s = window.__studio, c = s.cur, S = { ...c.S, ...(c.cfg.deck || {}) }, r = await s.stage.snapshot(c, c.cfg.views[0], c.R.look(S, c.cfg.paint.look), 1280, 800, { ground:.79, size:.56 }); return r.canvas.toDataURL('image/webp', .88); });
  const out = `${root}/${c.slug}/deck.webp`; fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); c.deck = `/studio/cars/${c.slug}/deck.webp?${(fs.statSync(out).size % 9973).toString(36)}`; console.log(c.slug, Math.round(fs.statSync(out).size / 1024) + ' KB'); await p.close(); }
await b.close(); fs.writeFileSync(file, `{ "play": ${j.play !== false}, "cars": [\n` + j.cars.map(c => '  ' + JSON.stringify(c)).join(',\n') + '\n] }\n');

# R one — handoff for a new chat

Read this first, then continue the work. Reply to Ahmed in Egyptian Arabic, short, in points.

## Project
- Repo `ahmedsro2023/R1-`, working branch **site-v2** (Astro + Vercel adapter, project "rone").
- `main` = old site at rone-nu.vercel.app. **Never merge site-v2 into main without asking.**
- Live WordPress site roneperformance.com: only the Bentley (8902), Audi (8908), VW (9608) pages may be edited. Ahmed logs in himself; never type passwords.

## Working rules Ahmed set
- Everything on the site must be self-hosted (no external assets).
- Look must be real, not cartoon/AI. Black/white alternating sections.
- When he says "فكر / شوف بس / متنفذش" → analysis only, no building, no credits.
- Before spending Higgsfield credits: plan first, show references, test ONE image, then batch.
- Use his external Chrome (Claude in Chrome) for browsing.
- R one is in a dispute with car brands: avoid manufacturer logos.

## Studio (public/studio)
- `/studio/` redirects to `/studio/real/` (photo G63) unless `?3d`, `#b=`, car, color, finish or step is in the URL.
- 3D studio: `js/app.js` (departments ext/int/eng, x-ray, cabin/engine views, intro), `js/forged.js` (parametric R one Forged wheels), `js/prices.js` (**all prices are placeholders** — need R one's real prices).
- Forged film: `media/forged*.mp4|webm` (10 s cut of Ahmed's 18 s hero video: 0–7.7 s + end card). Plays once when "R one Forged" is first picked; replay card "Watch the idea" in the wheels pane.
- three.js still loads from jsDelivr (to be made internal later).

## Photo G63 configurator (public/studio/real) — current
- One page: entry chooser Service / Modifications / Both, glass panel (Service, Paint, Wheels, Calipers, Interior, Lights), estimate + WhatsApp.
- WebGL recolour in linear light: colour = black-car photo (reflections) + colour × shading map. Factory state is pixel-identical to the photo.
- g63/maps.png: R = gloss shading (sqrt, ×dmax), G = paint mask, B = matte shading. Shading came from a pixel-aligned white twin of the black master (Higgsfield seedream_5_5 edit, aligned with ECC).
- Wheels: wheelN.webp (photo of the car on that wheel) + wheelN-mask.png (R alpha, G caliper, B rim). wheel0-mask = calipers of the factory wheels. Finishes tint the rim; floor reflections blend toward the original.
- Interior: int-black/int-ivory + int-maps.png (R shading, G leather mask); leather colours in code.
- Trim: chrome.webp (aligned chrome twin) + trim-mask.png (R handles/strip, G running boards); finishes tint the chrome.
- Exhaust: exhaust1/2.webp + masks (R alpha, G metal); exhaust0-mask = factory tips. Lights off = lights-off.webp (only the lamps from the off photo).
- Interior: 360° panorama (pano-ivory/black.webp 4096×1756 + pano-shade.jpg), own WebGL canvas #pano, drag/pinch to look around.
- Colour changes use a 2D snapshot canvas (#shot) wiped away over the new frame.
- Service prices: SERVICE_PRICE in the page (null = "Price by R one") — waiting for R one's table per cylinder count.

## Photo G63 (older notes)
- One master shot (black, lights on, garage, 1920×1080) + pixel-aligned variants: black-on/off, grey/red/white/matte-on, empty garage, intro video.
- Missing: real lights-off for grey/red/white/matte (currently a mask fallback).
- Method for every new edit: edit from the SAME master, one change per image, composite only the edited region back onto the master, and check with a script that nothing moved outside that region.
- Agreed next edits for the G63 (pending Ahmed's approval + references): lights-off ×4, debadge/black badge, extra wrap colours (real 3M/Avery film names), forged wheels 3–4 designs × finishes, caliper colours, window tint levels. Interior = later (needs a new master shot). Estimate ~50–60 credits, ~80–100 with retries.
- Credits so far: G63 test cost 147. Image ≈1.5–2, Seedance 5 s 720p = 35, 5 s 1080p = 80, 8 s 1080p = 128.

## Developer brief (R-One-Build-Studio-Premium-Developer-Brief-V2.pdf)
- Full product: wheel configurator (24 families, sliders, stagger, 1/2/3-piece, finish zones), fitment calculator, AI design studio, accounts, quotes, orders, admin, dealers.
- Phase 1 (frontend, no server): fitment calculator, sliders + undo/redo, front/rear stagger, 3-piece exploded view, more families/finishes, quote form. Phase 2: Supabase backend. Phase 3: R one's own data/engineering.
- Brief rejects fixed-angle image swapping → keep `/studio/real/` as a showroom page, not the configurator.

## Website
- Home sections: hero D, bay D, services L, systems D ("Every system. One bay."), proof L, performance D, visit L.
- Waiting on: original R one footage (to replace Mixkit clips), real prices, SEO pages (6 services, 6 blog posts, Terms).

## QA
- Serve `public/` with `python3 -m http.server 8812` (run in background); Playwright with swiftshader; route jsDelivr to `node_modules`.
- Check Vercel: `gh api repos/ahmedsro2023/R1-/commits/<sha>/status`.

## Done 2026-12-20 (second pass)
- Nickel/gunmetal trim finishes made clearly different.
- Leather mask now from the ivory/black ratio (shadowed leather included); pano-shade.jpg and int-shade.jpg are gray JPEGs, shader m = smoothstep(.06,.1,s).
- Interior has two views: 360° and Door view (same WebGL program, uniform fl = flat cover-fit).
- In 360° the panel tucks to the side (desktop: hover/approach the edge tab; mobile: bottom bar, tap to open); pin button keeps it open.
- Vercel is not auto-deploying site-v2 since 16 Dec: after each push, Ahmed runs Create Deployment for site-v2 (or reconnects Git in Settings).

## Done 2026-12-20 (third pass)
- Square material swatches (gloss/satin/matte/metal/leather looks), Before/after slider (#cmp, factoryFrame()).
- Neon R one sign on the garage wall: CSS overlay on stills (sign-lit.webp screen-blended + sign-unlit.png), flickers on then idles; baked into intro.mp4/webm (ORB homography tracking, lab/signvid.py) and empty.webp.
- Real trim photos: chrome/nickel/gun/stepblack.webp + trim-mask.png (R handles+strip, G running boards); no tinting.
- 360 interior: Starlight (pano-star.jpg) and ambient light colours (pano-amb.jpg), additive in the pano shader.
- Rear angle (Front/Rear chips): rear-on/rear-matte/rear-maps; paint and finish only, parts stay on the front view.

## Done 2026-12-20 (fourth pass)
- Studio panel is now a bottom dock on desktop (drawer of options + category bar + price/CTA); click the open category again to fold it. Mobile keeps the bottom sheet.
- Loupe: small magnified circle of the part being changed (exhaust, trim, calipers, wheels), optional, closable (SPOT table in the page).

## NEXT (Ahmed, 2026-12-20 evening)
1. Website redesign: new videos that fit the idea, a Studio section on the home page, rebuild the site menu (its lines look off).
2. (done: dock) Studio panel redesign.
3. Full review of site + studio for problems; plan to retire the old 3D studio and rebuild everything the new photo way once the G63 is complete.
4. (done: loupe) Exhaust zoom.

NOTE: Higgsfield free Seedance video (seedance_2_6, up to 30 s, 720p/1080p) runs until 26 Dec 2026 — use it for the website videos.

## site-v3 (branch `site-v3`, from site-v2, 2026-12-20) — "Lights out."
Never merge into main without asking. Full concept: `docs/creative-plan.md`.

**Concept.** The home page is one lap of a race: start lights → hero → S1 Power → PIT Service → S2 Skin & steel → S3 Studio → proof → FIN Book. R one = "the race team for your road car". Our own unbranded single-seater in R one livery carries the logo (no car-maker logos on the site's own films). The website is outdoors, dusk/night and in motion; the studio stays the dark, still garage.
**Brand device: the wing cut.** All joins use the logo's slant: slanted section edges with a red blade line (home `.cut`, inner pages `main > section + section`, footer), the hero film closing into a red-edged slanted slit on scroll, the page-change curtain (slanted dark panel led by a red stripe), the menu opening with a red blade.

**Films (Higgsfield Seedance 2.6, free unlim, 1080p, no audio)** in `public/media/v3/` (desktop .mp4 1920 CRF24, -m.mp4 720p CRF27, .jpg poster):
| file | job id | shot |
|---|---|---|
| hero.mp4 | 9ae7de65-2109-4f1f-9ec7-7a92ce6bdb5f | dusk, car-to-car tracking, R1 on sidepod, whip to rear |
| hero-v.mp4 (portrait, phones) | 80c916c1-3909-4c4d-af40-7a028400efcd | same, 9:16 |
| power-s.mp4 / power-s-m.mp4 (scrub, keyframe every 2 frames; mobile = square crop) | 96997cd1-d0f1-4747-ab84-4a98f74ac10d | night, R1 on rear-wing endplate → diffuser, scroll-scrubbed |
| pit.mp4 | 33611d10-d538-4540-870d-cee2ba3c135e | top-down pit box, R1 painted on the floor, car rolls in, crew |
| skin.mp4 | 2d71184a-60bd-4bc7-9a45-7834c20153a6 | macro: light over wrapped paint, forged wheel + red caliper |
| finish.mp4 | 224dd1db-0178-4370-8789-a53cbd8db67b | night circuit, R1 on the finish gantry, car flashes past |
Reference still for car consistency: `public/media/v3/ref-car.jpg` (Higgsfield media 162beb95-430a-4b63-b12f-061464e695cc). Logo media 40865c09-906e-4e41-ac8a-d897f727aeae.

**Done**
- New header (logo · inline nav ≥1100px · open status · Book · Menu) and a rebuilt menu (one grid per row: number | label | arrow, one hairline per row, studio card, contact row; the old 7-column background lines are gone).
- New home (`src/pages/index.astro`, `src/scripts/home.js`): start lights (once per session, skipped with reduced motion), hero with timing-tower sector nav, scroll-scrubbed power film + dyno, pit section with Service / Modifications / Both chooser (links to /contact/?need=…), skin & steel list over film, studio window that grows on scroll with clickable colour swatches (real G63 stills) → /studio/real/, proof, finish film + location + LeadForm (Zoho flow unchanged), fixed lap progress bar on desktop.
- Inner pages restyled through global.css: slanted joins, red blade under page heroes, ice blue replaced by red (the website no longer shares the studio's ice palette), new curtain.
- `npm run build` passes. QA screenshots kept: /home/claude/qa/v3/desktop-hero.jpg, desktop-studio.jpg, desktop-menu.jpg, mobile-hero.jpg (QA script: scratchpad/qa/v3shots.mjs, serve .vercel/output/static on :8813). Headless Chromium can't play H.264, so QA shows posters.

**Left / for Ahmed**
- The `?need=` value on /contact/ is not read by the form yet (it just opens the contact page).
- Inner pages still say "See it in 3D" and deep-link to the old 3D studio (`/studio/?car=…`): decide whether to point them at /studio/real/ once the old studio is retired.
- Service section shows a race pit stop with AI crew members (small, top-down). Real R one footage of the team would be better here and for the three service cards (still Mixkit loops).
- Finish film: the car passes very quickly (about half a second); the gantry logo carries the shot. Could be regenerated if he wants a longer pass.
- Tyre sidewall in skin.mp4 reads "Pirelli" (tyre brand, not a car maker) — fine unless he wants zero brand text.
- Check on a real phone: scrubbing smoothness of power-s-m.mp4 and the lights intro timing.
## Done 2026-12-20 (fifth pass, studio)
- Menu back on the right; slides to the edge after ~3.5 s idle, hover/touch the edge to bring it back; 📌 pin keeps it open (car re-centres when hidden).
- Loupe removed → focus zoom: "⊕ Zoom on exhaust/trim/calipers/wheel" glides the whole photo onto the part (SPOT table), tap again or click the car to zoom out.
- Intro re-made with Seedance video_edit (job b8cdd566-c772-41d0-974b-eea014ef3cf3): a real backlit R1 sign on the back wall that flickers on, red glow on wall/floor. Configurator overlay sign-lit.webp re-extracted from the edited last frame (ECC-aligned, car masked); sign-unlit.png removed; sign hidden on rear angle.
- Interior 360 + door view: shading maps rebuilt from the black/ivory pair (no JPEG speckle), leather mask from (ivory-black)/ivory ratio → no ivory patches/scratches on sills; pdmax/idmax updated in maps.json.
- New: Tint & PPF dept (tint 50/35/20/5% drawn on the glass via trim-mask B channel; PPF front/full/satin — satin changes the look; ceramic), Performance dept (Stock/Stage 1/Stage 2 power & torque bars, engine sound via studio/js/engine.js, exhaust valve options), Share link (?b= build in URL) and Save card (1080x1350 JPG, native share on phones).
- Still to do: carbon parts (mirror caps, bonnet vents) need 1 AI image each (~1.5 credits) — waiting for OK. Tint price is a placeholder (900).

## Done 2026-12-21 (sixth pass)
- Menu: no auto-hide; a browser-style tab (#htab) on the panel edge hides/shows it (mobile: tab on top of the sheet). Car never shifts.
- Zoom: spotlight — the changed part stays lit, the rest dims for ~2 s (shader uniforms hs/hl), also after each change while zoomed.
- Trim = grille + handles + belt strip as one set: Factory / Night Black (blackpack.webp) / Chrome / Satin Nickel (new real photos) / Gunmetal. Running boards black/chrome/nickel use the same photos. trim-mask R now includes the grille slats (badge kept).
- Carbon parts (RGBA overlays in #cfLayer): mirror caps, front lip + intakes (front), spare wheel cover (rear, switches to rear view).
- Door view follows paint colour: int-paint.jpg (from a white twin, job c6cc00aa…), uniforms pcol/pdm in the pano shader.
- Bug fixed: choose() wrote S[k]=v after every branch (broke star off / arrays).
- site-v3: 'measured.' readable over the red wing; new service films repair.mp4 (job a1741c73…) and body.mp4 (job 8739df4d…). Power film job cea07256… was queued.
- NEXT: modifications on the rear view (needs rear photos per wheel/trim/exhaust, ~9 images), then more angles for a full 360.
- Rear view now carries the mods: r-wheel1-4(+mask), r-wheel0-mask (factory calipers), r-exhaust1-2(+mask), r-exhaust0-mask, r-blackpack/r-nickel/r-chrome, r-trim-mask (R handles/strip, G steps, B windows). loadPart(kind,k,rear) + needParts(); gunmetal trim has no rear photo yet (shows factory on the back). Jobs: rear batch d2dfa444…, 311b1d9c…, cc455a1b…, 1426b95e…, 310eb4b8…, 075f8a22…, 89eb9e84…, 30cfd047…, deace8e7….
- site-v3: all three service films replaced (power job cea07256…).
- NEXT: more angles for a full exterior 360 (~11 images per angle).

## Done 2026-12-21 — exterior 360
- Six angles: front (master, ¾), nose (front), left (other-side ¾), side, rear (¾), back. Config in ANG/RING in index.html; loadAngle(k) loads `{base}`, `{matte}`, `{maps}`, `{fp}glass`, `{fp}wheel0-mask`, `{fp}exhaust0-mask`; parts via loadPart(kind,k,angle) with prefix fp (nose-, left-, side-, r-, back-). maps.json has nosedmax/leftdmax/sidedmax/backdmax.
- Built with /home/claude/ang/build.py (+refine.py: per-part local ECC so composites have no seams). Base jobs: nose b43e05e2…, side cc6461e2…, back 162d4833…, left 75a36ffe…; 43 variant jobs listed in /home/claude/ang/jobs.txt.
- Turn: ‹ › arrows with dots, drag left/right on the photo, or arrow keys. Lights dept stays on the master angle. Carbon overlays only on master (mirror/lip) and rear ¾ (spare). Back view: wheels/trims barely visible, so they stay factory there.
- Window tint everywhere uses real clear-glass photos (factory = clear, 5% = limo).

## Done 2026-12-21 — real 360° spin
- Turntable film (Seedance, free) job 3f9c52ba…; frame 0 = master photo. 36 frames in g63/spin/: b_ (base), map_ (R gloss D, G paint mask, B matte D), m_ (matte), w1-4_ + w1-4m_ (wheels + masks), w0m_ (factory calipers), tm_ (B windows). Built by /home/claude/turn/spin.py from video_edit twins: white 8101eadb…, matte 8e27ac3d…, w1 145c879d…, w2 42a03294…, w3 64eec6ef…, w4 260aa4cd….
- Drag on the car to spin (glides on release), ‹ › arrows step 30°. Paint/matte/wheels/calipers/tint follow; trims, exhaust tips, carbon and lights show on the front (choosing them turns the car back).
- Tried: clear-glass film (barely changed — unused), nickel trim film (repainted the whole car silver — discarded). Night-black trim film job 736e26b1… was still queued.

## Roof view + contrast roof (2026-12-21)
- New still angle `top` (Roof view): g63/top-* (base, matte, maps, glass, wheel1-4, blackpack/nickel/chrome, trim-mask). Built by /home/claude/ang/build.py top from /home/claude/ang/top/*.png (Seedream edits of job 86b44307…, aligned with altop.py).
- "Roof" pill in the angle control opens it; arrows go back to the 360 spin.
- Paint › Roof: Same as body / Gloss Black / Polar White / Iridium Silver / Carmine. Roof masks: g63/{,nose-,left-,side-,r-,back-,top-}roof(-m).png and spin/rf_NN.webp (built by /home/claude/roof/roof2.py, spinroof.py, toproof.py). Shader unit tRf (13th unit, same gate as the exhaust units). Price line uses PRICES.roof (placeholder 1800).
- Spin quality: spin/hd/ holds 1920 photos (b, m, w1-4) loaded for the frame you stop on (desktop); all spin photos graded to the master still + light sharpen (/home/claude/turn/hd.py).

## 360 wheels rebuilt from photo edits (2026-12-21)
- The Seedance wheel films drifted in time and changed the design between frames. All 8 wheel designs in the turn (w1-w8) are now Seedream photo edits of each graded spin frame (spin/hd/b_NN.jpg uploaded once; 35 frames x 8 designs), processed by /home/claude/turn/spin_img.py (= /home/claude/spimg/proc.py): ECC align, blob refine, two-wheel blobs only, writes spin/<w>_NN.jpg, spin/hd/<w>_NN.jpg and spin/<w>m_NN.webp.
- Request files live in the Higgsfield sandbox ~/sp/<w>_<k>.json (generated by ~/sp/gen.py).
- Paint/matte/trim films are time-matched to the base turn via /home/claude/turn/match.json (ex36.py, hd.py).
- Wheels with no turn layer fall back to the photo angles (spinOK()).

## 360 trim/steps + rear paint fix (2026-12-23)
- Grille/handles/strip and running boards in the turn now come from per-frame Seedream edits for all four finishes (blackpack, chrome, nickel, gun): spin/<t>_NN.jpg = aligned edit; tm_NN.webp G (steps) from /home/claude/spimg/stepmask.py, R extended by /home/claude/spimg/trimR.py (after spin.py tm). SP_HAVE has chrome/nickel/gun.
- Rear frames 11-23: map rebuilt from per-frame white edits (/home/claude/spimg/fixmap.py); the page loads map_NN.webp (old map_*.png removed; sources in /home/claude/turn/mappng).
- Exhaust tip designs in the turn were tried (e1/e2 edits) but the edits barely changed the tips and could not be masked reliably; tips stay photo-angle only.
- Mobile: #frame touch-action pan-y (swipe turns the car), spun frame fits the screen.

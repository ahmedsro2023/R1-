# R one Build Studio

3D car configurator for **R one Performance** (Umm Ramool, Dubai).
Intro in light and particles → live 3D studio (paint, wrap, PPF, ceramic, tint, lights, wheels, exhaust with sound) → cost estimate → booking sent to WhatsApp.

Static site: plain HTML, CSS and JavaScript. No build step, no `npm install`.

```
index.html            page
css/style.css         styles
js/app.js             3D studio, intro, sound, estimate, booking
js/prices.js          ← prices, VAT, WhatsApp number (edit this)
assets/cars/*.glb     11 car models (CC BY 4.0, see CREDITS.md)
assets/env/*.hdr      lighting for Desert / Sunset / Night
assets/img/           put rone-logo.png here (optional)
vercel.json           caching + headers for Vercel
```

## Deploy: GitHub → Vercel
1. Create a new repository on GitHub (e.g. `rone-build-studio`).
2. Upload everything in this folder (keep the folder structure), or:
   ```bash
   git init && git add . && git commit -m "R one Build Studio"
   git branch -M main
   git remote add origin https://github.com/<you>/rone-build-studio.git
   git push -u origin main
   ```
3. On vercel.com → **Add New… → Project** → import the repository.
4. Framework preset: **Other**. Leave Build Command and Output Directory empty. Click **Deploy**.
5. Optional: **Settings → Domains** to add e.g. `studio.roneperformance.com`.

Every push to `main` redeploys automatically.

## Run locally
Opening `index.html` directly from disk will not load the local models (browsers block that). Use a tiny server:
```bash
npx serve .        # or: python3 -m http.server 8080
```

## Change things
- **Prices / VAT / WhatsApp number:** `js/prices.js`
- **Size multipliers (Supercar ×1.15, SUV ×1.2, Ultra-luxury ×1.35):** `CAT` in `js/app.js`
- **Colours:** `PALETTE` in `js/app.js`
- **Logo:** save R one's logo as `assets/img/rone-logo.png`
- **Lighter render on slow devices:** add `?lite` to the URL

## Known limits
- Bookings are not stored; the visitor sends the job card to R one on WhatsApp. Connect a database (e.g. Supabase) to keep them.
- Wheel *design* can't change (each model has its own wheels); finish and colour can.
- 3D model credits must stay on the page (CC BY 4.0).

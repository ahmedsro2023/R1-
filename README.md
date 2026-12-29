# R one Performance — website + Build Studio

The new roneperformance.com: an Astro static site with the 3D Build Studio at `/studio/` and one serverless function (`/api/lead`) that sends every booking to Zoho CRM.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # output for Vercel in .vercel/output
```

## Deploy (Vercel)

Import the repo in Vercel. The framework is detected as **Astro**, so leave the build settings at their defaults.

Then add these environment variables under **Project → Settings → Environment Variables**:

| Variable | Value |
|---|---|
| `ZOHO_CLIENT_ID` | From a Zoho **Self Client** (api-console.zoho.com) |
| `ZOHO_CLIENT_SECRET` | Same Self Client |
| `ZOHO_REFRESH_TOKEN` | Generated with scope `ZohoCRM.modules.leads.CREATE` |
| `ZOHO_ACCOUNTS_URL` | `https://accounts.zoho.com`, or the domain of your data centre (`.eu`, `.in`, `.sa`, `.com.au`…) |
| `ZOHO_API_DOMAIN` | `https://www.zohoapis.com`, or the matching data-centre domain |
| `ZOHO_MODULE` | `Leads` (default) |
| `ZOHO_LEAD_SOURCE` | `Website` (default) |

Until the Zoho variables are set, forms still work: the visitor is offered WhatsApp with the same details, so no request is lost.

## Where to edit

| What | File |
|---|---|
| Phone, hours, address, socials, photo URLs | `src/data/site.ts` |
| Services: text, FAQ, 3D Studio link | `src/data/services.ts` |
| Brands and the models listed for each | `src/data/brands.ts` |
| US partner tuning calculator | `TUNING_PARTNER` in `src/data/site.ts` (`iframe` or `script`) |
| Colours, type, buttons | `src/styles/global.css` |
| Menu | `src/components/Menu.astro` |
| Studio prices | `public/studio/js/prices.js` |

## URLs

Every old service and brand URL is kept: `/service/<slug>/`, `/specialized-in/`, `/tuning-calculator/`, `/tuning-package/`, `/about/`, `/contact/`.

Old blog post URLs are not migrated yet. Add redirects for them in `vercel.json` before switching the domain.

## Before switching the domain

- Download the photos listed in `PHOTO` (`src/data/site.ts`) into `public/img/` and change `BASE` to `/img/`, because they are still loaded from the old WordPress site.
- Confirm the opening days in `SITE.hours` and review `/privacy/`.
- In Google Search Console, submit `https://roneperformance.com/sitemap-index.xml`.

3D model credits: `public/studio/CREDITS.md`.

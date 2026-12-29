/* =====================================================================
   R one Build Studio — prices & contact
   Edit this file to change what the estimate shows. Amounts are AED
   before VAT, for a "Sports & sedan" car. Supercars, SUVs and
   ultra-luxury cars are multiplied automatically (see CAT in app.js).

   ⚠ These are PLACEHOLDER numbers. Replace them with R one's real prices.
   ===================================================================== */

// WhatsApp number bookings are sent to (country code, no + or spaces)
export const WA = '971569549997';

export const VAT = .05;   // UAE VAT 5%

export const PRICES = {
  // full respray, by finish
  paint: { factory:9500, gloss:9500, metallic:11000, pearl:13500, satin:12500, matte:13000 },
  // full wrap, by finish
  wrap:  { gloss:6500, metallic:7000, satin:7500, matte:7500, chrome:14000, shift:11000 },
  // paint protection film
  ppf:   { none:0, front:3500, full:9000, matte:10500, colour:14500 },
  // ceramic coating
  ceramic:{ none:0, two:1800, five:3200 },
  // window tint (30% and 15% are preview-only, never charged)
  tint:  { factory:0, t70:900, t50:900, t30:0, t15:0 },
  headSmoke:1200,                          // smoked headlights
  drl:{ white:0, ice:950, amber:950 },     // daytime light colour
  tailSmoke:1000,                          // smoked taillights
  rim:2400,                                // rim refinish, set of 4
  forged:{ base:16500, size:[0, 1500, 3200, 5200], twoTone:2400, lip:900 },   // R one Forged set of 4: base, extra per inch, options
  caliper:1200,                            // caliper paint
  chromeDelete:2200,                       // chrome delete
  roof:1800,                               // roof in a contrast colour (wrap)
  exhaust:{ stock:0, sport:6500, race:9500 },
  // vinyl stripes, by layout
  stripes:{ none:0, twin:1800, single:1500, side:1200 },
  // lowering, by ride-height option (index 0 is stock)
  drop:[0, 2800, 3600, 7500],
  // exhaust tips (shape), plus an extra for special finishes
  tips:{ stock:0, dual:1800, quad:2400, oval:2200, center:2600 },
  tipFinish:{ chrome:0, black:300, titanium:600, carbon:900 },
  // interior
  seat:14500,                              // Nappa re-trim, front and rear seats
  stitch:2800,                             // contrast stitching
  belt:1900,                               // coloured seat belts
  alcantara:4800,                          // wheel and headlining
  trim:{ factory:0, carbon:7500, piano:3800, alu:4200 },
  // engine
  stage:[0, 3500, 8500, 22000],            // ECU tune: stock, stage 1, 2, 3
  bay:2600,                                // engine bay ceramic refinish
};

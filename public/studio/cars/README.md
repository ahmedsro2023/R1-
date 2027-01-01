# Adding a car

1. Make a folder `/studio/cars/<slug>/` with `car.json`, `thumb.webp` (640x400, transparent) and `contact/` (one picture per view).
2. Add one line to `/studio/cars/index.json`: `{"make":"…","model":"…","slug":"…","status":"live","thumb":"/studio/cars/<slug>/thumb.webp"}`. The order of the lines is the order on the stage.

No code changes. Copy the folder closest to your car: `rolls-royce-cullinan` is the short example, `mercedes-amg-g63` the full one.

## Coming soon
`"status":"soon"`. Put `<slug>.webp` in a folder and run `node scripts/soon.mjs <folder>`; cars without a picture stay hidden.

## car.json
- `assets`: where the photographs are. `{m}` in any file name becomes `-m` on phones (half-size files), `{view}`, `{nn}` and `{n}` fill in by themselves. Raise `version` when you replace a picture.
- `views`: the five views in turning order (front three-quarter, front, side, rear three-quarter, back). `box` is the car's outline in the photograph, 0 to 1: left, right, top, lowest tyre. `height` is how tall the car stands on screen: 1 is the standard, a lower car takes less.
- `paint.driver`
  - `webgl`: a black car photographed gloss and matte, plus maps and part photographs (`files` per view).
  - `twin`: the same car in white and in black, same light. Any colour follows from the pair. `film` marks colours that were photographed themselves.
  - `paint.look` says which option feeds which part of the drawing.
- `lists`: every choice. `state`: the car as it came. `options`: what the row shows, with its groups. Leave an option out and it does not appear.
- `lines`: what goes on the quote and for how much. A price is a number, or a path into `/studio/js/prices.js` (`"ppf.full"`). `prices` sets the multiplier, the rounding and VAT.
- `share`: what a link remembers. Never remove a key; add new ones at the end.
- `interior: null` or no `service` block: those menu items do not appear.
- `contact`: the plain contact layer, in the photograph's own frame grown by `pad` on each side.

Conditions and text rules are described at the top of `/studio/js/studio/rules.js`.

## The play layer (optional)
`/studio/js/play.js` adds the matching suggestion, totals on the looks, "Surprise me", the progress line and the reveal. Switch it off for everyone with `"play": false` in `/studio/cars/index.json`; `?play=0` switches it off for one visit. A car without a `play` block simply has none of it.
- `pairs`: `after` (the option just changed), `when`, `add` (real choices), `label`. The price is worked out from `lines`, never typed in. First match wins, and nothing the customer already chose is ever replaced.
- `lists.look`: the named builds. `surprise`: curated builds only. `parts`: the order in which the car changes.
- `steps.at`: how many changed sections reach each name. `reveal`: changes needed before the reveal is offered. Lines may carry `cat` to count separately inside one section.

# Adding a scene

Folder `/studio/scenes/<slug>/scene.json` plus a line in `/studio/scenes/index.json`.
- `looks.light` / `looks.dark`. Without a dark look, dark mode dims scene and car together.
- `plates.desktop` / `.phone`: `src`, `w`, `h`, `ground` (height of the tyre line, 0 to 1), `x` (where the car stands, 0 to 1), `car` (height of a standard car as a share of the plate, which sets how big the room is).
- `ink`: `dark` or `light` text. `veil`: 0 to 1, soft band behind the title.
- `light.from` and `light.side`: brighter side of the car and by how much. `car`: `mul` tint, `lift` + `liftColour` shadows, `cap` brightest highlight, `glass` darkening, `choke` edge.
- `grounding`: `{ "src":"ground/{car}-{view}{m}.webp", "pad":0.15, "cars":["…"] }`, transparent pictures in the car photograph's own 16:9 frame grown by `pad` on each side. A car not listed stands on its contact layer.

View names: `front`, `nose`, `side`, `rear`, `back`.

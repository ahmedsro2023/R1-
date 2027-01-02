# Adding a car

1. Make a folder `/studio/cars/<slug>/` with `car.json`, `thumb.webp` (1280x720, the car in a dark studio) and `contact/` (one picture per view).
2. Add one line to `/studio/cars/index.json`: `{"make":"…","model":"…","slug":"…","status":"live","thumb":"/studio/cars/<slug>/thumb.webp"}`. The order of the lines is the order on the stage; in the garage the cars of one make stand together.
3. Run `node scripts/garage.mjs` with the site running on localhost:8822. It makes the garage picture of every car (`/studio/cars/garage/<slug>.webp` and the `pic` in `index.json`). Run it again when a car picture or a colour changes.

No code changes. Copy the folder closest to your car: `rolls-royce-cullinan` is the short example, `mercedes-amg-g63` the full one.

## Coming soon
`"status":"soon"`. Put `<slug>.webp` in a folder and run `node scripts/soon.mjs <folder>`, then `node scripts/garage.mjs`; cars without a picture stay hidden. Any dark studio photograph will do: the script cuts the car out, gives it the common size, floor line and light, and darkens a white number plate. The outlines are kept in `scripts/garage-cut`; delete one to have it cut again.

## car.json
- `assets`: where the photographs are. `{m}` in any file name becomes `-m` on phones (half-size files), `{view}`, `{nn}` and `{n}` fill in by themselves. Raise `version` when you replace a picture.
- `views`: the five views in turning order (front three-quarter, front, side, rear three-quarter, back). `box` is the car's outline in the photograph, 0 to 1: left, right, top, lowest tyre. `height` is how tall the car stands on screen: 1 is the standard, a lower car takes less.
- `paint.driver`
  - `webgl`: both cars use it. A black car photographed gloss and matte, plus maps and part photographs (`files` per view). `base`, `maps`, `flop` and `matte` in the `paint` folders are made by `scripts/paint-maps.py`; do not edit them by hand. The G 63 from straight ahead (`nose`, files `head-*`) has its own two: `scripts/front-view.py`, then `scripts/front-ground.py` for its shadows.
  - `twin`: the old method of the Cullinan, kept under `paint.turn` for the free rotation (`?spin=1`) only. `scripts/twin.py` lays the six films on each other; `paint-maps.py` starts from them.
    - Wheels and tips of the G 63: `scripts/wheel-masks.py` makes all their masks from the rims, calipers and pipes listed at its top; run `scripts/desert.py` after it.
- `paint.look` says which option feeds which part of the drawing.
- Colours: `hex` is both the swatch and the paint. `"metal": 1` (G 63) or `"flake": 1` (Cullinan, colour film) makes it metallic: deep on the flanks, bright where the body faces the light. Without it the colour is solid.
- `lists`: every choice. `state`: the car as it came. `options`: what the row shows, with its groups. Leave an option out and it does not appear.
- `lines`: what goes on the quote and for how much. A price is a number, or a path into `/studio/js/prices.js` (`"ppf.full"`). `prices` sets the multiplier, the rounding and VAT.
- `share`: what a link remembers. Never remove a key; add new ones at the end.
- `deck`: how the car is dressed for its garage picture, for example `{ "colour": "polar" }`. Without it: as it came.
- `views[].hubs`: the wheels in that photograph, `[x, y, half width, half height]` from 0 to 1, the front wheel first. Leave it out, together with `wheel`, `wheelMask` and `factoryMask`, where no wheel face can be seen (straight from behind). New wheels and calipers open as circles there.
- `views[].shadow`: the name its shadow and contact pictures go by, where that is not the view's own (`{view}` in `grounding` and `contact`). Shadow pictures carry no version, so give a new one a new name.
- `options[].direct`: how many groups stand in the half circle itself (2 without it); the rest are behind the three dots.
- `camera`: the wheel camera. `keys` are the choices that bring it in, `options` the cards it stays for, `view` the view it uses (needs `hubs`). Leave it out and nothing moves.
- `views[].spot.door`: where the way into the interior opens. Without it: the middle of the glass.
- `interior`: `pano` (360 degrees), `door` and other stills. A still with `maps` needs one ivory photograph only (`scripts/seats.py` makes the seats' pictures, maps and menu thumbnails); `each` names the list that gives it one picture per choice (`{seats}` in the file name). `fit` = what must always be seen whole (left, top, right, bottom, 0 to 1): it is placed in the space the menu leaves free, the rest falls into the dark, and the still opens with a slow pull back. `wide` on a `tile` group gives its labels more room.
- `groups[].show`: the picture a group brings with it, for example `{"iview":"seats"}`. `notes[].group`: a note for one group only. `ask` on a choice or a line: the words instead of a price ("On request").
- `interior: null` or no `service` block: those menu items do not appear.
- `contact`: the plain contact layer, in the photograph's own frame grown by `pad` on each side.

Conditions and text rules are described at the top of `/studio/js/studio/rules.js`.

## After any change to a colour, a mask or a car picture
`node scripts/colour-check/check.mjs` (site running on localhost:8822) paints every colour, finish and view and measures them: nothing on star, grille, plate, wheels, lamps, glass or trim, the same tone in every view, greys neutral, no two colours alike, metallic behaves like metal. It ends with an error and says which place is wrong. Places and limits: `scripts/colour-check/panels.json`; give a new car its places there. Then `node scripts/colour-check/sheets.mjs <folder>` and look at every cell: numbers alone prove nothing.

## The play layer (optional)
`/studio/js/play.js` adds the matching suggestion, totals on the looks, "Surprise me", the progress line and the reveal. Switch it off for everyone with `"play": false` in `/studio/cars/index.json`; `?play=0` switches it off for one visit. A car without a `play` block simply has none of it.
- `pairs`: `after` (the option just changed), `when`, `add` (real choices), `label`. The price is worked out from `lines`, never typed in. First match wins, and nothing the customer already chose is ever replaced.
- `lists.look`: the named builds. `surprise`: curated builds only. `parts`: the order in which the car changes.
- `steps.at`: how many changed sections reach each name. `reveal`: changes needed before the reveal is offered. Lines may carry `cat` to count separately inside one section.

## The garage
`/studio/js/studio/garage.js`. Opens from the car's name and from the tab on the right edge: a dial like a speedometer, its centre just off the right edge (under the bottom edge on an upright phone), with the cars along it and a needle on the car in front. One number (`p`, 0 to 1 in 0.92 s) is the start-up sweep; closing runs it backwards. `pos` is the place on the dial in cars; the list goes round when it has nine cars or more. Sizes are all in `size()`. Only the cards near the needle exist and pictures load when a card comes near, so a long list costs nothing. `soon` cars carry "Coming Soon" and do nothing.

## The glass
One set of variables at the top of `/studio/css/studio.css`, one set per ink (`:root` = dark type on a light scene, `[data-ink=light]` = white type).
- `--blur`, `--fill` (its first layer is the local darkening that keeps small type readable), `--fill2` for sheets, `--rim` the 1px edge of light, `--top` and `--drop` inner highlight and shadow.
- `--in` / `--in2` are the chips inside a surface: plain white, never a second blur. `--on` is the selected state.
- Never put `opacity`, `filter` or `mask` on something that contains glass: the browser then cuts the glass off from the scene. Fade the glass element itself.
- `--solid` takes over where the browser has no backdrop-filter or the visitor asks for less transparency.

# Adding a scene

Folder `/studio/scenes/<slug>/scene.json` plus a line in `/studio/scenes/index.json`.
- `looks.light`: how the scene looks. There is no dark mode: the showrooms are dark.
- `plates.desktop` / `.phone`: `src`, `w`, `h`, `ground` (height of the tyre line, 0 to 1), `x` (where the car stands, 0 to 1), `car` (height of a standard car as a share of the plate, which sets how big the room is).
- `ink`: `dark` or `light` text. `veil`: 0 to 1, soft band behind the title.
- `light.from` and `light.side`: brighter side of the car and by how much. `car`: `mul` tint, `lift` + `liftColour` shadows, `cap` brightest highlight, `glass` darkening, `choke` edge.
- `grounding`: `{ "src":"ground/{car}-{view}{m}.webp", "pad":0.15, "cars":["…"] }`, transparent pictures in the car photograph's own 16:9 frame grown by `pad` on each side. A car not listed stands on its contact layer.

## A photographed scene (Desert)
The car is part of the picture, one photograph for each view: paint and glass mirror the real place and the tyres stand in the sand. No cut-out, no shadow layer, no floor reflection.
- `scene.json`: `"photo": { "<car>": "<file>.json" }`. In `/studio/scenes/index.json` the line also carries `"cars": ["<car>"]`; every other car shows "Soon" on that scene, and choosing such a car there moves to the default showroom. `looks.light.plates` only feed the soft first picture. `headshade`: strength of the shade behind the logo.
- `<car>.json`: `assets`, `version` (raise it when a picture changes), `views` (same keys as in `car.json`, in the desert photograph's own frame), `light` per view = tint of the paint at the top and at the bottom of the photograph, `round` = the wide (`desktop`) and tall (`phone`) surroundings with the place of their edges counted in photographs, `shade` = where the ground starts to darken, where it ends, how much.
- A part that is left out of `files` is not drawn in that view.
- Pictures: `scripts/desert-plates.py` first (lays the wide photograph round the first one: surroundings, and the photograph itself), then `scripts/desert.py` (paint, wheels, calipers, trim, tips, number plate, wheel caps). Sources and how the studio's pictures lie on the photographs: `scripts/desert/`. `views[].at.desktop` is how far the surroundings of that view reach. For a new car or place, copy the two scripts and draw the outlines at their top again.
- A link carries the scene. A scene that had to be left for a car without it comes back with the next car that has it.
- Views turn as a dissolve of whole photographs with a slow push (`TURN` in `stage.js`).

View names: `front`, `nose`, `side`, `rear`, `back`.

After adding or changing a scene run `node scripts/preview.mjs` (the soft first picture on a slow connection, written into the page).

The trim masks of a car (`trimMask`): red = grille, belt strip and handles, green = running boards, blue = glass (full = side and rear glass, half = windscreen, which is never tinted).

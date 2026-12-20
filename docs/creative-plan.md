# R one Performance — site v3 creative plan

## What we have now, and why it was rejected
- Current home hero (`public/media/hero.mp4`): a stock red roadster in a dark concrete garage. Slow, moody close-ups (headlight, fuel flap, tail lamp) then a wide shot. It looks good, but it is a "car in a garage" clip any garage could use, and it has nothing of R one in it.
- Test videos in `public/media/site/`: a black G63 in a dark garage (looks exactly like the configurator, which the owner wants kept separate) and a sunset workshop with an AI neon "R1" on the wall (logo came out pink and cropped at the top of the frame).
- Loops (`public/media/loop/*`): generic stock workshop shots (engine bay, hands, wash).
- The style worth keeping: real-camera feel, shallow depth of field, hard light on paint, slow controlled camera, black frames. What it lacks: speed, place, brand.

## The studio vs. the website (two different worlds)
| | Studio (`/studio/real/`) | Website (v3) |
|---|---|---|
| Place | Indoors, a dark private garage | Outdoors and on track: the circuit, the pit lane, the desert at dusk, the city at night |
| Energy | Still, slow, contemplative ("take your time and build") | Motion and speed ("lights out") |
| Light | Cold strip lights, graphite, ice blue | Low sun, heat haze, red light trails, white pit-lane daylight |
| Motion | Wipes and dissolves on one fixed camera | Tracking, whip pans, slit wipes and the slanted "wing cut" |

## Big idea: "Lights out."
The home page is one lap of a race, from the start lights to the chequered flag. Every section is a moment of that lap, and every R one discipline is shown as what a race team does to a car: power (tuning), pit stop (service), skin (wrap / PPF), steel (forged wheels), the build (the studio).
R one becomes "the race team for your road car". The F1 language gives speed and precision, and it is free of any car manufacturer logos (the brand dispute), because the race car is our own, in R one livery.

### Brand devices
- **Start lights intro**: on first visit, five red lights (logo red #DC3A26) switch on one by one, then go out together and the hero film starts. Pure CSS/JS, under a second and a half, skipped with reduced motion and on return visits.
- **The wing cut**: the R1 mark is built from slanted strokes (about -8°). All section transitions use that angle: a slanted red blade that sweeps across the screen, slanted clip-path reveals, slanted section edges. This is the site's signature, taken straight from the logo.
- **Logo in the world, not stuck on top**: the mark appears where a race team would put it: the sidepod and rear-wing endplate of the car, the floor of the pit box (shot top-down so it reads flat), the kerb of the circuit. Camera angles are chosen so the logo faces the lens (side-on or top-down; never a steep angle).
- **Colour**: black, warm white (#F2F2F0), and one red. Sections still alternate dark and light (owner's earlier rule), but light sections are "pit lane daylight", not grey.
- **Type**: condensed Archivo 800 uppercase for the big words (already self-hosted), Hanken Grotesk for text, IBM Plex Mono for timing-screen data (lap times, sector numbers).
- **Timing-screen UI**: section numbers are written like sectors (S1, S2, S3, PIT, FINISH) and a small fixed "lap progress" bar at the side shows where you are on the page.

## Sections, films and transitions

| # | Section | Film (Seedance 2.6, free) | Logo placement / camera | Transition into the next |
|---|---|---|---|---|
| 0 | Start lights (intro) | none (CSS) | five red lights | lights out → hero film starts |
| 1 | HERO "Lights out." (dark) | Single-seater in R one livery on the main straight at dusk, low car-to-car tracking shot, then whip-pan | big R1 on the sidepod, camera side-on at wheel height | On scroll the film squeezes into a slanted red slit (wing cut) that opens into section 2 |
| 2 | S1 · POWER — tuning (dark) | Night, rear of the car: camera pushes from the rear wing to the exhaust/diffuser, heat shimmer, brake glow. Scroll-scrubbed | R1 on the flat rear-wing endplate, side-on | Red blade wipe to light |
| 3 | PIT · SERVICE (light) | Top-down pit box on light concrete, R1 painted on the floor, the car rolls in and stops over the box | logo painted flat on the floor, camera straight down | The car leaving the box = slide-left to next |
| 4 | S2 · SKIN & STEEL — wrap, PPF, forged wheels, interiors (dark) | Macro: light sweeps over fresh paint film, then a forged wheel spinning, red caliper | no logo needed (detail film); R1 shown in UI | Match cut: spinning wheel → the studio frame opens like a garage door |
| 5 | S3 · THE STUDIO (its own world, framed) | Stills from the real G63 configurator (black/grey/red/white/matte) cycling as you scroll | The studio's own neon R one sign | Framed "window" that grows on scroll, then CTA "Open the studio" → `/studio/real/` |
| 6 | PROOF (light) | small loops kept | — | slanted cut |
| 7 | FINISH · Visit / book (dark) | Night: the car crosses the line, red light trails over the circuit and the Dubai skyline | R1 on the start/finish gantry or kerb | — (footer) |

## Film rules
- Free only: `seedance_2_6`, `use_unlim: true`, 1080p, no audio, 8–12 s each. No paid images.
- Test one film first, check stills (realism, logo shape and colour, angle). Reject warped logos or a CGI look.
- If the model cannot keep the logo clean, fall back to compositing: take a clean frame, place the real logo PNG onto the flat surface in perspective, and feed that frame back as `start_image` (the model then keeps it), or track the logo onto the film as we did for the studio sign.
- Encoding: desktop 1920 H.264 CRF 24 ≤ 4 MB, mobile 720p CRF 26 ≤ 1.5 MB, poster JPG, `muted playsinline`, lazy-loaded (only the hero preloads). With reduced motion, posters only.

## What needs Ahmed's decision
- Real R one footage would beat AI for the service section (people working). Until then, the films show cars, not people, to avoid an AI look.
- If a better livery is wanted (e.g. a specific race car shape), a paid still would help as a start image; we skip it for now (free only).

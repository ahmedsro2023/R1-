/* R one studios — everything that stands behind and under the car, in ONE place. Both studio pages read this file; nothing else holds these numbers.
   ROOMS: one entry per location plate (made by g63bg/plates2.py, which also prints `place`).
     plate   d = desktop/tablet file, m = phone file
     place   where the plate sits, in % of the 16:9 car canvas (left and width of its width, top of its height). The car canvas is the front three-quarter photo's own
             frame; the tyres stand at 91.5% of its height. Change `place` and the room moves, the car and the menus do not.
     bg      colour under and beyond the plate; veil = the soft band behind the top bar
     shadow  ao = dark under the body and at the tyres, cast = the soft shadow the room's light throws (dir: -1 left … +1 right, reach = how far it stretches), wide = spill
     reflection   satin image of the car in the floor: opacity, how far down it reaches (share of the photo height), blur in px at 1920
     car     grading of the garage-lit car into this room: mul = colour tint, lift = ambient lift of the blacks, cap = ceiling for the workshop light-strip highlights (0..255),
             choke = outline drawn in (px at 1920)
     glass   how far see-through glass is darkened so the old workshop does not show
     layers  optional ready-made pictures used INSTEAD of the computed shadow / mirror image: { shadow:'/path/s_{key}{sfx}.webp', reflection:'/path/r_{key}{sfx}.webp' },
             one per view ({key} = black-on, side-on, sp01 … sp35), drawn in the photo's own 16:9 frame exactly like the cut-outs
     phone   overrides for screens up to 820px
   THEMES: which room each theme shows. `?bg=<room>` in the address swaps the light room (e.g. ?bg=studio). */
window.R1STAGE = {
  canvas:{ ground:.915, safe:{ w:1.02, top:.121 } },
  themes:{ light:'gallery', dark:'night' },
  rooms:{
    gallery:{ name:'Gallery by day', plate:{ d:'/studio/assets/stage/room-gallery.jpg', m:'/studio/assets/stage/room-gallery-m.jpg' }, aspect:1.77778,
      place:{ left:-73.362, top:-45.753, width:241.522 }, bg:'#91877f', veil:'rgba(236,230,220,.5)', ink:'light',
      shadow:{ ao:.95, cast:.5, dir:.6, reach:1.5, wide:.2, colour:'22,17,12' }, reflection:{ opacity:.2, length:.2, blur:42 },
      car:{ mul:[1, .985, .955], lift:.045, cap:226, choke:1.1 }, glass:.66, phone:{} },
    studio:{ name:'Light photo studio', plate:{ d:'/studio/assets/stage/room-studio.jpg', m:'/studio/assets/stage/room-studio-m.jpg' }, aspect:1.31563,
      place:{ left:-72.65, top:-51.752, width:243.237 }, bg:'#6e6e6d', veil:'rgba(240,240,242,.5)', ink:'light',
      shadow:{ ao:.93, cast:.36, dir:0, reach:1.4, wide:.26, colour:'14,14,16' }, reflection:{ opacity:.16, length:.18, blur:48 },
      car:{ mul:[.985, .99, 1], lift:.05, cap:224, choke:1.1 }, glass:.66, phone:{} },
    night:{ name:'Gallery by night', plate:{ d:'/studio/assets/stage/room-night.jpg', m:'/studio/assets/stage/room-night-m.jpg' }, aspect:1.77778,
      place:{ left:-97.63, top:-80.099, width:283.509 }, bg:'#191613', veil:'rgba(0,0,0,.45)', ink:'dark',
      shadow:{ ao:.96, cast:.3, dir:0, reach:1.3, wide:.3, colour:'0,0,0' }, reflection:{ opacity:.26, length:.22, blur:30 },
      car:{ mul:[1, .955, .9], lift:0, cap:240, choke:.8 }, glass:.72, phone:{} }
  }
};
window.r1stage = function(theme){ var S = window.R1STAGE, q = new URLSearchParams(location.search).get('bg'), key = S.themes[theme === 'dark' ? 'dark' : 'light'];
  if (theme !== 'dark' && q && S.rooms[q] && S.rooms[q].ink === 'light') key = q;
  var t = S.rooms[key], ph = matchMedia('(max-width:820px)').matches, o = {}, k; for (k in t) o[k] = t[k]; if (ph && t.phone) for (k in t.phone) o[k] = t.phone[k];
  o.key = key; o.src = ph ? o.plate.m : o.plate.d; o.canvas = S.canvas; return o; };

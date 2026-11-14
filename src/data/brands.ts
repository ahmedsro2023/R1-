// Marques R one specialises in. Each keeps its old URL at /service/<slug>/.
// car: id of a 3D model in the Build Studio, so the brand page can open it directly.
export interface Brand { slug: string; name: string; group: 'European' | 'Exotic' | 'American'; models: string[]; line: string; car?: string }

export const BRANDS: Brand[] = [
  { slug: 'ferrari-repair', name: 'Ferrari', group: 'Exotic', car: 'ferrari-f8', models: ['F8 Tributo', 'Roma', '296', '488', 'SF90', 'Purosangue'], line: 'Servicing, diagnostics and body work for modern and classic Ferraris.' },
  { slug: 'lamborghini-repair', name: 'Lamborghini', group: 'Exotic', car: 'lamborghini-revuelto', models: ['Urus', 'Huracán', 'Aventador', 'Revuelto'], line: 'Urus and V10/V12 servicing, electrics and paint.' },
  { slug: 'mclaren-repair', name: 'McLaren', group: 'Exotic', car: 'mclaren-570s', models: ['570S', '720S', 'GT', 'Artura', '750S'], line: 'Carbon-tub cars handled with the right lifting and procedures.' },
  { slug: 'rolls-royce-facelift-repair', name: 'Rolls-Royce', group: 'Exotic', car: 'rolls-royce-phantom', models: ['Phantom', 'Ghost', 'Cullinan', 'Wraith', 'Dawn'], line: 'Facelift conversions, air suspension and detailing for Rolls-Royce.' },
  { slug: 'bentley-repair', name: 'Bentley', group: 'Exotic', models: ['Continental GT', 'Bentayga', 'Flying Spur'], line: 'W12 and V8 servicing, air suspension and electrics.' },
  { slug: 'maserati-repair', name: 'Maserati', group: 'Exotic', models: ['Ghibli', 'Levante', 'Quattroporte', 'MC20', 'Grecale'], line: 'Engine, gearbox and electrical work for Maserati.' },
  { slug: 'porsche-repair', name: 'Porsche', group: 'European', car: 'porsche-taycan', models: ['911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'], line: 'From 911 servicing to Cayenne air suspension and Taycan care.' },
  { slug: 'mercedes-repair', name: 'Mercedes-Benz', group: 'European', car: 'mercedes-benz-mersedes-g63', models: ['G-Class', 'S-Class', 'AMG GT', 'GLE', 'C 63'], line: 'AMG tuning, G-Class servicing and full diagnostics.' },
  { slug: 'bmw-repair', name: 'BMW', group: 'European', car: 'bmw-m3', models: ['M3', 'M4', 'M5', 'X5', 'X6', '7 Series'], line: 'M-car tuning, ZF/DCT gearbox work and coding.' },
  { slug: 'audi-repair', name: 'Audi', group: 'European', car: 'audi-r8', models: ['R8', 'RS 6', 'RS 7', 'RS Q8', 'Q7'], line: 'RS tuning, S tronic gearboxes and quattro systems.' },
  { slug: 'jaguar-repair', name: 'Jaguar', group: 'European', models: ['F-Type', 'F-Pace', 'XF', 'XJ'], line: 'Supercharged V6 and V8 servicing and diagnostics.' },
  { slug: 'mini-cooper-repair', name: 'MINI', group: 'European', models: ['Cooper S', 'John Cooper Works', 'Countryman'], line: 'Servicing, tuning and repairs for MINI.' },
  { slug: 'volkswagen-repair', name: 'Volkswagen', group: 'European', models: ['Golf GTI', 'Golf R', 'Touareg', 'Tiguan'], line: 'GTI and R tuning, DSG gearbox work and servicing.' },
  { slug: 'viper-repair', name: 'Dodge Viper', group: 'American', models: ['Viper SRT', 'Viper ACR'], line: 'V10 servicing and repairs for the Viper.' },
  { slug: 'cadillac-repair', name: 'Cadillac', group: 'American', models: ['Escalade', 'CT5-V', 'CT4-V'], line: 'Escalade and V-Series servicing and electrics.' },
  { slug: 'mustang-repair', name: 'Ford Mustang', group: 'American', models: ['Mustang GT', 'Shelby GT500', 'Mach 1'], line: 'Coyote V8 tuning, exhaust and servicing.' },
  { slug: 'chrysler-repair', name: 'Chrysler', group: 'American', models: ['300C', '300 SRT'], line: 'HEMI servicing and repairs.' },
  { slug: 'jeep-repair', name: 'Jeep', group: 'American', models: ['Wrangler', 'Grand Cherokee', 'Gladiator'], line: 'Off-road and SRT servicing, suspension and electrics.' },
  { slug: 'ram-repair', name: 'RAM', group: 'American', models: ['RAM 1500', 'TRX'], line: 'TRX and 1500 servicing, tuning and suspension.' },
  { slug: 'dodge-repair', name: 'Dodge', group: 'American', models: ['Challenger', 'Charger', 'Durango SRT'], line: 'Scat Pack and Hellcat servicing and performance.' },
  { slug: 'ford-repair', name: 'Ford', group: 'American', models: ['F-150 Raptor', 'Explorer', 'Expedition'], line: 'Raptor and EcoBoost servicing, tuning and repairs.' },
  { slug: 'gmc-repair', name: 'GMC', group: 'American', models: ['Yukon', 'Sierra', 'Hummer EV'], line: 'Yukon and Sierra servicing and electrics.' },
  { slug: 'chevrolet-repair', name: 'Chevrolet', group: 'American', models: ['Corvette', 'Camaro', 'Tahoe', 'Silverado'], line: 'Corvette and Camaro performance and servicing.' },
];
export const getBrand = (slug: string) => BRANDS.find(b => b.slug === slug);

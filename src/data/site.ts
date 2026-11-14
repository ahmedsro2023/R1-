// One place for the business facts used by every page, the menu, the footer and the JSON-LD.
// Anything marked CONFIRM should be checked with R one before launch.
export const SITE = {
  name: 'R one Performance',
  legal: 'R one Performance Garage',
  url: 'https://roneperformance.com',
  tagline: 'Precision, not noise.',
  description:
    'Luxury car repair, body work and ECU performance tuning in Umm Ramool, Dubai. Build your car in 3D, see the price, then book.',
  phone: '+971569549997',
  phoneLabel: '+971 56 954 9997',
  whatsapp: '971569549997',
  email: 'info@roneperformance.com',
  address: {
    street: '5th St',
    area: 'Umm Ramool',
    city: 'Dubai',
    country: 'AE',
    countryName: 'United Arab Emirates',
  },
  // CONFIRM: the current site shows 9:00am–8:00pm with no closed day.
  hours: { open: '09:00', close: '20:00', days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=R+one+Performance+Umm+Ramool+Dubai',
  mapsEmbed: 'https://www.google.com/maps?q=R+one+Performance+Umm+Ramool+Dubai&output=embed',
  reviewUrl: 'https://g.page/r/CZqadifE3TBnEBM/review',
  careersUrl: 'https://r1performance.zohorecruit.com/jobs/Careers',
  social: {
    instagram: 'https://www.instagram.com/rone.garage/',
    tiktok: 'https://www.tiktok.com/@r.one.performance',
    linkedin: 'https://www.linkedin.com/company/r-one-performance-garage/',
  },
  clients: '9,000+',
};

// Tuning calculator from R one's US partner.
// type: 'none'   -> our own enquiry form is shown (current state)
//       'iframe' -> src is loaded in a framed panel
//       'script' -> src is loaded as a script, and mountId is the element it renders into
export const TUNING_PARTNER: { type: 'none' | 'iframe' | 'script'; name: string; src: string; mountId: string; height: number } = {
  type: 'none',
  name: '',
  src: '',
  mountId: 'partner-calculator',
  height: 900,
};

// Photos currently served from the old WordPress site.
// Before the domain moves to the new site, download each file into /public/img/ and change BASE to '/img/'.
const BASE = 'https://roneperformance.com/wp-content/uploads/';
export const PHOTO = {
  rim: BASE + '2023/11/bg-page-title1.jpg',
  polish: BASE + '2023/11/glry-4.jpg',
  engine: BASE + '2023/11/glry-6.jpg',
  wheel: BASE + '2023/11/glry-2.jpg',
  tech: BASE + '2023/11/glry-3.jpg',
  wash: BASE + '2023/11/glry-5.jpg',
  bay: BASE + '2024/01/bg-slide-home-1-min.jpg',
  hero: BASE + '2024/01/bg-video.jpg',
};

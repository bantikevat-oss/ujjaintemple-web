import { CAB_ROUTES, VEHICLES, VEHICLE_ORDER, type RouteId, type VehicleId } from './rates';

/**
 * "From ₹X" on the package pages (Aman, 2026-11-21: "Haan, P1 bana do" — after the competitor
 * read showed every Ujjain package rival prints a price and UT printed "rate on the call").
 *
 * 🔴 CAR ONLY. The Lagat sheet (`ut-costs.json` on the box) has every hotel row empty on
 * 2026-11-21, so no hotel figure is printed anywhere. The page says the hotel is added in the
 * class the visitor picks, in the same quote.
 *
 * Every leg reads the PUBLIC cab rate card (`rates.ts`), so a package can never show a car
 * price that differs from the cab widget or /pricing/ for the same day. The one leg not on the
 * card — Nalkheda (Baglamukhi) — is the vendor's net from the Lagat sheet + ~15%, rounded to
 * ₹100: the same formula Aman approved for the card on 2026-10-28 (net 2,750 / 3,000 / 4,500).
 *
 * ⚠️ The panel's "Package banao" adds 30% (rules → markup_pct) on net lines, so a quote built
 * there for the same car comes out ABOVE these figures. Before deploy Aman decides: the quote
 * team quotes the car at these numbers, or the page moves to the panel's markup.
 *
 * Packages with no entry here (4-day Maheshwar–Mandu, 5-day Panch Jyotirlinga, group) need
 * driver nights / tempo traveller rates that are not on the sheet — they keep "rate with plan".
 * These are business terms: change a number only on Aman's word.
 */

type Leg = { route: RouteId } | { fixed: Record<VehicleId, number> };

/** Vendor net 2,750 / 3,000 / 4,500 (Lagat cab.nalkheda) + ~15%, rounded to ₹100. */
const NALKHEDA_ROUND: Record<VehicleId, number> = { dzire: 3200, ertiga: 3500, innova: 5200 };

export interface PackagePrice {
  /** Day by day, which car leg it uses. */
  legs: Leg[];
  /** Vehicles this package is sold in (premium = Innova only). */
  vehicles?: VehicleId[];
  /** Price is for one day (premium: 1–3 days at the visitor's pace). */
  perDay?: boolean;
  /** One line under the price: what the car figure assumes. */
  basis: { hi: string; en: string };
}

export const PACKAGE_PRICES: Record<string, PackagePrice> = {
  'ujjain-darshan-package': {
    legs: [{ route: 'ujjain-local' }],
    basis: { hi: '1 दिन, 8 घंटे / 80 किमी', en: '1 day, 8 hours / 80 km' },
  },
  'ujjain-sightseeing-package': {
    legs: [{ route: 'ujjain-local' }],
    basis: { hi: '1 दिन, 8 घंटे / 80 किमी', en: '1 day, 8 hours / 80 km' },
  },
  'ujjain-budget-tour-package': {
    legs: [{ route: 'ujjain-local' }],
    vehicles: ['dzire', 'ertiga'],
    basis: { hi: '1 दिन, 8 घंटे / 80 किमी', en: '1 day, 8 hours / 80 km' },
  },
  'ujjain-premium-tour-package': {
    legs: [{ route: 'ujjain-local' }],
    vehicles: ['innova'],
    perDay: true,
    basis: { hi: 'हर दिन, 8 घंटे / 80 किमी, इनोवा', en: 'Per day, 8 hours / 80 km, Innova' },
  },
  'ujjain-omkareshwar-package': {
    legs: [{ route: 'ujjain-local' }, { route: 'omkareshwar-round' }],
    basis: {
      hi: 'दिन 1 उज्जैन दर्शन, दिन 2 ओंकारेश्वर आना-जाना, रात उज्जैन में',
      en: 'Day 1 Ujjain darshan, Day 2 Omkareshwar and back, night in Ujjain',
    },
  },
  'ujjain-3-day-package': {
    legs: [{ route: 'ujjain-local' }, { route: 'omkareshwar-round' }, { route: 'ujjain-local' }],
    basis: {
      hi: 'दिन 1 और 3 उज्जैन दर्शन, दिन 2 ओंकारेश्वर आना-जाना',
      en: 'Days 1 and 3 Ujjain darshan, Day 2 Omkareshwar and back',
    },
  },
  'ujjain-baglamukhi-2-days': {
    legs: [{ route: 'ujjain-local' }, { fixed: NALKHEDA_ROUND }],
    basis: {
      hi: 'दिन 1 उज्जैन दर्शन, दिन 2 नलखेड़ा आना-जाना',
      en: 'Day 1 Ujjain darshan, Day 2 Nalkheda and back',
    },
  },
  '84-mahadev-parikrama-package': {
    legs: [{ route: 'ujjain-fullday' }, { route: 'ujjain-fullday' }],
    basis: {
      hi: '2 पूरे दिन, हर दिन 12 घंटे / 120 किमी',
      en: '2 full days, 12 hours / 120 km each',
    },
  },
  'indore-ujjain-omkareshwar-2-days': {
    legs: [{ route: 'indore-airport' }, { route: 'ujjain-local' }, { route: 'omkareshwar-round' }],
    basis: {
      hi: 'इंदौर पिकअप, दिन 1 उज्जैन दर्शन, दिन 2 ओंकारेश्वर होकर इंदौर ड्रॉप',
      en: 'Indore pickup, Day 1 Ujjain darshan, Day 2 via Omkareshwar to an Indore drop',
    },
  },
};

export const isPerDay = (slug: string) => Boolean(PACKAGE_PRICES[slug]?.perDay);

const legFare = (leg: Leg, v: VehicleId): number | null =>
  'route' in leg ? CAB_ROUTES[leg.route].fares[v] : leg.fixed[v];

export interface VehiclePrice { id: VehicleId; seats: number; total: number }

/** Car total for the whole package, per vehicle it is sold in. Empty = not priced. */
export function packageCarPrices(slug: string): VehiclePrice[] {
  const p = PACKAGE_PRICES[slug];
  if (!p) return [];
  return (p.vehicles ?? VEHICLE_ORDER).flatMap((v) => {
    const fares = p.legs.map((l) => legFare(l, v));
    if (fares.some((f) => f === null)) return [];
    return [{ id: v, seats: VEHICLES[v].seats, total: (fares as number[]).reduce((a, b) => a + b, 0) }];
  });
}

/** Lowest car total, for "From ₹X". null = package keeps "rate with plan". */
export function packageFromPrice(slug: string): VehiclePrice | null {
  const all = packageCarPrices(slug);
  return all.length ? all.reduce((a, b) => (b.total < a.total ? b : a)) : null;
}

/** Group size (LeadForm / TripShapeFields values) → the smallest car that seats them. */
export const PEOPLE_TO_SEATS: Record<string, number> = { '1-2': 2, '3-4': 4, '5-6': 6, '7': 7 };

export function vehicleForPeople(slug: string, people: string): VehiclePrice | null {
  const need = PEOPLE_TO_SEATS[people];
  if (!need) return null;
  return packageCarPrices(slug).find((v) => v.seats >= need) ?? null;
}

/* ── Per-person price, three hotel tiers ─────────────────────────────────────────────────────
   Aman 2026-11-21: "ujjaintourism.com ko follow karo … start wala … per person cost … std dlx super dlx",
   then "ye per person ke rate hai package ke hotel gadi ke — iska ujjaintourism se 5% kam kar do".

   STANDARD = the ujjaintourism.com Standard per-person rate for the matching package, −5%, rounded DOWN to
   ₹100 (so it is always at least 5% under). Read 2026-11-21 from their package pages; they price only
   Standard ("Minimum 3 Persons", Deluxe / Premium = "contact"). Packages with no counterpart there use
   the closest one (named in `RIVAL_STD`).
   DELUXE / SUPER DELUXE and 1–2 people = Standard + what that really adds to OUR cost (bigger room or
   Innova from the rate card; fewer people sharing the car and room) × 1.3 — the same 30% the panel's
   "Package banao" adds on net lines. Market hotel room rates below are only for that difference.
   Group size: one flat per-person rate from 3 to 7 people (like theirs, min 3). 8+ → group, quoted.
   🔴 Business terms — change only on Aman's word. Never name the other site on our pages. */

export type HotelTier = 'standard' | 'deluxe' | 'superdeluxe';
export const HOTEL_TIER_ORDER: HotelTier[] = ['standard', 'deluxe', 'superdeluxe'];

export const HOTEL_TIERS: Record<HotelTier, { room: number; stay: 'standard' | 'deluxe' | 'premium'; t: { hi: string; en: string }; d: { hi: string; en: string } }> = {
  standard:    { room: 2000, stay: 'standard', t: { hi: 'स्टैंडर्ड', en: 'Standard' },      d: { hi: 'साफ़-सुथरा AC होटल', en: 'Clean AC hotel' } },
  deluxe:      { room: 3500, stay: 'deluxe',   t: { hi: 'डीलक्स', en: 'Deluxe' },           d: { hi: '3★ होटल, मंदिर क्षेत्र के पास', en: '3★ hotel near the temple area' } },
  superdeluxe: { room: 6000, stay: 'premium',  t: { hi: 'सुपर डीलक्स', en: 'Super Deluxe' }, d: { hi: '4★ या उससे ऊपर, इनोवा गाड़ी', en: '4★ or above, Innova car' } },
};

export const RIVAL_DISCOUNT = 0.05;

/** ujjaintourism.com Standard ₹/person we sit 5% under, and which of their packages it is. */
const RIVAL_STD: Record<string, { rate: number; theirs: string }> = {
  'ujjain-omkareshwar-package':                { rate: 6500, theirs: 'Ujjain – Omkareshwar Jyotirlinga, 1N/2D (card)' },
  'ujjain-3-day-package':                      { rate: 8500, theirs: 'Ujjain & Omkareshwar Jyotirlinga, 2N/3D' },
  'indore-ujjain-omkareshwar-2-days':          { rate: 7500, theirs: 'Ujjain – Indore – Omkareshwar, 2N/3D' },
  'ujjain-baglamukhi-2-days':                  { rate: 6500, theirs: 'Ujjain & Baglamukhi, Standard' },
  'ujjain-omkareshwar-maheshwar-mandu-4-days': { rate: 9000, theirs: 'Ujjain – Omkareshwar – Maheshwar – Indore, 3N/4D (card)' },
  // No direct counterpart — closest is their Ujjain-only package (₹4,200, 1N/2D Standard).
  'ujjain-darshan-package':                    { rate: 4200, theirs: 'Exclusive Ujjain Spiritual, Standard (closest)' },
  'ujjain-sightseeing-package':                { rate: 4200, theirs: 'Exclusive Ujjain Spiritual, Standard (closest)' },
  'ujjain-budget-tour-package':                { rate: 4200, theirs: 'Exclusive Ujjain Spiritual, Standard (closest)' },
  'ujjain-premium-tour-package':               { rate: 4200, theirs: 'Exclusive Ujjain Spiritual, Standard (closest)' },
  '84-mahadev-parikrama-package':              { rate: 4200, theirs: 'Exclusive Ujjain Spiritual, Standard (closest)' },
};

/** Hotel nights each package includes. 1-day packages include one night (most enquirers stay). */
const NIGHTS: Record<string, number> = {
  'ujjain-darshan-package': 1,
  'ujjain-sightseeing-package': 1,
  'ujjain-budget-tour-package': 1,
  'ujjain-premium-tour-package': 1,
  'ujjain-omkareshwar-package': 1,
  'indore-ujjain-omkareshwar-2-days': 1,
  'ujjain-3-day-package': 2,
  'ujjain-baglamukhi-2-days': 1,
  '84-mahadev-parikrama-package': 1,
  'ujjain-omkareshwar-maheshwar-mandu-4-days': 3,
};

/** Tiers a package is sold in (budget = standard only; premium = deluxe and up). */
const TIERS: Record<string, HotelTier[]> = {
  'ujjain-budget-tour-package': ['standard'],
  'ujjain-premium-tour-package': ['deluxe', 'superdeluxe'],
};

export const tiersFor = (slug: string): HotelTier[] => TIERS[slug] ?? HOTEL_TIER_ORDER;
export const nightsFor = (slug: string) => NIGHTS[slug] ?? 0;
/** Group size the flat per-person rate starts at ("minimum 3", as the market quotes it). */
export const STARTING_PEOPLE = 3;
export const MAX_PRICED_PEOPLE = 7;
/** Markup on the extra cost of a tier upgrade or a smaller group (panel rules → markup_pct = 30). */
const UPLIFT_MARKUP = 1.3;
/** 4-day package has no car legs on the rate card (driver nights not on the sheet): Innova uplift per
    person per day, from the card's sedan→Innova gap (~₹1,900–2,600 a day) shared by 3. */
const FALLBACK_INNOVA_PP_DAY = 700;
/** …and its 1–2 person surcharge, as a share of the Standard rate. */
const FALLBACK_SMALL_GROUP: Record<number, number> = { 1: 1.0, 2: 0.25 };

function hotelPerNight(n: number, room: number) {
  if (n <= 1) return room;
  return Math.floor(n / 2) * room + (n % 2) * Math.round(room * 0.3);
}

export function tierCar(slug: string, n: number, tier: HotelTier): VehiclePrice | null {
  const cars = packageCarPrices(slug).filter((v) => v.seats >= n);
  if (!cars.length) return null;
  if (tier === 'superdeluxe') return cars.find((v) => v.id === 'innova') ?? cars[0];
  return cars[0];
}

/** Our cost-side ₹/person (car + market hotel) — used only for the tier and group-size ratios. */
function costPerPerson(slug: string, n: number, tier: HotelTier): number | null {
  const car = tierCar(slug, n, tier);
  if (!car) return null;
  return (car.total + hotelPerNight(n, HOTEL_TIERS[tier].room) * nightsFor(slug)) / n;
}

/** Standard ₹/person for 3+ people: the matched rate −5%, rounded down to ₹100. */
export function standardRate(slug: string): number | null {
  const r = RIVAL_STD[slug];
  return r ? Math.floor((r.rate * (1 - RIVAL_DISCOUNT)) / 100) * 100 : null;
}

/** Approx. ₹ per person, or null when not priced (8+ people, unpriced package, tier not sold). */
export function perPerson(slug: string, n: number, tier: HotelTier): number | null {
  const std = standardRate(slug);
  if (!std || n < 1 || n > MAX_PRICED_PEOPLE || !tiersFor(slug).includes(tier)) return null;
  const nights = nightsFor(slug);
  const size = Math.max(n, STARTING_PEOPLE);
  let extra: number;
  const base = costPerPerson(slug, STARTING_PEOPLE, 'standard');
  const mine = costPerPerson(slug, size, tier);
  const small = n < STARTING_PEOPLE ? costPerPerson(slug, n, tier) : mine;
  if (base !== null && mine !== null && small !== null) {
    extra = (small - base) * UPLIFT_MARKUP;
  } else {
    const hotel = (t: HotelTier) => (hotelPerNight(STARTING_PEOPLE, HOTEL_TIERS[t].room) / STARTING_PEOPLE) * nights;
    extra = (hotel(tier) - hotel('standard')) * UPLIFT_MARKUP
      + (tier === 'superdeluxe' ? FALLBACK_INNOVA_PP_DAY * (nights + 1) : 0)
      + (n < STARTING_PEOPLE ? std * FALLBACK_SMALL_GROUP[n] : 0);
  }
  return Math.ceil((std + Math.max(0, extra)) / 100) * 100;
}

/** "Starting from ₹X / person" — the cheapest tier sold, at 3+ people. */
export function startingPerPerson(slug: string): number | null {
  const all = tiersFor(slug).map((t) => perPerson(slug, STARTING_PEOPLE, t)).filter((x): x is number => x !== null);
  return all.length ? Math.min(...all) : null;
}

/** For the price sheet shown to Aman — which rival rate a package follows. */
export const rivalFor = (slug: string) => RIVAL_STD[slug] ?? null;

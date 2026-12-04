import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight, BadgeIndianRupee, Building2, Calendar, CalendarCheck, Car, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, KeyRound, Loader2, Lock, MapPin, MessageCircle, Navigation, Phone, PhoneCall, ShieldCheck, User, Users, Wallet } from 'lucide-react';
import type { Locale } from '../../i18n';
import { SITE } from '../../lib/site';
import { CONTACT_EVT, readContact, saveContact } from '../../lib/cabContact';
import {
  CAB_ROUTES, PICKUPS, PLACES, TRIP_TYPES, VEHICLES, VEHICLE_ORDER,
  dropsFor, inr, routeFor, tripTypesFor,
  type PlaceId, type TripType, type VehicleId,
} from '../../data/rates';

/*
 * Ola / oneway.cab-style cab booking (Aman, 2026-10-27), in three short steps so none needs
 * scrolling: (1) trip type tiles → pickup → drop → date → "See fares" (no time box since 2026-10-30 —
 * Aman: the driver fixes the pickup time with the traveller on the phone);
 * (2) name + mobile, verified by SMS OTP (Aman, 2026-10-28: fares only after the number —
 * every fare look becomes a lead); (3) one fixed fare per car → pickup point → pay ₹500.
 * Fares come only from data/rates.ts; only priced combinations appear. A verified contact is
 * remembered for 30 days, so the next search goes straight to fares. /pricing/ stays public:
 * Razorpay reads it before approving the merchant account.
 * Trust lines say only what is true today.
 */

/**
 * Booking link with the trip filled in (2026-10-28): /cab-booking/?from=&to=&type=&date=&time=&v=.
 * The team sends it from the lead mail ("fare dekha, pay nahi kiya"); the widget reads it on load.
 */
const readPrefill = () => {
  if (typeof window === 'undefined') return null;
  const q = new URLSearchParams(window.location.search);
  const from = q.get('from') as PlaceId | null, to = q.get('to') as PlaceId | null, type = q.get('type') as TripType | null;
  if (!from || !to || !type || !(from in PLACES) || !(to in PLACES) || !['oneway', 'round', 'local'].includes(type)) return null;
  if (!routeFor(from, to, type)) return null;
  const v = q.get('v');
  return {
    from, to, type,
    date: /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') || '') ? (q.get('date') as string) : '',
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(q.get('time') || '') ? (q.get('time') as string) : '',
    vehicle: v && v in VEHICLES ? (v as VehicleId) : null,
  };
};

type OtpReply = { success?: boolean; skip?: boolean; reason?: string; error?: string; wait?: number; left?: number };
const callOtp = async (fields: Record<string, string>): Promise<OtpReply | null> => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
  try {
    const res = await fetch('/api/otp.php', { method: 'POST', body: fd });
    return await res.json() as OtpReply;
  } catch { return null; }   // endpoint unreachable — the caller lets the visitor through unverified
};

type Preset = { from: PlaceId; to: PlaceId; type: TripType };

export const ADVANCE = 500;   // ₹500 flat advance (Aman, 2026-10-27) — the server sets the real amount

/* Fare on a call, not on screen (Aman, 2026-11-09: "rate mat dikhao, sirf lead ko OTP verified
   kar do"). 19 cab + 6 package leads in 1–9 Nov, 0 paid bookings since the fare gate went live on
   10-28. The widget now ends at an OTP-verified enquiry; the team calls with the fare. The fare /
   reserve / ₹500 screens below stay in the file — set this to false to bring them back. */
const QUOTE_ON_CALL = false;

/* Pay-only booking (Aman, 2026-12-04: "rate show kar do … confirm book kare to thik hai, otherwise
   enq mat lo … ₹500 adv … 1 hour me confirm, 10 am–6 pm … confirm nahi kiya to 100% refund").
   53 cab enquiries in 30 days, 0 paid, and the team could not follow them all up. Now: the fare is
   on screen straight after the trip (no name, no OTP, no lead saved), Dzire / Ertiga / Innova are
   sold online, and the only way through is the ₹500 advance. No "reserve without advance". */
const ONLINE_CARS: VehicleId[] = ['dzire', 'ertiga', 'innova'];   // Innova added same day, with Aman's new Innova card
const MAX_ONLINE_PAX = 7;   // Innova seats; 8+ → more than one car, on WhatsApp
const OFFICE = { open: 10, close: 18, nextDayBy: '11 AM' };   // IST

/** Current hour/minute in India, whatever the visitor's own time zone. */
const istNow = () => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date());
  return { h: Number(p.find((x) => x.type === 'hour')?.value ?? 0), m: Number(p.find((x) => x.type === 'minute')?.value ?? 0) };
};
const clock = (h: number, m: number) => `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
/** When the team promises to confirm a booking paid right now. */
const confirmByLabel = (hi: boolean) => {
  const { h, m } = istNow();
  if (h >= OFFICE.open && h < OFFICE.close) {
    const t = h * 60 + m + 60;
    return hi ? `आज ${clock(Math.floor(t / 60), t % 60)} तक` : `by ${clock(Math.floor(t / 60), t % 60)} today`;
  }
  if (h < OFFICE.open) return hi ? 'आज सुबह 11 बजे तक' : `by ${OFFICE.nextDayBy} today`;
  return hi ? 'कल सुबह 11 बजे तक' : `by ${OFFICE.nextDayBy} tomorrow`;
};

/* Razorpay Checkout, loaded only when someone actually pays. */
type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpInstance = { open: () => void; on: (ev: string, cb: (r: { error?: { description?: string } }) => void) => void };
declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => RzpInstance } }
let rzpLoader: Promise<boolean> | null = null;
const loadRazorpay = () => {
  if (window.Razorpay) return Promise.resolve(true);
  rzpLoader = rzpLoader ?? new Promise<boolean>((resolve) => {
    const sc = document.createElement('script');
    sc.src = 'https://checkout.razorpay.com/v1/checkout.js';
    sc.onload = () => resolve(true);
    sc.onerror = () => { rzpLoader = null; resolve(false); };
    document.body.appendChild(sc);
  });
  return rzpLoader;
};

const isoOf = (d: Date) => {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
};

/** 04:00 → 22:00, every 30 minutes. */
const SLOTS = Array.from({ length: 37 }, (_, i) => {
  const mins = 4 * 60 + i * 30;
  const h = Math.floor(mins / 60), m = mins % 60;
  const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return { value, label: `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` };
});

const SEAT_HINT: Record<VehicleId, { hi: string; en: string }> = {
  dzire:  { hi: '1–4 लोग', en: '1–4 people' },
  ertiga: { hi: 'परिवार · 6 तक', en: 'Family · up to 6' },
  innova: { hi: 'आरामदायक · 7 तक', en: 'Comfort · up to 7' },
};

/* Tabs, Savaari-style. Airport is its own tab (it is a one-way rate row of its own), so the
   One way tab lists only the non-airport one-way trips. */
type Tab = 'oneway' | 'round' | 'local' | 'airport';
const TAB_ORDER: Tab[] = ['oneway', 'round', 'local', 'airport'];
const TAB_LABEL: Record<Tab, { hi: string; en: string }> = {
  oneway:  { hi: 'वन-वे', en: 'One way' },
  round:   { hi: 'राउंड ट्रिप', en: 'Round trip' },
  local:   { hi: 'लोकल', en: 'Local' },
  airport: { hi: 'एयरपोर्ट', en: 'Airport' },
};
const typeOf = (tab: Tab): TripType => (tab === 'airport' ? 'oneway' : tab);
const fits = (tab: Tab, from: PlaceId, to: PlaceId) => {
  const r = routeFor(from, to, typeOf(tab));
  if (!r) return false;
  if (tab === 'airport') return r === 'indore-airport';
  if (tab === 'oneway') return r !== 'indore-airport';
  return true;
};
const pickupsFor = (tab: Tab) => PICKUPS.filter((p) => dropsFor(p).some((d) => fits(tab, p, d)));
const dropsForTab = (from: PlaceId, tab: Tab) => dropsFor(from).filter((d) => fits(tab, from, d));
const tabOf = (p: Preset): Tab => (routeFor(p.from, p.to, p.type) === 'indore-airport' ? 'airport' : p.type);

/**
 * Date picker (Aman, 2026-10-30: "3 days drop down ho and then calendar aa jaye"). The 60-option
 * dropdown made far trips a long scroll. Opens under the field row (the card clips popovers):
 * the next 3 days as one-tap chips, then a month calendar. Only dates in `days` can be picked.
 */
function DatePanel({ days, value, hi, onPick }: {
  days: { iso: string; label: string }[]; value: string; hi: boolean; onPick: (iso: string) => void;
}) {
  const ok = useMemo(() => new Set(days.map((d) => d.iso)), [days]);
  const first = days[0]?.iso ?? '', last = days[days.length - 1]?.iso ?? '';
  // Opens on the chosen date's month, else on the first date after the chips (31 Oct → November).
  const [month, setMonth] = useState((value || days[3]?.iso || first).slice(0, 7));   // YYYY-MM
  const loc = hi ? 'hi-IN' : 'en-IN';
  const [y, m] = month.split('-').map(Number);
  const lead = new Date(y, m - 1, 1).getDay();                       // Sunday-first grid
  const count = new Date(y, m, 0).getDate();
  const shift = (n: number) => { const d = new Date(y, m - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); };
  const week = Array.from({ length: 7 }, (_, i) => new Date(2026, 1, 1 + i).toLocaleDateString(loc, { weekday: 'narrow' }));   // 1 Feb 2026 = Sunday
  const cells = [...Array(lead).fill(''), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const navBtn = 'flex h-8 w-8 items-center justify-center rounded-full text-maroon hover:bg-cream-light disabled:opacity-25 disabled:hover:bg-transparent';
  return (
    <div data-date-panel className="rounded-2xl border border-cream-dark bg-white p-3 shadow-lg sm:p-4">
      <div className="grid grid-cols-3 gap-2">
        {days.slice(0, 3).map((d) => (
          <button key={d.iso} type="button" onClick={() => onPick(d.iso)}
            className={`rounded-xl border px-1 py-1.5 leading-tight ${value === d.iso ? 'border-maroon bg-maroon text-white' : 'border-maroon/30 text-ink hover:bg-cream-light'}`}>
            <span className="block text-[11px] font-semibold opacity-80">{d.label.split(' · ')[0]}</span>
            <span className="block text-sm font-bold">{d.label.split(' · ')[1]}</span>
          </button>
        ))}
      </div>
      <div className="mx-auto mt-3 max-w-xs">
        <div className="flex items-center justify-between">
          <button type="button" className={navBtn} onClick={() => shift(-1)} disabled={month <= first.slice(0, 7)} aria-label={hi ? 'पिछला महीना' : 'Previous month'}><ChevronLeft className="h-4 w-4" aria-hidden /></button>
          <p className="text-sm font-bold text-ink">{new Date(y, m - 1, 1).toLocaleDateString(loc, { month: 'long', year: 'numeric' })}</p>
          <button type="button" className={navBtn} onClick={() => shift(1)} disabled={month >= last.slice(0, 7)} aria-label={hi ? 'अगला महीना' : 'Next month'}><ChevronRight className="h-4 w-4" aria-hidden /></button>
        </div>
        <div className="mt-1 grid grid-cols-7 text-center text-[11px] font-bold text-ink-mute">{week.map((w, i) => <span key={i} className="py-1">{w}</span>)}</div>
        <div className="grid grid-cols-7 gap-y-1 text-center">
          {cells.map((iso, i) => iso === '' ? <span key={`e${i}`} /> : (
            <button key={iso} type="button" disabled={!ok.has(iso)} onClick={() => onPick(iso)}
              aria-pressed={value === iso}
              aria-label={new Date(`${iso}T00:00:00`).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })}
              className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${value === iso ? 'bg-maroon text-white' : ok.has(iso) ? 'text-ink hover:bg-cream-light' : 'text-ink-mute/40'}`}>
              {Number(iso.slice(8))}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-ink-mute">{hi ? 'पिकअप का समय ड्राइवर आपसे फ़ोन पर तय करेगा' : 'The driver fixes the pickup time with you on the phone'}</p>
    </div>
  );
}

export function CabBookingWidget({ locale, source, preset, showTitle = true }: {
  locale: Locale; source: string; preset?: Preset; showTitle?: boolean;
}) {
  const hi = locale === 'hi';
  const start: Preset = preset ?? { from: 'ujjain', to: 'omkareshwar', type: 'round' };

  const [tab, setTab] = useState<Tab>(tabOf(start));
  const type = typeOf(tab);
  const [from, setFrom] = useState<PlaceId>(start.from);
  const [to, setTo] = useState<PlaceId>(start.to);
  const [date, setDate] = useState('');
  const [calOpen, setCalOpen] = useState(false);
  // Passengers (Aman, 2026-10-30): picks the smallest car that fits; '8' = 8 or more → more than one car.
  const [pax, setPax] = useState('');
  const [time, setTime] = useState('');
  const [vehicle, setVehicle] = useState<VehicleId>('dzire');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupNote, setPickupNote] = useState('');
  const [paying, setPaying] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [confirmBy, setConfirmBy] = useState('');   // "by 3:45 PM today" — fixed at the moment of payment
  const [requested, setRequested] = useState(false);   // step 4 without payment (gateway off)
  const [reserved, setReserved] = useState(false);     // step 4: reserved, advance due later
  const [error, setError] = useState('');
  const [known, setKnown] = useState(false);            // contact already given (this visit or a recent one)
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [verifiedPhone, setVerifiedPhone] = useState('');   // mobile that passed OTP in the last 30 days

  useEffect(() => {
    const load = () => {
      const c = readContact();
      if (c) { setName(c.name); setPhone(c.phone); setKnown(true); setVerifiedPhone(c.v ? c.phone : ''); }
    };
    load();
    window.addEventListener(CONTACT_EVT, load);
    return () => window.removeEventListener(CONTACT_EVT, load);
  }, []);
  // A booking link from the lead mail fills the trip in (date only if it is still bookable).
  const [prefillDate, setPrefillDate] = useState('');
  useEffect(() => {
    const p = readPrefill();
    if (!p) return;
    setTab(tabOf(p)); setFrom(p.from); setTo(p.to);
    if (p.time) setTime(p.time);
    if (p.vehicle && ONLINE_CARS.includes(p.vehicle)) setVehicle(p.vehicle);
    if (p.date) setPrefillDate(p.date);
    window.gtag?.('event', 'booking_link_open', { source });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = window.setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  // Date options are built after mount: the page is pre-rendered at build time, and "Today"
  // must mean the visitor's today, not the build day.
  const [days, setDays] = useState<{ iso: string; label: string }[]>([]);
  const [tomorrowClosed, setTomorrowClosed] = useState(false);
  useEffect(() => {
    const out: { iso: string; label: string }[] = [];
    // No same-day bookings (Aman, 2026-10-27): the list starts tomorrow; today's trips go to a call.
    // After 6 PM IST the team confirms only by 11 AM next morning — too late for tomorrow's pickup,
    // so tomorrow drops off the online list (2026-12-04).
    const firstDay = istNow().h >= OFFICE.close ? 2 : 1;
    setTomorrowClosed(firstDay === 2);
    for (let i = firstDay; i <= 60; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const dm = d.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });
      const wd = d.toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { weekday: 'short' });
      const lead = i === 1 ? (hi ? 'कल' : 'Tomorrow') : wd;
      out.push({ iso: isoOf(d), label: `${lead} · ${dm}` });
    }
    setDays(out);
  }, [hi]);
  useEffect(() => {
    if (prefillDate && days.some((d) => d.iso === prefillDate)) { setDate(prefillDate); setPrefillDate(''); }
  }, [days, prefillDate]);

  const routeId = routeFor(from, to, type);
  const route = routeId ? CAB_ROUTES[routeId] : null;

  /* Date-wise fares set in /panel/rates.php (festival days etc.). The static rate card is the
     default; the server answers which fares differ on the chosen date. Until it answers, fares
     wait — never show one price and charge another. A failed call falls back to the card, and
     booking-order.php re-checks the fare anyway (409 fare_changed). */
  const [ov, setOv] = useState<{ date: string; fares: Record<string, Record<string, number>> } | null>(null);
  useEffect(() => {
    if (!date) return undefined;
    let live = true;
    fetch(`/api/fares.php?date=${date}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { overrides?: Record<string, Record<string, number>> }) => { if (live) setOv({ date, fares: j.overrides ?? {} }); })
      .catch(() => { if (live) setOv({ date, fares: {} }); });
    return () => { live = false; };
  }, [date]);
  const ovReady = ov?.date === date;
  const dayFares = (routeId && ovReady && ov?.fares[routeId]) || {};
  const fareOf = (v: VehicleId): number | null => dayFares[v] ?? (route ? route.fares[v] : null);
  const fare = fareOf(vehicle);
  const dateFare = Object.keys(dayFares).length > 0;

  const pickTab = (t: Tab) => {
    setTab(t);
    const f = pickupsFor(t).includes(from) ? from : pickupsFor(t)[0];
    setFrom(f);
    const ds = dropsForTab(f, t);
    setTo(ds.includes(to) ? to : ds[0]);
  };
  const pickFrom = (f: PlaceId) => {
    setFrom(f);
    const ds = dropsForTab(f, tab);
    setTo(ds.includes(to) ? to : ds[0]);
  };
  const canSwap = tab !== 'local' && fits(tab, to, from);
  const swap = () => { if (canSwap) { setFrom(to); setTo(from); } };

  const dayLabel = days.find((d) => d.iso === date)?.label ?? '';
  const slotLabel = SLOTS.find((s) => s.value === time)?.label ?? '';   // only from an old booking link
  const whenLabel = slotLabel ? `${dayLabel}, ${slotLabel}` : dayLabel;
  const paxN = Number(pax) || 0;
  const bigGroup = paxN > MAX_ONLINE_PAX;
  const paxLabel = !paxN ? '' : bigGroup ? (hi ? `${MAX_ONLINE_PAX + 1}+ लोग` : `${MAX_ONLINE_PAX + 1}+ people`) : hi ? `${paxN} ${paxN === 1 ? 'व्यक्ति' : 'लोग'}` : `${paxN} ${paxN === 1 ? 'person' : 'people'}`;
  const seatsOk = (v: VehicleId) => !paxN || VEHICLES[v].seats >= paxN;
  const pickPax = (val: string) => {
    setPax(val); setError('');
    const n = Number(val) || 0;
    if (n && n <= MAX_ONLINE_PAX) setVehicle(ONLINE_CARS.find((v) => VEHICLES[v].seats >= n) ?? 'innova');   // smallest car that fits
  };
  const tripLine = (type === 'local'
    ? `${PLACES[from][locale]} · ${TRIP_TYPES.local[locale]} · ${PLACES[to][locale]}`
    : `${PLACES[from][locale]} → ${PLACES[to][locale]} · ${TRIP_TYPES[type][locale]}`) + (paxLabel ? ` · ${paxLabel}` : '');
  // The lead mail is in English whatever the page language (2026-11-09), so the message carries an
  // English copy of the trip; bkTrip stays in the visitor's language for the WhatsApp reply.
  const tripLineEn = (type === 'local'
    ? `${PLACES[from].en} · ${TRIP_TYPES.local.en} · ${PLACES[to].en}`
    : `${PLACES[from].en} → ${PLACES[to].en} · ${TRIP_TYPES[type].en}`)
    + (!paxN ? '' : bigGroup ? ` · ${MAX_ONLINE_PAX + 1}+ people` : ` · ${paxN} ${paxN === 1 ? 'person' : 'people'}`);
  const whenEn = date
    ? new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  const seeFares = () => {
    if (!date) { setError(hi ? 'यात्रा की तारीख़ चुनें' : 'Choose the travel date'); setCalOpen(true); return; }
    if (!pax) { setError(hi ? 'कितने लोग यात्रा करेंगे, चुनें' : 'Choose the number of passengers'); return; }
    setError('');
    if (QUOTE_ON_CALL) { setStep(2); return; }   // quote mode: every enquiry passes step 2, so it is sent
    // Pay-only: fares open at once — nothing is saved and nobody is called for a fare look.
    window.gtag?.('event', 'cab_fare_view', { route: routeId, pax, source });
    setStep(3);
  };

  /* ── Step 2: name + mobile → OTP → fares ── */
  const phoneDigits = phone.replace(/[^0-9]/g, '');
  const checkContact = () => {
    if (name.trim().length < 2) { setError(hi ? 'अपना नाम लिखें' : 'Enter your name'); return false; }
    if (phoneDigits.length < 10 || phoneDigits.length > 15) { setError(hi ? 'सही मोबाइल नंबर लिखें (विदेश से हों तो +देश कोड के साथ)' : 'Enter a valid mobile number (add the +country code if abroad)'); return false; }
    return true;
  };
  /** The lead is saved the moment fares open — whether or not the visitor books. */
  const openFares = (verified: string) => {
    const fd = new FormData();
    Object.entries({
      name: name.trim(), phone: phone.trim(), service: 'transport', purpose: 'cab', channel: 'form',
      sourcePage: `booking:${source}`, locale, travelDate: date,
      message: QUOTE_ON_CALL
        ? `Cab enquiry: ${tripLineEn} · ${whenEn} · Suggested car: ${bigGroup ? 'more than one car' : VEHICLES[vehicle].name} · Mobile ${verified}`
        : `Cab fare enquiry: ${tripLine} · ${whenLabel} · Mobile ${verified}`,
      // The mail builds a one-tap WhatsApp reply to the customer from these (lead.php).
      bkFrom: from, bkTo: to, bkType: type, bkTime: time, bkVehicle: vehicle, bkTrip: tripLine,
      // No rate card in quote mode — the mail also goes to the partner desk (Aman, 2026-11-09).
      bkFares: QUOTE_ON_CALL ? '' : VEHICLE_ORDER.map((v) => { const f = fareOf(v); return f !== null ? `${VEHICLES[v].name} ${inr(f)}` : ''; }).filter(Boolean).join(' · '),
    }).forEach(([k, v]) => fd.append(k, v));
    fetch('/api/lead.php', { method: 'POST', body: fd, keepalive: true }).catch(() => { /* fares still open */ });
    window.gtag?.('event', 'generate_lead', { form_id: 'cab_fare_gate', route: routeId, pax, verified: verified.startsWith('OTP verified') });
    const isVerified = verified.startsWith('OTP verified');
    saveContact({ name: name.trim(), phone: phone.trim(), at: Date.now(), v: isVerified });
    if (isVerified) setVerifiedPhone(phone.trim());
    setKnown(true); setOtpSent(false); setOtp(''); setError('');
    setStep(3);
  };
  const otpError = (r: OtpReply) => {
    if (r.error === 'wait') return hi ? `${r.wait ?? 30} सेकंड बाद दोबारा भेजें` : `Try again in ${r.wait ?? 30} seconds`;
    if (r.error === 'limit') return hi ? 'बहुत बार कोशिश हो गई — कृपया WhatsApp पर मैसेज करें' : 'Too many attempts — please message us on WhatsApp';
    if (r.error === 'expired') return hi ? 'OTP की समय-सीमा ख़त्म — नया OTP भेजें' : 'The OTP has expired — send a new one';
    if (r.error === 'tries') return hi ? 'ग़लत OTP कई बार — नया OTP भेजें' : 'Too many wrong tries — send a new OTP';
    if (r.error === 'wrong') return hi ? `OTP ग़लत है${r.left ? ` (${r.left} कोशिश बाकी)` : ''}` : `Wrong OTP${r.left ? ` (${r.left} tries left)` : ''}`;
    return hi ? 'जानकारी जाँचें और दोबारा कोशिश करें' : 'Check the details and try again';
  };
  const sendOtp = async () => {
    if (busy || !checkContact()) return;
    setError(''); setBusy(true);
    const r = await callOtp({ action: 'send', phone: phone.trim() });
    setBusy(false);
    if (!r) { openFares('not verified (OTP service unreachable)'); return; }
    if (r.success && r.skip) {
      openFares(r.reason === 'intl' ? 'not verified (number outside India)' : r.reason === 'sms_failed' ? 'not verified (SMS failed)' : 'not verified (OTP off)');
      return;
    }
    if (!r.success) { setError(otpError(r)); return; }
    setOtpSent(true); setOtp(''); setResendIn(30);
    window.gtag?.('event', 'otp_sent', { source });
  };
  const verifyOtp = async () => {
    if (busy) return;
    if (otp.length !== 4) { setError(hi ? '4 अंकों का OTP लिखें' : 'Enter the 4-digit OTP'); return; }
    setError(''); setBusy(true);
    const r = await callOtp({ action: 'verify', phone: phone.trim(), otp });
    setBusy(false);
    if (!r) { openFares('not verified (OTP service unreachable)'); return; }
    if (!r.success) { setError(otpError(r)); return; }
    openFares('OTP verified');
  };
  const forgetContact = () => {
    saveContact(null);
    setKnown(false); setOtpSent(false); setOtp(''); setError('');
    setStep(2);
  };

  const tripNote = fare !== null ? `${tripLine} · ${VEHICLES[vehicle].name} · ${inr(fare)} · ${whenLabel}` : '';
  /* Gateway off or failed AFTER the visitor already gave name + mobile (Aman, 2026-10-27: the
     WhatsApp gate asked for them a second time). Save the lead directly, open WhatsApp with the
     whole trip, and show "request received" — never "booked", because nothing was paid. */
  const requestWithoutPayment = () => {
    const fd = new FormData();
    Object.entries({
      name: name.trim(), phone: phone.trim(), service: 'transport', purpose: 'cab', channel: 'whatsapp',
      sourcePage: `booking:${source}`, locale, travelDate: date,
      message: `Booking request (no advance): ${tripNote}${pickupNote ? ` · Pickup: ${pickupNote}` : ''}`,
    }).forEach(([k, v]) => fd.append(k, v));
    fetch('/api/lead.php', { method: 'POST', body: fd, keepalive: true }).catch(() => { /* WhatsApp still opens */ });
    window.gtag?.('event', 'generate_lead', { form_id: 'cab_booking', route: routeId, vehicle });
    const text = hi
      ? `नमस्ते! मैं ${name.trim()} हूँ। मुझे ये कैब बुक करनी है: ${tripNote}${pickupNote ? ` · पिकअप: ${pickupNote}` : ''}`
      : `Hello! I am ${name.trim()}. I want to book this cab: ${tripNote}${pickupNote ? ` · Pickup: ${pickupNote}` : ''}`;
    const url = `${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = url;
    setRequested(true);
    setStep(4);
  };

  /* Reserve now, advance later (Aman, 2026-10-30). The first 4 real visitors who saw a fare all
     left without tapping "Pay ₹500" — 3 of them were travelling 7–59 days out, and nobody pays a
     site they met today for a trip two months away. A trip 3+ days out can be reserved with no
     money; the ₹500 is due 2 days before travel, by the follow-up link in the lead mail. Inside
     3 days the ₹500 stays the main button (the car has to be blocked now). */
  const daysAhead = days.findIndex((d) => d.iso === date) + 1;   // list starts tomorrow = 1
  const canReserve = daysAhead >= 3;
  const payByIso = (() => {
    if (!date) return '';
    const d = new Date(`${date}T00:00:00`); d.setDate(d.getDate() - 2);
    return isoOf(d);
  })();
  const payByLabel = payByIso
    ? new Date(`${payByIso}T00:00:00`).toLocaleDateString(hi ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' })
    : '';
  const reserve = () => {
    if (!routeId || fare === null) return;
    if (!checkContact()) { setStep(2); return; }
    const fd = new FormData();
    Object.entries({
      name: name.trim(), phone: phone.trim(), service: 'transport', purpose: 'cab', channel: 'form',
      sourcePage: `booking:${source}`, locale, travelDate: date,
      message: `RESERVED (no advance): ${tripNote} · ₹${ADVANCE} due by ${payByIso}${pickupNote ? ` · Pickup: ${pickupNote}` : ''}`,
      bkFrom: from, bkTo: to, bkType: type, bkTime: time, bkVehicle: vehicle, bkTrip: `${tripLine} · ${VEHICLES[vehicle].name}`,
      bkFares: `${VEHICLES[vehicle].name} ${inr(fare)}`,
    }).forEach(([k, v]) => fd.append(k, v));
    fetch('/api/lead.php', { method: 'POST', body: fd, keepalive: true }).catch(() => { /* the screen still shows the reservation */ });
    window.gtag?.('event', 'cab_reserve', { route: routeId, vehicle, fare, days_ahead: daysAhead, source });
    window.gtag?.('event', 'generate_lead', { form_id: 'cab_reserve', route: routeId, vehicle });
    setError('');
    setReserved(true);
    setStep(4);
  };
  const talkFirstUrl = `${SITE.whatsapp}?text=${encodeURIComponent(hi
    ? `नमस्ते! मैं ${name.trim()} हूँ। ये कैब बुक करने से पहले बात करनी है: ${tripNote}`
    : `Hello! I am ${name.trim()}. I would like to talk before booking this cab: ${tripNote}`)}`;
  const bigGroupUrl = `${SITE.whatsapp}?text=${encodeURIComponent(hi
    ? `नमस्ते! मैं ${name.trim()} हूँ। हम 8 या ज़्यादा लोग हैं, गाड़ियाँ तय करनी हैं: ${tripLine} · ${whenLabel}`
    : `Hello! I am ${name.trim()}. We are 8 or more people and need cars for: ${tripLine} · ${whenLabel}`)}`;

  const pay = async () => {
    if (paying || !routeId || fare === null) return;
    if (!checkContact()) return;
    saveContact({ name: name.trim(), phone: phone.trim(), at: Date.now(), v: verifiedPhone !== '' && phone.trim() === verifiedPhone });
    window.gtag?.('event', 'fare_book_click', { route: routeId, vehicle, fare, source });
    setError('');
    setPaying(true);

    const fd = new FormData();
    Object.entries({ route: routeId, vehicle, fare: String(fare), name: name.trim(), phone: phone.trim(), date, time, trip: `${tripLine} · ${VEHICLES[vehicle].name}`, pickupNote, locale, source, from, to, type })
      .forEach(([k, v]) => fd.append(k, v));
    let order: { success?: boolean; fallback?: boolean; error?: string; fare?: number; booking_id?: string; order_id?: string; key_id?: string; amount?: number } = {};
    try {
      const res = await fetch('/api/booking-order.php', { method: 'POST', body: fd });
      order = await res.json();
    } catch { order = { success: false, fallback: true }; }

    // Gateway not available → never lose the booking: hand it to WhatsApp with the trip filled in.
    if (!order.success || !order.order_id) {
      setPaying(false);
      if (order.error === 'fare_changed' && order.fare && routeId) {
        const newFare = order.fare;
        setOv((o) => ({ date, fares: { ...(o?.date === date ? o.fares : {}), [routeId]: { ...(o?.date === date ? o.fares[routeId] : {}), [vehicle]: newFare } } }));
        setError(hi ? `इस तारीख़ का किराया अब ${inr(newFare)} है — देखकर दोबारा बुक करें` : `The fare for this date is now ${inr(newFare)} — please review and book again`);
        return;
      }
      if (order.error === 'date') {
        setError(hi ? 'इस तारीख़ की ऑनलाइन बुकिंग बंद है (आज की यात्रा नहीं; शाम 6 बजे के बाद कल की भी नहीं) — दूसरी तारीख़ चुनें' : 'Online booking is closed for this date (no same-day trips; after 6 PM, not tomorrow either) — please pick another date');
        return;
      }
      if (order.fallback !== false) { requestWithoutPayment(); return; }
      setError(hi ? 'जानकारी जाँचें और दोबारा कोशिश करें' : 'Check the details and try again');
      return;
    }
    if (!(await loadRazorpay()) || !window.Razorpay) { setPaying(false); requestWithoutPayment(); return; }

    const rzp = new window.Razorpay({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: 'INR',
      name: 'UjjainTemple.com',
      description: hi ? `कैब बुकिंग एडवांस · ${order.booking_id}` : `Cab booking advance · ${order.booking_id}`,
      prefill: { name: name.trim(), contact: phone.trim() },
      notes: { booking_id: order.booking_id },
      theme: { color: '#8B1A1A' },
      modal: { ondismiss: () => { setPaying(false); setError(hi ? 'पेमेंट पूरा नहीं हुआ — दोबारा कोशिश करें' : 'Payment not completed — please try again'); } },
      handler: async (r: RzpResponse) => {
        const v = new FormData();
        Object.entries(r).forEach(([k, val]) => v.append(k, val));
        try {
          const res = await fetch('/api/booking-verify.php', { method: 'POST', body: v });
          const out = await res.json();
          if (out.success) {
            window.gtag?.('event', 'purchase', { transaction_id: order.booking_id, value: ADVANCE, currency: 'INR', items: [{ item_name: `${routeId}:${vehicle}` }] });
            setBookingId(order.booking_id || '');
            setConfirmBy(confirmByLabel(hi));
            setReserved(false);
            setStep(4);
          } else {
            setError(hi ? `पेमेंट की पुष्टि नहीं हो सकी — बुकिंग ID ${order.booking_id} के साथ हमें WhatsApp करें` : `Could not confirm the payment — message us on WhatsApp with booking ID ${order.booking_id}`);
          }
        } catch {
          setError(hi ? `पेमेंट हो गया हो तो बुकिंग ID ${order.booking_id} के साथ हमें WhatsApp करें` : `If you were charged, message us on WhatsApp with booking ID ${order.booking_id}`);
        }
        setPaying(false);
      },
    });
    rzp.on('payment.failed', (e) => { setPaying(false); setError(e.error?.description || (hi ? 'पेमेंट फेल हुआ — दोबारा कोशिश करें' : 'Payment failed — please try again')); });
    rzp.open();
  };

  /* Receipt PDF — same browser-side method as the quote page (/q/): html2canvas + jsPDF from
     /vendor/, loaded only on click (no Chrome on Hostinger; PHP PDF libs break Devanagari). */
  const [receiptBusy, setReceiptBusy] = useState(false);
  const downloadReceipt = async () => {
    const el = document.getElementById(`${source}-receipt`);
    if (!el || receiptBusy) return;
    setReceiptBusy(true);
    const load = (src: string) => new Promise<void>((ok, no) => {
      const sc = document.createElement('script'); sc.src = src; sc.onload = () => ok(); sc.onerror = () => no(); document.head.appendChild(sc);
    });
    try {
      const w = window as unknown as { html2canvas?: (e: HTMLElement, o: object) => Promise<HTMLCanvasElement>; jspdf?: { jsPDF: new (o: object) => { addImage: (...a: unknown[]) => void; save: (n: string) => void } } };
      if (!w.html2canvas) await load('/vendor/html2canvas-1.4.1.min.js');
      if (!w.jspdf) await load('/vendor/jspdf-2.5.2.umd.min.js');
      if (document.fonts) await document.fonts.ready;
      const canvas = await w.html2canvas!(el, { scale: 2, backgroundColor: '#ffffff', logging: false });
      const pdf = new w.jspdf!.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      const W = 150, h = (canvas.height * W) / canvas.width;
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 30, 15, W, Math.min(h, 265));
      pdf.save(`UjjainTemple-${bookingId || 'booking'}.pdf`);
      window.gtag?.('event', 'receipt_download', { source });
    } catch { window.print(); }
    setReceiptBusy(false);
  };

  const box = 'flex items-center gap-2.5 rounded-xl border border-cream-dark bg-white px-3 focus-within:border-maroon focus-within:ring-1 focus-within:ring-maroon';
  const sel = 'w-full appearance-none bg-transparent py-2.5 text-[15px] font-semibold text-ink focus:outline-none';
  const cap = 'mb-1 block text-[11px] font-bold text-ink-mute';

  /* Why book with us (Aman, 2026-10-28). Only what is true today: "no extra charge" is NOT
     said flat — local packages bill extra km/hours, at the rate shown before booking. No
     "free" (cheap-words rule), no "verified drivers" until we actually verify them. */
  const why = useMemo(() => (QUOTE_ON_CALL ? [
    // No fare on screen and nothing paid online, so no "fixed fare", "₹500" or refund lines here.
    { Icon: BadgeIndianRupee, t: hi ? 'पहले किराया, फिर बुकिंग' : 'The fare first, then the booking',
      d: hi ? 'हमारी टीम फ़ोन पर किराया और गाड़ी की जानकारी देगी। अभी ऑनलाइन कुछ नहीं देना है।' : 'Our team shares the fare and car options on the phone. Nothing to pay online now.' },
    { Icon: Car, t: hi ? 'साफ़-सुथरी गाड़ी, अनुभवी ड्राइवर' : 'Clean cars, experienced drivers',
      d: hi ? 'Dzire, Ertiga और Innova — परिवार के हिसाब से।' : 'Dzire, Ertiga or Innova — sized to your group.' },
    { Icon: Building2, t: hi ? 'रजिस्टर्ड कंपनी' : 'A registered company',
      d: hi ? 'ByteFlow Technologies Pvt Ltd · DPIIT पंजीकृत स्टार्टअप' : 'ByteFlow Technologies Pvt Ltd · DPIIT-Registered Startup' },
    { Icon: MessageCircle, t: hi ? 'WhatsApp पर हमसे बात करें' : 'Talk to us on WhatsApp',
      d: hi ? 'यात्रा से पहले और दौरान।' : 'Before and during your trip.' },
  ] : [
    { Icon: BadgeIndianRupee, t: hi ? 'तय किराया, कोई छिपा चार्ज नहीं' : 'Fixed fare, no hidden charges',
      d: hi ? 'टोल, पार्किंग, ड्राइवर शामिल। ज़्यादा किमी/घंटे का रेट बुकिंग से पहले दिखता है।' : 'Toll, parking and driver included. Extra km/hours only at the rate shown before you book.' },
    { Icon: Wallet, t: hi ? `सिर्फ़ ₹${ADVANCE} में बुकिंग` : `Book with just ₹${ADVANCE}`,
      d: hi ? 'बाकी किराया ड्राइवर को नकद या UPI में।' : 'The rest goes to the driver in cash or UPI.' },
    { Icon: Clock, t: hi ? '1 घंटे में पुष्टि' : 'Confirmed within 1 hour',
      d: hi ? 'सुबह 10 से शाम 6 बजे तक। पुष्टि न हो पाए तो ₹500 का 100% रिफ़ंड।' : '10 AM – 6 PM. If we cannot confirm, the ₹500 is refunded in full.' },
    { Icon: ShieldCheck, t: hi ? 'रद्द करने पर पूरा रिफ़ंड' : 'Full refund on cancellation',
      d: hi ? 'यात्रा से 72 घंटे पहले तक।' : 'Up to 72 hours before the trip.' },
    { Icon: Building2, t: hi ? 'रजिस्टर्ड कंपनी' : 'A registered company',
      d: hi ? 'ByteFlow Technologies Pvt Ltd · DPIIT पंजीकृत स्टार्टअप' : 'ByteFlow Technologies Pvt Ltd · DPIIT-Registered Startup' },
    { Icon: MessageCircle, t: hi ? 'WhatsApp पर हमसे बात करें' : 'Talk to us on WhatsApp',
      d: hi ? 'यात्रा से पहले और दौरान।' : 'Before and during your trip.' },
  ]), [hi]);

  const tripBar = (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-cream-light/80 px-4 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-ink">{tripLine}</p>
        <p className="text-xs text-ink-mute">{whenLabel}</p>
      </div>
      <button type="button" onClick={() => { setStep(1); setError(''); }} className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-maroon hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {hi ? 'बदलें' : 'Change'}
      </button>
    </div>
  );

  return (
    <section data-cab-widget className="not-prose scroll-mt-24 overflow-hidden rounded-3xl border border-gold/40 bg-white shadow-2xl" aria-label={hi ? 'कैब बुकिंग' : 'Cab booking'}>
      {showTitle && (
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-maroon-800 to-maroon px-5 py-3 text-white">
          <h2 className={`text-lg font-bold sm:text-xl ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>
            {QUOTE_ON_CALL ? (hi ? 'कैब बुक करें' : 'Book a cab') : (hi ? 'कैब बुक करें — तय किराया' : 'Book a cab — fixed fare')}
          </h2>
          <span className="text-xs text-cream/80">
            {QUOTE_ON_CALL
              ? (step < 3 ? (hi ? `चरण ${step}/2` : `Step ${step}/2`) : '')
              : (step < 4 ? (hi ? `चरण ${step === 1 ? 1 : 2}/2` : `Step ${step === 1 ? 1 : 2}/2`) : '')}
          </span>
        </div>
      )}

      <div className="p-4 sm:p-6">
        {step === 1 ? (
          <div className="space-y-4">
            {/* Tabs — one segmented row */}
            <div role="radiogroup" aria-label={hi ? 'यात्रा का प्रकार' : 'Trip type'}
              className="mx-auto grid max-w-xl grid-cols-4 overflow-hidden rounded-xl border border-maroon/30">
              {TAB_ORDER.map((t) => {
                const on = t === tab;
                return (
                  <button key={t} type="button" role="radio" aria-checked={on} onClick={() => pickTab(t)}
                    className={`border-r border-maroon/20 py-2.5 text-sm font-bold last:border-r-0 transition-colors ${on ? 'bg-maroon text-white' : 'bg-white text-ink hover:bg-cream-light'}`}>
                    {TAB_LABEL[t][locale]}
                  </button>
                );
              })}
            </div>

            {/* From ⇄ To · Date · Passengers — one row on desktop */}
            <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_auto_1fr_1fr_1fr]">
              <div className="col-span-2 lg:col-span-1">
                <label className={cap} htmlFor={`${source}-from`}>{hi ? 'कहाँ से' : 'FROM'}</label>
                <div className={box}>
                  <MapPin className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                  <select id={`${source}-from`} className={sel} value={from} onChange={(e) => pickFrom(e.target.value as PlaceId)}>
                    {pickupsFor(tab).map((p) => <option key={p} value={p}>{PLACES[p][locale]}</option>)}
                  </select>
                </div>
              </div>
              <button type="button" onClick={swap} disabled={!canSwap} aria-label={hi ? 'कहाँ से और कहाँ तक बदलें' : 'Swap pickup and drop'}
                className="hidden h-10 w-10 items-center justify-center self-end rounded-full bg-cream-light text-maroon hover:bg-maroon hover:text-white disabled:opacity-30 disabled:hover:bg-cream-light disabled:hover:text-maroon lg:mb-0.5 lg:flex">
                <ArrowLeftRight className="h-4 w-4" aria-hidden />
              </button>
              {tab === 'local' ? (
                <div className="col-span-2 lg:col-span-1">
                  <label className={cap} htmlFor={`${source}-pkg`}>{hi ? 'पैकेज' : 'PACKAGE'}</label>
                  <div className={box}>
                    <Clock className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                    <select id={`${source}-pkg`} className={sel} value={to} onChange={(e) => setTo(e.target.value as PlaceId)}>
                      {dropsForTab(from, tab).map((p) => <option key={p} value={p}>{PLACES[p][locale]}</option>)}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="col-span-2 lg:col-span-1">
                  <label className={cap} htmlFor={`${source}-to`}>{hi ? 'कहाँ तक' : 'TO'}</label>
                  <div className={box}>
                    <Navigation className="h-4 w-4 shrink-0 text-saffron" aria-hidden />
                    <select id={`${source}-to`} className={sel} value={to} onChange={(e) => setTo(e.target.value as PlaceId)}>
                      {dropsForTab(from, tab).map((p) => <option key={p} value={p}>{PLACES[p][locale]}</option>)}
                    </select>
                  </div>
                </div>
              )}
              <div>
                <label className={cap} htmlFor={`${source}-date`}>{hi ? 'पिकअप तारीख़' : 'PICKUP DATE'}</label>
                <div className={box}>
                  <Calendar className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                  <button id={`${source}-date`} type="button" aria-expanded={calOpen} onClick={() => setCalOpen(!calOpen)}
                    className={`${sel} flex min-w-0 items-center justify-between text-left ${date ? '' : 'text-ink-mute'}`}>
                    <span className="truncate whitespace-nowrap">{dayLabel || (hi ? 'तारीख़ चुनें' : 'Select date')}</span>
                    <ChevronDown className={`hidden h-4 w-4 shrink-0 text-ink-mute transition-transform sm:block ${calOpen ? 'rotate-180' : ''}`} aria-hidden />
                  </button>
                </div>
              </div>
              <div>
                <label className={cap} htmlFor={`${source}-pax`}>{hi ? 'कितने लोग' : 'PASSENGERS'}</label>
                <div className={box}>
                  <Users className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                  <select id={`${source}-pax`} className={`${sel} ${pax ? '' : 'text-ink-mute'}`} value={pax} onChange={(e) => pickPax(e.target.value)}>
                    <option value="">{hi ? 'चुनें' : 'Select'}</option>
                    {Array.from({ length: MAX_ONLINE_PAX }, (_, i) => i + 1).map((n) => <option key={n} value={String(n)}>{hi ? `${n} ${n === 1 ? 'व्यक्ति' : 'लोग'}` : `${n} ${n === 1 ? 'person' : 'people'}`}</option>)}
                    <option value={String(MAX_ONLINE_PAX + 1)}>{hi ? `${MAX_ONLINE_PAX + 1} या ज़्यादा` : `${MAX_ONLINE_PAX + 1} or more`}</option>
                  </select>
                </div>
              </div>
            </div>
            {calOpen && days.length > 0 && (
              <DatePanel days={days} value={date} hi={hi} onPick={(iso) => { setDate(iso); setError(''); setCalOpen(false); }} />
            )}

            <button type="button" onClick={seeFares}
              className={`mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-base font-extrabold text-white shadow-lg hover:brightness-95 active:scale-[0.99] ${hi ? '' : 'uppercase tracking-wide'}`}>
              {QUOTE_ON_CALL ? (hi ? 'आगे बढ़ें' : 'Continue') : (hi ? 'किराया देखें' : 'See cab fares')} <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
            {error && <p className="text-center text-sm font-semibold text-red-700" role="alert">{error}</p>}
          </div>
        ) : step === 2 ? (
          <div className="space-y-4">
            {tripBar}
            <p className="text-center text-sm text-ink-soft">
              {QUOTE_ON_CALL
                ? (hi
                  ? 'अपना नाम और मोबाइल नंबर दें। OTP से नंबर की पुष्टि के बाद हमारी टीम इसी नंबर पर किराया और गाड़ी की जानकारी देगी।'
                  : 'Share your name and mobile number. Once it is verified by OTP, our team calls you on this number with the fare and car options.')
                : (hi
                  ? 'किराया देखने के लिए अपना नाम और मोबाइल नंबर दें — इसी नंबर पर बुकिंग की जानकारी भेजी जाएगी।'
                  : 'Share your name and mobile number to see the fares — booking details are sent to this number.')}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={cap} htmlFor={`${source}-name`}>{hi ? 'आपका नाम' : 'YOUR NAME'}</label>
                <div className={box}>
                  <User className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                  <input id={`${source}-name`} className={sel} autoComplete="name" value={name} maxLength={60} disabled={otpSent}
                    onChange={(e) => { setName(e.target.value); setError(''); }} placeholder={hi ? 'जैसे राहुल शर्मा' : 'e.g. Rahul Sharma'} />
                </div>
              </div>
              <div>
                <label className={cap} htmlFor={`${source}-phone`}>{hi ? 'मोबाइल नंबर' : 'MOBILE NUMBER'}</label>
                <div className={box}>
                  <Phone className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                  <input id={`${source}-phone`} className={sel} type="tel" inputMode="tel" autoComplete="tel" value={phone} maxLength={18} disabled={otpSent}
                    onChange={(e) => { setPhone(e.target.value.replace(/[^0-9+ ]/g, '')); setError(''); }} placeholder={hi ? '10 अंक, या +देश कोड' : '10 digits, or +country code'} />
                </div>
              </div>
            </div>

            {otpSent ? (
              <div className="mx-auto max-w-sm space-y-3">
                <div>
                  <label className={cap} htmlFor={`${source}-otp`}>
                    {hi ? `${phone.trim()} पर भेजा गया OTP` : `OTP SENT TO ${phone.trim()}`}
                  </label>
                  <div className={box}>
                    <KeyRound className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                    <input id={`${source}-otp`} className={`${sel} tracking-[0.4em]`} inputMode="numeric" autoComplete="one-time-code" value={otp} maxLength={4} autoFocus
                      onChange={(e) => { setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); setError(''); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') verifyOtp(); }} placeholder="• • • •" />
                  </div>
                </div>
                <button type="button" onClick={verifyOtp} disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-base font-bold text-white shadow-lg hover:brightness-95 active:scale-[0.99] disabled:opacity-70">
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
                  {QUOTE_ON_CALL ? (hi ? 'OTP जाँचें और पूछताछ भेजें' : 'Verify & send enquiry') : (hi ? 'OTP जाँचें और किराया देखें' : 'Verify & see fares')}
                </button>
                <div className="flex items-center justify-between text-xs">
                  <button type="button" onClick={() => { setOtpSent(false); setOtp(''); setError(''); }} className="font-semibold text-maroon hover:underline">
                    {hi ? 'नंबर बदलें' : 'Change number'}
                  </button>
                  {resendIn > 0
                    ? <span className="text-ink-mute">{hi ? `${resendIn} सेकंड में दोबारा भेजें` : `Resend in ${resendIn}s`}</span>
                    : <button type="button" onClick={sendOtp} disabled={busy} className="font-semibold text-maroon hover:underline">{hi ? 'OTP दोबारा भेजें' : 'Resend OTP'}</button>}
                </div>
              </div>
            ) : QUOTE_ON_CALL && verifiedPhone !== '' && phone.trim() === verifiedPhone ? (
              /* Same mobile already passed OTP in the last 30 days — no second SMS. */
              <button type="button" data-send-enquiry onClick={() => { if (checkContact()) openFares('OTP verified (earlier visit)'); }}
                className={`mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-base font-extrabold text-white shadow-lg hover:brightness-95 active:scale-[0.99] ${hi ? '' : 'uppercase tracking-wide'}`}>
                {hi ? 'पूछताछ भेजें' : 'Send enquiry'} <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            ) : (
              <button type="button" onClick={sendOtp} disabled={busy}
                className={`mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-base font-extrabold text-white shadow-lg hover:brightness-95 active:scale-[0.99] disabled:opacity-70 ${hi ? '' : 'uppercase tracking-wide'}`}>
                {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
                {hi ? 'OTP भेजें' : 'Send OTP'} <ArrowRight className="h-5 w-5" aria-hidden />
              </button>
            )}
            {error && <p className="text-center text-sm font-semibold text-red-700" role="alert">{error}</p>}
            <p className="text-center text-xs text-ink-mute">
              {QUOTE_ON_CALL
                ? (hi ? 'नंबर सिर्फ़ इस यात्रा के लिए — हमारी टीम और सहयोगी ट्रैवल ऑपरेटर ही संपर्क करेंगे, कोई प्रमोशनल कॉल या SMS नहीं। ' : 'Your number is used only for this trip, by our team and our partner travel operator — no promotional calls or SMS. ')
                : (hi ? 'नंबर सिर्फ़ इस यात्रा के लिए — कोई प्रमोशनल कॉल या SMS नहीं।' : 'Your number is used only for this trip — no promotional calls or SMS.')}
              {QUOTE_ON_CALL && <a className="underline" href={hi ? '/hi/privacy-policy/' : '/privacy-policy/'}>{hi ? 'गोपनीयता नीति' : 'Privacy policy'}</a>}
            </p>
          </div>
        ) : step === 3 && QUOTE_ON_CALL ? (
          <div className="space-y-4 py-2 text-center" data-enquiry-sent>
            <CheckCircle2 className="mx-auto h-14 w-14 text-maroon" aria-hidden />
            <h3 className={`text-2xl font-bold text-maroon ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>
              {hi ? 'आपकी पूछताछ मिल गई' : 'Your enquiry has been received'}
            </h3>
            <div className="mx-auto max-w-md rounded-xl bg-cream-light/80 px-4 py-2.5">
              <p className="text-sm font-bold text-ink">{tripLine}</p>
              <p className="text-xs text-ink-mute">{whenLabel}</p>
            </div>
            <p className="mx-auto max-w-md text-sm text-ink-soft">
              {hi
                ? `हमारी टीम ${phone.trim()} पर कॉल करके इस यात्रा का किराया और गाड़ी की जानकारी देगी।`
                : `Our team will call you on ${phone.trim()} with the fare and car options for this trip.`}
            </p>
            <a href={`${SITE.whatsapp}?text=${encodeURIComponent(hi
                ? `नमस्ते! मैं ${name.trim()} हूँ। इस यात्रा के लिए कैब चाहिए: ${tripLine} · ${whenLabel}`
                : `Hello! I am ${name.trim()}. I need a cab for this trip: ${tripLine} · ${whenLabel}`)}`}
              target="_blank" rel="noopener"
              onClick={() => window.gtag?.('event', 'cab_talk_first', { route: routeId, pax, source })}
              className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl border-2 border-maroon py-3 font-bold text-maroon hover:bg-maroon/5">
              <MessageCircle className="h-5 w-5" aria-hidden /> {hi ? 'WhatsApp पर बात करें' : 'Message us on WhatsApp'}
            </a>
            <p className="text-xs text-ink-mute">
              <button type="button" onClick={() => { setStep(1); setError(''); }} className="font-semibold text-maroon hover:underline">
                {hi ? 'दूसरी यात्रा पूछें' : 'Ask about another trip'}
              </button>
            </p>
          </div>
        ) : step === 3 ? (
          <div className="space-y-4">
            {tripBar}

            {!ovReady && (
              <p className="flex items-center justify-center gap-2 py-6 text-sm text-ink-mute"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{hi ? 'इस तारीख़ का किराया देखा जा रहा है…' : 'Checking fares for this date…'}</p>
            )}
            {ovReady && dateFare && (
              <p className="rounded-lg bg-cream-light px-3 py-2 text-center text-xs font-semibold text-maroon">{hi ? 'इस तारीख़ के लिए विशेष किराया लागू है' : 'A special fare applies on this date'}</p>
            )}
            {/* Cars */}
            {route && ovReady && (
              <div role="radiogroup" aria-label={hi ? 'गाड़ी चुनें' : 'Choose your car'} className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                {ONLINE_CARS.map((v) => {
                  const f = fareOf(v);
                  const on = v === vehicle;
                  return (
                    <button key={v} type="button" role="radio" aria-checked={on} onClick={() => setVehicle(v)} disabled={!seatsOk(v)}
                      className={`relative flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all disabled:cursor-not-allowed disabled:opacity-40 sm:flex-col sm:items-start ${on && seatsOk(v) ? 'border-maroon bg-maroon/[0.04] shadow-md' : 'border-cream-dark hover:border-maroon/40'}`}>
                      {on && <Check className="absolute right-2.5 top-2.5 hidden h-5 w-5 rounded-full bg-maroon p-0.5 text-white sm:block" aria-hidden />}
                      <span className="flex items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? 'bg-maroon text-white' : 'bg-cream-light text-maroon'}`}><Car className="h-4.5 w-4.5" aria-hidden /></span>
                        <span>
                          <span className="block font-bold text-ink">{VEHICLES[v].name}</span>
                          <span className="flex items-center gap-1 text-xs text-ink-mute"><Users className="h-3 w-3" aria-hidden />{SEAT_HINT[v][locale]}</span>
                        </span>
                      </span>
                      <span className={`font-bold ${f === null ? 'text-sm text-ink-soft' : 'text-xl text-maroon sm:text-2xl'}`}>
                        {f === null ? (hi ? 'कॉल पर' : 'On call') : inr(f)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {route?.extra && (
              <p className="text-xs text-ink-mute">
                {hi
                  ? `पैकेज से ज़्यादा: ₹${route.extra[vehicle].km}/किमी · ₹${route.extra[vehicle].hour}/घंटा`
                  : `Beyond the package: ₹${route.extra[vehicle].km}/km · ₹${route.extra[vehicle].hour}/hour`}
              </p>
            )}

            {!ovReady ? null : bigGroup ? (
              <div data-big-group className="mx-auto max-w-xl space-y-3 text-center">
                <p className="rounded-lg bg-cream-light px-3 py-2 text-sm font-semibold text-maroon">
                  {hi ? `${MAX_ONLINE_PAX + 1} या ज़्यादा लोगों के लिए एक से ज़्यादा गाड़ी लगेगी — WhatsApp पर बताएं, हम गाड़ियाँ और किराया तय करके भेजेंगे।` : `${MAX_ONLINE_PAX + 1} or more people need more than one car — message us on WhatsApp and we will send the cars and the fare.`}
                </p>
                <a href={bigGroupUrl} target="_blank" rel="noopener"
                  onClick={() => window.gtag?.('event', 'cab_talk_first', { route: routeId, pax, source })}
                  className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-base font-extrabold text-white shadow-lg hover:brightness-95">
                  <MessageCircle className="h-5 w-5" aria-hidden /> {hi ? 'WhatsApp पर गाड़ियाँ तय करें' : 'Plan the cars on WhatsApp'}
                </a>
              </div>
            ) : fare !== null ? (
              <>
                {/* Who is travelling — asked only now, at the point of paying (2026-12-04). */}
                <div className="mx-auto grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={cap} htmlFor={`${source}-name`}>{hi ? 'आपका नाम' : 'YOUR NAME'}</label>
                    <div className={box}>
                      <User className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                      <input id={`${source}-name`} className={sel} autoComplete="name" value={name} maxLength={60}
                        onChange={(e) => { setName(e.target.value); setError(''); }} placeholder={hi ? 'जैसे राहुल शर्मा' : 'e.g. Rahul Sharma'} />
                    </div>
                  </div>
                  <div>
                    <label className={cap} htmlFor={`${source}-phone`}>{hi ? 'मोबाइल (WhatsApp)' : 'MOBILE (WHATSAPP)'}</label>
                    <div className={box}>
                      <Phone className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                      <input id={`${source}-phone`} className={sel} type="tel" inputMode="tel" autoComplete="tel" value={phone} maxLength={18}
                        onChange={(e) => { setPhone(e.target.value.replace(/[^0-9+ ]/g, '')); setError(''); }} placeholder={hi ? '10 अंक, या +देश कोड' : '10 digits, or +country code'} />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className={cap} htmlFor={`${source}-note`}>{hi ? 'पिकअप की जगह (वैकल्पिक)' : 'PICKUP POINT (OPTIONAL)'}</label>
                    <div className={box}>
                      <MapPin className="h-4 w-4 shrink-0 text-maroon" aria-hidden />
                      <input id={`${source}-note`} className={sel} value={pickupNote} maxLength={160}
                        onChange={(e) => setPickupNote(e.target.value)} placeholder={hi ? 'होटल का नाम, स्टेशन या फ़्लाइट नंबर' : 'Hotel name, station or flight number'} />
                    </div>
                  </div>
                </div>

                {/* The promise (Aman, 2026-12-04) — the reason a stranger can pay ₹500 to a site met today. */}
                <div data-confirm-promise className="mx-auto max-w-xl rounded-xl border border-gold/50 bg-cream-light/70 p-3 text-sm text-ink">
                  <p className="flex items-start gap-2 font-semibold">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-maroon" aria-hidden />
                    {hi
                      ? 'बुकिंग की पुष्टि 1 घंटे में — सुबह 10 से शाम 6 बजे के बीच। शाम 6 बजे के बाद भुगतान हो तो अगली सुबह 11 बजे तक।'
                      : 'We confirm your booking within 1 hour, 10 AM – 6 PM. Paid after 6 PM? Confirmed by 11 AM the next morning.'}
                  </p>
                  <p className="mt-1.5 flex items-start gap-2 font-semibold">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-maroon" aria-hidden />
                    {hi
                      ? `गाड़ी पक्की न कर पाएँ तो ₹${ADVANCE} का 100% रिफ़ंड — उसी दिन शुरू, बैंक के हिसाब से 5–7 कार्य-दिवस में खाते में।`
                      : `If we cannot confirm, the full ₹${ADVANCE} is refunded — started the same day, in your account in 5–7 working days depending on your bank.`}
                  </p>
                </div>

                <button type="button" onClick={pay} disabled={paying} data-pay
                  className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-saffron py-3.5 text-lg font-bold text-white shadow-lg hover:brightness-95 active:scale-[0.99] disabled:opacity-70">
                  {paying ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
                  {hi ? `₹${ADVANCE} देकर ${VEHICLES[vehicle].name} बुक करें` : `Pay ₹${ADVANCE} · book ${VEHICLES[vehicle].name}`}
                </button>
                <p className="text-center text-xs text-ink-mute">
                  {hi
                    ? `कुल किराया ${inr(fare)} · बाकी ${inr(fare - ADVANCE)} ड्राइवर को नकद या UPI में · Razorpay से सुरक्षित भुगतान (UPI, कार्ड, नेटबैंकिंग)`
                    : `Total fare ${inr(fare)} · balance ${inr(fare - ADVANCE)} to the driver in cash or UPI · Secure payment by Razorpay (UPI, card, netbanking)`}
                </p>
              </>
            ) : null}
            {error && <p className="text-center text-sm font-semibold text-red-700" role="alert">{error}</p>}
          </div>
        ) : requested ? (
          <div className="space-y-4 py-2 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-maroon" aria-hidden />
            <h3 className={`text-2xl font-bold text-maroon ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>{hi ? 'बुकिंग की रिक्वेस्ट मिल गई' : 'Booking request received'}</h3>
            <p className="text-sm text-ink">{tripLine} · {VEHICLES[vehicle].name} · {fare !== null ? inr(fare) : ''} · {whenLabel}</p>
            <p className="text-sm text-ink-soft">
              {hi
                ? 'WhatsApp पर आपकी यात्रा की पूरी जानकारी के साथ चैट खुल गई है — मैसेज भेज दें। हमारी टीम कॉल करके बुकिंग पक्की करेगी।'
                : 'WhatsApp has opened with your trip details — send the message. Our team will call you to confirm the booking.'}
            </p>
          </div>
        ) : reserved ? (
          <div className="space-y-4 py-1" data-reserved>
            <div className="overflow-hidden rounded-2xl border border-gold/50 bg-white text-left">
              <div className="flex items-center justify-between gap-3 bg-maroon px-4 py-3 text-white">
                <p className="font-serif text-lg font-bold leading-none">UjjainTemple.com</p>
                <span className="text-sm font-extrabold">{hi ? 'रिज़र्व' : 'RESERVED'}</span>
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <CalendarCheck className="mt-0.5 h-8 w-8 shrink-0 text-maroon" aria-hidden />
                  <div>
                    <h3 className={`text-xl font-bold text-maroon ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>{hi ? 'आपकी कैब रिज़र्व हो गई' : 'Your cab is reserved'}</h3>
                    <p className="text-sm text-ink-soft">{hi ? 'अभी कोई भुगतान नहीं।' : 'Nothing to pay now.'}</p>
                  </div>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-cream-light/70 p-3 text-sm">
                  <dt className="text-ink-mute">{hi ? 'यात्रा' : 'Trip'}</dt><dd className="font-semibold text-ink">{tripLine}</dd>
                  <dt className="text-ink-mute">{hi ? 'तारीख़' : 'Date'}</dt><dd className="font-semibold text-ink">{whenLabel}</dd>
                  <dt className="text-ink-mute">{hi ? 'गाड़ी' : 'Car'}</dt><dd className="font-semibold text-ink">{VEHICLES[vehicle].name}</dd>
                  <dt className="text-ink-mute">{hi ? 'तय किराया' : 'Fare (locked)'}</dt><dd className="font-semibold text-ink">{fare !== null ? inr(fare) : ''}</dd>
                  <dt className="text-ink-mute">{hi ? 'यात्री' : 'Name'}</dt><dd className="font-semibold text-ink">{name.trim()} · {phone.trim()}</dd>
                </dl>
                <div>
                  <p className="mb-1 text-xs font-bold text-ink-mute">{hi ? 'आगे क्या होगा' : 'What happens next'}</p>
                  <ol className="space-y-1 text-sm text-ink-soft">
                    <li>1. {hi ? 'हमारी टीम आपको कॉल करके पिकअप की जगह और समय पक्का करेगी।' : 'Our team calls you to confirm the pickup point and time.'}</li>
                    <li>2. {hi ? `${payByLabel} तक ₹${ADVANCE} एडवांस का लिंक WhatsApp पर आएगा — एडवांस मिलते ही बुकिंग पक्की।` : `By ${payByLabel}, a ₹${ADVANCE} advance link comes on WhatsApp — the booking is confirmed once it is paid.`}</li>
                    <li>3. {hi ? `बाकी ${fare !== null ? inr(fare - ADVANCE) : ''} ड्राइवर को नकद या UPI में।` : `The balance ${fare !== null ? inr(fare - ADVANCE) : ''} goes to the driver in cash or UPI.`}</li>
                  </ol>
                  <p className="mt-2 text-xs text-ink-mute">{hi ? `एडवांस के बिना रिज़र्वेशन ${payByLabel} तक रहता है।` : `Without the advance, the reservation holds until ${payByLabel}.`}</p>
                </div>
              </div>
            </div>
            <button type="button" onClick={pay} disabled={paying}
              className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-maroon py-3 font-bold text-white hover:bg-maroon/90 disabled:opacity-70">
              {paying ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Lock className="h-5 w-5" aria-hidden />}
              {hi ? `अभी ₹${ADVANCE} देकर पक्की करें` : `Pay ₹${ADVANCE} now to confirm`}
            </button>
            <a href={`${SITE.whatsapp}?text=${encodeURIComponent(hi ? `नमस्ते! मैंने ये कैब रिज़र्व की है: ${tripNote}` : `Hello! I have reserved this cab: ${tripNote}`)}`}
              target="_blank" rel="noopener"
              className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl border-2 border-maroon py-3 font-bold text-maroon hover:bg-maroon/5">
              <MessageCircle className="h-5 w-5" aria-hidden /> {hi ? 'WhatsApp पर रिज़र्वेशन भेजें' : 'Send the reservation on WhatsApp'}
            </a>
            {error && <p className="text-center text-sm font-semibold text-red-700" role="alert">{error}</p>}
          </div>
        ) : (
          <div className="space-y-4 py-1">
            {/* Receipt (2026-10-28): the customer should leave with a booking they can show, not a
                one-line "booked". Same card becomes the PDF. */}
            <div id={`${source}-receipt`} className="overflow-hidden rounded-2xl border border-gold/50 bg-white text-left">
              <div className="flex items-center justify-between gap-3 bg-maroon px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  <img src="/favicon-192.png" alt="" width={34} height={34} className="h-8 w-8 rounded-full bg-white p-0.5" />
                  <div>
                    <p className="font-serif text-lg font-bold leading-none">UjjainTemple.com</p>
                    <p className="mt-0.5 text-[11px] text-cream/80">{SITE.phone}</p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white">✓ {hi ? 'एडवांस मिला' : 'ADVANCE PAID'}</span>{/* plain text: html2canvas drops text inside a padded pill */}
              </div>
              <div className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-8 w-8 shrink-0 text-maroon" aria-hidden />
                  <div>
                    <h3 className={`text-xl font-bold text-maroon ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>{hi ? 'बुकिंग मिल गई — पुष्टि जल्द' : 'Booking received — confirmation shortly'}</h3>
                    <p className="text-sm text-ink-soft">{hi ? 'बुकिंग ID' : 'Booking ID'}: <b className="text-ink">{bookingId}</b></p>
                    <p className="mt-1 text-sm font-semibold text-maroon">{hi ? `हम ${confirmBy} WhatsApp / कॉल पर बुकिंग पक्की करेंगे।` : `We confirm it on WhatsApp / call ${confirmBy}.`}</p>
                  </div>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl bg-cream-light/70 p-3 text-sm">
                  <dt className="text-ink-mute">{hi ? 'यात्रा' : 'Trip'}</dt><dd className="font-semibold text-ink">{tripLine}</dd>
                  <dt className="text-ink-mute">{hi ? 'तारीख़' : 'Date'}</dt><dd className="font-semibold text-ink">{whenLabel}</dd>
                  <dt className="text-ink-mute">{hi ? 'गाड़ी' : 'Car'}</dt><dd className="font-semibold text-ink">{VEHICLES[vehicle].name}</dd>
                  {pickupNote.trim() && (<><dt className="text-ink-mute">{hi ? 'पिकअप' : 'Pickup'}</dt><dd className="font-semibold text-ink">{pickupNote.trim()}</dd></>)}
                  <dt className="text-ink-mute">{hi ? 'यात्री' : 'Name'}</dt><dd className="font-semibold text-ink">{name.trim()} · {phone.trim()}</dd>
                </dl>
                <div className="divide-y divide-cream-dark rounded-xl border border-cream-dark text-sm">
                  <div className="flex justify-between px-3 py-2"><span>{hi ? 'कुल किराया' : 'Total fare'}</span><b>{fare !== null ? inr(fare) : ''}</b></div>
                  <div className="flex justify-between bg-maroon/5 px-3 py-2 font-bold text-maroon"><span>{hi ? 'एडवांस मिला' : 'Advance paid'}</span><span>{inr(ADVANCE)} ✓</span></div>
                  <div className="flex justify-between px-3 py-2"><span>{hi ? 'बाकी — ड्राइवर को नकद या UPI' : 'Balance — to the driver, cash or UPI'}</span><b>{fare !== null ? inr(fare - ADVANCE) : ''}</b></div>
                </div>
                <div>
                  <p className="mb-1 text-xs font-bold text-ink-mute">{hi ? 'आगे क्या होगा' : 'What happens next'}</p>
                  <ol className="space-y-1 text-sm text-ink-soft">
                    <li>1. {hi ? `${confirmBy} हमारी टीम गाड़ी पक्की करके WhatsApp / कॉल पर बताएगी।` : `${confirmBy.charAt(0).toUpperCase()}${confirmBy.slice(1)}, our team confirms the car on WhatsApp / call.`}</li>
                    <li>2. {hi ? `गाड़ी पक्की न हो पाए तो ₹${ADVANCE} का 100% रिफ़ंड — उसी दिन शुरू, 5–7 कार्य-दिवस में खाते में।` : `If we cannot confirm, the full ₹${ADVANCE} is refunded — started the same day, in your account in 5–7 working days.`}</li>
                    <li>3. {hi ? 'यात्रा से पहले गाड़ी का नंबर और ड्राइवर का नाम-मोबाइल WhatsApp पर आएगा। पिकअप का समय ड्राइवर फ़ोन पर तय करेगा — बाकी किराया उन्हें दें।' : 'Before the trip, the car number and the driver’s name and mobile come on WhatsApp. The driver fixes the pickup time on the phone — pay the balance to the driver.'}</li>
                    <li>4. {hi ? 'यात्रा से 72 घंटे पहले तक रद्द करने पर पूरा एडवांस वापस।' : 'Cancel up to 72 hours before the trip for a full refund of the advance.'}</li>
                  </ol>
                </div>
                <p className="text-[11px] text-ink-mute">UjjainTemple.com · ByteFlow Technologies Pvt Ltd · {hi ? 'कॉल / WhatsApp' : 'Call / WhatsApp'} {SITE.phone}</p>
              </div>
            </div>
            <button type="button" onClick={downloadReceipt} disabled={receiptBusy}
              className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-maroon py-3 font-bold text-white hover:bg-maroon/90 disabled:opacity-70">
              <Download className="h-5 w-5" aria-hidden /> {receiptBusy ? (hi ? 'रसीद बन रही है…' : 'Preparing…') : (hi ? 'रसीद PDF डाउनलोड करें' : 'Download receipt (PDF)')}
            </button>
            <a href={`${SITE.whatsapp}?text=${encodeURIComponent((hi ? 'नमस्ते, मेरी बुकिंग ID ' : 'Hello, my booking ID is ') + bookingId)}`}
              target="_blank" rel="noopener"
              className="mx-auto flex w-full max-w-sm items-center justify-center gap-2 rounded-xl border-2 border-maroon py-3 font-bold text-maroon hover:bg-maroon/5">
              <MessageCircle className="h-5 w-5" aria-hidden /> {hi ? 'WhatsApp पर बुकिंग ID भेजें' : 'Send booking ID on WhatsApp'}
            </a>
          </div>
        )}

      </div>

      {/* Why book with us */}
      <div className="border-t border-gold/30 bg-cream-light/60 px-4 py-5 sm:px-6">
        <h3 className={`mb-4 text-center text-base font-bold text-maroon sm:text-lg ${hi ? 'font-sanskrit !font-normal' : 'font-serif'}`}>
          {hi ? 'हमसे ही क्यों बुक करें' : 'Why book with us'}
        </h3>
        <ul className={`grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 ${QUOTE_ON_CALL ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>{/* 6 cards in pay mode */}
          {why.map(({ Icon, t, d }) => (
            <li key={t} className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-maroon ring-1 ring-gold/40">
                <Icon className="h-4.5 w-4.5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink">{t}</span>
                <span className="block text-xs leading-relaxed text-ink-soft">{d}</span>
              </span>
            </li>
          ))}
        </ul>
        {!QUOTE_ON_CALL && (
          <p className="mt-4 text-center text-xs text-ink-soft">
            <a className="underline" href={hi ? '/hi/cancellation-refund-policy/' : '/cancellation-refund-policy/'}>{hi ? 'रिफ़ंड नीति' : 'Refund policy'}</a>
          </p>
        )}
      </div>
    </section>
  );
}

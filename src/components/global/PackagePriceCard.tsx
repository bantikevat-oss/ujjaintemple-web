import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, Check, Hotel, ShieldCheck, Users } from 'lucide-react';
import type { Locale } from '../../i18n';
import { VEHICLES, inr } from '../../data/rates';
import {
  HOTEL_TIERS, STARTING_PEOPLE, isPerDay, nightsFor, perPerson,
  startingPerPerson, tierCar, tiersFor, type HotelTier,
} from '../../data/package-prices';

/*
 * "Starting from ₹X / person" + Standard / Deluxe / Super Deluxe (Aman 2026-11-21, following
 * ujjaintourism.com). Car from the public rate card, hotel at the market tier rates in
 * data/package-prices.ts — approx., festival dates cost more. Each tier has its own Reserve button;
 * the pick goes into the enquiry form as the first line of the message.
 */

export const PEOPLE_COUNTS = ['1', '2', '3', '4', '5', '6', '7', '8+'] as const;

interface Props {
  slug: string;
  locale: Locale;
  onReserve: (summary: string, people: string, tier: HotelTier) => void;
}

export function PackagePriceCard({ slug, locale, onReserve }: Props) {
  const isHi = locale === 'hi';
  const start = startingPerPerson(slug);
  const [people, setPeople] = useState<string>(String(STARTING_PEOPLE));
  if (!start) return null;

  const n = people === '8+' ? 0 : Number(people);
  const nights = nightsFor(slug);
  const tiers = tiersFor(slug);
  const h2 = `font-bold text-maroon ${isHi ? 'font-sanskrit text-2xl sm:text-3xl' : 'font-serif text-2xl sm:text-3xl'}`;

  function reserve(tier: HotelTier, pp: number | null) {
    const line = [
      isHi ? 'पेज पर देखा' : 'Seen on page',
      HOTEL_TIERS[tier].t[locale],
      pp ? `${inr(pp)} ${isHi ? 'प्रति व्यक्ति' : 'per person'}` : '',
      `${people} ${isHi ? 'लोग' : 'people'}`,
    ].filter(Boolean).join(' · ');
    window.gtag?.('event', 'package_reserve_click', { slug, tier, people, per_person: pp ?? 0 });
    onReserve(line, people, tier);
  }

  return (
    <div id="package-price" className="rounded-2xl border-2 border-gold bg-white p-6 shadow-sm sm:p-8">
      <h2 className={h2}>{isHi ? 'दाम' : 'Price'}</h2>
      <p className="mt-3 font-serif text-4xl font-bold text-maroon">
        {isHi ? <>{inr(start)} <span className="text-lg font-semibold text-ink-soft">प्रति व्यक्ति से शुरू</span></>
              : <><span className="text-lg font-semibold text-ink-soft">Starting from </span>{inr(start)}<span className="text-lg font-semibold text-ink-soft"> / person</span></>}
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        {isHi
          ? `लगभग दाम — ${STARTING_PEOPLE} या अधिक लोग साथ हों, ${isPerDay(slug) ? 'हर दिन, ' : ''}${nights} रात होटल, ड्राइवर सहित AC गाड़ी, टोल और पार्किंग सहित। त्योहार की तारीखों पर दाम अधिक।`
          : `Approx. — ${STARTING_PEOPLE} or more travelling together, ${isPerDay(slug) ? 'per day, ' : ''}${nights} night${nights > 1 ? 's' : ''} in a hotel, AC car with driver, toll and parking included. Festival dates cost more.`}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label htmlFor="pc-people" className="flex items-center gap-2 text-sm font-semibold text-ink"><Users className="h-4 w-4 text-maroon" />{isHi ? 'कितने लोग?' : 'How many people?'}</label>
        <select id="pc-people" value={people}
          onChange={(e) => { setPeople(e.target.value); window.gtag?.('event', 'package_calc', { slug, field: 'people', value: e.target.value }); }}
          className="rounded-md border border-cream-dark bg-white px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon">
          {PEOPLE_COUNTS.map((p) => <option key={p} value={p}>{p === '8+' ? (isHi ? '8 या अधिक' : '8 or more') : p}</option>)}
        </select>
      </div>

      {n === 0 ? (
        <div className="mt-4 rounded-xl bg-cream p-4 text-sm text-ink">
          {isHi ? '8 या अधिक लोगों के लिए टेम्पो ट्रैवलर और कमरे साथ में — दाम योजना के साथ भेजा जाएगा। ' : 'For 8 or more: a tempo traveller and rooms together — the rate comes with your plan. '}
          <Link to={`${isHi ? '/hi' : ''}/tour-and-travel-ujjain/ujjain-group-tour-package/`} className="font-semibold text-maroon underline">{isHi ? 'समूह पैकेज देखें' : 'See the group package'}</Link>
          <button type="button" onClick={() => reserve(tiers[0], null)} className="btn-call mt-3 w-full">{isHi ? 'समूह के लिए दाम मँगाएँ' : 'Get the group rate'}</button>
        </div>
      ) : (
        <div className={`mt-4 grid gap-3 ${tiers.length === 3 ? 'sm:grid-cols-3' : tiers.length === 2 ? 'sm:grid-cols-2' : ''}`} aria-live="polite">
          {tiers.map((tier, i) => {
            const pp = perPerson(slug, n, tier);
            const c = tierCar(slug, n, tier);
            const popular = tiers.length === 3 && i === 1;
            return (
              <div key={tier} className={`flex flex-col rounded-xl border p-4 ${popular ? 'border-maroon bg-cream' : 'border-cream-dark bg-white'}`}>
                <p className="flex flex-wrap items-center justify-between gap-1 font-semibold text-maroon">
                  {HOTEL_TIERS[tier].t[locale]}
                  {popular && <span className="rounded-full bg-maroon px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">{isHi ? 'संतुलित विकल्प' : 'Balanced pick'}</span>}
                </p>
                <p className="mt-2 font-serif text-2xl font-bold text-ink">{pp ? inr(pp) : '—'}</p>
                <p className="text-xs text-ink-soft">{isHi ? 'प्रति व्यक्ति, लगभग' : 'per person, approx.'}{pp && n > 1 ? ` · ${isHi ? 'कुल' : 'total'} ${inr(pp * n)}` : ''}</p>
                <ul className="mt-3 flex-1 space-y-1 text-xs text-ink-soft">
                  <li className="flex gap-1.5"><Hotel className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-maroon" />{HOTEL_TIERS[tier].d[locale]}</li>
                  <li className="flex gap-1.5"><Car className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-maroon" />{c ? `${VEHICLES[c.id].kind[locale]} (${VEHICLES[c.id].name})` : (tier === 'superdeluxe' ? (isHi ? 'इनोवा, ड्राइवर सहित' : 'Innova with driver') : (isHi ? 'AC गाड़ी, ड्राइवर सहित' : 'AC car with driver'))}</li>
                  <li className="flex gap-1.5"><Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-maroon" />{isHi ? 'दिन-वार योजना, ड्राइवर इंतज़ार करता है' : 'Day plan, the driver waits'}</li>
                </ul>
                <button type="button" onClick={() => reserve(tier, pp)} className={`mt-4 w-full ${popular ? 'btn-call' : 'btn-primary bg-maroon-800 hover:bg-maroon'} !py-2 text-sm justify-center`}>
                  {isHi ? 'यह आरक्षित करें' : 'Reserve this'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="mt-4 flex gap-2 text-xs text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-maroon" />
        {isHi
          ? 'आरक्षित करने पर अभी कोई भुगतान नहीं। टीम असली होटल और तारीख के हिसाब से पक्का दाम भेजती है; आप सहमत हों तभी बुकिंग।'
          : 'Reserving charges nothing now. The team sends the firm price for the actual hotel and dates; the booking is made only once you agree.'}
      </p>
    </div>
  );
}

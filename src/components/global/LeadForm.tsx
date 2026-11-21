import { useEffect, useState, FormEvent, type ReactNode } from 'react';
import { Phone, Send } from 'lucide-react';
import { useI18n } from '../../i18n';
import { SITE } from '../../lib/site';
import { useNoCall } from '../../lib/noPhone';
import { TripShapeFields } from './TripShapeFields';
import { HOTEL_TIERS, perPerson, tiersFor, type HotelTier } from '../../data/package-prices';
import { inr } from '../../data/rates';

/* Package form (compact): exact head-count + hotel tier on top, so the estimate can be shown the
   moment the enquiry is sent (Aman 2026-11-21: "jab koi enq kare to usko apne per person cost tabhi
   bta de"). lead.php keeps its whitelists — the exact count and tier ride as `travellers` bucket /
   `stay` value, and the estimate itself goes first in `message`. */
const FORM_PEOPLE = ['1', '2', '3', '4', '5', '6', '7', '8-9', '10+'] as const;
const bucket = (p: string) => (p === '' ? '' : p === '10+' ? '10+' : p === '8-9' ? '6-9' : Number(p) <= 2 ? '1-2' : Number(p) <= 5 ? '3-5' : '6-9');
type TierPick = HotelTier | 'none' | '';
const stayValue = (t: TierPick) => (t === '' ? '' : t === 'none' ? 'none' : HOTEL_TIERS[t].stay);
type Estimate = { n: number; rows: Array<{ tier: HotelTier; pp: number }>; pick: TierPick };

interface Props {
  defaultService?: 'darshanPlan' | 'hotel' | 'transport' | 'tour' | 'group' | 'simhastha' | 'cab';
  variant?: 'card' | 'inline';
  sourcePage?: string;
  /** Show the hotel-class question (package pages). */
  askStay?: boolean;
  /**
   * Package pages (P1, 2026-11-21): name, phone, date and group size on top, everything else
   * behind "Add details". The competitor read found UT asking 10 fields where rivals ask 3–4.
   */
  compact?: boolean;
  /** One line put first in `message` — the car and figure the visitor picked on the page. */
  summary?: string;
  /** Package slug: enables the instant per-person estimate after submit. */
  packageSlug?: string;
  /** Pre-fill from the price card's Reserve button. */
  presetPeople?: string;
  presetTier?: HotelTier | '';
}

export function LeadForm({ defaultService = 'hotel', variant = 'card', sourcePage = '', askStay = false, compact = false, summary = '', packageSlug = '', presetPeople = '', presetTier = '' }: Props) {
  const [people, setPeople] = useState<string>('');
  const [tier, setTier] = useState<TierPick>('');
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  useEffect(() => { if (presetPeople && presetPeople !== '8+') setPeople(presetPeople); }, [presetPeople]);
  useEffect(() => { if (presetTier) setTier(presetTier); }, [presetTier]);
  const tierOptions: TierPick[] = packageSlug ? [...tiersFor(packageSlug), 'none'] : ['standard', 'deluxe', 'superdeluxe', 'none'];
  const { t, locale } = useI18n();
  const noCall = useNoCall();
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('sending');
    const data = new FormData(e.currentTarget);
    data.append('sourcePage', sourcePage);
    data.append('locale', locale);
    let est: Estimate | null = null;
    if (compact) {
      if (people) data.set('travellers', bucket(people));
      if (tier) data.set('stay', stayValue(tier));
      const n = Number(people);
      if (packageSlug && n >= 1 && n <= 7) {
        const rows = tiersFor(packageSlug).flatMap((t) => { const pp = perPerson(packageSlug, n, t); return pp ? [{ tier: t, pp }] : []; });
        if (rows.length) est = { n, rows, pick: tier };
      }
    }
    const head = [
      summary,
      compact && people ? `People: ${people}` : '',
      compact && tier ? `Tier: ${tier === 'none' ? 'no hotel' : HOTEL_TIERS[tier].t.en}` : '',
      est ? `Estimate shown (approx., per person): ${est.rows.map((r) => `${HOTEL_TIERS[r.tier].t.en} ${inr(r.pp)}`).join(' / ')}` : '',
    ].filter(Boolean).join(' · ');
    if (head) {
      const typed = String(data.get('message') || '').trim();
      data.set('message', typed ? `${head} · ${typed}` : head);
    }
    try {
      const res = await fetch('/api/lead.php', { method: 'POST', body: data });
      if (!res.ok) throw new Error('submit failed');
      setStatus('success');
      setEstimate(est);
      (e.target as HTMLFormElement).reset();
      // Form submits were invisible to GA4 until 2026-10-16 (only tel:/wa.me clicks counted).
      window.gtag?.('event', 'generate_lead', {
        form_id: compact ? 'package_form' : 'lead_form',
        has_summary: summary ? 'yes' : 'no',
        estimate_shown: est ? 'yes' : 'no',
        tier: tier || 'none_given',
        trip_shape: String(data.get('tripShape') || 'none'),
        group_size: String(data.get('travellers') || 'unknown'),
        stay: String(data.get('stay') || 'none_given'),
      });
    } catch {
      setStatus('error');
    }
  }

  const wrapperCls = variant === 'card'
    ? 'rounded-xl border-2 border-gold bg-white p-5 sm:p-6 shadow-md'
    : 'bg-cream-dark/40 rounded-lg p-4';

  return (
    <div className={wrapperCls}>
      <div className="mb-4">
        <h3 className="font-serif text-xl font-bold text-maroon sm:text-2xl">
          {locale === 'hi' ? 'उज्जैन यात्रा सहायता' : 'Ujjain Trip Assistance'}
        </h3>
        <p className="mt-1 text-sm text-ink-soft">
          {noCall
            ? (locale === 'hi' ? 'होटल, कैब, टूर — फ़ॉर्म भरें, हमारी टीम आपसे सम्पर्क करेगी' : 'Hotel, cab, tour — fill the form and our team will get back to you')
            : (locale === 'hi' ? 'होटल, कैब, टूर — फ़ॉर्म भरें अथवा सीधे सम्पर्क करें' : 'Hotel, cab, tour — fill the form or call us directly')}
        </p>
        {!noCall && (
          <a href={SITE.phoneTel} className="mt-3 inline-flex items-center gap-2 font-bold text-maroon hover:text-saffron-700">
            <Phone className="h-4 w-4" /> {SITE.phone}
          </a>
        )}
      </div>

      {status === 'success' ? (
        estimate ? <EstimatePanel est={estimate} isHi={locale === 'hi'} /> : (
        <div className="rounded-md bg-cream p-4 text-center text-maroon font-semibold">
          {t('form.success')}
        </div>)
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          {/* Honeypot — matches the `website` check in api/lead.php. */}
          <input
            type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
            className="absolute left-[-9999px] h-0 w-0 opacity-0"
          />
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-name">{t('form.name')} *</label>
            <input id="lf-name" name="name" required type="text" autoComplete="name"
              onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/[0-9]/g, ''); }}
              className="w-full rounded-md border border-cream-dark px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon"
              placeholder={locale === 'hi' ? 'आपका नाम' : 'Your name'} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-phone">{t('form.phone')} *</label>
            {/* A visitor abroad types +1 / +44 / +971 — until 2026-10-24 this field kept digits only and
                cut at 10, so a foreign number could not be entered at all. lead.php accepts the same shape. */}
            <input id="lf-phone" name="phone" required type="tel" autoComplete="tel" inputMode="tel"
              pattern="(\+[0-9][0-9 \-]{8,16})|([0-9]{10})" maxLength={18}
              onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/[^0-9+\- ]/g, '').slice(0, 18); }}
              className="w-full rounded-md border border-cream-dark px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon"
              placeholder={locale === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile, or +country code'} />
            <p className="mt-1 text-[11px] text-ink-mute">
              {locale === 'hi' ? 'विदेश से? नंबर +देश कोड के साथ लिखें (जैसे +1, +44, +971)।' : 'Outside India? Add your country code (e.g. +1, +44, +971).'}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-date">{t('form.travelDate')}</label>
            <input id="lf-date" name="travelDate" type="date"
              className="w-full rounded-md border border-cream-dark px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon" />
          </div>
          {compact && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-people">{locale === 'hi' ? 'कितने लोग?' : 'How many people?'}</label>
                <select id="lf-people" value={people} onChange={(e) => setPeople(e.target.value)}
                  className="w-full rounded-md border border-cream-dark bg-white px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon">
                  <option value="">{locale === 'hi' ? 'चुनें' : 'Select'}</option>
                  {FORM_PEOPLE.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-tier">{locale === 'hi' ? 'होटल' : 'Hotel'}</label>
                <select id="lf-tier" value={tier} onChange={(e) => setTier(e.target.value as TierPick)}
                  className="w-full rounded-md border border-cream-dark bg-white px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon">
                  <option value="">{locale === 'hi' ? 'चुनें' : 'Select'}</option>
                  {tierOptions.map((o) => <option key={o} value={o}>{o === 'none' ? (locale === 'hi' ? 'होटल नहीं चाहिए' : 'No hotel') : o ? HOTEL_TIERS[o].t[locale === 'hi' ? 'hi' : 'en'] : ''}</option>)}
                </select>
              </div>
            </div>
          )}
          {summary && (
            <p className="rounded-md bg-cream px-3 py-2 text-sm text-maroon">{summary}</p>
          )}
          <MoreFields compact={compact} label={locale === 'hi' ? 'और जानकारी जोड़ें (वैकल्पिक)' : 'Add details (optional)'}>
          <TripShapeFields idPrefix="lf" askStay={askStay && !compact} hidePeople={compact} />
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-service">{t('form.service')}</label>
            <select id="lf-service" name="service" defaultValue={defaultService}
              className="w-full rounded-md border border-cream-dark px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon">
              <option value="hotel">{t('form.service.hotel')}</option>
              <option value="transport">{t('form.service.transport')}</option>
              <option value="tour">{t('form.service.tour')}</option>
              <option value="group">{t('form.service.group')}</option>
              <option value="simhastha">{t('form.service.simhastha')}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-1" htmlFor="lf-message">{t('form.message')}</label>
            <textarea id="lf-message" name="message" rows={2}
              className="w-full rounded-md border border-cream-dark px-3 py-2 focus:border-maroon focus:outline-none focus:ring-1 focus:ring-maroon"
              placeholder={locale === 'hi' ? 'कितने लोग, कब, क्या चाहिए' : 'Travelers count, dates, requirements'} />
          </div>
          </MoreFields>
          <button type="submit" disabled={status === 'sending'} className="btn-call w-full">
            <Send className="h-4 w-4" />
            {status === 'sending' ? '...' : t('form.submit')}
          </button>
          {status === 'error' && <p className="text-sm text-maroon text-center">{t('form.error')}</p>}
        </form>
      )}
    </div>
  );
}

/** Compact forms fold the optional fields away; the full form shows them as before. */
function MoreFields({ compact, label, children }: { compact: boolean; label: string; children: ReactNode }) {
  if (!compact) return <>{children}</>;
  return (
    <details className="group rounded-md border border-cream-dark px-3 py-2">
      <summary className="cursor-pointer text-sm font-semibold text-maroon">{label}</summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  );
}

/** Shown in place of the form after a package enquiry — the approx. per-person figure, at once. */
function EstimatePanel({ est, isHi }: { est: Estimate; isHi: boolean }) {
  return (
    <div className="rounded-md bg-cream p-4 text-ink">
      <p className="font-semibold text-maroon">{isHi ? 'धन्यवाद — आपकी पूछताछ मिल गई।' : 'Thank you — your enquiry has reached us.'}</p>
      <p className="mt-2 text-sm">{isHi ? `${est.n} लोगों के लिए लगभग दाम, प्रति व्यक्ति:` : `Approx. price for ${est.n} ${est.n > 1 ? 'people' : 'person'}, per person:`}</p>
      <ul className="mt-2 space-y-1.5">
        {est.rows.map((r) => (
          <li key={r.tier} className={`flex items-center justify-between rounded px-3 py-2 text-sm ${est.pick === r.tier ? 'bg-white font-semibold ring-1 ring-maroon' : 'bg-white/60'}`}>
            <span>{HOTEL_TIERS[r.tier].t[isHi ? 'hi' : 'en']}</span>
            <span>{inr(r.pp)} <span className="text-xs font-normal text-ink-soft">({isHi ? 'कुल' : 'total'} {inr(r.pp * est.n)})</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-soft">
        {isHi
          ? 'यह लगभग दाम है। टीम आपकी तारीख और असली होटल देखकर पक्का दाम व्हाट्सऐप पर भेजेगी। त्योहार की तारीखों पर दाम अधिक हो सकता है।'
          : 'This is an approx. figure. The team will send the firm price for your dates and the actual hotel on WhatsApp. Festival dates can cost more.'}
      </p>
    </div>
  );
}

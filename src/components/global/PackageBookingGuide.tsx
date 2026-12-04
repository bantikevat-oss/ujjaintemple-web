import { Link } from 'react-router-dom';
import { ClipboardList, PhoneCall, MapPinned, Check, Minus, HeartHandshake, RotateCcw } from 'lucide-react';
import type { Locale } from '../../i18n';

/*
 * The package pages showed a day plan and a form, and nothing about what happens after the
 * form — the question a first-time buyer has before giving a number. This answers it, and the
 * FAQ goes into FAQPage schema from TourPackageDetail.
 * 2026-11-21 (P1): priced packages print the car for the whole trip (data/package-prices.ts);
 * the hotel is still quoted by class. 🔴 No darshan arrangement of any kind (that is the
 * temple's, never ours), no response-time promise we cannot measure.
 */

type B = { hi: string; en: string };

export const PACKAGE_FAQS: Array<{ q: B; a: B }> = [
  {
    q: { hi: 'इस पैकेज का खर्च कितना है?', en: 'How much does this package cost?' },
    a: {
      hi: 'पैकेज पेज पर स्टैंडर्ड, डीलक्स और सुपर डीलक्स — तीनों का लगभग प्रति व्यक्ति दाम लिखा है: होटल, ड्राइवर सहित गाड़ी, टोल और पार्किंग शामिल। लोगों की संख्या बदलें तो दाम वहीं बदल जाता है। पक्का दाम आपकी तारीख और असली होटल देखकर भेजा जाता है; त्योहार की तारीखों पर दाम अधिक होता है। जिस पैकेज पर दाम नहीं लिखा, उसका रेट योजना के साथ भेजा जाता है।',
      en: 'Each package page shows an approx. per-person price for Standard, Deluxe and Super Deluxe — hotel, car with driver, toll and parking included. Change the number of people and the figure updates there. The firm price is sent for your dates and the actual hotel; festival dates cost more. Packages without a printed price get the rate with the plan.',
    },
  },
  {
    q: { hi: 'क्या दिन-वार योजना बदली जा सकती है?', en: 'Can the day-wise plan be changed?' },
    a: {
      hi: 'हाँ। ऊपर दी गई योजना एक नमूना है — मंदिर, दिनों की संख्या और रुकने की जगह आपकी ज़रूरत के हिसाब से तय की जाती है।',
      en: 'Yes. The plan above is a template — the temples, the number of days and where you stay are set around what you need.',
    },
  },
  {
    q: { hi: 'क्या पैकेज में मंदिर दर्शन की बुकिंग शामिल है?', en: 'Does the package include temple darshan bookings?' },
    a: {
      hi: 'नहीं। मंदिर के अंदर की दर्शन व्यवस्था मंदिर प्रबंधन की है — उसके नियम और समय मंदिर की आधिकारिक वेबसाइट पर देखें। हम गाड़ी, ठहरने और दिन की योजना में मदद करते हैं।',
      en: "No. Darshan inside the temple is arranged by the temple administration — check its rules and timings on the temple's official website. We help with the vehicle, the stay and the day plan.",
    },
  },
  {
    q: { hi: 'विदेश से आ रहे हैं तो कैसे बुक करें?', en: 'How do I book if I am coming from abroad?' },
    a: {
      hi: 'फ़ॉर्म में अपना नंबर देश कोड के साथ लिखें (जैसे +1, +44, +971)। सबसे नज़दीकी हवाई अड्डा इंदौर (IDR) है, उज्जैन से लगभग 55 किमी — वहाँ से कैब की व्यवस्था की जा सकती है।',
      en: 'Enter your number with the country code in the form (e.g. +1, +44, +971). The nearest airport is Indore (IDR), about 55 km from Ujjain, and a cab from there can be arranged.',
    },
  },
];

const STEPS: Array<{ icon: typeof ClipboardList; t: B; d: B }> = [
  { icon: ClipboardList, t: { hi: 'फ़ॉर्म भरें', en: 'Send the form' }, d: { hi: 'तारीख, कितने लोग और कितने दिन — बस इतना।', en: 'Dates, how many people and how many days — that is all.' } },
  { icon: PhoneCall, t: { hi: 'योजना और पूरा रेट', en: 'Plan and full rate' }, d: { hi: 'गाड़ी, होटल और दिन-वार योजना एक रेट में भेजी जाती है। आप सहमत हों तभी बुकिंग।', en: 'Car, hotel and the day plan come in one figure. The booking is made only once you agree.' } },
  { icon: MapPinned, t: { hi: 'यात्रा', en: 'Travel' }, d: { hi: 'तय योजना के साथ उज्जैन और आसपास के दर्शन।', en: 'Ujjain and the nearby temples, on the agreed plan.' } },
];

const INCLUDED: B[] = [
  { hi: 'ड्राइवर सहित गाड़ी — सेडान, SUV या टेम्पो ट्रैवलर', en: 'Vehicle with driver — sedan, SUV or tempo traveller' },
  { hi: 'होटल आपकी चुनी श्रेणी में — या धर्मशाला, अगर आप चाहें', en: 'Hotel in the class you choose — or a dharamshala if you prefer' },
  { hi: 'उज्जैन स्टेशन, बस स्टैंड या इंदौर एयरपोर्ट से पिकअप और ड्रॉप', en: 'Pickup and drop — Ujjain station, bus stand or Indore airport' },
  { hi: 'दिन-वार योजना — कौन सा मंदिर कब', en: 'A day-wise plan — which temple when' },
  { hi: 'ओंकारेश्वर, महेश्वर, मांडू तक का रूट', en: 'Routes on to Omkareshwar, Maheshwar, Mandu' },
];
const NOT_INCLUDED: B[] = [
  { hi: 'मंदिर के अंदर की दर्शन व्यवस्था (मंदिर प्रबंधन की)', en: 'Darshan arrangements inside temples (the temple administration’s)' },
  { hi: 'पूजा-सामग्री और दान', en: 'Puja items and offerings' },
  { hi: 'भोजन — जब तक आप रेट में न जुड़वाएँ', en: 'Meals — unless you ask for them in the quote' },
];

/** What the team handles on the day — the honest answer to rivals' "VIP darshan" pitch (P1). */
const ON_THE_DAY: B[] = [
  { hi: 'हर पड़ाव पर ड्राइवर रुककर इंतज़ार करता है — सामान गाड़ी में सुरक्षित रहता है', en: 'The driver waits at every stop — your bags stay in the car' },
  { hi: 'मंदिर के उस प्रवेश के सबसे पास छोड़ना, जहाँ तक गाड़ी जा सकती है', en: 'Drop at the closest point to the temple entry that vehicles may reach' },
  { hi: 'दिन का क्रम मंदिरों के प्रकाशित समय (लगभग) के हिसाब से', en: 'The day’s order follows the temples’ published timings (approx.)' },
  { hi: 'बुज़ुर्गों और बच्चों के लिए कम पैदल वाले पड़ाव पहले, बीच में आराम', en: 'For elders and children: shorter walks first, rest breaks in the plan' },
  { hi: 'यात्रा से पहले पूरी योजना लिखित में, व्हाट्सऐप पर', en: 'The full plan in writing on WhatsApp before you travel' },
];

/** Short form of /cancellation-refund-policy/ — keep in step with RefundPage.tsx. */
const REFUND: B[] = [
  { hi: 'यात्रा शुरू होने से 72 घंटे या उससे पहले रद्द करें — पूरी राशि वापस', en: 'Cancel 72 hours or more before the trip starts — full refund' },
  { hi: '24 से 72 घंटे पहले — 50% राशि वापस', en: '24 to 72 hours before — 50% refund' },
  { hi: '24 घंटे से कम, या तय समय पर न पहुँचने पर — राशि वापस नहीं', en: 'Less than 24 hours, or a no-show — no refund' },
  { hi: 'होटल की रद्दीकरण शर्तें होटल की होती हैं — भुगतान से पहले बताई जाती हैं', en: 'Hotel cancellation terms are the hotel’s — shared before you pay' },
  { hi: 'हम सेवा न दे पाएँ, तो पूरी राशि वापस या नई तारीख — आपकी पसंद', en: 'If we cannot provide the service: full refund or a new date — your choice' },
];

/** extraFaqs: the package's own questions, shown first (TourPackageDetail puts the same list in FAQPage schema). */
export function PackageBookingGuide({ locale, extraFaqs = [] }: { locale: Locale; extraFaqs?: Array<{ q: B; a: B }> }) {
  const isHi = locale === 'hi';
  const faqs = [...extraFaqs, ...PACKAGE_FAQS];
  const h2 = `font-bold text-maroon ${isHi ? 'font-sanskrit text-2xl sm:text-3xl' : 'font-serif text-2xl'}`;
  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-cream bg-white p-6 shadow-sm sm:p-8">
        <h2 className={h2}>{isHi ? 'बुकिंग कैसे होती है' : 'How booking works'}</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={i} className="rounded-xl bg-cream-dark/40 p-4">
              <s.icon className="h-6 w-6 text-maroon" />
              <p className="mt-2 font-semibold text-ink">{i + 1}. {s.t[locale]}</p>
              <p className="mt-1 text-sm text-ink-soft">{s.d[locale]}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className={`text-xs font-bold text-ink-label ${isHi ? '' : 'uppercase tracking-wider'}`}>{isHi ? 'क्या शामिल हो सकता है' : 'What can be included'}</p>
            <ul className="mt-2 space-y-1.5">
              {INCLUDED.map((x, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-maroon" />{x[locale]}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className={`text-xs font-bold text-ink-label ${isHi ? '' : 'uppercase tracking-wider'}`}>{isHi ? 'क्या शामिल नहीं' : 'Not included'}</p>
            <ul className="mt-2 space-y-1.5">
              {NOT_INCLUDED.map((x, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink-soft"><Minus className="mt-0.5 h-4 w-4 flex-shrink-0 text-ink-mute" />{x[locale]}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-cream bg-white p-6 shadow-sm">
          <h2 className={`flex items-center gap-2 ${h2}`}><HeartHandshake className="h-6 w-6 flex-shrink-0" />{isHi ? 'यात्रा के दिन हम क्या सँभालते हैं' : 'What we handle on the day'}</h2>
          <ul className="mt-4 space-y-2">
            {ON_THE_DAY.map((x, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-maroon" />{x[locale]}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-cream bg-white p-6 shadow-sm">
          <h2 className={`flex items-center gap-2 ${h2}`}><RotateCcw className="h-6 w-6 flex-shrink-0" />{isHi ? 'रद्द करना और रिफ़ंड' : 'Cancellation and refund'}</h2>
          <ul className="mt-4 space-y-2">
            {REFUND.map((x, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink-soft"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-maroon" />{x[locale]}</li>
            ))}
          </ul>
          <Link to={`${isHi ? '/hi' : ''}/cancellation-refund-policy/`} className="mt-4 inline-block text-sm font-semibold text-maroon underline">
            {isHi ? 'पूरी रिफ़ंड नीति पढ़ें' : 'Read the full refund policy'}
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-cream bg-white p-6 shadow-sm sm:p-8">
        <h2 className={h2}>{isHi ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}</h2>
        <div className="mt-4 divide-y divide-cream-dark">
          {faqs.map((f, i) => (
            <details key={i} className="group py-3" open={i === 0}>
              <summary className="cursor-pointer list-none font-semibold text-ink marker:hidden">{f.q[locale]}</summary>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{f.a[locale]}</p>
            </details>
          ))}
        </div>
      </div>
    </div>
  );
}

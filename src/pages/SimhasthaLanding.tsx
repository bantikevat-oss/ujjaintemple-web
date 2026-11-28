import { EnquireButton } from '../components/global/EnquireButton';
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/global/Layout';
import { SEOHead } from '../components/global/SEOHead';
import { GlobalLeadSection } from '../components/global/GlobalLeadSection';
import { SimhasthaEnquiry } from '../components/global/SimhasthaEnquiry';
import { SimhasthaYatraListCta } from '../components/global/SimhasthaYatraListCta';
import { AppPromo } from '../components/shared/AppPromo';
import { Breadcrumb } from '../components/global/Breadcrumb';
import { useI18n } from '../i18n';
import { articleListByCategory as articlesByCategory, articlePath } from '../data/articles-index';
import { SITE } from '../lib/site';
import { breadcrumbSchema, itemListSchema, simhastha2028EventSchema, faqSchema } from '../lib/schemas';
import { PhoneCall, ArrowRight, MessageCircle } from 'lucide-react';
import { SHAHI_SNANS } from '../data/simhastha-dates';

// ─── Countdown ───────────────────────────────────────────────────
// Counts down to the start of the MELA (27 Mar 2028), not the first Shahi Snan.
// Webdunia, Times Now Navbharat, Patrika and ETV Bharat all report the mela as
// 27 Mar – 27 May 2028; the Shahi Snan window (9 Apr – 8 May) sits inside it.
const SIMHASTHA_START = new Date('2028-03-27T00:00:00');

type Countdown = { d: number; h: number; m: number; s: number; ready: boolean };

function useCountdown(): Countdown {
  const [t, setT] = useState<Countdown>({ d: 0, h: 0, m: 0, s: 0, ready: false });
  useEffect(() => {
    const tick = () => {
      const diff = SIMHASTHA_START.getTime() - Date.now();
      if (diff <= 0) { setT({ d: 0, h: 0, m: 0, s: 0, ready: true }); return; }
      setT({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
        ready: true,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

// ─── Data ─────────────────────────────────────────────────────────
const STATS = [
  { numHi: '2 माह',      numEn: '2 Months',    labelHi: 'महापर्व अवधि',         labelEn: 'Festival Duration' },
  { numHi: '3',           numEn: '3',            labelHi: 'शाही स्नान',            labelEn: 'Shahi Snans' },
  { numHi: '13',          numEn: '13',           labelHi: 'अखाड़े',               labelEn: 'Akhadas' },
  // 2026-11-18: was "30 Crore+ expected pilgrims" — crowd figures are off the site (Simhastha rail).
  { numHi: '12 वर्ष',     numEn: '12 Years',    labelHi: 'में एक बार',            labelEn: 'Once Every' },
];

// ─── Preparation snapshot (published media reports, September 2026) ──────────
// The mela is still 18 months out, so "what is being built" is the freshest
// thing this page can carry — and it is the one query family where no travel
// aggregator competes. Figures are reported estimates, not official notification;
// every one of them is restated with its source line in the linked article, and
// this block links there rather than trying to be the whole story.
const PREP = [
  { numHi: '~₹25,000 करोड़', numEn: '~₹25,000 cr', labelHi: '129 प्रोजेक्ट · 55–60% पूर्ण', labelEn: '129 projects · 55–60% done' },
  { numHi: '~350 किमी',       numEn: '~350 km',      labelHi: 'नई सड़कें एवं फ्लाईओवर',      labelEn: 'New roads and flyovers' },
  { numHi: '~29.15 किमी',     numEn: '~29.15 km',    labelHi: 'शिप्रा पर नए घाट',            labelEn: 'New ghats on the Shipra' },
  { numHi: '~437 एकड़',       numEn: '~437 acres',   labelHi: 'निर्माणाधीन हवाई अड्डा',      labelEn: 'Airport under construction' },
  { numHi: '~₹1,125 करोड़',  numEn: '~₹1,125 cr',   labelHi: 'मंदिर सौंदर्यीकरण',            labelEn: 'Temple restoration' },
  { numHi: '3,500+',           numEn: '3,500+',        labelHi: 'निगरानी कैमरे',                labelEn: 'Surveillance cameras' },
];

// Shahi Snan dates live in data/simhastha-dates.ts — shared with the app, so the
// landing and the app's countdown can never disagree.

// The 13 akhadas and their three sampradayas are long-established public knowledge.
const AKHADAS = {
  shaiv: {
    titleHi: 'शैव सम्प्रदाय — 7 अखाड़े',
    titleEn: 'Shaiv Sampradaya — 7 Akhadas',
    areaHi: 'दत्त भखाड़ा होलकर, बहरमपुर रोड',
    areaEn: 'Datt Bakhada Holkar, Bahrampur Road',
    list: [
      { hi: 'जूना अखाड़ा', en: 'Juna Akhada' },
      { hi: 'आव्हान अखाड़ा', en: 'Avahan Akhada' },
      { hi: 'अग्नि अखाड़ा', en: 'Agni Akhada' },
      { hi: 'महानिर्वाणी अखाड़ा', en: 'Mahanirvani Akhada' },
      { hi: 'अटल अखाड़ा', en: 'Atal Akhada' },
      { hi: 'निरंजनी अखाड़ा', en: 'Niranjani Akhada' },
      { hi: 'आनंद अखाड़ा', en: 'Anand Akhada' },
    ],
    color: '#1e3a5c',
  },
  vaishnav: {
    titleHi: 'वैष्णव सम्प्रदाय — 3 अखाड़े',
    titleEn: 'Vaishnav Sampradaya — 3 Akhadas',
    areaHi: 'मरकाला (चिंतामणि) क्षेत्र',
    areaEn: 'Markala (Chintamani) area',
    list: [
      { hi: 'निर्वाणी अखाड़ा', en: 'Nirvani Akhada' },
      { hi: 'श्री दिगम्बर अखाड़ा', en: 'Shri Digambar Akhada' },
      { hi: 'निर्मोही अखाड़ा', en: 'Nirmohi Akhada' },
    ],
    color: '#c66d1f',
  },
  udasin: {
    titleHi: 'उदासीन एवं निर्मल — 3 अखाड़े',
    titleEn: 'Udasin & Nirmal — 3 Akhadas',
    areaHi: 'सम्भायती एवं बहरमपुर रोड',
    areaEn: 'Sambhayati & Bahrampur Road',
    list: [
      { hi: 'पंचायती बड़ा उदासीन', en: 'Panchayati Bada Udasin' },
      { hi: 'नया उदासीन अखाड़ा', en: 'Naya Udasin Akhada' },
      { hi: 'निर्मल अखाड़ा', en: 'Nirmal Akhada' },
    ],
    color: '#7C2230',
  },
} as const;

// Weekday is computed from the ISO date — arithmetic, not a sourced claim — so the
// date table reads "रविवार, 09 अप्रैल 2028" the way people plan a trip.
const weekday = (iso: string, locale: 'hi' | 'en') =>
  new Date(`${iso}T12:00:00+05:30`).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', timeZone: 'Asia/Kolkata' });

// ─── Component ────────────────────────────────────────────────────
export function SimhasthaLanding() {
  const { locale } = useI18n();
  const prefix = locale === 'en' ? '' : '/hi';
  const countdown = useCountdown();
  const simhasthaGuides = articlesByCategory('simhastha');

  // Lead with the exact head term, then the top long-tail modifier ("date"),
  // which is where almost all of this page's impressions come from.
  //
  // 🔴 The romanised spellings are in the DESCRIPTION on purpose (GSC 28d to 2026-09-29):
  //   singhasth ujjain      163 impr · pos 5.4 · 0 clicks
  //   sihast kab hai        315 impr · pos 6.3 · 1 click
  //   singhasth ujjain 2028 180 impr · pos 7.2 · 0 clicks
  // Those are the BEST positions this page holds — better than the correct spelling —
  // and they earn nothing, because someone who types "sihast kab hai" is shown a result
  // that says "Simhastha" and does not recognise it as an answer to what they asked.
  // The variants were already in an FAQ answer, which never reaches the SERP.
  // They stay OUT of the on-page answer block under "When is Simhastha 2028?" — that
  // paragraph is written to be lifted as a featured snippet and spelling clutter in it
  // would cost more than it wins.
  const title = locale === 'hi'
    ? 'उज्जैन सिंहस्थ 2028 कब है — 27 मार्च से 27 मई, 3 शाही स्नान'
    // 2026-11-03: "Ujjain Simhastha" leads. For `ujjain simhastha` (664 impr) and `simhastha`
    // Google ranked the HISTORY page (pos ~9.4) over this hub — the hub title opened on the date.
    // 2026-11-18 (S2): the three Shahi Snan dates open the DESCRIPTION — the title has 60 chars
    // and the mela window is the "kab hai" answer, so it keeps that.
    : 'Ujjain Simhastha 2028 Dates: 27 Mar–27 May · 3 Shahi Snans';
  const description = locale === 'hi'
    ? 'उज्जैन सिंहस्थ 2028: मेला 27 मार्च से 27 मई 2028 तक। शाही स्नान 09 अप्रैल, 23 अप्रैल और 08 मई 2028 को। सिंहस्त / Singhasth / Sihast — ठहरने व यात्रा की गाइड।'
    : 'Ujjain Simhastha 2028 runs 27 March to 27 May 2028. Shahi Snans: 09 April, 23 April and 08 May 2028. Also written Singhasth or Sihast — stay and travel guide.';

  const FAQS = [
    {
      q: { hi: 'उज्जैन सिंहस्थ 2028 कब से कब तक है?', en: 'When is Ujjain Simhastha 2028 — start and end dates?' },
      a: {
        hi: 'उज्जैन सिंहस्थ 2028 (महाकुम्भ) 27 मार्च 2028 से 27 मई 2028 तक — कुल दो माह — शिप्रा नदी के तट पर आयोजित होगा। इसी अवधि में तीन शाही स्नान 09 अप्रैल, 23 अप्रैल और 08 मई 2028 को हैं, तथा सात पर्व स्नान भी प्रस्तावित हैं।',
        en: 'Ujjain Simhastha 2028 (Mahakumbh) runs from 27 March 2028 to 27 May 2028 — two months — on the banks of the Shipra river. Within it, the three Shahi Snans fall on 09 April, 23 April and 08 May 2028, and seven parv snans are also proposed.',
      },
    },
    {
      q: { hi: 'सिंहस्थ 2028 में शाही स्नान कब-कब है?', en: 'What are the Shahi Snan dates for Simhastha 2028?' },
      a: {
        hi: 'सिंहस्थ 2028 में तीन शाही स्नान हैं — प्रथम 09 अप्रैल 2028, द्वितीय 23 अप्रैल 2028 और तृतीय व अंतिम 08 मई 2028। इनके अतिरिक्त सात पर्व स्नान भी प्रस्तावित हैं, जिनकी तिथियाँ अभी घोषित नहीं हुई हैं। शाही स्नान वाले दिनों में सबसे अधिक श्रद्धालु रहते हैं।',
        en: 'Simhastha 2028 has three Shahi Snans — the first on 09 April 2028, the second on 23 April 2028, and the third and final on 08 May 2028. Seven parv snans are also proposed, but their dates have not been announced yet. Pilgrim numbers are highest on Shahi Snan days.',
      },
    },
    {
      q: { hi: 'सिंहस्थ को और किन नामों से जाना जाता है?', en: 'Is Simhastha the same as Singhasth, Sinhasta or the Ujjain Kumbh?' },
      a: {
        hi: 'हाँ — सिंहस्थ को अंग्रेज़ी में Simhastha, Singhasth, Sinhasta या Sihast, कई वर्तनियों में लिखा जाता है, और इसे उज्जैन कुम्भ या सिंहस्थ महाकुम्भ भी कहा जाता है। ये सब एक ही आयोजन के नाम हैं — उज्जैन में शिप्रा तट पर हर 12 वर्ष में होने वाला महाकुम्भ, जो अगली बार 2028 में है।',
        en: 'Yes — Simhastha is romanised in several ways (Singhasth, Sinhasta, Sihast) and is also called the Ujjain Kumbh or Simhastha Mahakumbh. They all name the same event: the Mahakumbh held on the Shipra in Ujjain every 12 years, next in 2028.',
      },
    },
    {
      q: { hi: 'सिंहस्थ 2028 उज्जैन में कहाँ होता है?', en: 'Where in Ujjain is Simhastha 2028 held?' },
      a: {
        hi: 'सिंहस्थ 2028 उज्जैन में पवित्र शिप्रा नदी के घाटों पर — विशेषकर राम घाट व सिंहस्थ नगर क्षेत्र में — होता है। मुख्य आकर्षण महाकालेश्वर ज्योतिर्लिंग के दर्शन भी रहते हैं।',
        en: 'Simhastha 2028 takes place along the ghats of the sacred Shipra river in Ujjain — chiefly Ram Ghat and the Simhastha Nagar area — with darshan at the Mahakaleshwar Jyotirlinga as a key attraction.',
      },
    },
    {
      q: { hi: 'सिंहस्थ हर कितने साल में आता है?', en: 'How often does Simhastha happen?' },
      a: {
        hi: 'सिंहस्थ उज्जैन में हर 12 वर्ष में एक बार आता है, जब बृहस्पति सिंह राशि में और सूर्य मेष राशि में प्रवेश करते हैं। पिछला सिंहस्थ 2016 में हुआ था; अगला सिंहस्थ 2028 है।',
        en: 'Simhastha is held in Ujjain once every 12 years, when Jupiter enters Leo (Simha) and the Sun enters Aries. The previous Simhastha was in 2016; the next is Simhastha 2028.',
      },
    },
    {
      q: { hi: 'सिंहस्थ 2028 के लिए उज्जैन कैसे पहुँचें?', en: 'How to reach Ujjain for Simhastha 2028?' },
      a: {
        hi: 'दिल्ली, मुम्बई, अहमदाबाद से सीधी ट्रेनें उज्जैन आती हैं; निकटतम हवाई अड्डा इंदौर (55 किमी) है। सिंहस्थ के दौरान विशेष ट्रेनें व बस सेवाएँ चलती हैं। यात्रा व होटल बुकिंग में मदद के लिए इस पेज से पूछताछ भेजें।',
        en: 'Direct trains from Delhi, Mumbai and Ahmedabad reach Ujjain; the nearest airport is Indore (55 km). Special trains and buses run during Simhastha. For travel and hotel booking help, send an enquiry from this page.',
      },
    },
  ] as const;

  const ESSENTIALS = [
    {
      icon: '🛕',
      titleHi: 'होटल बुकिंग',
      titleEn: 'Accommodation',
      descHi: 'सिंहस्थ नगर की कुटिया, होटल, धर्मशाला — शाही स्नान वाले दिनों में जगह बहुत कम मिलती है। 6–8 महीने पहले बुकिंग करवा लें।',
      descEn: 'MP Tourism kutiyas, hotels, dharmshalas — extremely limited on Shahi Snan dates. Book 6–8 months in advance.',
      href: '#enquire',
      isExternal: true,
      ctaHi: 'बुकिंग में मदद लें',
      ctaEn: 'Booking Help',
    },
    {
      icon: '🚂',
      titleHi: 'कैसे पहुँचें',
      titleEn: 'Travel Planning',
      descHi: 'दिल्ली, मुम्बई, अहमदाबाद से सीधी ट्रेन आती है। इंदौर एयरपोर्ट से 55 किमी दूर है। सिंहस्थ के समय खास ट्रेनें भी चलती हैं।',
      descEn: 'Direct trains from Delhi, Mumbai, Ahmedabad. 55 km from Indore airport. Special trains run during Simhastha.',
      href: `${prefix}/transport-in-ujjain/`,
      isExternal: false,
      ctaHi: 'ट्रांसपोर्ट गाइड',
      ctaEn: 'Transport Guide',
    },
    {
      icon: '📅',
      titleHi: 'कब जाएँ',
      titleEn: 'When to Go',
      descHi: 'मेला 27 मार्च से 27 मई 2028 तक चलता है। शाही स्नान: 3 हैं (09 अप्रैल, 23 अप्रैल, 08 मई)। परिवार के साथ जाना है तो अंतिम शाही स्नान (08 मई 2028) सबसे अच्छा दिन है।',
      descEn: 'The mela runs 27 March to 27 May 2028. 3 Shahi Snans (09 Apr, 23 Apr, 08 May). For families, target the final Shahi Snan (08 May 2028).',
      href: '#enquire',
      isExternal: true,
      ctaHi: 'पूरी जानकारी — पूछताछ करें',
      ctaEn: 'Full Info — Enquire',
    },
  ] as const;

  return (
    <>
      <SEOHead
        title={`${title} | Ujjain Temple`}
        description={description}
        path="/simhastha-2028/"
        locale={locale}
        schemas={[
          breadcrumbSchema({
            items: [
              { name: locale === 'hi' ? 'होम' : 'Home', url: SITE.url },
              { name: title, url: `${SITE.url}/simhastha-2028/` },
            ],
          }),
          ...simhastha2028EventSchema(locale),
          faqSchema(FAQS.map((f) => ({ q: f.q[locale], a: f.a[locale] }))),
        ]}
      >
        <link rel="preload" as="image" href="/images/simhastha/simhastha-hero.webp" fetchPriority="high" />
      </SEOHead>
      <Layout>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 1 — EPIC HERO
        ═══════════════════════════════════════════════════════════ */}
        <section className="relative min-h-[88vh] flex flex-col items-center justify-center overflow-hidden border-b-[6px] border-gold" style={{ background: 'linear-gradient(170deg, #1a0404 0%, #2f0707 40%, #200505 100%)' }}>

          {/* Simhastha hero photo background */}
          <div className="absolute inset-0 z-0">
            <img
              src="/images/simhastha/simhastha-hero.webp"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover object-center"
              style={{ opacity: 0.32, mixBlendMode: 'luminosity' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
            <div className="absolute inset-0" style={{
              background: 'linear-gradient(to bottom, rgba(26,4,4,0.75) 0%, rgba(47,7,7,0.55) 40%, rgba(32,5,5,0.75) 100%)',
            }} />
          </div>

          {/* Sacred diamond pattern */}
          <div className="absolute inset-0 opacity-[0.04]" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cpolygon fill='%23C9A84C' points='40,2 78,40 40,78 2,40'/%3E%3Cpolygon fill='none' stroke='%23C9A84C' stroke-width='1' points='40,12 68,40 40,68 12,40'/%3E%3C/svg%3E")`,
            backgroundSize: '80px 80px',
          }} />

          {/* Radial gold glow */}
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(201,168,76,0.10) 0%, transparent 70%)' }} />

          {/* Vertical gold lines - left & right */}
          <div className="absolute left-6 top-1/4 bottom-1/4 w-px bg-gradient-to-b from-transparent via-gold/30 to-transparent hidden lg:block" />
          <div className="absolute right-6 top-1/4 bottom-1/4 w-px bg-gradient-to-b from-transparent via-gold/30 to-transparent hidden lg:block" />

          <div className="relative z-10 text-center px-4 max-w-5xl mx-auto flex flex-col items-center gap-8 py-20 sm:py-24">

            {/* Sanskrit OM watermark */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none" aria-hidden="true">
              <span className="text-gold/[0.04] font-serif" style={{ fontSize: 'clamp(16rem, 40vw, 32rem)', lineHeight: 1 }}>ॐ</span>
            </div>

            {/* Badge pill */}
            <div className="relative inline-flex items-center gap-3 border border-gold/40 rounded-full px-5 py-2 backdrop-blur-sm" style={{ background: 'rgba(201,168,76,0.08)' }}>
              <span className="w-2 h-2 rounded-full bg-gold-light animate-pulse" />
              <span className="text-gold-light font-serif tracking-[0.25em] uppercase text-xs sm:text-sm">
                {locale === 'hi' ? 'महाकुम्भ  ·  उज्जैन  ·  2028' : 'Mahakumbh  ·  Ujjain  ·  2028'}
              </span>
            </div>

            {/* Title block */}
            <div className="flex flex-col items-center gap-1">
              <h1 className="flex flex-col items-center gap-1">
              {/* Letter-spacing breaks Devanagari conjuncts apart ("उ ज्जै न"), so the Hindi label is set plain. */}
              <span className={`text-gold/70 font-serif text-base sm:text-xl ${locale === 'hi' ? 'font-sanskrit text-lg sm:text-2xl' : 'tracking-[0.4em] uppercase'}`} style={{ fontVariantNumeric: 'oldstyle-nums' }}>
                {locale === 'hi' ? 'उज्जैन सिंहस्थ' : 'Ujjain Simhastha'}
              </span>
              <span
                className="font-serif font-bold leading-none"
                style={{
                  fontSize: 'clamp(5rem, 16vw, 11rem)',
                  background: 'linear-gradient(180deg, #F5E8B0 0%, #C9A84C 45%, #7E682A 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 6px 32px rgba(201,168,76,0.25))',
                }}
              >
                2028
              </span>
              {/* 2026-11-18 (S2): the mela window is part of the H1 now, not a <p> under it. */}
              <span className="block text-cream/70 font-serif font-normal text-base sm:text-xl tracking-wide">
                {locale === 'hi' ? '27 मार्च — 27 मई 2028' : '27 March — 27 May 2028'}
              </span>
              </h1>
              <p className="text-cream/70 font-serif text-base sm:text-xl tracking-wide">
                {locale === 'hi'
                  ? `शाही स्नान: ${SHAHI_SNANS.map((x) => x.dateHi.replace(' 2028', '')).join(' · ')} 2028  ·  शिप्रा तट, उज्जैन`
                  : `Shahi Snan: ${SHAHI_SNANS.map((x) => x.dateEn.replace(' 2028', '')).join(' · ')} 2028  ·  Shipra Ghat, Ujjain`}
              </p>
            </div>

            {/* Countdown */}
            {countdown.ready && (
              <div className="w-full max-w-sm sm:max-w-md">
                <p className="text-gold/50 text-xs tracking-[0.3em] uppercase text-center mb-3">
                  {locale === 'hi' ? '— प्रारम्भ में शेष —' : '— Countdown to Opening —'}
                </p>
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {[
                    { val: countdown.d, hi: 'दिन',   en: 'Days' },
                    { val: countdown.h, hi: 'घंटे',  en: 'Hours' },
                    { val: countdown.m, hi: 'मिनट',  en: 'Mins' },
                    { val: countdown.s, hi: 'सेकंड', en: 'Secs' },
                  ].map(({ val, hi, en }) => (
                    <div
                      key={en}
                      className="flex flex-col items-center rounded-xl sm:rounded-2xl py-3 sm:py-5 px-2"
                      style={{
                        background: 'rgba(48, 7, 7, 0.8)',
                        border: '1px solid rgba(201,168,76,0.30)',
                        boxShadow: '0 0 20px rgba(201,168,76,0.08), inset 0 1px 0 rgba(201,168,76,0.1)',
                        backdropFilter: 'blur(8px)',
                      }}
                    >
                      <span
                        className="font-serif font-bold"
                        style={{
                          /* Cormorant Garamond defaults to OLD-STYLE figures, so once the
                             real webfont started loading (2026-08-21) the countdown read
                             "583" with the 5 and 8 dropping below the baseline — fine for
                             running prose, wrong for a digit readout. Lining + tabular
                             keeps every digit the same height and width so the numbers
                             don't jump as the seconds tick. */
                          fontVariantNumeric: 'lining-nums tabular-nums',
                          fontSize: 'clamp(1.6rem, 5vw, 2.6rem)',
                          lineHeight: 1,
                          background: 'linear-gradient(180deg, #E0C374 0%, #C9A84C 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                        }}
                      >
                        {String(val).padStart(2, '0')}
                      </span>
                      <span className="text-cream/50 text-[10px] sm:text-xs mt-1.5 tracking-widest uppercase">
                        {locale === 'hi' ? hi : en}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTA row */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <EnquireButton purpose="tour"
                className="inline-flex items-center justify-center gap-3 font-bold px-8 py-4 rounded-full text-base sm:text-lg transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #E0C374 0%, #C9A84C 100%)',
                  color: '#1a0404',
                  boxShadow: '0 0 40px rgba(201,168,76,0.35), 0 4px 16px rgba(0,0,0,0.4)',
                }}
              >
                <MessageCircle className="w-5 h-5 flex-shrink-0" />
                {locale === 'hi' ? 'यात्रा योजना बनाएँ' : 'Plan Your Trip'}
              </EnquireButton>
              <a
                href="#akhadas"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-base sm:text-lg transition-all duration-300 font-semibold"
                style={{
                  border: '1.5px solid rgba(201,168,76,0.40)',
                  color: '#E0C374',
                  background: 'rgba(201,168,76,0.06)',
                }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(201,168,76,0.8)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(201,168,76,0.40)'; }}
              >
                {locale === 'hi' ? 'पूरी जानकारी' : 'Full Details'}
                <ArrowRight className="w-5 h-5" />
              </a>
              {/* The news section used to be reachable only by scrolling to the
                  guides block near the bottom of this page. It belongs in the hero. */}
              {locale === 'hi' && (
                <a
                  href="/hi/simhastha-2028-news/"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-base sm:text-lg font-semibold transition-all duration-300"
                  style={{ border: '1.5px solid rgba(201,168,76,0.40)', color: '#E0C374', background: 'rgba(201,168,76,0.06)' }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(201,168,76,0.8)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(201,168,76,0.40)'; }}
                >
                  ताज़ा समाचार
                  <ArrowRight className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>

          {/* Bottom gradient fade */}
          <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
        </section>

        {/* ─── Breadcrumb ─── */}
        <div className="bg-cream-light py-4 border-b border-cream">
          <div className="container-page">
            <Breadcrumb items={[{ label: locale === 'hi' ? 'सिंहस्थ 2028' : 'Simhastha 2028' }]} />
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 2 — SACRED STATS BAR
        ═══════════════════════════════════════════════════════════ */}
        <section style={{ background: '#200505', borderBottom: '1px solid rgba(201,168,76,0.20)' }}>
          <div className="container-page">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {STATS.map((s, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center justify-center py-8 sm:py-10 px-4 text-center gap-1.5"
                  style={{ borderRight: i < 3 ? '1px solid rgba(201,168,76,0.15)' : 'none', borderBottom: i < 2 ? '1px solid rgba(201,168,76,0.15)' : 'none' }}
                >
                  <span
                    className="font-serif font-bold"
                    style={{
                      fontSize: 'clamp(1.8rem, 4.5vw, 3rem)',
                      lineHeight: 1,
                      background: 'linear-gradient(180deg, #E0C374 0%, #C9A84C 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }}
                  >
                    {locale === 'hi' ? s.numHi : s.numEn}
                  </span>
                  <span className="text-xs sm:text-sm tracking-widest uppercase" style={{ color: 'rgba(251,245,236,0.50)' }}>
                    {locale === 'hi' ? s.labelHi : s.labelEn}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 2A — DIRECT DATE ANSWER (featured-snippet target)
            "simhastha 2028 date" is the single highest-volume query this page
            gets impressions for, but the dates were previously buried in the
            timeline further down. This is a short, self-contained answer block
            placed high on the page: question as H2, ~50-word answer, compact table.
        ═══════════════════════════════════════════════════════════ */}
        <section id="dates" className="bg-cream py-12 sm:py-16 border-b border-gold/25">
          <div className="container-page max-w-3xl mx-auto">
            <h2 className={` text-maroon leading-tight ${locale === 'hi' ? 'font-sanskrit font-normal text-3xl sm:text-4xl' : 'font-serif font-bold text-3xl sm:text-4xl'}`}>
              {locale === 'hi' ? 'उज्जैन सिंहस्थ 2028 कब है?' : 'When is Simhastha 2028?'}
            </h2>

            <p className="mt-4 text-base leading-relaxed text-ink sm:text-lg">
              {locale === 'hi'
                ? 'उज्जैन सिंहस्थ महाकुम्भ 2028, 27 मार्च 2028 से 27 मई 2028 तक, कुल दो माह चलेगा। इस अवधि में तीन शाही स्नान होंगे — रविवार 09 अप्रैल, रविवार 23 अप्रैल और सोमवार 08 मई 2028 — तथा सात पर्व स्नान भी प्रस्तावित हैं।'
                : 'Simhastha Mahakumbh 2028 in Ujjain runs from 27 March 2028 to 27 May 2028 — two months in total. Three Shahi Snans fall within it — Sunday 09 April, Sunday 23 April and Monday 08 May 2028 — and seven parv snans are also proposed.'}
            </p>

            {/* At-a-glance: the mela window and the snan window are different
                numbers and searchers ask for both. Keeping them side by side
                stops the page from looking incomplete against competitors that
                lead with "27 March – 27 May". */}
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  termHi: 'मेला अवधि', termEn: 'Mela period',
                  valHi: '27 मार्च — 27 मई 2028', valEn: '27 March — 27 May 2028',
                  noteHi: 'पूरा सिंहस्थ, लगभग दो माह', noteEn: 'The full Simhastha, about two months',
                },
                {
                  termHi: 'शाही स्नान अवधि', termEn: 'Shahi Snan window',
                  valHi: '09 अप्रैल — 08 मई 2028', valEn: '09 April — 08 May 2028',
                  noteHi: 'तीनों शाही स्नान इसी बीच', noteEn: 'All three Shahi Snans fall in here',
                },
              ].map((row) => (
                <div key={row.termEn} className="rounded-lg border border-gold/40 bg-white/60 px-4 py-3">
                  <dt className="font-serif text-xs uppercase tracking-wider text-ink-soft">
                    {locale === 'hi' ? row.termHi : row.termEn}
                  </dt>
                  <dd className="mt-1 text-base font-bold text-maroon sm:text-lg">
                    {locale === 'hi' ? row.valHi : row.valEn}
                  </dd>
                  <dd className="mt-0.5 text-xs text-ink-soft">
                    {locale === 'hi' ? row.noteHi : row.noteEn}
                  </dd>
                </div>
              ))}
            </dl>

            {/* GSC shows a large share of this page's impressions arriving on romanised
                spellings the page never contains — "singhasth ujjain 2028" (pos 3.1),
                "sinhasta 2028", "sihast 2028", "singhast kab hai". Google is fuzzy-matching
                them today; naming the variants once, honestly, also reassures the searcher
                who typed one that they landed on the right event. Kept out of the answer
                paragraph above so the featured-snippet target stays clean. */}
            <p className="mt-5 text-sm leading-relaxed text-ink-soft">
              {locale === 'hi'
                ? 'अंग्रेज़ी में इसे Simhastha, Singhasth, Sinhasta या Sihast — कई तरह से लिखा जाता है; ये सभी उज्जैन के इसी सिंहस्थ महाकुम्भ के नाम हैं, जिसे उज्जैन कुम्भ भी कहा जाता है।'
                : 'Simhastha is also written Singhasth, Sinhasta or Sihast — all refer to this same Ujjain Mahakumbh, which is also called the Ujjain Kumbh.'}
            </p>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-left text-sm sm:text-base">
                <caption className="sr-only">
                  {locale === 'hi' ? 'सिंहस्थ 2028 उज्जैन — शाही स्नान तिथियाँ' : 'Simhastha 2028 Ujjain — Shahi Snan dates'}
                </caption>
                <thead>
                  <tr className="border-b-2 border-gold">
                    <th scope="col" className="py-2.5 pr-4 font-semibold text-maroon">{locale === 'hi' ? 'तिथि' : 'Date'}</th>
                    <th scope="col" className="py-2.5 font-semibold text-maroon">{locale === 'hi' ? 'अवसर' : 'Occasion'}</th>
                  </tr>
                </thead>
                <tbody>
                  {SHAHI_SNANS.map((s) => (
                    <tr key={s.num} className="border-b border-gold/25 align-top">
                      <td className={`py-2.5 pr-4 whitespace-nowrap ${s.highlight ? 'font-bold text-maroon' : 'text-ink-soft'}`}>
                        {locale === 'hi' ? s.dateHi : s.dateEn}
                        <span className="block text-xs font-normal text-ink-soft">{weekday(s.iso, locale)}</span>
                      </td>
                      <td className={`py-2.5 ${s.highlight ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
                        {locale === 'hi' ? s.nameHi : s.nameEn}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-ink-soft">
              {locale === 'hi'
                ? 'स्थिति (28 नवम्बर 2026 को जाँचा गया): मेला अवधि और तीनों शाही स्नान की तिथियाँ प्रकाशित मीडिया रिपोर्ट्स पर आधारित हैं; राज्य शासन की अंतिम अधिसूचना आने पर यह पेज उसी के अनुसार अपडेट होगा।'
                : 'Status (checked 28 November 2026): the mela window and the three Shahi Snan dates follow published media reports; this page will follow the state government’s final notification once it is issued.'}
            </p>

            <p className="mt-5 rounded-lg border border-gold/40 bg-white/60 px-4 py-3 text-sm leading-relaxed text-ink">
              {locale === 'hi'
                ? 'इनके अतिरिक्त सात पर्व स्नान भी प्रस्तावित हैं। इनकी तिथियाँ अभी आधिकारिक रूप से घोषित नहीं हुई हैं — घोषणा होते ही यहाँ अपडेट कर दी जाएँगी।'
                : 'Seven parv snans are also proposed. Their dates have not been officially announced yet — this page will be updated as soon as they are.'}
            </p>

            <p className="mt-4 text-xs leading-relaxed text-ink-soft">
              {locale === 'hi'
                ? 'स्रोत: प्रकाशित मीडिया रिपोर्ट्स (वेबदुनिया, टाइम्स नाउ नवभारत, पत्रिका, ईटीवी भारत)। प्रशासन द्वारा तिथियों में संशोधन संभव है — यात्रा से पहले पुष्टि कर लें।'
                : 'Source: published media reports (Webdunia, Times Now Navbharat, Patrika, ETV Bharat). Dates may be revised by the administration — please reconfirm before travelling.'}
            </p>

            {/* Date readers are the people planning a trip — point them at the Yatra List (2026-11-18). */}
            <SimhasthaYatraListCta source="hub-dates" />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 2A-ii — ON THIS PAGE (jump links)
            The landing is one long page and was pulling zero clicks while a
            single cluster article out-ranked it. Named section anchors plus a
            visible index give Google something to build "jump to" sitelinks
            from, and give readers a way into the section they actually came
            for. Sits below the date answer so the snippet target stays first.
        ═══════════════════════════════════════════════════════════ */}
        <nav
          aria-label={locale === 'hi' ? 'इस पृष्ठ पर' : 'On this page'}
          className="bg-cream-light border-b border-gold/25 py-8 sm:py-10"
        >
          <div className="container-page max-w-3xl mx-auto">
            <h2 className={`text-maroon font-bold ${locale === 'hi' ? 'font-sanskrit text-xl' : 'font-serif text-xl'}`}>
              {locale === 'hi' ? 'इस पृष्ठ पर' : 'On this page'}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-2.5">
              {[
                { id: 'dates',      hi: 'सिंहस्थ 2028 कब है',   en: 'When is Simhastha 2028' },
                { id: 'overview',   hi: 'सिंहस्थ क्या है',        en: 'What is Simhastha' },
                { id: 'shahi-snan', hi: 'शाही स्नान तिथियाँ',    en: 'Shahi Snan dates' },
                { id: 'enquiry',    hi: 'यात्रा की योजना',        en: 'Plan your trip' },
                { id: 'akhadas',    hi: '13 अखाड़े',              en: 'The 13 Akhadas' },
                { id: 'planning',   hi: 'यात्रा की तैयारी',       en: 'Planning your trip' },
                { id: 'faq',        hi: 'अक्सर पूछे प्रश्न',      en: 'FAQs' },
                { id: 'guides',     hi: 'विस्तृत गाइड',           en: 'In-depth guides' },
              ].map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-full border border-gold/40 bg-white/70 px-4 text-sm text-ink transition-colors hover:border-maroon hover:text-maroon"
                  >
                    {locale === 'hi' ? item.hi : item.en}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 2B — OVERVIEW / ABOUT (deep crawlable content)
        ═══════════════════════════════════════════════════════════ */}
        <section id="overview" className="bg-white py-16 sm:py-24 border-b border-cream">
          <div className="container-page max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-ink-label font-serif text-sm tracking-[0.35em] uppercase mb-3">
                {locale === 'hi' ? '— परिचय —' : '— Overview —'}
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-bold text-maroon leading-tight">
                {locale === 'hi' ? 'उज्जैन सिंहस्थ 2028 क्या है?' : 'What is Ujjain Simhastha 2028?'}
              </h2>
              <div className="w-20 h-1 mx-auto mt-5 rounded-full" style={{ background: 'linear-gradient(90deg, #D4621A, #C9A84C)' }} />
            </div>

            <div className="space-y-6 text-ink-soft text-base sm:text-lg leading-relaxed">
              {locale === 'hi' ? (
                <>
                  <p><strong className="text-maroon">उज्जैन सिंहस्थ 2028</strong> मध्य प्रदेश के उज्जैन में पवित्र शिप्रा नदी के तट पर आयोजित होने वाला महाकुम्भ है, जो हर 12 वर्ष में एक बार आता है। सिंहस्थ 2028 की अवधि <strong>27 मार्च 2028 से 27 मई 2028</strong> तक — कुल दो माह — रहेगी। इसी अवधि में तीन शाही स्नान 09 अप्रैल, 23 अप्रैल और 08 मई 2028 को हैं।</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">सिंहस्थ का ज्योतिषीय महत्व</h3>
                  <p>"सिंहस्थ" नाम इस दुर्लभ ग्रह-स्थिति से आता है जब <strong>बृहस्पति (गुरु) सिंह राशि</strong> में और <strong>सूर्य मेष राशि</strong> में प्रवेश करते हैं। इसी कारण उज्जैन के इस कुम्भ को "सिंहस्थ" कहा जाता है। इस अवधि में शिप्रा में स्नान का विशेष धार्मिक महत्व माना जाता है — मान्यता है कि यह आत्मशुद्धि और पुण्य का अवसर है।</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">उज्जैन में ही क्यों?</h3>
                  <p>उज्जैन बारह ज्योतिर्लिंगों में से एक — <strong>श्री महाकालेश्वर ज्योतिर्लिंग</strong> — की नगरी है और प्राचीन काल से धर्म, ज्योतिष व काल-गणना का केन्द्र रहा है। शिप्रा नदी के घाट, विशेषकर राम घाट, सिंहस्थ स्नान के मुख्य स्थल हैं। महाकाल की इसी पावन भूमि पर सिंहस्थ 2028 का आयोजन होता है।</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">सिंहस्थ 2028 में क्या देखने को मिलेगा</h3>
                  <p>सिंहस्थ की आत्मा हैं <strong>तीन शाही स्नान</strong> (09 अप्रैल, 23 अप्रैल व 08 मई 2028), जिनमें <strong>13 अखाड़ों</strong> के नागा साधु व संत-महंत भव्य शोभायात्रा के साथ शिप्रा में स्नान करते हैं। इनके अतिरिक्त सात पर्व स्नान भी प्रस्तावित हैं। इसके साथ कल्पवास, पंचकोशी यात्रा, साधु-संतों के शिविर, भजन-कीर्तन और विशाल धार्मिक आयोजन पूरे दो माह चलते हैं।</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">यात्रा की योजना कैसे बनाएँ</h3>
                  <p>शाही स्नान वाले दिनों में उज्जैन में होटल, धर्मशाला व कुटिया की जगह बहुत जल्दी भर जाती है — इसलिए 6–8 महीने पहले बुकिंग करवाना समझदारी है। दिल्ली, मुम्बई व अहमदाबाद से सीधी ट्रेनें आती हैं और निकटतम हवाई अड्डा इंदौर (55 किमी) है। यात्रा, होटल व दर्शन में सहायता के लिए इस पेज से पूछताछ भेजें — हमारी टीम आपसे सम्पर्क करेगी।</p>
                </>
              ) : (
                <>
                  <p><strong className="text-maroon">Ujjain Simhastha 2028</strong> is the Mahakumbh held on the banks of the sacred Shipra river in Ujjain, Madhya Pradesh, once every 12 years. Simhastha 2028 runs from <strong>27 March 2028 to 27 May 2028</strong> — a full two months. The three Shahi Snans within it fall on 09 April, 23 April and 08 May 2028.</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">Astrological significance of Simhastha</h3>
                  <p>The name "Simhastha" comes from the rare planetary alignment when <strong>Jupiter enters Leo (Simha Rashi)</strong> and the <strong>Sun enters Aries (Mesha Rashi)</strong> — which is why Ujjain's Kumbh is called Simhastha. A holy dip in the Shipra during this period is held to be especially sacred, an occasion for inner purity and merit.</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">Why Ujjain?</h3>
                  <p>Ujjain is the city of <strong>Shri Mahakaleshwar Jyotirlinga</strong>, one of the twelve Jyotirlingas, and has been a centre of dharma, astrology and time-reckoning since ancient times. The ghats of the Shipra — chiefly Ram Ghat — are the principal bathing sites. Simhastha 2028 unfolds on this sacred land of Mahakal.</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">What to expect at Simhastha 2028</h3>
                  <p>The heart of Simhastha is the <strong>three Shahi Snans</strong> (09 April, 23 April and 08 May 2028), when Naga sadhus and saints of the <strong>13 Akhadas</strong> process to the Shipra for the royal bath. Seven parv snans are proposed alongside them. Kalpvas, the Panchkoshi Yatra, saint camps, bhajan-kirtan and grand religious events run across all two months.</p>

                  <h3 className="font-serif text-2xl font-bold text-maroon pt-2">How to plan your trip</h3>
                  <p>Hotels, dharmshalas and kutiyas in Ujjain fill very fast on Shahi Snan days, so booking 6–8 months ahead is wise. Direct trains arrive from Delhi, Mumbai and Ahmedabad, and the nearest airport is Indore (55 km). For help with travel, stay and darshan, send an enquiry from this page and our team will get back to you.</p>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 2C — PREPARATION SNAPSHOT
            "What is Ujjain building for Simhastha" is a live question with no
            aggregator holding the SERP, and it is the only part of this page that
            changes between now and 2028. Six numbers here, the full breakdown with
            costs and deadlines in the linked article — an unlinked cluster page is
            inert, which is exactly how the restored guides sat unread after 07-06.
        ═══════════════════════════════════════════════════════════ */}
        <section id="preparations" className="bg-cream-light py-14 sm:py-20 border-b border-cream-dark">
          <div className="container-page max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-ink-label font-serif text-sm tracking-[0.35em] uppercase mb-3">
                {locale === 'hi' ? '— तैयारी —' : '— Preparations —'}
              </p>
              <h2 className={` text-maroon leading-tight ${locale === 'hi' ? 'font-sanskrit font-normal text-3xl sm:text-4xl' : 'font-serif font-bold text-3xl sm:text-4xl'}`}>
                {locale === 'hi' ? 'सिंहस्थ 2028 के लिए उज्जैन में क्या बन रहा है?' : 'What is Ujjain building for Simhastha 2028?'}
              </h2>
              <div className="w-20 h-1 mx-auto mt-5 rounded-full" style={{ background: 'linear-gradient(90deg, #D4621A, #C9A84C)' }} />
            </div>

            <p className="mx-auto max-w-3xl text-center text-base leading-relaxed text-ink sm:text-lg">
              {locale === 'hi'
                ? 'प्रकाशित मीडिया रिपोर्ट्स के अनुसार (सितम्बर 2026) उज्जैन में सिंहस्थ 2028 से जुड़े लगभग 129 प्रोजेक्ट चल रहे हैं, कुल लागत लगभग ₹25 हज़ार करोड़, और लगभग 55 से 60 प्रतिशत काम पूरा हो चुका है। अधिकांश निर्माण की समय-सीमा दिसम्बर 2027 से फरवरी 2028 तक रखी गई है।'
                : 'Per published media reports (September 2026), around 129 projects tied to Simhastha 2028 are under way in Ujjain at a combined estimated cost of about ₹25,000 crore, with roughly 55 to 60 percent of the work complete. Most construction carries a deadline between December 2027 and February 2028.'}
            </p>

            <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
              {PREP.map((p, i) => (
                <div key={i} className="rounded-xl border border-gold/40 bg-white px-4 py-5 text-center shadow-sm sm:px-5">
                  <div className="font-serif text-xl font-bold leading-tight text-maroon sm:text-2xl">
                    {locale === 'hi' ? p.numHi : p.numEn}
                  </div>
                  <div className="mt-2 text-[12px] leading-snug text-ink-soft sm:text-[13px]">
                    {locale === 'hi' ? p.labelHi : p.labelEn}
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-8 text-center text-sm sm:text-base">
              <Link
                to={`${prefix}/simhastha-2028/simhastha-2028-preparations/`}
                className="font-semibold text-maroon underline decoration-gold/60 underline-offset-4 transition-colors hover:text-saffron-700"
              >
                {locale === 'hi'
                  ? 'पूरी तैयारी — सड़क, हवाई अड्डा, घाट, पेयजल, मंदिर एवं श्रद्धालु-प्रबंधन, लागत और समय-सीमा सहित →'
                  : 'The full picture — roads, airport, ghats, water, temples and footfall management, with costs and deadlines →'}
              </Link>
            </p>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 3 — SHAHI SNAN TIMELINE
        ═══════════════════════════════════════════════════════════ */}
        <section id="shahi-snan" className="bg-cream-light py-20 sm:py-28 border-b border-cream-dark">
          <div className="container-page max-w-5xl mx-auto">

            <div className="text-center mb-16">
              <p className="text-ink-label font-serif text-sm tracking-[0.35em] uppercase mb-3">
                {locale === 'hi' ? '— तीन पवित्र तिथियाँ —' : '— Three Sacred Dates —'}
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-bold text-maroon leading-tight">
                {locale === 'hi' ? 'शाही स्नान 2028' : 'Shahi Snan 2028'}
              </h2>
              <div className="w-20 h-1 mx-auto mt-5 rounded-full" style={{ background: 'linear-gradient(90deg, #D4621A, #C9A84C)' }} />
              <p className="text-ink-soft text-base sm:text-lg font-serif italic mt-6 max-w-2xl mx-auto leading-relaxed">
                {locale === 'hi'
                  ? 'तेरह अखाड़ों के संत‑महंत शोभायात्रा के साथ शिप्रा में स्नान करते हैं — ये हैं वे तीन मुख्य तिथियाँ'
                  : 'Saints of the thirteen akhadas process to the Shipra for the royal bath — these are the three key dates'}
              </p>
            </div>

            {/* Desktop: horizontal. Mobile: vertical */}
            <div className="relative">

              {/* Horizontal connecting line — desktop only (6 cards on one row) */}
              <div className="hidden lg:block absolute top-6 left-[6%] right-[6%] h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.5), transparent)' }} />

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                {SHAHI_SNANS.map((snan, idx) => (
                  <div key={idx} className="relative flex flex-col items-center text-center group">

                    {/* Node circle */}
                    <div
                      className="relative z-10 w-12 h-12 lg:w-12 lg:h-12 rounded-full flex items-center justify-center font-serif font-bold text-base transition-all duration-300 group-hover:scale-110"
                      style={snan.highlight ? {
                        background: 'linear-gradient(135deg, #E0C374, #C9A84C)',
                        color: '#1a0404',
                        boxShadow: '0 0 0 3px rgba(201,168,76,0.2), 0 0 20px rgba(201,168,76,0.4)',
                        border: '2px solid rgba(201,168,76,0.8)',
                      } : {
                        background: '#2f0707',
                        color: '#E0C374',
                        border: '2px solid rgba(201,168,76,0.45)',
                        boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
                      }}
                    >
                      {snan.num}
                    </div>

                    {/* Card */}
                    <div
                      className="mt-3 p-3 rounded-xl w-full transition-all duration-300 group-hover:shadow-md"
                      style={snan.highlight ? {
                        background: '#2f0707',
                        border: '1.5px solid rgba(201,168,76,0.45)',
                        boxShadow: '0 0 16px rgba(201,168,76,0.12)',
                      } : {
                        background: '#fff',
                        border: '1.5px solid #F0E6D3',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
                      }}
                    >
                      <p className="font-serif font-bold text-[10px] sm:text-[11px] tracking-wide mb-1 leading-tight" style={{ color: snan.highlight ? '#C9A84C' : '#B8501A' }}>
                        {locale === 'hi' ? snan.nameHi : snan.nameEn}
                      </p>
                      <p className="font-bold text-[11px] sm:text-xs leading-tight" style={{ color: snan.highlight ? '#E0C374' : '#8B1A1A' }}>
                        {locale === 'hi' ? snan.dateHi : snan.dateEn}
                      </p>
                      <p className="text-[10px] sm:text-[11px] mt-2 leading-snug" style={{ color: snan.highlight ? 'rgba(251,245,236,0.60)' : '#6B6B6B' }}>
                        {locale === 'hi' ? snan.noteHi : snan.noteEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Note */}
            <p className="text-center text-xs text-ink-mute font-serif italic mt-10 max-w-2xl mx-auto">
              {locale === 'hi'
                ? '* सटीक तिथियाँ सरकारी सूचना के बाद घोषित होंगी। पंचांग के अनुसार थोड़ा-बहुत बदलाव हो सकता है।'
                : '* Exact dates will be confirmed via government notification. Minor variations possible per the panchang.'}
            </p>
            <p className="text-center text-[11px] text-ink-mute/70 font-serif italic mt-2 max-w-2xl mx-auto">
              {locale === 'hi' ? 'स्रोत: प्रकाशित मीडिया रिपोर्ट्स (दैनिक भास्कर सहित)' : 'Source: published media reports, including Dainik Bhaskar'}
            </p>
          </div>
        </section>

        <SimhasthaEnquiry sourcePage={locale === 'hi' ? '/hi/simhastha-2028/' : '/simhastha-2028/'} />

        {/* ═══════════════════════════════════════════════════════════
            SECTION 3B — 13 AKHADAS
        ═══════════════════════════════════════════════════════════ */}
        <section id="akhadas" className="bg-cream py-20 sm:py-24 border-b border-cream-dark">
          <div className="container-page max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-ink-label font-serif text-sm tracking-[0.35em] uppercase mb-3">
                {locale === 'hi' ? '— 13 अखाड़े —' : '— 13 Akhadas —'}
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-bold text-maroon">
                {locale === 'hi' ? 'अखाड़ों का परिचय' : 'The 13 Akhadas'}
              </h2>
              <div className="w-20 h-1 mx-auto mt-5 rounded-full" style={{ background: 'linear-gradient(90deg, #D4621A, #C9A84C)' }} />
              <p className="mt-5 text-ink-soft text-base max-w-2xl mx-auto">
                {locale === 'hi'
                  ? 'सिंहस्थ 2028 में तीन परम्पराओं के कुल 13 अखाड़े हिस्सा लेंगे — शैव, वैष्णव और उदासीन-निर्मल।'
                  : 'Three traditions, 13 Akhadas participating in Simhastha 2028 — Shaiv, Vaishnav and Udasin-Nirmal.'}
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {Object.values(AKHADAS).map((group, gi) => (
                <div key={gi} className="rounded-2xl overflow-hidden border border-cream-dark bg-white shadow-sm hover:shadow-md transition-shadow">
                  <div className="px-5 py-4 text-white" style={{ background: group.color }}>
                    <p className="font-bold text-sm">
                      {locale === 'hi' ? group.titleHi : group.titleEn}
                    </p>
                    <p className="text-[11px] opacity-80 mt-1">
                      {locale === 'hi' ? group.areaHi : group.areaEn}
                    </p>
                  </div>
                  <ul className="divide-y divide-cream-dark">
                    {group.list.map((item, ii) => (
                      <li key={ii} className="px-5 py-3 text-sm text-ink-soft flex items-center gap-3">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold" style={{ background: `${group.color}15`, color: group.color }}>
                          {ii + 1}
                        </span>
                        {locale === 'hi' ? item.hi : item.en}
                      </li>
                    ))}
                  </ul>
                  <div className="px-5 py-3 text-center text-xs font-bold text-white" style={{ background: group.color }}>
                    {locale === 'hi' ? `कुल: ${group.list.length} अखाड़े` : `Total: ${group.list.length} Akhadas`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 5 — PLANNING ESSENTIALS (dark)
        ═══════════════════════════════════════════════════════════ */}
        <section id="planning" className="py-20 sm:py-28 border-b border-gold/25" style={{ background: 'linear-gradient(160deg, #200505 0%, #2f0707 50%, #1a0404 100%)' }}>
          <div className="container-page max-w-5xl mx-auto">

            <div className="text-center mb-14">
              <p className="text-gold/60 font-serif text-sm tracking-[0.35em] uppercase mb-3">
                {locale === 'hi' ? '— यात्रा की तीन आवश्यकताएँ —' : '— Three Essentials —'}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold" style={{ color: '#E0C374' }}>
                {locale === 'hi' ? 'अभी से योजना बनाएँ' : 'Plan Early, Travel Easy'}
              </h2>
              <div className="w-16 h-px mx-auto mt-5" style={{ background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.5), transparent)' }} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
              {ESSENTIALS.map((card, i) => (
                <div
                  key={i}
                  className="flex flex-col p-7 rounded-2xl transition-all duration-300"
                  style={{
                    background: 'rgba(48, 7, 7, 0.7)',
                    border: '1.5px solid rgba(201,168,76,0.18)',
                    backdropFilter: 'blur(4px)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(201,168,76,0.50)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(201,168,76,0.18)'; }}
                >
                  <div className="text-4xl mb-5 select-none">{card.icon}</div>
                  <h3 className="font-serif text-xl font-bold mb-3" style={{ color: '#E0C374' }}>
                    {locale === 'hi' ? card.titleHi : card.titleEn}
                  </h3>
                  <p className="text-sm leading-relaxed flex-1" style={{ color: 'rgba(251,245,236,0.65)' }}>
                    {locale === 'hi' ? card.descHi : card.descEn}
                  </p>
                  {card.isExternal ? (
                    <EnquireButton
                      purpose="tour"
                      className="mt-6 inline-flex items-center gap-2 font-bold text-sm transition-colors hover:brightness-125"
                      style={{ color: '#C9A84C' }}
                    >
                      {locale === 'hi' ? card.ctaHi : card.ctaEn}
                      <ArrowRight className="w-4 h-4" />
                    </EnquireButton>
                  ) : (
                    <Link
                      to={card.href}
                      className="mt-6 inline-flex items-center gap-2 font-bold text-sm transition-colors"
                      style={{ color: '#C9A84C' }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = '#E0C374'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLAnchorElement).style.color = '#C9A84C'; }}
                    >
                      {locale === 'hi' ? card.ctaHi : card.ctaEn}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              ))}
            </div>

            {/* Urgency note */}
            <div className="mt-12 text-center">
              <p className="font-serif text-base italic" style={{ color: 'rgba(201,168,76,0.65)' }}>
                {locale === 'hi'
                  ? '⚠ सिंहस्थ 2028 के समय होटल और ट्रेन-कैब की बुकिंग बहुत जल्दी फुल हो जाती है — अभी से प्लानिंग शुरू कर दें।'
                  : '⚠ Accommodation and transport for Simhastha 2028 will fill months in advance — start planning now.'}
              </p>
              <EnquireButton purpose="tour"
                className="mt-6 inline-flex items-center gap-3 font-bold px-8 py-4 rounded-full text-base transition-all duration-300 hover:scale-105"
                style={{
                  background: 'linear-gradient(135deg, #E0C374 0%, #C9A84C 100%)',
                  color: '#1a0404',
                  boxShadow: '0 0 30px rgba(201,168,76,0.30)',
                }}
              >
                <MessageCircle className="w-5 h-5" />
                {locale === 'hi' ? 'अभी पूछताछ भेजें' : 'Send an Enquiry Now'}
              </EnquireButton>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 5.5 — FAQ (Ujjain Simhastha 2028)
        ═══════════════════════════════════════════════════════════ */}
        <section id="faq" className="py-16 sm:py-20 px-4" style={{ background: 'linear-gradient(180deg, #1a0404 0%, #300707 100%)' }}>
          <div className="max-w-3xl mx-auto">
            <h2 className="font-serif text-4xl sm:text-5xl font-bold text-center mb-10" style={{ color: '#E0C374' }}>
              {locale === 'hi' ? 'उज्जैन सिंहस्थ 2028 — अक्सर पूछे जाने वाले प्रश्न' : 'Ujjain Simhastha 2028 — Frequently Asked Questions'}
            </h2>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <details
                  key={i}
                  className="group rounded-2xl p-6"
                  style={{ background: 'rgba(48, 7, 7, 0.7)', border: '1.5px solid rgba(201,168,76,0.18)' }}
                >
                  <summary className="cursor-pointer list-none font-serif text-lg font-bold flex items-center justify-between gap-4" style={{ color: '#E0C374' }}>
                    {faq.q[locale]}
                    <span className="text-gold/60 transition-transform group-open:rotate-45 text-2xl leading-none select-none">+</span>
                  </summary>
                  <p className="mt-4 text-base leading-relaxed" style={{ color: 'rgba(251,245,236,0.72)' }}>
                    {faq.a[locale]}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════
            SECTION 5.6 — IN-DEPTH GUIDES (topical cluster)
            A single landing page cannot outrank purpose-built Simhastha sites for
            "simhastha 2028". These supporting articles are the topical cluster; the
            links here are what let the landing page distribute and receive their
            authority. Articles already link back to this page and to each other.
        ═══════════════════════════════════════════════════════════ */}
        {simhasthaGuides.length > 0 && (
          <section id="guides" className="bg-cream py-16 sm:py-20 border-b border-cream-dark">
            <div className="container-page max-w-5xl mx-auto">
              <h2 className={`text-center text-maroon ${locale === 'hi' ? 'font-sanskrit font-normal text-3xl sm:text-4xl' : 'font-serif font-bold text-3xl sm:text-4xl'}`}>
                {locale === 'hi' ? 'सिंहस्थ 2028 — विस्तृत मार्गदर्शिकाएँ' : 'Simhastha 2028 — In-depth Guides'}
              </h2>
              <p className="mt-3 text-center text-sm text-ink-soft sm:text-base">
                {locale === 'hi'
                  ? 'शाही स्नान घाट, अखाड़ा परम्परा, नागा साधु, कल्पवास और सिंहस्थ का इतिहास — विस्तार से।'
                  : 'Snan ghats, akhada traditions, naga sadhus, kalpvas and the history of Simhastha — in detail.'}
              </p>

              {/* Entry point to the PHP-SSR news section. A cluster nothing links to is
                  inert — that is exactly how the restored articles sat unread after the
                  07-06 consolidation. Hindi only: the section has no English tree yet. */}
              {locale === 'hi' && (
                <p className="mt-4 text-center text-sm sm:text-base">
                  <a href="/hi/simhastha-2028-news/"
                     className="font-semibold text-maroon underline decoration-gold/60 underline-offset-4 hover:text-saffron-700 transition-colors">
                    सिंहस्थ 2028 समाचार — ताज़ा तैयारी, स्नान और यात्रा अपडेट →
                  </a>
                </p>
              )}

              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {simhasthaGuides.map((a) => (
                  <Link
                    key={a.slug}
                    to={`${prefix}${articlePath(a)}`}
                    className="group flex flex-col rounded-xl border border-gold/40 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-saffron/60 hover:shadow-md"
                  >
                    <h3 className={`font-bold text-maroon leading-snug ${locale === 'hi' ? 'font-sanskrit text-lg' : 'font-serif text-base'}`}>
                      {a.title[locale]}
                    </h3>
                    <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink-soft line-clamp-3">
                      {a.shortIntro[locale]}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-maroon group-hover:text-saffron-700">
                      {locale === 'hi' ? 'पढ़ें' : 'Read guide'}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════
            SECTION 6 — GLOBAL LEAD CTA
        ═══════════════════════════════════════════════════════════ */}
        <AppPromo placement="simhastha-landing" className="py-10" />

        <GlobalLeadSection sourcePage="simhastha-landing" defaultService="simhastha" />

        {/* ═══════════════════════════════════════════════════════════
            SECTION 7 — PAGE-LEVEL DISCLAIMER (Aman, 2026-08-21)
            The dates on this page come from published media reporting, NOT from
            any official notification. Saying so in one visible place — rather than
            only in the small source-note under the table — is what keeps the page
            honest if the administration revises a date. Never cite or reproduce
            the confidential government presentation here.
        ═══════════════════════════════════════════════════════════ */}
        <section
          aria-label={locale === 'hi' ? 'अस्वीकरण' : 'Disclaimer'}
          className="bg-cream-light border-t border-gold/25 py-8 sm:py-10"
        >
          <div className="container-page max-w-3xl mx-auto">
            <div className="rounded-xl border border-gold/40 bg-white/70 px-5 py-4">
              <h2 className={`text-maroon font-bold ${locale === 'hi' ? 'font-sanskrit text-base' : 'font-serif text-base'}`}>
                {locale === 'hi' ? 'अस्वीकरण' : 'Disclaimer'}
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                {locale === 'hi'
                  ? 'इस पृष्ठ पर दी गई सिंहस्थ 2028 की तिथियाँ प्रकाशित मीडिया रिपोर्ट्स पर आधारित हैं, किसी आधिकारिक अधिसूचना पर नहीं। मेला अवधि, शाही स्नान एवं पर्व स्नान की तिथियों में प्रशासन द्वारा संशोधन संभव है। यात्रा, होटल अथवा यात्रा-व्यवस्था की बुकिंग से पूर्व कृपया आधिकारिक घोषणा से पुष्टि अवश्य कर लें। UjjainTemple.com एक स्वतंत्र सूचना एवं यात्रा-सहायता मंच है — इसका मध्य प्रदेश शासन, जिला प्रशासन, मेला प्राधिकरण अथवा किसी मंदिर प्रबंध समिति से कोई आधिकारिक सम्बन्ध नहीं है।'
                  : 'The Simhastha 2028 dates on this page are based on published media reports, not on any official notification. The mela window, Shahi Snan and parv snan dates may be revised by the administration. Please reconfirm against the official announcement before booking travel, hotels or any travel arrangement. UjjainTemple.com is an independent information and travel-assistance platform, and has no official affiliation with the Government of Madhya Pradesh, the district administration, the mela authority or any temple management committee.'}
              </p>
            </div>
          </div>
        </section>

      </Layout>
    </>
  );
}


import { Phone, MessageCircle, Share2, Map } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { startingPerPerson } from '../../data/package-prices';
import { useI18n } from '../../i18n';
import { SITE } from '../../lib/site';
import { openWhatsAppGate } from './WhatsAppGate';
import { useNoPhone, useNoCall } from '../../lib/noPhone';

/**
 * Mobile-only premium sticky bottom bar — primary conversion surface.
 * Call · WhatsApp · Share — never lose intent.
 * Gold-std visual: gold-trim top edge, deep maroon-900 fill, balanced typography.
 */
export function StickyCallBar() {
  const { locale } = useI18n();
  const noPhone = useNoPhone();
  // 2026-11-13: calls off site-wide (lib/noPhone.ts CALLS_OFF) — the bar keeps WhatsApp (gated lead) + Share.
  const noCall = useNoCall();
  const { pathname } = useLocation();
  // Package-first (Aman 2026-11-21: "package ki hi max enq aaye"): with calls off, the gold slot
  // is the tour packages — on a priced package page it jumps to that page's price block.
  const pkgSlug = pathname.match(/tour-and-travel-ujjain\/([^/]+)\/?$/)?.[1] ?? '';
  const onPricedPackage = Boolean(pkgSlug && startingPerPerson(pkgSlug));
  // Informational pages: no call, no WhatsApp (lib/noPhone.ts) — a bar with only "share" is noise.
  if (noPhone) return null;

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Ujjain Temple — उज्जैन मंदिर, सिंहस्थ 2028, होटल, टैक्सी, दर्शन पैकेज',
          text: locale === 'hi' ? 'उज्जैन के मन्दिर एवं सिंहस्थ 2028 की प्रामाणिक गाइड' : 'Authoritative guide to Ujjain temples & Simhastha 2028',
          url: typeof window !== 'undefined' ? window.location.href : SITE.url,
        });
      } catch {
        /* user cancelled */
      }
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(typeof window !== 'undefined' ? window.location.href : SITE.url);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold bg-maroon-900 px-3 py-2 shadow-[0_-8px_24px_rgba(0,0,0,0.18)] lg:hidden">
      {/* gold top hairline */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/80 to-transparent" />
      <div className="flex items-center gap-2">
        {!noCall && (
          <a
            href={SITE.phoneTel}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-gold py-2.5 text-sm font-bold text-maroon-900 shadow-md transition-transform active:scale-95"
            aria-label={locale === 'hi' ? 'कॉल करें' : 'Call now'}
          >
            <Phone className="h-4 w-4" />
            <span>{locale === 'hi' ? 'कॉल करें' : 'Call'}</span>
          </a>
        )}
        {noCall && (onPricedPackage ? (
          <a
            href="#package-price"
            onClick={() => window.gtag?.('event', 'sticky_package_click', { to: 'price', page: pathname })}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-gold py-2.5 text-sm font-bold text-maroon-900 shadow-md transition-transform active:scale-95"
          >
            <Map className="h-4 w-4" />
            <span>{locale === 'hi' ? 'दाम देखें' : 'See price'}</span>
          </a>
        ) : (
          <Link
            to={`${locale === 'hi' ? '/hi' : ''}/tour-and-travel-ujjain/`}
            onClick={() => window.gtag?.('event', 'sticky_package_click', { to: 'hub', page: pathname })}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-gold py-2.5 text-sm font-bold text-maroon-900 shadow-md transition-transform active:scale-95"
          >
            <Map className="h-4 w-4" />
            <span>{locale === 'hi' ? 'टूर पैकेज' : 'Tour packages'}</span>
          </Link>
        ))}
        <button
          type="button"
          onClick={() => openWhatsAppGate({ sourcePage: typeof window !== 'undefined' ? window.location.pathname : '' })}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-cream py-2.5 text-sm font-bold text-maroon-900 shadow-md transition-transform active:scale-95"
          aria-label="WhatsApp"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </button>
        <button
          onClick={handleShare}
          className="flex items-center justify-center gap-1.5 rounded-md border border-cream/40 bg-maroon-800 px-4 py-2.5 text-sm font-bold text-cream transition-transform active:scale-95"
          aria-label={locale === 'hi' ? 'साझा करें' : 'Share'}
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

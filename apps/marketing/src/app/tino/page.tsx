import { TinoPromoLanding } from '@/components/tino-promo/tino-promo-landing';
import { tinoPromo } from '@/content/tino-promo';
import { buildPageMetadata } from '@/lib/seo-metadata';

export const metadata = buildPageMetadata({
  title: tinoPromo.copy.metaTitle,
  description: tinoPromo.copy.metaDescription,
  path: '/i/tino',
});

export default function TinoPromoPage() {
  // TODO(backend): pass claimCodeSlot / referralLinkSlot once promo codes and
  // referral tracking exist. They are deliberately not built here (UI only).
  return <TinoPromoLanding promo={tinoPromo} />;
}

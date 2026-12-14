import { Button } from '@shopvirge-ce/ui/components/button';
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations, setRequestLocale } from 'next-intl/server';

import { JsonLd } from '@/components/json-ld';
import { ProductCard, ProductGrid } from '@/components/product/product-card';
import { routes } from '@/lib/routes';
import { absoluteUrl, alternates, pageMetadata } from '@/lib/seo';
import { getCatalog, getCategories, getLocaleContext, imageUrl } from '@/lib/shop';

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  const { settings, slot } = await getLocaleContext(locale);
  const about = settings.staticTexts[slot]?.about ?? settings.staticTexts.main?.about ?? '';
  const banner = settings.banners[slot] ?? settings.banners.main;
  return pageMetadata({
    settings,
    locale,
    title: settings.name,
    description: about.replace(/[#*_>\[\]()`]/g, ''),
    path: routes.home(locale),
    alternates: alternates(settings.languages, locale, (l) => routes.home(l)),
    images: banner
      ? [imageUrl(banner, { width: 1200, height: 630 })]
      : settings.logo
        ? [imageUrl(settings.logo)]
        : [],
  });
}

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { settings, slot } = await getLocaleContext(locale);
  const [t, catalog, categories] = await Promise.all([
    getTranslations('home'),
    getCatalog(slot),
    getCategories(slot),
  ]);
  const featured = catalog.filter((p) => p.featured).slice(0, 8);
  const fresh = catalog.filter((p) => p.isNew).slice(0, 8);
  const banner = settings.banners[slot] ?? settings.banners.main;
  const { toggles } = settings;

  return (
    <div className="space-y-14">
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: settings.contact.company || settings.name,
            url: absoluteUrl(routes.home(locale)),
            ...(settings.logo ? { logo: imageUrl(settings.logo) } : {}),
            ...(settings.contact.email ? { email: settings.contact.email } : {}),
            sameAs: Object.values(settings.contact.socials),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: settings.name,
            url: absoluteUrl(routes.home(locale)),
            inLanguage: locale,
            potentialAction: {
              '@type': 'SearchAction',
              target: `${absoluteUrl(routes.products(locale))}?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
        ]}
      />

      <section className="bg-muted relative overflow-hidden rounded-xl">
        {banner ? (
          // eslint-disable-next-line @next/next/no-img-element -- banner host is deployment specific
          <img
            src={imageUrl(banner, { width: 1600, height: 600 })}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
          />
        ) : null}
        <div
          className={
            banner
              ? 'relative bg-gradient-to-r from-black/60 to-transparent px-8 py-20 text-white'
              : 'px-8 py-20'
          }
        >
          <h1 className="max-w-xl text-4xl font-bold tracking-tight sm:text-5xl">
            {settings.name}
          </h1>
          <Button asChild size="lg" className="mt-6">
            <Link href={routes.products(locale)}>
              {t('viewAll')} <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
            </Link>
          </Button>
        </div>
      </section>

      {toggles.showCategories && categories.length ? (
        <section aria-labelledby="categories" className="space-y-4">
          <h2 id="categories" className="text-2xl font-semibold">
            {t('categories')}
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={routes.category(locale, c)}
                  className="group bg-card hover:border-primary flex flex-col items-center gap-3 rounded-lg border p-4 text-center transition-colors"
                >
                  <div
                    className="bg-muted size-20 overflow-hidden rounded-full"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- deployment specific host
                      <img
                        src={imageUrl(c.image, { width: 160, height: 160 })}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : null}
                  </div>
                  <span className="text-sm font-medium">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {toggles.showFeaturedProducts && featured.length ? (
        <section aria-labelledby="featured" className="space-y-4">
          <h2 id="featured" className="text-2xl font-semibold">
            {t('featured')}
          </h2>
          <ProductGrid>
            {featured.map((p, i) => (
              <ProductCard key={p.id} product={p} locale={locale} priority={i < 4} />
            ))}
          </ProductGrid>
        </section>
      ) : null}

      {toggles.showNewProducts && fresh.length ? (
        <section aria-labelledby="new" className="space-y-4">
          <h2 id="new" className="text-2xl font-semibold">
            {t('new')}
          </h2>
          <ProductGrid>
            {fresh.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </ProductGrid>
        </section>
      ) : null}
    </div>
  );
}

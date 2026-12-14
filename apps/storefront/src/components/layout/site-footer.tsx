import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { routes, type InfoPage } from '@/lib/routes';
import type { LocaleContext } from '@/lib/shop';

const SOCIAL_LABELS = {
  twitter: 'X / Twitter',
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
} as const;

export async function SiteFooter({ ctx }: { ctx: LocaleContext }) {
  const { settings, locale } = ctx;
  const [t, ti] = await Promise.all([getTranslations('footer'), getTranslations('info')]);
  const pages: { page: InfoPage; label: string }[] = [
    { page: 'about', label: ti('about') },
    { page: 'terms', label: ti('terms') },
    { page: 'privacy', label: ti('privacy') },
    { page: 'returns', label: ti('returns') },
  ];
  const socials = Object.entries(settings.contact.socials) as [
    keyof typeof SOCIAL_LABELS,
    string,
  ][];
  const { contact } = settings;
  return (
    <footer className="bg-muted/40 mt-16 border-t">
      <div className="container mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div className="space-y-2 text-sm">
          <p className="font-semibold">{settings.name}</p>
          <address className="text-muted-foreground not-italic">
            {contact.company ? <div>{contact.company}</div> : null}
            {contact.address ? <div>{contact.address}</div> : null}
            {contact.zipCode || contact.city ? (
              <div>{[contact.zipCode, contact.city].filter(Boolean).join(' ')}</div>
            ) : null}
            {contact.email ? (
              <div>
                <a className="hover:underline" href={`mailto:${contact.email}`}>
                  {contact.email}
                </a>
              </div>
            ) : null}
            {contact.phone ? <div>{contact.phone}</div> : null}
          </address>
        </div>
        <nav aria-label={t('info')} className="space-y-2 text-sm">
          <p className="font-semibold">{t('info')}</p>
          <ul className="text-muted-foreground space-y-1">
            {pages.map((p) => (
              <li key={p.page}>
                <Link className="hover:text-foreground" href={routes.info(locale, p.page)}>
                  {p.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {socials.length ? (
          <div className="space-y-2 text-sm">
            <p className="font-semibold">{t('followUs')}</p>
            <ul className="text-muted-foreground space-y-1">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a
                    className="hover:text-foreground"
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer me"
                  >
                    {SOCIAL_LABELS[key]}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <div className="text-muted-foreground border-t py-4 text-center text-xs">
        © {new Date().getFullYear()} {settings.name} · {t('poweredBy')}
      </div>
    </footer>
  );
}

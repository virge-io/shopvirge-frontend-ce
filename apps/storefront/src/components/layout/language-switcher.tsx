'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@shopvirge-ce/ui/components/dropdown-menu';
import { Globe } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Switches language while staying on the equivalent page (SF-31). Product handles and category
 * slugs can differ per language: those pages look up a foreign handle or slug in the other
 * languages and redirect to the localized URL by id (`findProduct`, `resolveCategory`).
 */
export function LanguageSwitcher({
  current,
  languages,
  label,
}: {
  current: string;
  languages: { locale: string; label: string }[];
  label: string;
}) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  if (languages.length < 2) return null;
  const pathFor = (locale: string) => {
    const rest = pathname.split('/').slice(2).join('/');
    return `/${locale}${rest ? `/${rest}` : ''}${search ? `?${search}` : ''}`;
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={label} className="gap-1 uppercase">
          <Globe className="size-4" aria-hidden />
          {current}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {languages.map((l) => (
          <DropdownMenuItem key={l.locale} asChild disabled={l.locale === current}>
            <Link href={pathFor(l.locale)} hrefLang={l.locale} lang={l.locale}>
              {l.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

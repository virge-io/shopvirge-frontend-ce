'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@shopvirge-ce/ui/components/dropdown-menu';
import { Link2, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

const NETWORKS = [
  {
    name: 'WhatsApp',
    href: (u: string, t: string) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`,
  },
  {
    name: 'Facebook',
    href: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`,
  },
  {
    name: 'X',
    href: (u: string, t: string) =>
      `https://x.com/intent/post?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`,
  },
  {
    name: 'LinkedIn',
    href: (u: string) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}`,
  },
  {
    name: 'Pinterest',
    href: (u: string, t: string) =>
      `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(u)}&description=${encodeURIComponent(t)}`,
  },
];

/** Share via the native share sheet when available, otherwise copy-link and social links (SF-28). */
export function ShareButtons({ url, title }: { url: string; title: string }) {
  const t = useTranslations('product');
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    toast.success(t('linkCopied'));
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ url, title });
    } catch {
      /* dismissed */
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            if (
              typeof navigator !== 'undefined' &&
              'share' in navigator &&
              window.matchMedia('(pointer: coarse)').matches
            ) {
              e.preventDefault();
              void nativeShare();
            }
          }}
        >
          <Share2 className="size-4" aria-hidden /> {t('share')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={() => void copy()}>
          <Link2 className="size-4" aria-hidden /> {t('copyLink')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {NETWORKS.map((n) => (
          <DropdownMenuItem key={n.name} asChild>
            <a href={n.href(url, title)} target="_blank" rel="noopener noreferrer">
              {t('shareOn', { network: n.name })}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

'use client';

import { cn } from '@shopvirge-ce/ui/lib/utils';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';

export function Gallery({
  images,
  alt,
}: {
  images: { src: string; thumb: string }[];
  alt: string;
}) {
  const [active, setActive] = useState(0);
  const current = images[active];
  return (
    <div className="space-y-3">
      <div className="bg-muted aspect-square overflow-hidden rounded-lg border">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element -- deployment specific host
          <img
            src={current.src}
            alt={alt}
            fetchPriority="high"
            className="size-full object-contain"
          />
        ) : (
          <div className="text-muted-foreground flex size-full items-center justify-center">
            <ImageOff className="size-12" aria-hidden />
          </div>
        )}
      </div>
      {images.length > 1 ? (
        <ul className="grid grid-cols-6 gap-2">
          {images.map((img, i) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`${alt} ${i + 1}`}
                aria-pressed={i === active}
                className={cn(
                  'bg-muted aspect-square w-full overflow-hidden rounded-md border-2',
                  i === active ? 'border-primary' : 'border-transparent',
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- deployment specific host */}
                <img src={img.thumb} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import { cn } from '@shopvirge-ce/ui/lib/utils';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { useAdmin } from '@/lib/admin-context';

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Image upload (BF-31): uploads straight to S3-compatible storage with a presigned POST and
 * stores the returned key. Shows a preview through the configured image URL resolver.
 */
export function ImageUpload({
  value,
  onChange,
  label,
  name,
  className,
  aspect = 'square',
  toolbar,
}: {
  value: string | null | undefined;
  onChange: (key: string | null) => void;
  label: string;
  /** Used to name the uploaded file, e.g. the product name. */
  name?: string;
  className?: string;
  aspect?: 'square' | 'wide';
  /** Extra controls under the image, e.g. to reorder product images. */
  toolbar?: ReactNode;
}) {
  const t = useTranslations('form');
  const { api, imageUrl } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  async function upload(file: File) {
    if (file.size > MAX_BYTES) {
      toast.error(t('imageTooLarge'));
      return;
    }
    setBusy(true);
    setProgress(0);
    try {
      const { key } = await api.images.upload(file, name, setProgress);
      onChange(key);
    } catch (err) {
      toast.error(t('uploadFailed'), {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <span className="text-sm font-medium" id={id}>
        {label}
      </span>
      <div
        className={cn(
          'group bg-muted/30 relative flex items-center justify-center overflow-hidden rounded-lg border border-dashed',
          aspect === 'square' ? 'aspect-square' : 'aspect-[3/1]',
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files[0];
          if (file) void upload(file);
        }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- images come from the shop's own image host
          <img src={imageUrl(value, { width: 400 })} alt="" className="size-full object-cover" />
        ) : null}
        {busy ? (
          <div className="bg-background/70 absolute inset-0 flex flex-col items-center justify-center gap-2 p-4">
            <Loader2 className="text-muted-foreground size-6 animate-spin" aria-hidden />
            <div
              role="progressbar"
              aria-label={t('uploadProgress', { percent: Math.round(progress * 100) })}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
              className="bg-muted h-1.5 w-full max-w-40 overflow-hidden rounded-full"
            >
              <div
                className="bg-primary h-full transition-[width]"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <span className="text-muted-foreground text-xs tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>
        ) : (
          <div
            className={cn(
              'bg-background/70 absolute inset-0 flex items-center justify-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100',
              !value && 'bg-transparent opacity-100',
            )}
          >
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => input.current?.click()}
              aria-describedby={id}
            >
              <ImagePlus /> {value ? t('replaceImage') : t('uploadImage')}
            </Button>
            {value ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-8"
                onClick={() => onChange(null)}
                aria-label={t('removeImage')}
              >
                <Trash2 />
              </Button>
            ) : null}
          </div>
        )}
      </div>
      {toolbar}
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
    </div>
  );
}

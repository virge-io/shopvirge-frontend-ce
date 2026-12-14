'use client';

import type { ApiKey, MintedApiKey } from '@shopvirge-ce/core';
import { Alert, AlertDescription, AlertTitle } from '@shopvirge-ce/ui/components/alert';
import { Badge } from '@shopvirge-ce/ui/components/badge';
import { Button } from '@shopvirge-ce/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@shopvirge-ce/ui/components/dialog';
import { Input } from '@shopvirge-ce/ui/components/input';
import { Label } from '@shopvirge-ce/ui/components/label';
import { Check, Copy, Plus, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { DataTable, type AdminColumn } from '@/components/common/data-table';
import { PageBody, PageHeader } from '@/components/common/page';
import { EmptyState, ErrorState, LoadingRows } from '@/components/common/query-state';
import { qk, useAdminMutation, useApiKeys } from '@/hooks/queries';
import { useFormat } from '@/hooks/use-format';
import { useAdmin } from '@/lib/admin-context';

/** API keys (BF-29): for integrations (ERP, PIM sync, MCP). The secret is shown once. */
export function ApiKeyList() {
  const t = useTranslations('apiKeys');
  const fmt = useFormat();
  const { api } = useAdmin();
  const keys = useApiKeys();
  const [creating, setCreating] = useState(false);
  const [minted, setMinted] = useState<MintedApiKey | null>(null);
  const revoke = useAdminMutation({
    mutationFn: (id: string) => api.apiKeys.revoke(id),
    invalidate: [qk.apiKeys],
    success: t('revoked'),
  });

  const columns = useMemo<AdminColumn<ApiKey>[]>(
    () => [
      {
        id: 'name',
        accessorFn: (k) => k.name,
        header: t('name'),
        enableHiding: false,
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        id: 'prefix',
        accessorFn: (k) => k.prefix,
        header: t('prefix'),
        meta: { label: t('prefix') },
        cell: ({ row }) => <code className="text-xs">{row.original.prefix}…</code>,
      },
      {
        id: 'created',
        accessorFn: (k) => k.createdAt,
        header: t('created'),
        meta: { label: t('created') },
        cell: ({ row }) => fmt.date(row.original.createdAt),
      },
      {
        id: 'lastUsed',
        accessorFn: (k) => k.lastUsedAt ?? '',
        header: t('lastUsed'),
        meta: { label: t('lastUsed') },
        cell: ({ row }) =>
          row.original.lastUsedAt ? fmt.relative(row.original.lastUsedAt) : t('never'),
      },
      {
        id: 'status',
        accessorFn: (k) => (k.revokedAt ? 1 : 0),
        header: t('status'),
        meta: { label: t('status') },
        cell: ({ row }) =>
          row.original.revokedAt ? (
            <Badge variant="secondary">{t('revokedBadge')}</Badge>
          ) : (
            <Badge variant="outline">{t('active')}</Badge>
          ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        enableHiding: false,
        meta: { className: 'text-end' },
        cell: ({ row }) =>
          row.original.revokedAt ? null : (
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  {t('revoke')}
                </Button>
              }
              title={t('revokeTitle', { name: row.original.name })}
              description={t('revokeDescription')}
              confirmLabel={t('revoke')}
              onConfirm={() => revoke.mutate(row.original.id)}
            />
          ),
      },
    ],
    [t, fmt, revoke],
  );

  return (
    <>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus /> {t('new')}
          </Button>
        }
      />
      <PageBody>
        {keys.error ? <ErrorState error={keys.error} onRetry={() => keys.refetch()} /> : null}
        {keys.isPending ? (
          <LoadingRows />
        ) : keys.data?.length === 0 ? (
          <EmptyState title={t('emptyTitle')} description={t('emptyDescription')} />
        ) : (
          <DataTable
            data={keys.data ?? []}
            columns={columns}
            getRowId={(k) => k.id}
            initialSorting={[{ id: 'created', desc: true }]}
          />
        )}
      </PageBody>
      {creating ? (
        <MintDialog
          onClose={() => setCreating(false)}
          onMinted={(key) => {
            setCreating(false);
            setMinted(key);
          }}
        />
      ) : null}
      {minted ? <SecretDialog apiKey={minted} onClose={() => setMinted(null)} /> : null}
    </>
  );
}

function MintDialog({
  onClose,
  onMinted,
}: {
  onClose: () => void;
  onMinted: (key: MintedApiKey) => void;
}) {
  const t = useTranslations('apiKeys');
  const tc = useTranslations('common');
  const { api } = useAdmin();
  const [name, setName] = useState('');
  const mint = useAdminMutation({
    mutationFn: (n: string) => api.apiKeys.mint(n),
    invalidate: [qk.apiKeys],
    success: false,
    onSuccess: onMinted,
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) mint.mutate(name.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>{t('new')}</DialogTitle>
            <DialogDescription>{t('newDescription')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="key-name">{t('name')}</Label>
            <Input
              id="key-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              maxLength={100}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {tc('cancel')}
            </Button>
            <Button type="submit" disabled={!name.trim() || mint.isPending}>
              {t('create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SecretDialog({ apiKey, onClose }: { apiKey: MintedApiKey; onClose: () => void }) {
  const t = useTranslations('apiKeys');
  const [copied, setCopied] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t('createdTitle', { name: apiKey.name })}</DialogTitle>
          <DialogDescription>{t('createdDescription')}</DialogDescription>
        </DialogHeader>
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertTitle>{t('onceTitle')}</AlertTitle>
          <AlertDescription>{t('onceDescription')}</AlertDescription>
        </Alert>
        <div className="flex gap-2">
          <Input
            readOnly
            value={apiKey.secret}
            className="font-mono text-xs"
            aria-label={t('secret')}
            onFocus={(e) => e.currentTarget.select()}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t('copy')}
            onClick={async () => {
              await navigator.clipboard.writeText(apiKey.secret);
              setCopied(true);
            }}
          >
            {copied ? <Check /> : <Copy />}
          </Button>
        </div>
        <DialogFooter>
          <Button onClick={onClose}>{t('done')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

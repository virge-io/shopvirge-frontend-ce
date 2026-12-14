export interface FieldChange {
  path: string;
  before: unknown;
  after: unknown;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const IGNORED = new Set(['modified_at', 'created_at', 'id', 'shop_id']);

/** Flat list of changed fields between two revision snapshots (nested objects use dot paths). */
export function diffSnapshots(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
  prefix = '',
): FieldChange[] {
  const a = before ?? {};
  const b = after ?? {};
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  const changes: FieldChange[] = [];
  for (const key of keys) {
    if (!prefix && IGNORED.has(key)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const va = a[key];
    const vb = b[key];
    if (isPlainObject(va) && isPlainObject(vb)) {
      changes.push(...diffSnapshots(va, vb, path));
    } else if (JSON.stringify(va ?? null) !== JSON.stringify(vb ?? null)) {
      changes.push({ path, before: va ?? null, after: vb ?? null });
    }
  }
  return changes;
}

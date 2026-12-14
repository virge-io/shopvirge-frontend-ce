/**
 * Image URL resolution. The backend stores image *keys* (e.g. `<shop_id>/shoe-1.jpg`);
 * how they are served depends on the deployment.
 */
export interface ImageTransform {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'inside';
}

export type ImageUrlResolver = (key: string, transform?: ImageTransform) => string;

export type ImageConfig =
  /** Objects are publicly readable at `${baseUrl}/${key}` (SeaweedFS or another S3-compatible store, S3 website, any CDN). */
  | { mode: 'direct'; baseUrl: string }
  /** AWS Serverless Image Handler behind CloudFront (hosted ShopVirge). */
  | { mode: 'serverless-image-handler'; baseUrl: string; bucket: string };

const trimSlash = (s: string) => s.replace(/\/+$/, '');
const isAbsolute = (s: string) =>
  /^(https?:)?\/\//.test(s) || s.startsWith('data:') || s.startsWith('/');

const toBase64 = (s: string) =>
  typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'utf8').toString('base64');

export function createImageUrlResolver(config: ImageConfig): ImageUrlResolver {
  const base = trimSlash(config.baseUrl);
  if (config.mode === 'serverless-image-handler') {
    return (key, transform) => {
      if (isAbsolute(key)) return key;
      const edits = transform
        ? {
            resize: {
              width: transform.width,
              height: transform.height,
              fit: transform.fit ?? 'cover',
            },
          }
        : undefined;
      return `${base}/${toBase64(JSON.stringify({ bucket: config.bucket, key, edits }))}`;
    };
  }
  return (key) => (isAbsolute(key) ? key : `${base}/${key.replace(/^\/+/, '')}`);
}

/** Normalizes the loosely typed image fields of the API (`string | object | null`). */
export function imageKey(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (value && typeof value === 'object' && 'key' in value && typeof value.key === 'string')
    return value.key;
  return null;
}

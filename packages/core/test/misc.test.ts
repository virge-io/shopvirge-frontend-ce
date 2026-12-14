import { describe, expect, it } from 'vitest';

import { computeChecklist } from '../src/checklist';
import { createImageUrlResolver } from '../src/images';
import { negotiateLocale, resolveLocale } from '../src/languages';
import { withoutVat, withVat } from '../src/money';
import { diffSnapshots } from '../src/revision-diff';
import { checkoutSchema } from '../src/schemas';
import { slugify } from '../src/slug';

describe('languages', () => {
  it('resolves names and codes', () => {
    expect(resolveLocale('English')).toBe('en');
    expect(resolveLocale('Nederlands')).toBe('nl');
    expect(resolveLocale('nl-NL')).toBe('nl');
    expect(resolveLocale('Klingon')).toBeNull();
  });
  it('negotiates Accept-Language', () => {
    expect(negotiateLocale('de-DE,nl;q=0.8,en;q=0.5', ['en', 'nl'], 'en')).toBe('nl');
    expect(negotiateLocale(undefined, ['en'], 'en')).toBe('en');
  });
});

describe('money & slug', () => {
  it('converts VAT', () => {
    expect(withVat(100, 21)).toBe(121);
    expect(withoutVat(121, 21)).toBe(100);
  });
  it('slugifies', () => {
    expect(slugify('Crème Brûlée & Co!')).toBe('creme-brulee-and-co');
  });
});

describe('images', () => {
  it('resolves direct and serverless image handler URLs', () => {
    expect(
      createImageUrlResolver({ mode: 'direct', baseUrl: 'http://s3/images/' })('s/a.jpg'),
    ).toBe('http://s3/images/s/a.jpg');
    const sih = createImageUrlResolver({
      mode: 'serverless-image-handler',
      baseUrl: 'https://cdn',
      bucket: 'b',
    });
    const url = sih('s/a.jpg', { width: 100 });
    expect(JSON.parse(Buffer.from(url.split('/').pop()!, 'base64').toString())).toMatchObject({
      bucket: 'b',
      key: 's/a.jpg',
      edits: { resize: { width: 100 } },
    });
    expect(sih('https://x/y.png')).toBe('https://x/y.png');
  });
});

describe('checklist', () => {
  it('derives status from data', () => {
    const long = 'x'.repeat(80);
    const items = computeChecklist({
      config: {
        languages: {
          main: { static_texts: { terms: long, privacy_policy: long, return_policy: long } },
        },
        google_analytics_id: null,
      } as never,
      stripePublicKey: 'pk_test_1',
      categoryCount: 1,
      productCount: 0,
    });
    expect(Object.fromEntries(items.map((i) => [i.id, i.done]))).toEqual({
      'legal-texts': true,
      catalogue: false,
      payments: true,
      analytics: false,
    });
  });
});

describe('diffSnapshots', () => {
  it('lists nested changes and ignores timestamps', () => {
    expect(
      diffSnapshots(
        { price: 1, modified_at: 'a', translation: { main_name: 'A' } },
        { price: 2, modified_at: 'b', translation: { main_name: 'B' } },
      ),
    ).toEqual([
      { path: 'price', before: 1, after: 2 },
      { path: 'translation.main_name', before: 'A', after: 'B' },
    ]);
  });
});

describe('checkoutSchema', () => {
  it('requires email and accepted terms', () => {
    const r = checkoutSchema.safeParse({ email: 'nope', acceptTerms: false });
    expect(r.success).toBe(false);
    expect(checkoutSchema.safeParse({ email: 'a@b.nl', acceptTerms: true }).success).toBe(true);
  });
});

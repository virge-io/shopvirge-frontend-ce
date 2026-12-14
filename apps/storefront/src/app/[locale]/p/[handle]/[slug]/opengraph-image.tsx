import { formatMoney } from '@shopvirge-ce/core';
import { ImageResponse } from 'next/og';

import { findProduct, getLocaleContext, imageDataUrl } from '@/lib/shop';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Product';

/** Generated social preview per product (SF-28): photo, name, price and shop name. */
export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { locale, handle } = await params;
  const { settings, slot } = await getLocaleContext(locale);
  const product = await findProduct(slot, handle);
  const price = product
    ? (product.price ?? product.recurringMonthly ?? product.recurringYearly)
    : null;
  const image = product?.images[0] ? await imageDataUrl(product.images[0]) : null;

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        background: '#ffffff',
        fontFamily: 'sans-serif',
      }}
    >
      {image ? (
        <img src={image} alt="" width={630} height={630} style={{ objectFit: 'cover' }} />
      ) : (
        <div style={{ width: 630, height: 630, background: '#f4f4f5' }} />
      )}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 56,
          flex: 1,
          gap: 24,
        }}
      >
        <div style={{ fontSize: 28, color: '#71717a' }}>{settings.name}</div>
        <div style={{ fontSize: 56, fontWeight: 700, color: '#09090b', lineHeight: 1.1 }}>
          {product?.name ?? settings.name}
        </div>
        {price !== null ? (
          <div style={{ fontSize: 44, color: '#09090b' }}>{formatMoney(price, locale)}</div>
        ) : null}
      </div>
    </div>,
    size,
  );
}

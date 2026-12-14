/**
 * Which backend paths the browser may reach through /api/backend. Only routes of this one shop
 * (plus the order routes the back-office uses) are forwarded; everything else is refused, so the
 * proxy cannot be used to reach other shops or admin-only collection routes.
 */
export function isAllowedBackendPath(path: string, shopId: string): boolean {
  const p = `/${path.replace(/^\/+/, '')}`;
  if (p.includes('..') || p.includes('//')) return false;
  const shop = shopId.toLowerCase();
  const lower = p.toLowerCase();
  return (
    lower === `/shops/${shop}` ||
    lower.startsWith(`/shops/${shop}/`) ||
    lower === `/shops/config/${shop}` ||
    /^\/orders\/[0-9a-f-]{36}$/.test(lower) ||
    lower.startsWith(`/orders/shop/${shop}/`)
  );
}

/** Cognito groups that may manage every shop; mirrors ADMIN_GROUPS in the backend. */
export const ADMIN_GROUPS = ['Admins', 'admins'] as const;

/**
 * Whether a user may manage this shop: members of the shop's own group (named after the shop id)
 * and admins. The backend enforces the same rule; this only decides what the UI shows.
 */
export function canManageShop(groups: readonly string[] | undefined, shopId: string): boolean {
  if (!groups?.length) return false;
  return groups.some((g) => g === shopId || (ADMIN_GROUPS as readonly string[]).includes(g));
}

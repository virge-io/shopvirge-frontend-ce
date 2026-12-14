# 0010. shadcn/ui with CSS-variable theming

- Status: Accepted
- Date: 2026-12-07

## Context

Customers must be able to give the storefront their own look (SF-30) without forking components, and both apps should share one component set. The editor used Elastic UI, which is hard to restyle.

## Decision

- UI components come from **shadcn/ui** (Radix primitives, Tailwind CSS v4) and live in `packages/ui`.
- All colours, radii and fonts are **semantic CSS variables** (oklch), with light and dark values.
- A theme is a set of variable overrides:
  - built-in presets, selected with `THEME`;
  - the customer's own `apps/storefront/src/theme/theme.css`, loaded last.

## Consequences

- Restyling is a CSS change; components only use tokens such as `bg-primary`.
- Components are copied into the repository, not imported from a package, so we own them and their upgrades.
- Guide: [theming.md](../guides/theming.md).

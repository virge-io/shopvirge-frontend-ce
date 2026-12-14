# Theming the storefront

You can give the shop your own look without touching components. Every component reads its colours, corner radius and fonts from **CSS variables**; a theme is a set of values for those variables ([ADR 0010](../adr/0010-shadcn-ui-and-css-variable-theming.md)).

There are three layers, and each later layer wins:

| Layer                               | File                                        | Who changes it                 |
| ----------------------------------- | ------------------------------------------- | ------------------------------ |
| Default tokens                      | `packages/ui/src/styles/globals.css`        | Project                        |
| Presets `ocean`, `forest`, `sunset` | `packages/ui/src/styles/themes/presets.css` | Project; pick one with `THEME` |
| Your overrides                      | `apps/storefront/src/theme/theme.css`       | You                            |

Shop content is **not** part of the theme. The name, logo, banner, texts and which sections the home page shows (featured products, new products, categories) come from the shop configuration in the back-office (_Settings_).

## 1. Pick a preset

Set `THEME` for the storefront: `default`, `ocean`, `forest` or `sunset`.

```sh
# .env (docker compose) or apps/storefront/.env.local (pnpm dev)
THEME=forest
```

The storefront sets `<html data-theme="forest">`, and the preset's variables apply. The setting is read at runtime, so no rebuild is needed. Cached pages still carry the old value, so recreate the container (`docker compose up -d storefront`) to start with an empty page cache.

## 2. Add your own overrides

Edit `apps/storefront/src/theme/theme.css`. It is loaded after the defaults and presets, so anything you set there wins. Override only what you need:

```css
:root {
  --radius: 1rem;
  --primary: oklch(0.55 0.2 290);
  --primary-foreground: oklch(0.98 0 0);
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-heading: 'Fraunces', Georgia, serif;
}

.dark {
  --primary: oklch(0.75 0.15 290);
  --primary-foreground: oklch(0.2 0.05 290);
}
```

To combine a preset with your changes, scope them to it: `[data-theme='ocean'] { … }`.

`theme.css` is part of the storefront build. With Docker, rebuild the storefront image after changing it.

## Tokens

Colours are written in [oklch](https://oklch.com) (lightness, chroma, hue), which makes it easy to keep contrast while changing the hue. Every colour has a `-foreground` partner for text on top of it; keep them readable together (WCAG AA: 4.5:1 for text).

| Token                                     | Used for                                                    |
| ----------------------------------------- | ----------------------------------------------------------- |
| `--background`, `--foreground`            | Page background and body text                               |
| `--primary`, `--primary-foreground`       | Main buttons, links, active states                          |
| `--secondary`, `--secondary-foreground`   | Secondary buttons                                           |
| `--muted`, `--muted-foreground`           | Subtle backgrounds, secondary text                          |
| `--accent`, `--accent-foreground`         | Hover and highlighted backgrounds                           |
| `--card`, `--popover` (+ `-foreground`)   | Cards, menus, dialogs                                       |
| `--border`, `--input`, `--ring`           | Borders, form fields, focus ring                            |
| `--destructive`, `--success`, `--warning` | Errors, confirmations, warnings                             |
| `--price`, `--price-sale`                 | Prices and discounted prices                                |
| `--badge-new`                             | The "New" badge on products                                 |
| `--radius`                                | Corner radius; smaller and larger radii are derived from it |
| `--font-sans`, `--font-heading`           | Body text and headings                                      |
| `--chart-*`, `--sidebar-*`                | Used by the back-office                                     |

## Light and dark mode

The storefront follows the visitor's system setting, and the visitor can switch with the toggle in the header (SF-01). Define both: `:root` for light and `.dark` for dark. A preset without `.dark` values keeps the default dark colours.

## Fonts

The default is the system font stack, so no font files are downloaded. To use a web font, load it in `theme.css` (`@import url(...)` or `@font-face` with files in `apps/storefront/public/fonts/`) and set `--font-sans` and/or `--font-heading`. Self-hosting the files avoids a request to a third party.

## Creating a new preset

1. Copy a block in `packages/ui/src/styles/themes/presets.css` and give it a new name: `[data-theme='mybrand']`, with a `.dark` variant.
2. Use it with `THEME=mybrand`.
3. Check the home, catalogue, product and cart pages in light and dark mode.

## What not to do

- Do not use raw colour classes such as `bg-blue-600` in components; use the tokens (`bg-primary`), or themes stop working for that element.
- Do not edit the components in `packages/ui` to change colours; override tokens instead, so upgrades stay easy.

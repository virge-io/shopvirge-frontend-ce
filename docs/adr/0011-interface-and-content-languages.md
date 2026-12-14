# 0011. Interface languages separate from content languages

- Status: Accepted
- Date: 2026-12-07

## Context

The backend stores shop content in three language slots (`main`, `alt1`, `alt2`), and the shop configuration names the language of each slot. Interface texts such as buttons and messages belong to the software, not to a shop.

## Decision

- **Content:** slots are mapped to ISO locales in `packages/core/src/languages.ts`. Storefront URLs carry the locale (`/nl/…`), and the available locales follow the shop configuration. An empty translation falls back to the main language.
- **Interface:** next-intl with JSON messages in `packages/i18n`, English and Dutch. The storefront follows the URL locale and falls back to English for shop languages without interface texts. The back-office uses a cookie, without locale URLs.
- RTL is supported through `dir` on `<html>` and logical CSS properties.

## Consequences

- A shop can sell in, for example, German with an English interface until someone contributes German interface texts.
- Adding an interface language is a pull request with JSON files; a parity test guards completeness.
- Details: [i18n.md](../architecture/i18n.md).

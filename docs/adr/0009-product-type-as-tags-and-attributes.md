# 0009. "Product type" filtering via tags and attribute values

- Status: Accepted
- Date: 2026-12-07

## Context

Requirement SF-09 asked for filtering by "product type". The ShopVirge backend has no product type field; it has categories, tags (labels such as "Sale" or "Eco") and attributes with options (Colour: green, blue).

## Decision

SF-09 is redefined as **filtering by tags and attribute values**, next to the category filter (SF-08). Several selected tags or values combine with AND. Tags are matched by slug in URLs (`?tag=eco`).

## Consequences

- No backend change is needed, and shop owners model "types" in the way that fits their shop.
- Filters are readable, shareable URLs (SF-29).
- The requirements workbook reflects the new wording.

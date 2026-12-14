# 0006. Storefront: ISR with cache tags and on-demand revalidation

- Status: Accepted
- Date: 2026-12-07

## Context

Shop pages must load fast and be crawlable, while changes made in the back-office should show up quickly (BF-32). Rendering everything per request would put every visitor's load on the backend.

## Decision

- Backend reads go through loaders wrapped in `unstable_cache` with **cache tags** (`settings`, `catalog`, `categories`) and a time limit (`REVALIDATE_SECONDS`, default 300).
- Pages are generated on first request and cached (ISR); nothing needs the backend at build time.
- The catalogue of a language is loaded once and filtered, sorted and paginated in `packages/core`, in memory.
- After a successful change, the back-office proxy posts the affected tags to the storefront's secret-protected `/api/revalidate`.

## Consequences

- Visitors get cached pages; the backend sees roughly one catalogue fetch per language per change or time window.
- Changes appear within seconds. If the revalidation call fails, they appear after the time limit at the latest.
- In-memory filtering fits catalogues of up to a few thousand products. Much larger catalogues would need backend-side search and pagination.
- `unstable_cache` may be replaced by Next.js `"use cache"` once that is stable; the tags stay the same.
- Details: [caching.md](../architecture/caching.md).

# 0012. Vendored client tarball until 0.10.0 is published

- Status: Accepted (temporary)
- Date: 2026-12-07

## Context

The Community Edition needs `@shopvirge/shopvirge-client` 0.10.0 (public categories route, new filters), which is not on npm until the backend and client pull requests are merged and released.

## Decision

`packages/core` depends on `file:../../vendor/shopvirge-shopvirge-client-0.10.0.tgz`, packed from the client branch with `npm pack`.

## Consequences

- The repository builds and runs today without a private registry.
- The tarball must be replaced by the published version (`"@shopvirge/shopvirge-client": "^0.10.0"`) once it is released; then delete `vendor/` and this record's status becomes _Superseded_.

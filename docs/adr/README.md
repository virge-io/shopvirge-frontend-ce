# Architecture decision records

Short records of decisions that shape the Community Edition and would be expensive to reverse. Each has the context, the decision and its consequences. Add a new record instead of rewriting an accepted one; mark the old one _Superseded_.

| #                                                   | Decision                                                   | Status               |
| --------------------------------------------------- | ---------------------------------------------------------- | -------------------- |
| [0001](0001-monorepo-with-two-apps.md)              | One pnpm/Turborepo monorepo with two Next.js apps          | Accepted             |
| [0002](0002-typed-core-over-generated-client.md)    | A typed core package over the generated API client         | Accepted             |
| [0003](0003-nextjs-app-router.md)                   | Next.js App Router for both apps                           | Accepted             |
| [0004](0004-cognito-only-authentication.md)         | Amazon Cognito only, bring your own user pool              | Accepted             |
| [0005](0005-back-office-backend-proxy.md)           | Back-office talks to the backend through its own proxy     | Accepted             |
| [0006](0006-storefront-caching.md)                  | Storefront: ISR with cache tags and on-demand revalidation | Accepted             |
| [0007](0007-s3-compatible-storage-seaweedfs.md)     | S3-compatible image storage, SeaweedFS in compose          | Accepted             |
| [0008](0008-opt-in-backend-changes.md)              | Backend changes are opt-in and default-off                 | Accepted             |
| [0009](0009-product-type-as-tags-and-attributes.md) | "Product type" filtering via tags and attribute values     | Accepted             |
| [0010](0010-shadcn-ui-and-css-variable-theming.md)  | shadcn/ui with CSS-variable theming                        | Accepted             |
| [0011](0011-interface-and-content-languages.md)     | Interface languages separate from content languages        | Accepted             |
| [0012](0012-vendored-client-until-published.md)     | Vendored client tarball until 0.10.0 is published          | Accepted (temporary) |

Template:

```markdown
# NNNN. Title

- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

## Decision

## Consequences
```

# 0005. The back-office talks to the backend through its own proxy

- Status: Accepted
- Date: 2026-12-07

## Context

The ShopVirge editor called the backend straight from the browser with the access token in JavaScript. A token that JavaScript can read can be stolen by any script injection. The back-office also has to tell the storefront to refresh its cache after changes.

## Decision

The browser calls `/api/backend/*` on the back-office's own origin (backend-for-frontend). That route:

- allows only this shop's routes (path policy);
- refuses cross-site mutations (Origin check);
- adds the access token from the encrypted session cookie on the server;
- forwards the request and the response;
- triggers storefront revalidation after successful mutations.

The token is also removed from `/auth/session`. Image files are the exception: they are uploaded straight to S3 with a presigned POST.

## Consequences

- The access token never reaches browser JavaScript.
- The client code stays simple: the same `createAdminApi` facade, pointed at the proxy.
- Every request takes one extra hop through the back-office server.
- The proxy must keep FastAPI's trailing slashes and must be updated when the back-office needs a backend route outside the allowed paths.

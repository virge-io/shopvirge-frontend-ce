# 0004. Amazon Cognito only, bring your own user pool

- Status: Accepted
- Date: 2026-12-07

## Context

The ShopVirge backend validates Amazon Cognito access tokens and authorises by Cognito group (`Admins`, or a group named after the shop id). Supporting other identity providers would need backend changes. The requirements split this into BF-01 (Cognito, _must_) and BF-33 (other OIDC providers, _could_).

## Decision

The back-office signs in with **Amazon Cognito** through Auth.js (next-auth v5). Operators bring their own user pool and app client. Auth.js runs under `/auth` (`basePath: '/auth'`), the same path the ShopVirge editor uses, so existing app clients work with the callback URL `<AUTH_URL>/auth/callback/cognito`. Tokens are refreshed through the issuer's OIDC token endpoint, without the AWS SDK.

## Consequences

- No user management in the Community Edition: users, passwords, MFA and groups live in Cognito.
- An AWS account is needed to use the back-office; the storefront works without one.
- Auth.js makes another provider a small change in the back-office, but the backend would have to accept its tokens too (BF-33).
- Details: [auth.md](../architecture/auth.md).

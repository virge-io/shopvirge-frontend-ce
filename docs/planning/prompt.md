# Initial prompt

The request that started the Community Edition, given to Claude Code on 2026-12-07, verbatim. The plan that followed is in [plan.md](plan.md).

```text
in the docs/ folder there is an excel sheet with requirements. We are gonna build an open source variant of the ~/GIT/shopvirge-editor (the PIM) and the ~/GIT/shop-poc (the shopfrontend): which combine both projects into one project that we will open source. Basically it will empower a complete shopvirge experience but it will be limtied to one shop only so multi shop is out-of-scope. You make changes in the ~/GIT/shopvirge-backend but it should be releaseable as open source (so it should not break existing shopvirge functionality). The DX should be great: So i also want one docker compose, hosted in this repo, that gives you an working setup.

Other specs:

- Modern React / Next (the old shop-poc front relieas on SSR and ISR)
- SHADCN for the components, ensure that the result is easily themeable by the customer (especially for the shopfrontend part)
- License Apache V2
- Focus on clean typescript interfaces
- Add architecture docs in in docs/ and keep it consistent with what you did
- Use the excel requirement list as a source of truth. When we refine the specs further during planning: I want you to update the excel if needed, language EN
- use the shopvirge npm client for access to the backend
- use pnpm as a package manager
- I like react table: but if you have better suggestions you may pitch them
- The frontend should be SEO friendly and also make it easy to share stuff on socials (the old frontend uses Zustand, so the state for url's, languages, config could be reasoned about): this is now missing in the excel: you may add it
```

## Decisions during planning

Questions asked while planning, and the answers chosen:

| Question                                                                                                                                                         | Answer                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| How should the repo be structured? The storefront needs SSR/ISR, SEO and customer theming. The back-office is an authenticated, client-heavy app.                | pnpm monorepo, 2 apps    |
| The backend accepts only AWS Cognito (users) or API keys, and there is no local login. What should a fresh `docker compose up` use to log in to the back-office? | Cognito only             |
| Product images go to S3 through hardcoded AWS clients. How should local and self-hosted image storage work?                                                      | S3-compatible + MinIO    |
| SF-09 "filter by product type": the backend has no product-type concept (only categories, tags and attributes). How should we refine it?                         | Map to tags + attributes |

These decisions are recorded as ADRs in [`docs/adr`](../adr/README.md).

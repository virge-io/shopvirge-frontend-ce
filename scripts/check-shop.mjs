#!/usr/bin/env node
// Checks that the storefront can reach its ShopVirge backend and shop, and explains what to fix.
// Usage: pnpm check:shop   (reads apps/storefront/.env.local; real environment variables win)
// It only sends GET requests to public routes: it never changes anything in the shop.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, 'apps/storefront/.env.local');

/** Minimal .env reader: KEY=value lines, # comments, optional quotes. */
function readEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    out[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

const fileEnv = readEnvFile(envFile);
const setting = (name, fallback = '') => (process.env[name] ?? fileEnv[name] ?? fallback).trim();

const apiUrl = setting('SHOPVIRGE_API_URL').replace(/\/+$/, '');
const shopId = setting('SHOPVIRGE_SHOP_ID');
const imageMode = setting('IMAGE_MODE', 'direct');

let failed = false;
const ok = (msg) => console.log(`  ✓ ${msg}`);
const warn = (msg) => console.log(`  ! ${msg}`);
const fail = (msg, fix) => {
  failed = true;
  console.log(`  ✗ ${msg}`);
  if (fix) console.log(`    → ${fix}`);
};

async function get(path) {
  try {
    const res = await fetch(`${apiUrl}${path}`, { signal: AbortSignal.timeout(10_000) });
    const body = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
    return { status: res.status, body };
  } catch (err) {
    return {
      status: 0,
      error: err instanceof Error ? (err.cause?.code ?? err.message) : String(err),
    };
  }
}

console.log(`\nShopVirge storefront check`);
console.log(
  `  settings: ${existsSync(envFile) ? 'apps/storefront/.env.local' : 'environment only (no apps/storefront/.env.local)'}`,
);
console.log(`  backend:  ${apiUrl || '(not set)'}`);
console.log(`  shop:     ${shopId || '(not set)'}\n`);

if (!shopId) {
  fail(
    'SHOPVIRGE_SHOP_ID is not set',
    'copy apps/storefront/.env.hosted.example (hosted shop) or .env.example (local stack) to apps/storefront/.env.local',
  );
} else if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(shopId)) {
  fail('SHOPVIRGE_SHOP_ID is not a UUID', 'it looks like 51799a20-6a7c-4867-9545-fed56051a203');
}

const spec = apiUrl ? await get('/openapi.json') : null;
if (!spec) {
  fail(
    'SHOPVIRGE_API_URL is not set',
    'use the API address you received from ShopVirge, or http://localhost:8080 for the local docker compose stack',
  );
} else if (spec.status !== 200) {
  fail(
    `backend not reachable (${spec.error ?? `HTTP ${spec.status}`})`,
    apiUrl.includes('localhost')
      ? 'start it with `docker compose up -d seed`, or set SHOPVIRGE_API_URL to the API address you received from ShopVirge'
      : 'check SHOPVIRGE_API_URL',
  );
} else {
  ok(`backend reachable, API version ${spec.body?.info?.version ?? 'unknown'}`);
  if (!spec.body?.paths?.['/shops/{shop_id}/catalog/categories']) {
    fail(
      'this backend has no public category route (GET /shops/{shop_id}/catalog/categories)',
      'the storefront needs API 0.10.0 or newer; see docs/guides/hosted-shop.md#status',
    );
  }
}

if (shopId && !failed) {
  const config = await get(`/shops/config/${shopId}`);
  if (config.status === 200) {
    ok(`shop found: "${config.body?.config?.short_shop_name ?? 'unnamed'}"`);
    if (config.body?.stripe_public_key) {
      const mode = config.body.stripe_public_key.startsWith('pk_live_') ? 'LIVE' : 'test';
      (mode === 'LIVE' ? warn : ok)(
        `Stripe connected (${mode} mode)${mode === 'LIVE' ? ': payments made from this storefront are real' : ''}`,
      );
    } else {
      warn('Stripe is not connected: checkout will say online payments are not configured');
    }
  } else {
    fail(
      `shop not found (HTTP ${config.status})`,
      'check SHOPVIRGE_SHOP_ID, and that it belongs to the backend in SHOPVIRGE_API_URL',
    );
  }

  const products = await get(`/shops/${shopId}/prices/?lang=main`);
  if (products.status === 200 && Array.isArray(products.body)) {
    (products.body.length ? ok : warn)(`${products.body.length} products`);
  } else {
    fail(`products could not be loaded (HTTP ${products.status})`);
  }

  const categories = await get(`/shops/${shopId}/catalog/categories`);
  if (categories.status === 200 && Array.isArray(categories.body)) {
    ok(`${categories.body.length} categories`);
  } else {
    fail(`categories could not be loaded (HTTP ${categories.status})`);
  }
}

if (imageMode === 'serverless-image-handler' && !setting('IMAGE_BUCKET')) {
  fail('IMAGE_MODE=serverless-image-handler needs IMAGE_BUCKET');
}
if (!setting('REVALIDATE_SECRET')) {
  warn('REVALIDATE_SECRET is not set: changes show up after REVALIDATE_SECONDS (default 300 s)');
}

console.log(
  failed
    ? '\nNot ready yet: fix the ✗ items above.\n'
    : '\nReady. Start the storefront with `pnpm dev:storefront`.\n',
);
process.exit(failed ? 1 : 0);

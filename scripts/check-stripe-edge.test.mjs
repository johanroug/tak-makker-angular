import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const origin = 'https://xn--hovedetpsmmet-wfb00a.dk';
const fixtures = {
  APP_URL: origin,
  STRIPE_SECRET_KEY: 'rk_live_fixture',
  STRIPE_ALLOW_LIVE: 'true',
  STRIPE_PRICE_ID: 'price_fixture',
  STRIPE_TAX_RATE_ID: 'txr_fixture',
  STRIPE_WEBHOOK_SECRET: 'whsec_fixture',
};

function loadFunction(name, { env = {}, rpc, fetch }) {
  const read = (path) => readFileSync(`supabase/functions/${path}`, 'utf8');
  const shared = read('_shared/billing/stripe.ts').replace(/^export /gm, '');
  const entry = read(`${name}/index.ts`).replace(/^import .*;\r?\n/gm, '');
  let handler;
  const user = {
    auth: { getUser: async () => ({ data: { user: { id: 'user' } } }) },
    rpc: async () => ({ data: { companyId: 'company' } }),
  };
  runInNewContext(stripTypeScriptTypes(`${shared}\n${entry}`), {
    Request, Response, URL, URLSearchParams, AbortSignal, TextEncoder, crypto,
    Deno: { env: { get: (key) => ({ ...fixtures, ...env })[key] }, serve: (fn) => { handler = fn; } },
    createClient: (_, __, options) => options ? user : { rpc },
    fetch,
  });
  return handler;
}

function request(action) {
  return new Request(origin, {
    method: 'POST', headers: { Origin: origin, Authorization: 'Bearer fixture' },
    body: JSON.stringify({ action }),
  });
}

test('Live checkout uses exactly one manual tax rate and no Stripe Tax lookup', async () => {
  const calls = [];
  const handler = loadFunction('billing-session', {
    rpc: async (name, params) => {
      if (name === 'claim_company_checkout') {
        assert.equal(params.p_livemode, true);
        return { data: { token: 'lease', attempt: 'attempt', customerId: 'cus_fixture', accessOverride: 'none' } };
      }
      assert.equal(name, 'save_company_checkout');
      return { data: true };
    },
    fetch: async (url, options) => {
      const path = new URL(url).pathname;
      calls.push(path);
      assert.equal(options.headers.Authorization, 'Bearer rk_live_fixture');
      if (path === '/v1/prices/price_fixture') return Response.json({
        active: true, currency: 'dkk', unit_amount: 29900, livemode: true, tax_behavior: 'exclusive',
        billing_scheme: 'per_unit', recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
      });
      if (path === '/v1/tax_rates/txr_fixture') return Response.json({
        active: true, inclusive: false, percentage: 25, country: 'DK', livemode: true,
      });
      if (path === '/v1/subscriptions') return Response.json({ data: [] });
      assert.equal(path, '/v1/checkout/sessions');
      assert.equal(options.method, 'POST');
      assert.equal(options.body.get('mode'), 'subscription');
      assert.equal(options.body.get('adaptive_pricing[enabled]'), 'false');
      assert.equal(options.body.get('automatic_tax[enabled]'), 'false');
      assert.deepEqual([...options.body].filter(([key]) => key.includes('tax_rates')),
        [['subscription_data[default_tax_rates][0]', 'txr_fixture']]);
      return Response.json({ id: 'cs_live_fixture', url: 'https://checkout.stripe.com/fixture' });
    },
  });
  const response = await handler(request('checkout'));
  assert.equal(response.status, 200);
  assert.deepEqual(calls, ['/v1/prices/price_fixture', '/v1/tax_rates/txr_fixture', '/v1/subscriptions', '/v1/checkout/sessions']);
});

test('portal uses the existing default configuration or the configured ID', async () => {
  for (const configuration of [undefined, 'bpc_fixture']) {
    const calls = [];
    const handler = loadFunction('billing-session', {
      env: { STRIPE_PORTAL_CONFIGURATION_ID: configuration },
      rpc: async (name) => name === 'claim_company_checkout'
        ? { data: { token: 'lease', customerId: 'cus_fixture' } }
        : { data: true },
      fetch: async (url, options) => {
        calls.push(new URL(url).pathname);
        assert.equal(options.body.get('customer'), 'cus_fixture');
        assert.equal(options.body.get('configuration'), configuration ?? null);
        return Response.json({ url: 'https://billing.stripe.com/fixture' });
      },
    });
    assert.equal((await handler(request('portal'))).status, 200);
    assert.deepEqual(calls, ['/v1/billing_portal/sessions']);
  }
});

test('checkout rejects a Sandbox billing record before calling Stripe', async () => {
  const handler = loadFunction('billing-session', {
    rpc: async () => ({ data: { wrongEnvironment: true } }),
    fetch: () => assert.fail('Stripe must not receive a Sandbox reference'),
  });
  assert.equal((await handler(request('checkout'))).status, 409);
});

test('webhook rejects wrong-mode and unsigned events and keeps syncing when checkout is paused', async () => {
  const calls = [];
  let latestInvoice = { status: 'paid' };
  const handler = loadFunction('stripe-webhook', {
    env: { STRIPE_ALLOW_LIVE: 'false' },
    rpc: async (name, params) => {
      calls.push(name);
      if (name === 'claim_stripe_billing_sync') {
        assert.equal(params.p_livemode, true);
        return { data: { companyId: 'company', token: 'lease' } };
      }
      if (name === 'release_stripe_billing_sync') return { data: null };
      assert.equal(params.p_status, 'active');
      assert.equal(params.p_event_id, 'evt_fixture');
      return { data: true };
    },
    fetch: async (url) => {
      calls.push(url);
      return Response.json({
        livemode: true, customer: 'cus_fixture', id: 'sub_fixture', created: 100, status: 'active',
        latest_invoice: latestInvoice,
        items: { data: [{
          price: { id: 'price_fixture', currency: 'dkk', unit_amount: 29900, recurring: { interval: 'month', interval_count: 1 } },
          quantity: 1, current_period_start: 100, current_period_end: 200,
        }] },
      });
    },
  });
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(fixtures.STRIPE_WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  async function webhook(livemode, signed) {
    const body = JSON.stringify({
      livemode, id: 'evt_fixture', type: 'invoice.paid', created: 100,
      data: { object: { customer: 'cus_fixture', parent: { subscription_details: { subscription: 'sub_fixture' } } } },
    });
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${body}`));
    return handler(new Request(origin, {
      method: 'POST', body,
      headers: signed ? { 'Stripe-Signature': `t=${timestamp},v1=${Buffer.from(signature).toString('hex')}` } : {},
    }));
  }
  assert.equal((await webhook(true, false)).status, 400);
  assert.equal((await webhook(false, true)).status, 400);
  assert.deepEqual(calls, []);
  assert.equal((await webhook(true, true)).status, 200);
  assert.deepEqual(calls, ['claim_stripe_billing_sync',
    'https://api.stripe.com/v1/subscriptions/sub_fixture?expand[]=latest_invoice', 'apply_stripe_billing_sync']);
  calls.length = 0;
  latestInvoice = 'in_fixture';
  assert.equal((await webhook(true, true)).status, 503);
  assert.deepEqual(calls, ['claim_stripe_billing_sync',
    'https://api.stripe.com/v1/subscriptions/sub_fixture?expand[]=latest_invoice', 'release_stripe_billing_sync']);
});

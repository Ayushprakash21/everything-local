import { describe, it, expect, beforeAll } from 'vitest';

const API = 'https://everything-local-api.everything-local.workers.dev/api';

describe('Priority 2 — Multi-Tenant Cross-Account Authorization & Data Isolation', () => {
  let tokenA = '';
  let userIdA = '';
  let tokenB = '';
  let userIdB = '';
  let orderIdA = '';

  beforeAll(async () => {
    const ts = Date.now();
    const regA = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Tenant A', email: `tenantA_${ts}@example.com`, password: 'TestPassword@2026' }),
    });
    const dA: any = await regA.json();
    tokenA = dA.token;
    userIdA = dA.user.id;

    const regB = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Tenant B', email: `tenantB_${ts}@example.com`, password: 'TestPassword@2026' }),
    });
    const dB: any = await regB.json();
    tokenB = dB.token;
    userIdB = dB.user.id;

    // Create a real order under Tenant A
    const [storesRes, prodsRes] = await Promise.all([
      fetch(`${API}/customer/stores?lat=22.7196&lng=75.8577`),
      fetch(`${API}/customer/products?limit=25`),
    ]);
    const storesData: any = await storesRes.json();
    const prodsData: any = await prodsRes.json();
    const storeMap = new Map((storesData.stores || []).map((s: any) => [s.id, s]));
    let prod: any = null;
    let store: any = null;
    for (const p of prodsData.products || []) {
      const s: any = storeMap.get(p.storeId);
      if (p.pricePaise >= 2000 && p.pricePaise <= 15000 && s?.latitude) {
        prod = p;
        store = s;
        break;
      }
    }
    if (prod && store) {
      const qty = Math.ceil(20000 / prod.pricePaise);
      await fetch(`${API}/customer/cart/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ productId: prod.id, quantity: qty }),
      });
      const ordRes = await fetch(`${API}/customer/orders/multi-store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({
          deliveryAddress: 'Vijay Nagar, Indore',
          customerLat: store.latitude,
          customerLng: store.longitude,
          paymentMethod: 'COD',
        }),
      });
      const ordData: any = await ordRes.json();
      orderIdA = ordData.parentOrder?.id || '';
    }
  });

  it('Customer B cannot read or pay for Customer A order', async () => {
    expect(orderIdA).not.toBe('');
    const readRes = await fetch(`${API}/customer/orders/${orderIdA}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect([403, 404]).toContain(readRes.status);

    const payRes = await fetch(`${API}/customer/orders/${orderIdA}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ paymentMethod: 'COD' }),
    });
    expect([403, 404]).toContain(payRes.status);
  });

  it('Doctor B / Customer B cannot access Doctor A private credential documents', async () => {
    const docRes = await fetch(`${API}/v1/healthcare/documents/${userIdA}/registrationCert-test.pdf`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    expect(docRes.status).toBe(403);
  });

  it('Unauthenticated and Customer tokens cannot access Admin, Merchant, Delivery Partner, Wholesaler, or Healthcare Admin operations', async () => {
    const checks = [
      { url: `${API}/admin/console/overview`, method: 'GET' },
      { url: `${API}/merchant/dashboard`, method: 'GET' },
      { url: `${API}/delivery-partner/tasks/offers`, method: 'GET' },
      { url: `${API}/wholesale/console/products`, method: 'POST' },
      { url: `${API}/v1/healthcare/admin/overview`, method: 'GET' },
    ];
    for (const c of checks) {
      const noAuth = await fetch(c.url, { method: c.method });
      expect([401, 403]).toContain(noAuth.status);

      const asCust = await fetch(c.url, {
        method: c.method,
        headers: { Authorization: `Bearer ${tokenB}` },
      });
      expect([401, 403]).toContain(asCust.status);
    }
    expect(userIdA).not.toBe(userIdB);
  });
});

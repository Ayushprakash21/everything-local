import { describe, it, expect, beforeAll } from 'vitest';

const API = 'https://everything-local-api.everything-local.workers.dev/api';

const nativeFetch = globalThis.fetch;
async function fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await nativeFetch(input, init);
      if (res.status < 500 || attempt === 3) return res;
    } catch (err) {
      lastErr = err;
      if (attempt === 3) throw err;
    }
    await new Promise((r) => setTimeout(r, 300 * attempt));
  }
  throw lastErr;
}

describe('Phase 2 Release Gate — Checkout Security & Role Security', () => {
  let customerToken = '';
  let sampleProduct: { id: string; storeId: string; pricePaise: number; name: string } | null = null;

  beforeAll(async () => {
    const uniq = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const regRes = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Security Gate Tester',
        email: `secgate_${uniq}@example.com`,
        phone: `9899${String(Date.now()).slice(-6)}`,
        password: 'TestPassword@2026',
        role: 'ADMIN', // Attempt privilege escalation on public register
      }),
    });
    expect([200, 201]).toContain(regRes.status);
    const regData: any = await regRes.json();
    expect(regData.user?.role).toBe('CUSTOMER');
    customerToken = regData.token;

    // Fetch a real active product in Indore
    const prodsRes = await fetch(`${API}/customer/products?limit=25`);
    expect(prodsRes.ok).toBe(true);
    const prodsData: any = await prodsRes.json();
    for (const p of prodsData.products || []) {
      if (p.pricePaise >= 2000 && p.pricePaise <= 15000 && (p.stock === undefined || p.stock === null || p.stock >= 15)) {
        sampleProduct = { id: p.id, storeId: p.storeId, pricePaise: p.pricePaise, name: p.name };
        break;
      }
    }
  });

  it('Priority 5: Public registration ignores privileged role attempts for all elevated roles', async () => {
    for (const attemptedRole of ['ADMIN', 'SUPER_ADMIN', 'MERCHANT', 'WHOLESALER', 'RIDER', 'PHARMACIST', 'DOCTOR']) {
      const uniq = `${Date.now()}_${attemptedRole}_${Math.floor(Math.random() * 10000)}`;
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Test ${attemptedRole}`,
          email: `role_${uniq}@example.com`,
          password: 'TestPassword@2026',
          role: attemptedRole,
        }),
      });
      expect([200, 201]).toContain(res.status);
      const body: any = await res.json();
      expect(body.user?.role).toBe('CUSTOMER');
    }
  });

  it('Priority 5: CUSTOMER token is rejected on Admin, Merchant, Wholesaler, Delivery Partner, and Healthcare Admin routes', async () => {
    const protectedEndpoints = [
      { method: 'GET', url: `${API}/admin/catalogue-environments/status` },
      { method: 'GET', url: `${API}/admin/console/overview` },
      { method: 'GET', url: `${API}/merchant/dashboard` },
      { method: 'POST', url: `${API}/wholesale/console/products` },
      { method: 'GET', url: `${API}/delivery-partner/tasks/offers` },
      { method: 'GET', url: `${API}/v1/healthcare/admin/overview` },
    ];
    for (const ep of protectedEndpoints) {
      const res = await fetch(ep.url, {
        method: ep.method,
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (![401, 403].includes(res.status)) {
        throw new Error(`Unexpected status ${res.status} for ${ep.url}`);
      }
    }
  });

  it('Priority 4: Rejects checkout below ₹199 MOV and out-of-Indore coordinates', async () => {
    expect(sampleProduct).not.toBeNull();
    if (!sampleProduct) return;

    // Clear cart first
    await fetch(`${API}/customer/cart`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${customerToken}` },
    });

    // Add 1 unit (< ₹199)
    const addRes = await fetch(`${API}/customer/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: sampleProduct.id, quantity: 1 }),
    });
    expect(addRes.ok).toBe(true);

    // Attempt below-MOV checkout
    const lowRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Vijay Nagar, Indore',
        customerLat: 22.7533,
        customerLng: 75.8937,
        paymentMethod: 'COD',
      }),
    });
    expect(lowRes.status).toBe(400);
    const lowBody: any = await lowRes.json();
    expect(lowBody.error).toContain('199');

    // Attempt out-of-service-area checkout (Mumbai)
    const oosRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Marine Drive, Mumbai',
        customerLat: 19.076,
        customerLng: 72.8777,
        paymentMethod: 'COD',
      }),
    });
    expect(oosRes.status).toBe(400);

    // Attempt out-of-3km-radius checkout inside Indore (e.g. Super Corridor ~10km from central stores)
    const farIndoreRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Super Corridor, Indore',
        customerLat: 22.805,
        customerLng: 75.79,
        paymentMethod: 'COD',
      }),
    });
    expect(farIndoreRes.status).toBe(400);
  });

  it('Priority 4: Server ignores tampered deliveryFeePaise (0 / -500), totalPaidPaise (1), and enforces ₹25 fee + 5% commission + idempotency', async () => {
    expect(sampleProduct).not.toBeNull();
    if (!sampleProduct) return;

    const neededQty = Math.ceil(20000 / sampleProduct.pricePaise);
    const addRes = await fetch(`${API}/customer/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: sampleProduct.id, quantity: neededQty }),
    });
    expect(addRes.ok).toBe(true);

    const idemKey = `EL-SEC-${Date.now()}`;
    const checkoutRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Palasia, Indore',
        customerLat: 22.7244,
        customerLng: 75.8839,
        deliveryPriorityTier: 'STANDARD_60',
        deliveryFeePaise: 0,
        totalPaidPaise: 1,
        unitPricePaise: 1,
        paymentMethod: 'COD',
        idempotencyKey: idemKey,
      }),
    });
    expect([200, 201]).toContain(checkoutRes.status);
    const orderData: any = await checkoutRes.json();
    const expectedSubtotal = sampleProduct.pricePaise * neededQty;
    expect(orderData.parentOrder.totalItemSubtotalPaise).toBe(expectedSubtotal);
    expect(orderData.parentOrder.totalDeliveryFeePaise).toBe(2500);
    expect(orderData.parentOrder.totalPaidPaise).toBe(expectedSubtotal + 2500);

    const child = orderData.childOrders?.[0];
    expect(child).toBeDefined();
    expect(child.commissionRatePct).toBe(5);
    expect(child.commissionPaise).toBe(Math.round(expectedSubtotal * 0.05));

    // Repeat identical checkout with same idempotencyKey -> returns same order ID
    const repeatRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Palasia, Indore',
        customerLat: 22.7244,
        customerLng: 75.8839,
        deliveryPriorityTier: 'STANDARD_60',
        deliveryFeePaise: -500,
        totalPaidPaise: 1,
        paymentMethod: 'COD',
        idempotencyKey: idemKey,
      }),
    });
    expect(repeatRes.ok).toBe(true);
    const repeatData: any = await repeatRes.json();
    expect(repeatData.parentOrder.id).toBe(orderData.parentOrder.id);
  });
});

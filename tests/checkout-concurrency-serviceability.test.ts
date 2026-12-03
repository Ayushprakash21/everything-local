import { describe, it, expect, beforeAll } from 'vitest';
import { GeospatialEngine } from '../server/src/core/geospatial';

const API = 'https://everything-local-api.everything-local.workers.dev/api';

describe('Priority 3 & 4 — Serviceability Boundaries, Checkout Concurrency & Payment Integrity', () => {
  let customerToken = '';
  let sampleProduct: { id: string; storeId: string; pricePaise: number; storeLat: number; storeLng: number; serviceRadiusKm: number } | null = null;

  beforeAll(async () => {
    const uniq = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const regRes = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Concurrency Tester',
        email: `conc_${uniq}@example.com`,
        password: 'TestPassword@2026',
      }),
    });
    const regData: any = await regRes.json();
    customerToken = regData.token;

    const [storesRes, prodsRes] = await Promise.all([
      fetch(`${API}/customer/stores?lat=22.7196&lng=75.8577`),
      fetch(`${API}/customer/products?limit=25`),
    ]);
    const storesData: any = await storesRes.json();
    const prodsData: any = await prodsRes.json();
    const storeMap = new Map((storesData.stores || []).map((s: any) => [s.id, s]));
    for (const p of prodsData.products || []) {
      const s: any = storeMap.get(p.storeId);
      if (p.pricePaise >= 2000 && p.pricePaise <= 15000 && s?.latitude && s?.longitude) {
        sampleProduct = {
          id: p.id,
          storeId: s.id,
          pricePaise: p.pricePaise,
          storeLat: s.latitude,
          storeLng: s.longitude,
          serviceRadiusKm: s.serviceRadiusKm || 3.0,
        };
        break;
      }
    }
  });

  it('Priority 3: GeospatialEngine.calculateDistanceKm accurately enforces 3.0 km radius boundaries', () => {
    const store = { latitude: 22.7196, longitude: 75.8577 };
    // ~2.90 km north (1 deg lat ≈ 111.32 km -> 0.026 deg ≈ 2.89 km)
    const justInside = GeospatialEngine.calculateDistanceKm(store, { latitude: 22.7456, longitude: 75.8577 });
    expect(justInside).toBeLessThan(3.0);

    // ~3.12 km north (0.028 deg ≈ 3.12 km)
    const justOutside = GeospatialEngine.calculateDistanceKm(store, { latitude: 22.7476, longitude: 75.8577 });
    expect(justOutside).toBeGreaterThan(3.0);

    // Exact same point = 0 km
    expect(GeospatialEngine.calculateDistanceKm(store, store)).toBe(0);
  });

  it('Priority 3: Delivery quote and checkout reject invalid coordinates and locations just outside 3 km radius', async () => {
    expect(sampleProduct).not.toBeNull();
    if (!sampleProduct) return;

    const neededQty = Math.ceil(20000 / sampleProduct.pricePaise);
    await fetch(`${API}/customer/cart`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    await fetch(`${API}/customer/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: sampleProduct.id, quantity: neededQty }),
    });

    // ~0.5 km outside the store's configured serviceRadiusKm (1 deg lat ≈ 111.32 km)
    const outsideLat = sampleProduct.storeLat + (sampleProduct.serviceRadiusKm + 0.5) / 111.32;
    const outsideLng = sampleProduct.storeLng;

    const quoteRes = await fetch(`${API}/customer/delivery/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeIds: [sampleProduct.storeId],
        customerLat: outsideLat,
        customerLng: outsideLng,
      }),
    });
    const quoteData: any = await quoteRes.json();
    const expressTier = (quoteData.quotes || []).find((t: any) => t.tier === 'EXPRESS_20' || t.tierCode === 'EXPRESS_20');
    expect(expressTier?.isServiceable).toBe(false);

    const checkoutOutRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Outside 3km boundary, Indore',
        customerLat: outsideLat,
        customerLng: outsideLng,
        paymentMethod: 'COD',
      }),
    });
    expect(checkoutOutRes.status).toBe(400);

    // Invalid NaN coordinates rejected
    const badCoordsRes = await fetch(`${API}/customer/orders/multi-store`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        deliveryAddress: 'Indore',
        customerLat: 'not-a-number',
        customerLng: 75.8577,
        paymentMethod: 'COD',
      }),
    });
    expect(badCoordsRes.status).toBe(400);
  });

  it('Priority 4: Concurrent checkout requests with identical idempotencyKey produce a single authoritative order', async () => {
    expect(sampleProduct).not.toBeNull();
    if (!sampleProduct) return;

    const idemKey = `EL-CONC-${Date.now()}`;
    const payload = {
      deliveryAddress: 'Near Store, Indore',
      customerLat: sampleProduct.storeLat + 0.005, // ~0.55 km inside 3 km
      customerLng: sampleProduct.storeLng,
      deliveryPriorityTier: 'STANDARD_60',
      paymentMethod: 'COD',
      idempotencyKey: idemKey,
    };

    const [res1, res2] = await Promise.all([
      fetch(`${API}/customer/orders/multi-store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify(payload),
      }),
      fetch(`${API}/customer/orders/multi-store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${customerToken}` },
        body: JSON.stringify(payload),
      }),
    ]);

    const data1: any = await res1.json();
    const data2: any = await res2.json();
    expect([200, 201]).toContain(res1.status);
    expect([200, 201]).toContain(res2.status);
    expect(data1.parentOrder?.id).toBeDefined();
    expect(data1.parentOrder.id).toBe(data2.parentOrder.id);
    expect(data1.parentOrder.totalDeliveryFeePaise).toBe(2500);
  });
});

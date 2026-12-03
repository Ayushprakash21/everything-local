import { describe, it, expect } from 'vitest';
import workerApp from '../server/src/worker';

const mockEnv = {
  DB: {
    prepare: () => ({
      bind: () => ({
        all: async () => ({ results: [] }),
        raw: async () => [],
        first: async () => null,
        run: async () => ({ success: true })
      }),
      all: async () => ({ results: [] }),
      raw: async () => [],
      first: async () => null,
      run: async () => ({ success: true })
    })
  },
  JWT_SECRET: 'test-jwt-secret'
};

describe('Worker Location, PIN Code & Delivery Quote APIs', () => {
  it('GET /api/location/localities returns curated Indore localities', async () => {
    const res = await workerApp.request('http://localhost/api/location/localities', {}, mockEnv);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.localities)).toBe(true);
    expect(data.localities.length).toBeGreaterThan(0);
  });

  it('GET /api/location/search?q=palasia returns matching localities', async () => {
    const res = await workerApp.request('http://localhost/api/location/search?q=palasia', {}, mockEnv);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.results)).toBe(true);
    expect(data.results.length).toBeGreaterThan(0);
  });

  it('GET /api/location/reverse validates lat/lng and returns 400 when missing', async () => {
    const badRes = await workerApp.request('http://localhost/api/location/reverse', {}, mockEnv);
    expect(badRes.status).toBe(400);

    const okRes = await workerApp.request('http://localhost/api/location/reverse?lat=22.7244&lng=75.8839', {}, mockEnv);
    expect(okRes.status).toBe(200);
    const data = await okRes.json();
    expect(data.address).toBeDefined();
  });

  it('GET /api/location/pincode/:pin validates Indian PIN codes and rejects invalid ones', async () => {
    const badRes = await workerApp.request('http://localhost/api/location/pincode/01234', {}, mockEnv);
    expect(badRes.status).toBe(400);

    const mumbaiRes = await workerApp.request('http://localhost/api/location/pincode/400001', {}, mockEnv);
    expect(mumbaiRes.status).toBe(200);
    const mumbai = await mumbaiRes.json();
    expect(mumbai.pincode).toBe('400001');
    expect(mumbai.isServiceable).toBe(false);
    expect(mumbai.isLocalHyperlocal).toBe(false);
    expect(mumbai.estimatedDeliveryText).toContain('Outside Indore');

    const indoreRes = await workerApp.request('http://localhost/api/location/pincode/452001', {}, mockEnv);
    expect(indoreRes.status).toBe(200);
    const indore = await indoreRes.json();
    expect(indore.isServiceable).toBe(true);
    expect(indore.isLocalHyperlocal).toBe(true);
  });

  it('GET /api/customer/addresses rejects unauthenticated requests with 401', async () => {
    const res = await workerApp.request('http://localhost/api/customer/addresses', {}, mockEnv);
    expect(res.status).toBe(401);
  });

  it('GET /api/customer/cart rejects unauthenticated requests with 401', async () => {
    const res = await workerApp.request('http://localhost/api/customer/cart', {}, mockEnv);
    expect(res.status).toBe(401);
  });

  it('POST /api/customer/delivery/quote returns 400 when storeIds is missing', async () => {
    const res = await workerApp.request('http://localhost/api/customer/delivery/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }, mockEnv);
    expect(res.status).toBe(400);
  });
});

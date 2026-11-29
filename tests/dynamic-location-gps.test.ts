import { describe, it, expect } from 'vitest';
import workerApp from '../server/src/worker';
import { DynamicLocationEngine } from '../server/src/core/locationEngine';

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

describe('Dynamic GPS-Based City & Locality Engine - Multi-City Verification', () => {
  it('correctly reverse geocodes Indore (Vijay Nagar)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 22.7533, longitude: 75.8937 });
    expect(loc.city.toLowerCase()).toBe('indore');
    expect(loc.locality.toLowerCase()).toContain('vijay nagar');
    expect(loc.pincode).toBe('452010');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Bhopal (MP Nagar)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 23.2332, longitude: 77.4338 });
    expect(loc.city.toLowerCase()).toBe('bhopal');
    expect(loc.locality.toLowerCase()).toContain('mp nagar');
    expect(loc.pincode).toBe('462011');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Delhi (Rohini)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 28.7159, longitude: 77.1147 });
    expect(loc.city.toLowerCase()).toBe('delhi');
    expect(loc.locality.toLowerCase()).toContain('rohini');
    expect(loc.pincode).toBe('110085');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Mumbai (Andheri West)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 19.1363, longitude: 72.8277 });
    expect(loc.city.toLowerCase()).toBe('mumbai');
    expect(loc.locality.toLowerCase()).toContain('andheri');
    expect(loc.pincode).toBe('400053');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Bengaluru (Koramangala)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 12.9352, longitude: 77.6245 });
    expect(loc.city.toLowerCase()).toBe('bengaluru');
    expect(loc.locality.toLowerCase()).toContain('koramangala');
    expect(loc.pincode).toBe('560034');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Kolkata (Salt Lake)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 22.5800, longitude: 88.4200 });
    expect(loc.city.toLowerCase()).toBe('kolkata');
    expect(loc.locality.toLowerCase()).toContain('salt lake');
    expect(loc.pincode).toBe('700091');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Lucknow (Gomti Nagar)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 26.8500, longitude: 80.9928 });
    expect(loc.city.toLowerCase()).toBe('lucknow');
    expect(loc.locality.toLowerCase()).toContain('gomti nagar');
    expect(loc.pincode).toBe('226010');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Gwalior (Lashkar)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 26.2045, longitude: 78.1585 });
    expect(loc.city.toLowerCase()).toBe('gwalior');
    expect(loc.locality.toLowerCase()).toContain('lashkar');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('correctly reverse geocodes Jabalpur (Civil Lines)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 23.1678, longitude: 79.9532 });
    expect(loc.city.toLowerCase()).toBe('jabalpur');
    expect(loc.locality.toLowerCase()).toContain('civil lines');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('handles smaller towns and regional hubs (Rau)', async () => {
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 22.6322, longitude: 75.8078 });
    expect(loc.locality.toLowerCase()).toContain('rau');
    expect(loc.pincode).toBe('453331');
    expect(loc.isInsideIndia).toBe(true);
  });

  it('identifies international coordinates as outside India and unserviceable', async () => {
    // London coordinates (51.5074, -0.1278)
    const loc = await DynamicLocationEngine.reverseGeocode({ latitude: 51.5074, longitude: -0.1278 });
    expect(loc.isInsideIndia).toBe(false);
    expect(loc.isServiceable).toBe(false);
    expect(loc.countryCode).toBe('XX');
  });

  it('searches locations across India by query string', async () => {
    const resultsBengaluru = await DynamicLocationEngine.searchAddresses('Koramangala');
    expect(resultsBengaluru.length).toBeGreaterThan(0);
    expect(resultsBengaluru[0].city).toBe('Bengaluru');

    const resultsDelhi = await DynamicLocationEngine.searchAddresses('Rohini');
    expect(resultsDelhi.length).toBeGreaterThan(0);
    expect(resultsDelhi[0].city).toBe('Delhi');

    const resultsIndore = await DynamicLocationEngine.searchAddresses('452010');
    expect(resultsIndore.length).toBeGreaterThan(0);
    expect(resultsIndore[0].pincode).toBe('452010');
  });
});

describe('Worker Location Endpoints & Cart Safety Validation', () => {
  it('GET /api/location/reverse returns 200 with geocoded city and state', async () => {
    const res = await workerApp.request(
      'http://localhost/api/location/reverse?lat=12.9352&lng=77.6245',
      {},
      mockEnv
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.address).toBeDefined();
    expect(data.address.city).toBe('Bengaluru');
    expect(data.address.isInsideIndia).toBe(true);
  });

  it('GET /api/location/search?q=mumbai returns matching Mumbai areas', async () => {
    const res = await workerApp.request(
      'http://localhost/api/location/search?q=mumbai',
      {},
      mockEnv
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.results)).toBe(true);
    expect(data.results.length).toBeGreaterThan(0);
    expect(data.results.some((r: any) => r.city.toLowerCase() === 'mumbai')).toBe(true);
  });

  it('POST /api/location/validate-cart preserves items and reports out-of-zone stores', async () => {
    const payload = {
      items: [
        { productId: 'prod-1', storeId: 'store-indore-1' },
        { productId: 'prod-2', storeId: 'store-indore-2' }
      ],
      lat: 28.6139, // Delhi coordinates
      lng: 77.2090,
      city: 'Delhi'
    };

    const res = await workerApp.request(
      'http://localhost/api/location/validate-cart',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      },
      mockEnv
    );

    expect(res.status).toBe(200);
    const data = await res.json();
    // Validate that items are evaluated and cart safety message is delivered
    expect(data.message).toBeDefined();
    expect(typeof data.isAllServiceable).toBe('boolean');
    expect(typeof data.unserviceableCount).toBe('number');
  });
});

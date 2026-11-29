import { describe, it, expect } from 'vitest';
import { APP_CATALOGUE_FALLBACK, AppStaticMeta } from '../client/src/views/apps/AppsPortalView';
import { APP_CATALOGUE_META, VALID_APP_TYPES } from '../server/src/workerRoutes/appReleases';

describe('EveryBazaar App Download Centre - Static Catalogue & Integrity', () => {
  it('guarantees all four core applications are present in client fallback catalogue', () => {
    expect(APP_CATALOGUE_FALLBACK).toHaveLength(4);

    const appTypes = APP_CATALOGUE_FALLBACK.map((a) => a.appType);
    expect(appTypes).toContain('CUSTOMER');
    expect(appTypes).toContain('SELLER');
    expect(appTypes).toContain('DELIVERY_PARTNER');
    expect(appTypes).toContain('WHOLESALER');
  });

  it('guarantees Customer App has all required features and proper package identifier', () => {
    const customerApp = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'CUSTOMER')!;
    expect(customerApp).toBeDefined();
    expect(customerApp.appName).toBe('EveryBazaar Customer App');
    expect(customerApp.packageId).toBe('com.everybazaar.customer');
    expect(customerApp.features.some((f) => f.toLowerCase().includes('shop products'))).toBe(true);
    expect(customerApp.features.some((f) => f.toLowerCase().includes('local'))).toBe(true);
    expect(customerApp.features.some((f) => f.toLowerCase().includes('track'))).toBe(true);
  });

  it('guarantees Seller App has all required store management features', () => {
    const sellerApp = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'SELLER')!;
    expect(sellerApp).toBeDefined();
    expect(sellerApp.appName).toBe('EveryBazaar Seller App');
    expect(sellerApp.packageId).toBe('com.everybazaar.seller');
    expect(sellerApp.features.some((f) => f.toLowerCase().includes('manage store'))).toBe(true);
    expect(sellerApp.features.some((f) => f.toLowerCase().includes('catalogue') || f.toLowerCase().includes('product'))).toBe(true);
    expect(sellerApp.features.some((f) => f.toLowerCase().includes('inventory') || f.toLowerCase().includes('stock'))).toBe(true);
    expect(sellerApp.features.some((f) => f.toLowerCase().includes('order'))).toBe(true);
    expect(sellerApp.features.some((f) => f.toLowerCase().includes('sales') || f.toLowerCase().includes('settlement'))).toBe(true);
  });

  it('guarantees Delivery Partner App has dispatch and earnings features', () => {
    const deliveryApp = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'DELIVERY_PARTNER')!;
    expect(deliveryApp).toBeDefined();
    expect(deliveryApp.appName).toBe('EveryBazaar Delivery Partner App');
    expect(deliveryApp.packageId).toBe('com.everybazaar.delivery');
    expect(deliveryApp.features.some((f) => f.toLowerCase().includes('delivery assignment'))).toBe(true);
    expect(deliveryApp.features.some((f) => f.toLowerCase().includes('pickup'))).toBe(true);
    expect(deliveryApp.features.some((f) => f.toLowerCase().includes('navigation') || f.toLowerCase().includes('route'))).toBe(true);
    expect(deliveryApp.features.some((f) => f.toLowerCase().includes('earning'))).toBe(true);
  });

  it('guarantees Wholesaler App has B2B bulk pricing and MOQ features', () => {
    const wholesalerApp = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'WHOLESALER')!;
    expect(wholesalerApp).toBeDefined();
    expect(wholesalerApp.appName).toBe('EveryBazaar Wholesaler App');
    expect(wholesalerApp.packageId).toBe('com.everybazaar.wholesale');
    expect(wholesalerApp.features.some((f) => f.toLowerCase().includes('wholesale'))).toBe(true);
    expect(wholesalerApp.features.some((f) => f.toLowerCase().includes('moq'))).toBe(true);
    expect(wholesalerApp.features.some((f) => f.toLowerCase().includes('tier') || f.toLowerCase().includes('pricing'))).toBe(true);
    expect(wholesalerApp.features.some((f) => f.toLowerCase().includes('bulk order'))).toBe(true);
  });

  it('verifies server app release catalogue alignment with client static metadata', () => {
    for (const type of VALID_APP_TYPES) {
      const serverMeta = APP_CATALOGUE_META[type];
      const clientMeta = APP_CATALOGUE_FALLBACK.find((a) => a.appType === type);

      expect(clientMeta).toBeDefined();
      expect(serverMeta.appName).toBe(clientMeta!.appName);
      expect(serverMeta.packageId).toBe(clientMeta!.packageId);
      expect(serverMeta.iconPath).toBe(clientMeta!.iconPath);
    }
  });

  it('guarantees dedicated official app identities and accent color harmony', () => {
    const seller = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'SELLER')!;
    const delivery = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'DELIVERY_PARTNER')!;
    const wholesaler = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'WHOLESALER')!;
    const customer = APP_CATALOGUE_FALLBACK.find((a) => a.appType === 'CUSTOMER')!;

    // Official dedicated icons
    expect(seller.iconPath).toBe('/brand/apps/EveryBazaar-Seller-App.png');
    expect(delivery.iconPath).toBe('/brand/apps/EveryBazaar-Delivery-Partner-App.png');
    expect(wholesaler.iconPath).toBe('/brand/apps/EveryBazaar-Wholesaler-App.png');
    expect(customer.iconPath).toBe('/brand/apps/EveryBazaar-Customer-App-Icon.png');

    // Dedicated color schemes
    expect(seller.accentBg).toContain('purple');
    expect(delivery.accentBg).toContain('emerald');
    expect(wholesaler.accentBg).toContain('amber');
  });

  it('verifies non-empty description, valid icon path, and non-empty features for all cards', () => {
    for (const app of APP_CATALOGUE_FALLBACK) {
      expect(app.description.length).toBeGreaterThan(20);
      expect(app.features.length).toBeGreaterThanOrEqual(4);
      expect(app.iconPath).toMatch(/^\/brand\/.*\.(png|svg|webp)$/);
      expect(app.badge.length).toBeGreaterThan(3);
    }
  });
});

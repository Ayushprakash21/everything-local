import { execSync } from 'node:child_process';

/**
 * Phase 25 — Repeatable, Idempotent Staging QA Demo Cleanup
 *
 * Strictly targets ONLY QA-generated orders/carts owned by `demo21-cust-%`
 * where `id NOT LIKE 'demo21-%'`. Preserves:
 * - All 500+ Phase 21 synthetic demo products (`demo21-%`)
 * - All 20 fictional demo merchants & stores (`demo21-%`)
 * - All 5 demo customers, 5 demo riders, and seeded `demo21-addr-01`
 * - All 100 Phase 21 seeded demo orders (`id LIKE 'demo21-%'`)
 * - All LIVE products, stores, and orders
 *
 * NEVER touches production. Hardcoded to `--env staging` on `everybazaar-staging-db`.
 */

function runD1(sql: string) {
  const oneLine = sql.replace(/\s+/g, ' ').trim();
  const cmd = `npx wrangler d1 execute everybazaar-staging-db --remote --env staging --json --command "${oneLine}"`;
  const raw = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const parsed = JSON.parse(raw);
  return parsed[0]?.results ?? [];
}

function getBaselineCounts() {
  const rows = runD1(`
    SELECT
      (SELECT COUNT(*) FROM Product WHERE environment='DEMO') AS demo_products,
      (SELECT COUNT(*) FROM Product WHERE environment='LIVE') AS live_products,
      (SELECT COUNT(*) FROM Store WHERE id LIKE 'demo21-%') AS demo_stores,
      (SELECT COUNT(*) FROM Store WHERE id NOT LIKE 'demo21-%') AS live_stores,
      (SELECT COUNT(*) FROM User WHERE id LIKE 'demo21-merch-%') AS demo_merchants,
      (SELECT COUNT(*) FROM User WHERE id LIKE 'demo21-cust-%') AS demo_customers,
      (SELECT COUNT(*) FROM User WHERE id LIKE 'demo21-rider-%') AS demo_riders,
      (SELECT COUNT(*) FROM ParentOrder WHERE id LIKE 'demo21-%') AS seeded_demo_orders,
      (SELECT COUNT(*) FROM ParentOrder WHERE customerId LIKE 'demo21-cust-%' AND id NOT LIKE 'demo21-%') AS qa_demo_orders,
      (SELECT COUNT(*) FROM CustomerAddress WHERE userId LIKE 'demo21-cust-%') AS demo_addresses,
      (SELECT COUNT(*) FROM Cart WHERE userId LIKE 'demo21-cust-%') AS demo_carts
  `);
  return rows[0];
}

function main() {
  const before = getBaselineCounts();
  console.log('BEFORE_CLEANUP:', JSON.stringify(before));

  // Identify QA ParentOrders explicitly by demo customer ownership + non-seeded UUID id
  const qaOrders = runD1(
    `SELECT id, orderNumber, customerId FROM ParentOrder WHERE customerId LIKE 'demo21-cust-%' AND id NOT LIKE 'demo21-%';`
  );
  console.log('QA_ORDERS_IDENTIFIED:', qaOrders.length);

  if (qaOrders.length > 0) {
    // Delete dependent records scoped strictly to those QA ParentOrder IDs
    const subQuery = `SELECT id FROM ParentOrder WHERE customerId LIKE 'demo21-cust-%' AND id NOT LIKE 'demo21-%'`;
    const childSubQuery = `SELECT id FROM MerchantChildOrder WHERE parentOrderId IN (${subQuery})`;
    const taskSubQuery = `SELECT id FROM DeliveryTask WHERE parentOrderId IN (${subQuery})`;

    runD1(`DELETE FROM RiderEarningLedger WHERE deliveryTaskId IN (${taskSubQuery});`);
    runD1(`DELETE FROM DeliveryTask WHERE parentOrderId IN (${subQuery});`);
    runD1(`DELETE FROM MerchantChildOrderItem WHERE merchantOrderId IN (${childSubQuery});`);
    runD1(`DELETE FROM MerchantChildOrder WHERE parentOrderId IN (${subQuery});`);
    runD1(`DELETE FROM ParentOrder WHERE customerId LIKE 'demo21-cust-%' AND id NOT LIKE 'demo21-%';`);
  }

  // Clear demo customer carts left behind by QA runs
  runD1(`DELETE FROM CartItem WHERE cartId IN (SELECT id FROM Cart WHERE userId LIKE 'demo21-cust-%');`);
  runD1(`DELETE FROM Cart WHERE userId LIKE 'demo21-cust-%';`);

  const after = getBaselineCounts();
  console.log('AFTER_CLEANUP:', JSON.stringify(after));
}

main();

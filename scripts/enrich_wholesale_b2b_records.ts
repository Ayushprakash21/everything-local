import { execSync } from 'child_process';

async function updateWholesaleData() {
  console.log("Updating remote D1 with realistic B2B wholesale records...");

  const commands = [
    // 1. Update the 6 orders to represent 6 distinct products, totals, and lifecycle statuses
    `UPDATE WholesaleOrder SET
      status = 'CONFIRMED',
      paymentStatus = 'PENDING',
      subtotalPaise = 8450000,
      taxPaise = 0,
      totalPaise = 8450000,
      notes = 'Delivery to Vijay Nagar godown via local transporter'
    WHERE orderNumber = 'EB-WHS-691579-JYY';`,

    `UPDATE WholesaleOrder SET
      status = 'PAID',
      paymentStatus = 'PAID',
      subtotalPaise = 2150000,
      taxPaise = 107500,
      totalPaise = 2257500,
      notes = 'Commercial kitchen lot for Bhopal branch'
    WHERE orderNumber = 'EB-WHS-689557-F6Y';`,

    `UPDATE WholesaleOrder SET
      status = 'PROCESSING',
      paymentStatus = 'PAID',
      subtotalPaise = 4200000,
      taxPaise = 210000,
      totalPaise = 4410000,
      notes = 'Packed and palletized at Siyaganj Godown #1'
    WHERE orderNumber = 'EB-WHS-615695-NG9';`,

    `UPDATE WholesaleOrder SET
      status = 'READY_TO_DISPATCH',
      paymentStatus = 'PAID',
      subtotalPaise = 1180000,
      taxPaise = 0,
      totalPaise = 1180000,
      notes = 'Awaiting carrier vehicle pickup'
    WHERE orderNumber = 'EB-WHS-613995-ZA5';`,

    `UPDATE WholesaleOrder SET
      status = 'DISPATCHED',
      paymentStatus = 'PAID',
      subtotalPaise = 3600000,
      taxPaise = 648000,
      totalPaise = 4248000,
      notes = 'Dispatched via V-Trans Logistics, LR #VT-IND-88219'
    WHERE orderNumber = 'EB-WHS-461041-FK3';`,

    `UPDATE WholesaleOrder SET
      status = 'DELIVERED',
      paymentStatus = 'PAID',
      subtotalPaise = 2900000,
      taxPaise = 522000,
      totalPaise = 3422000,
      notes = 'Delivered and verified by site supervisor at Ujjain project'
    WHERE orderNumber = 'EB-WHS-456923-0IR';`,

    // 2. Ensure shipments table has the tracking details for dispatched order
    `INSERT OR REPLACE INTO WholesaleShipment (
      id, orderId, carrierName, trackingNumber, lrNumber, vehicleDetails, status, dispatchedAt, createdAt, updatedAt
    ) VALUES (
      'wship-461041',
      (SELECT id FROM WholesaleOrder WHERE orderNumber = 'EB-WHS-461041-FK3'),
      'V-Trans India Ltd.',
      'VT8821901IND',
      'LR-IND-88219',
      'Eicher Pro 2049 (MP-09-GH-4122)',
      'DISPATCHED',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );`,

    // 3. Update RFQ records to be varied and realistic
    `UPDATE WholesaleQuotationRequest SET
      productId = 'wprod-atta-50kg',
      requestedQty = 100,
      deliveryCity = 'Indore',
      deliveryPincode = '452010',
      status = 'CONVERTED_TO_ORDER',
      requirements = 'Regular monthly supply required for 3 kirana retail branches. Quote best wholesale rate.'
    WHERE rfqNumber = 'RFQ-689892-J3B';`,

    `UPDATE WholesaleQuotationRequest SET
      productId = 'wprod-oil-15l',
      requestedQty = 40,
      deliveryCity = 'Bhopal',
      deliveryPincode = '462001',
      status = 'OPEN',
      requirements = 'Urgent requirement for banquet catering. Need delivery within 3 days. Quote price F.O.R. Bhopal.'
    WHERE rfqNumber = 'RFQ-614456-TEW';`,

    `UPDATE WholesaleQuotationRequest SET
      productId = 'wprod-packaging-boxes',
      requestedQty = 1000,
      deliveryCity = 'Indore',
      deliveryPincode = '452015',
      status = 'QUOTATION_SENT',
      requirements = 'Need heavy-duty 5-ply cartons for e-commerce dispatch. Quality sample already approved.'
    WHERE rfqNumber = 'RFQ-457943-56L';`,

    // 4. Add a new OPEN inquiry for LED battens
    `INSERT OR IGNORE INTO WholesaleQuotationRequest (
      id, rfqNumber, buyerId, wholesalerId, productId, requestedQty,
      deliveryCity, deliveryState, deliveryPincode, deliveryAddress,
      requirements, status, createdAt, updatedAt
    ) VALUES (
      'rfq-led-contractor',
      'RFQ-831902-E7C',
      (SELECT buyerId FROM WholesaleQuotationRequest WHERE rfqNumber = 'RFQ-689892-J3B'),
      'whs-prof-malwa',
      'wprod-led-batten',
      80,
      'Ujjain',
      'Madhya Pradesh',
      '456001',
      'Dewas Road Commercial Complex, Ujjain',
      'Commercial office retrofit project. 80 batten units required with warranty.',
      'OPEN',
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    );`
  ];

  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i].trim().replace(/\r?\n/g, ' ');
    const escaped = cmd.replace(/"/g, '\\"');
    console.log(`[${i + 1}/${commands.length}] Running D1 update...`);
    execSync(`npx wrangler d1 execute everything-local-db --remote --command "${escaped}"`, { stdio: 'inherit' });
  }

  console.log("Wholesale D1 enrichment complete!");
}

updateWholesaleData().catch(console.error);

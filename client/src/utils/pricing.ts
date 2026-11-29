/**
 * Centralized Pricing & Delivery Fee Calculation Engine for EveryBazaar
 * 
 * Guarantees:
 * 1. Valid non-negative integer paise across all calculations.
 * 2. Absolute protection against NaN, null, undefined, and negative amounts.
 * 3. Consistent pricing across checkout drawer, order summaries, and payment transactions.
 * 4. Immediate recalculation upon tier, store, quantity, or location mutations.
 */

export type DeliveryTierCode = 'EXPRESS_20' | 'PRIORITY_40' | 'STANDARD_60' | 'SCHEDULED_120';

export interface DeliveryTierConfig {
  code: DeliveryTierCode;
  title: string;
  subtitle: string;
  baseDeliveryFeePaise: number;
  targetMinutes: number;
  maxDistanceKm: number;
  maxStoreCount: number;
}

export const DELIVERY_TIER_CONFIGS: Record<DeliveryTierCode, DeliveryTierConfig> = {
  EXPRESS_20: {
    code: 'EXPRESS_20',
    title: '15-20 Min Express',
    subtitle: 'Guaranteed 20m SLA',
    baseDeliveryFeePaise: 4900, // ₹49.00
    targetMinutes: 20,
    maxDistanceKm: 3.0,
    maxStoreCount: 2
  },
  PRIORITY_40: {
    code: 'PRIORITY_40',
    title: '30-40 Min Priority',
    subtitle: 'Direct Rider Dispatch',
    baseDeliveryFeePaise: 3500, // ₹35.00
    targetMinutes: 40,
    maxDistanceKm: 4.5,
    maxStoreCount: 4
  },
  STANDARD_60: {
    code: 'STANDARD_60',
    title: '45-60 Min Standard',
    subtitle: 'Value Consolidated',
    baseDeliveryFeePaise: 2500, // ₹25.00 (Configured Standard Delivery Price)
    targetMinutes: 60,
    maxDistanceKm: 6.0,
    maxStoreCount: 10
  },
  SCHEDULED_120: {
    code: 'SCHEDULED_120',
    title: '2 Hours Eco Slotted',
    subtitle: 'Lowest Delivery Fee',
    baseDeliveryFeePaise: 1500, // ₹15.00 (Eco)
    targetMinutes: 120,
    maxDistanceKm: 10.0,
    maxStoreCount: 10
  }
};

export const MULTI_STORE_SURCHARGE_PER_EXTRA_STORE_PAISE = 1500; // ₹15.00 per additional merchant pickup stop

export interface CheckoutPricingInput {
  itemsSubtotalPaise: number;
  selectedTier: DeliveryTierCode | string;
  activeQuote?: any;
  distinctStoreCount: number;
}

export interface CheckoutPricingResult {
  itemsSubtotalPaise: number;
  baseDeliveryFeePaise: number;
  multiStoreSurchargePaise: number;
  distanceSurchargePaise: number;
  prioritySurchargePaise: number;
  weightSurchargePaise: number;
  totalDeliveryChargePaise: number;
  totalPayablePaise: number;
  isValid: boolean;
  pricingError: string | null;
}

/**
 * Validates and safely converts any input value to an integer paise amount.
 */
function safePaise(val: unknown, fallback: number = 0): { value: number; isCorrupt: boolean } {
  if (typeof val === 'number' && Number.isFinite(val) && !Number.isNaN(val) && val >= 0) {
    return { value: Math.round(val), isCorrupt: false };
  }
  return { value: fallback, isCorrupt: true };
}

/**
 * Calculates unified checkout pricing.
 * Ensures consistent values across all components and prevents ₹NaN rendering.
 */
export function calculateCheckoutPricing(input: CheckoutPricingInput): CheckoutPricingResult {
  // 1. Validate items subtotal
  const subtotalCheck = safePaise(input.itemsSubtotalPaise, 0);
  if (subtotalCheck.isCorrupt) {
    console.warn('[PricingEngine] Invalid subtotal provided:', input.itemsSubtotalPaise);
    return {
      itemsSubtotalPaise: 0,
      baseDeliveryFeePaise: 0,
      multiStoreSurchargePaise: 0,
      distanceSurchargePaise: 0,
      prioritySurchargePaise: 0,
      weightSurchargePaise: 0,
      totalDeliveryChargePaise: 0,
      totalPayablePaise: 0,
      isValid: false,
      pricingError: 'Invalid cart subtotal. Please refresh your cart.'
    };
  }

  // 2. Resolve Tier Configuration
  const tierKey = (input.selectedTier || 'STANDARD_60') as DeliveryTierCode;
  const config = DELIVERY_TIER_CONFIGS[tierKey] || DELIVERY_TIER_CONFIGS.STANDARD_60;

  // 3. Resolve Base Delivery Fee
  let baseDeliveryFeePaise = config.baseDeliveryFeePaise;
  let distanceSurchargePaise = 0;
  let prioritySurchargePaise = 0;
  let weightSurchargePaise = 0;
  let quoteReportedExtraStops: number | null = null;

  if (input.activeQuote && typeof input.activeQuote === 'object') {
    const q = input.activeQuote;
    const p = q.pricing || {};

    // Support both canonical and legacy field names safely
    const rawBase = p.basePaise ?? p.baseFeePaise ?? p.baseDeliveryPaise ?? q.baseFee;
    if (typeof rawBase === 'number' && Number.isFinite(rawBase) && rawBase >= 0) {
      baseDeliveryFeePaise = Math.round(rawBase);
    }

    const rawDistance = p.distancePaise ?? p.distanceFeePaise ?? p.distanceChargePaise;
    if (typeof rawDistance === 'number' && Number.isFinite(rawDistance) && rawDistance >= 0) {
      distanceSurchargePaise = Math.round(rawDistance);
    }

    const rawPriority = p.prioritySurchargePaise;
    if (typeof rawPriority === 'number' && Number.isFinite(rawPriority) && rawPriority >= 0) {
      prioritySurchargePaise = Math.round(rawPriority);
    }

    const rawWeight = p.weightSurchargePaise;
    if (typeof rawWeight === 'number' && Number.isFinite(rawWeight) && rawWeight >= 0) {
      weightSurchargePaise = Math.round(rawWeight);
    }

    const rawExtra = p.extraPickupStopPaise ?? p.additionalPickupChargePaise;
    if (typeof rawExtra === 'number' && Number.isFinite(rawExtra) && rawExtra >= 0) {
      quoteReportedExtraStops = Math.round(rawExtra);
    }
  }

  // 4. Multi-Store Surcharge calculation (₹15 per extra store stop beyond 1st store)
  const storesCount = Math.max(1, input.distinctStoreCount || 1);
  const extraStops = Math.max(0, storesCount - 1);
  const calculatedMultiStoreSurcharge = extraStops * MULTI_STORE_SURCHARGE_PER_EXTRA_STORE_PAISE;
  const multiStoreSurchargePaise =
    quoteReportedExtraStops !== null && quoteReportedExtraStops >= 0
      ? quoteReportedExtraStops
      : calculatedMultiStoreSurcharge;

  // 5. Total Delivery Charge
  const totalDeliveryChargePaise =
    baseDeliveryFeePaise +
    multiStoreSurchargePaise +
    distanceSurchargePaise +
    prioritySurchargePaise +
    weightSurchargePaise;

  // 6. Total Payable
  const totalPayablePaise = subtotalCheck.value + totalDeliveryChargePaise;

  // 7. Strict Validation: ensure all amounts are valid finite non-negative numbers
  const amounts = [
    subtotalCheck.value,
    baseDeliveryFeePaise,
    multiStoreSurchargePaise,
    distanceSurchargePaise,
    prioritySurchargePaise,
    weightSurchargePaise,
    totalDeliveryChargePaise,
    totalPayablePaise
  ];

  const hasInvalidAmount = amounts.some(
    (v) => typeof v !== 'number' || !Number.isFinite(v) || Number.isNaN(v) || v < 0
  );

  if (hasInvalidAmount) {
    console.error('[PricingEngine] Invalid pricing calculation detected:', {
      itemsSubtotalPaise: subtotalCheck.value,
      baseDeliveryFeePaise,
      multiStoreSurchargePaise,
      totalDeliveryChargePaise,
      totalPayablePaise
    });
    return {
      itemsSubtotalPaise: subtotalCheck.value,
      baseDeliveryFeePaise,
      multiStoreSurchargePaise,
      distanceSurchargePaise,
      prioritySurchargePaise,
      weightSurchargePaise,
      totalDeliveryChargePaise: 0,
      totalPayablePaise: 0,
      isValid: false,
      pricingError: 'Delivery calculation error. Please select a delivery option or refresh.'
    };
  }

  return {
    itemsSubtotalPaise: subtotalCheck.value,
    baseDeliveryFeePaise,
    multiStoreSurchargePaise,
    distanceSurchargePaise,
    prioritySurchargePaise,
    weightSurchargePaise,
    totalDeliveryChargePaise,
    totalPayablePaise,
    isValid: true,
    pricingError: null
  };
}

/**
 * Computes display fee for a specific tier pill, incorporating active quote or tier default.
 */
export function getTierDisplayPricePaise(
  tierCode: DeliveryTierCode,
  quotes: any[],
  distinctStoreCount: number
): number {
  const quote = Array.isArray(quotes)
    ? quotes.find((q) => q.tier === tierCode || q.tierCode === tierCode)
    : undefined;

  const result = calculateCheckoutPricing({
    itemsSubtotalPaise: 0,
    selectedTier: tierCode,
    activeQuote: quote,
    distinctStoreCount
  });

  return result.totalDeliveryChargePaise;
}

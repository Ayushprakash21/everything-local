package com.ayushp0021.everythinglocal.core.common

/**
 * Shared business rule markers.
 *
 * IMPORTANT: Do NOT treat client constants as authoritative over backend responses.
 * Always display server-returned totals, shortfallPaise, meetsMinimumOrderValue,
 * deliveryFeePaise, and commissionPaise when available.
 *
 * See BUSINESS_RULE_DISCREPANCY_REGISTER.md for unresolved discrepancies between
 * specification (MOV ₹199, delivery ₹25, commission 5%) and existing web/Android code
 * (MOV ₹299, 4-tier delivery quote, commission 3.5%).
 */
object RetailRuleDefaults {
    const val SPEC_INTENDED_MOV_PAISE: Int = 19_900
    const val SPEC_INTENDED_DELIVERY_FEE_PAISE: Int = 2_500
    const val SPEC_INTENDED_COMMISSION_PCT: Double = 5.0

    /** Value currently observed in web CartContext / CartCheckoutDrawer pending Worker verification. */
    const val OBSERVED_CLIENT_MOV_PAISE: Int = 29_900
}

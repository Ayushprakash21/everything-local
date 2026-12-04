package com.ayushp0021.everythinglocal.wholesaler

import com.ayushp0021.everythinglocal.core.models.WholesaleOrderDto
import com.ayushp0021.everythinglocal.core.models.WholesaleRfqDto
import org.junit.Assert.*
import org.junit.Test

class WholesalerUnitTest {
    @Test
    fun `default ui state starts logged out with empty lists`() {
        val state = WholesalerUiState()
        assertFalse(state.isLoggedIn)
        assertFalse(state.isDemoMode)
        assertNull(state.profile)
        assertTrue(state.products.isEmpty())
        assertTrue(state.orders.isEmpty())
        assertTrue(state.rfqs.isEmpty())
    }

    @Test
    fun `demo account email or demo21 prefix triggers demo mode`() {
        val isDemo: (String, String) -> Boolean = { id, email ->
            id.startsWith("demo21-") || email.endsWith("@demo.everybazaar.local", ignoreCase = true)
        }
        assertTrue(isDemo("demo21-wholesaler-01", "demo-wholesaler-01@demo.everybazaar.local"))
        assertTrue(isDemo("u-123", "buyer@demo.everybazaar.local"))
        assertFalse(isDemo("live-user-1", "merchant@indore.in"))
    }

    @Test
    fun `pending orders and open rfq counts filter accurately`() {
        val orders = listOf(
            WholesaleOrderDto(id = "o1", orderNumber = "W1", status = "CONFIRMED"),
            WholesaleOrderDto(id = "o2", orderNumber = "W2", status = "DELIVERED"),
            WholesaleOrderDto(id = "o3", orderNumber = "W3", status = "READY_TO_DISPATCH")
        )
        val rfqs = listOf(
            WholesaleRfqDto(id = "r1", rfqNumber = "RFQ1", requestedQty = 10, deliveryCity = "Indore", deliveryPincode = "452001", status = "OPEN"),
            WholesaleRfqDto(id = "r2", rfqNumber = "RFQ2", requestedQty = 20, deliveryCity = "Indore", deliveryPincode = "452001", status = "REJECTED")
        )
        val pendingOrders = orders.count {
            it.status in listOf("PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY_TO_DISPATCH")
        }
        val openRfqs = rfqs.count { it.status == "OPEN" }
        assertEquals(2, pendingOrders)
        assertEquals(1, openRfqs)
    }
}

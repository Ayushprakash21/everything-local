package com.ayushp0021.everythinglocal

import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.data.CustomerLogic
import com.ayushp0021.everythinglocal.data.DISPLAY_FALLBACK_MOV_PAISE
import org.junit.Assert.*
import org.junit.Test

class CustomerLogicTest {

    private fun product(id: String, storeId: String, storeName: String, price: Int, mrp: Int = price, category: String = "grocery") =
        Product(
            id = id,
            storeId = storeId,
            name = "Item $id",
            category = category,
            mrpPaise = mrp,
            pricePaise = price,
            stock = 10,
            isAvailable = true,
            store = Store(id = storeId, name = storeName)
        )

    @Test
    fun groupCartByStore_separatesItemsAndComputesSubtotals() {
        val p1 = product("p1", "s1", "Kirana One", 10000)
        val p2 = product("p2", "s2", "Fresh Dairy", 5000)
        val p3 = product("p3", "s1", "Kirana One", 2500)
        val cart = Cart(
            id = "c1",
            items = listOf(
                CartItem(id = "i1", productId = "p1", product = p1, quantity = 2, unitPricePaise = 10000),
                CartItem(id = "i2", productId = "p2", product = p2, quantity = 1, unitPricePaise = 5000),
                CartItem(id = "i3", productId = "p3", product = p3, quantity = 3, unitPricePaise = 2500)
            )
        )

        val groups = CustomerLogic.groupCartByStore(cart)
        assertEquals(2, groups.size)
        assertEquals("s1", groups[0].storeId)
        assertEquals("Kirana One", groups[0].storeName)
        assertEquals(27500, groups[0].subtotalPaise)
        assertEquals(2, groups[0].items.size)
        assertEquals("s2", groups[1].storeId)
        assertEquals(5000, groups[1].subtotalPaise)
    }

    @Test
    fun computeCartSnapshot_prefersServerAuthoritativeMovValues() {
        val p1 = product("p1", "s1", "Store A", 15000)
        val res = CartResponse(
            cart = Cart(items = listOf(CartItem(id = "i1", productId = "p1", product = p1, quantity = 1, unitPricePaise = 15000))),
            subtotalPaise = 15000,
            shortfallPaise = 4900, // Server says ₹199 MOV, not ₹299 fallback
            meetsMinimumOrderValue = false
        )

        val snap = CustomerLogic.computeCartSnapshot(res)
        assertTrue(snap.isServerMovAuthoritative)
        assertEquals(15000, snap.subtotalPaise)
        assertEquals(4900, snap.shortfallPaise)
        assertFalse(snap.meetsMinimumOrderValue)
    }

    @Test
    fun computeCartSnapshot_usesDisplayFallbackWhenServerOmitsMov() {
        val p1 = product("p1", "s1", "Store A", 20000)
        val res = CartResponse(
            cart = Cart(items = listOf(CartItem(id = "i1", productId = "p1", product = p1, quantity = 1, unitPricePaise = 20000)))
        )

        val snap = CustomerLogic.computeCartSnapshot(res)
        assertFalse(snap.isServerMovAuthoritative)
        assertEquals(20000, snap.subtotalPaise)
        assertEquals(DISPLAY_FALLBACK_MOV_PAISE - 20000, snap.shortfallPaise)
        assertFalse(snap.meetsMinimumOrderValue)
    }

    @Test
    fun selectBestFeasibleTier_skipsUnfeasibleExpressTier() {
        val quotes = listOf(
            DeliveryTierQuote(tier = "EXPRESS_20", feasible = false, unfeasibleReason = "Beyond 2 km"),
            DeliveryTierQuote(tier = "PRIORITY_40", feasible = true),
            DeliveryTierQuote(tier = "STANDARD_60", feasible = true)
        )

        val selected = CustomerLogic.selectBestFeasibleTier(quotes, currentTier = "EXPRESS_20")
        assertEquals("PRIORITY_40", selected)
    }

    @Test
    fun selectBestFeasibleTier_keepsCurrentTierWhenFeasible() {
        val quotes = listOf(
            DeliveryTierQuote(tier = "EXPRESS_20", feasible = true),
            DeliveryTierQuote(tier = "STANDARD_60", feasible = true)
        )

        assertEquals("STANDARD_60", CustomerLogic.selectBestFeasibleTier(quotes, "STANDARD_60"))
    }

    @Test
    fun discountAndSavingsCalculations_handleEdgeCases() {
        assertEquals(20, CustomerLogic.calculateDiscountPercent(10000, 8000))
        assertEquals(2000, CustomerLogic.calculateSavingsPaise(10000, 8000))
        assertEquals(0, CustomerLogic.calculateDiscountPercent(0, 5000))
        assertEquals(0, CustomerLogic.calculateDiscountPercent(5000, 6000))
        assertEquals(0, CustomerLogic.calculateSavingsPaise(5000, 6000))
    }

    @Test
    fun deriveNotificationsFromOrders_prefersEventsAndSortsNewestFirst() {
        val orders = listOf(
            Order(
                id = "ord-1",
                orderNumber = "EB-101",
                status = "DELIVERED",
                store = Store(id = "s1", name = "Raj Grocery"),
                createdAt = "2026-01-01T10:00:00Z",
                events = listOf(
                    OrderEvent(id = "e1", status = "PLACED", note = "Order placed", createdAt = "2026-01-01T10:00:00Z"),
                    OrderEvent(id = "e2", status = "DELIVERED", note = "Handed to customer", createdAt = "2026-01-01T10:35:00Z")
                )
            ),
            Order(
                id = "ord-2",
                orderNumber = "EB-102",
                status = "PREPARING",
                store = Store(id = "s2", name = "Indore Bakery"),
                createdAt = "2026-01-02T09:00:00Z"
            )
        )

        val notifications = CustomerLogic.deriveNotificationsFromOrders(orders)
        assertEquals(3, notifications.size)
        assertEquals("EB-102", notifications[0].orderNumber)
        assertEquals("PREPARING", notifications[0].status)
        assertEquals("DELIVERED", notifications[1].status)
        assertEquals("PLACED", notifications[2].status)
    }

    @Test
    fun buildProductCategories_deduplicatesAndPrependsAll() {
        val products = listOf(
            product("1", "s1", "A", 1000, category = "grocery"),
            product("2", "s1", "A", 2000, category = "dairy"),
            product("3", "s1", "A", 3000, category = "grocery")
        )
        assertEquals(listOf("all", "grocery", "dairy"), CustomerLogic.buildProductCategories(products))
    }
}

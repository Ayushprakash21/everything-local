package com.ayushp0021.everythinglocal.data

import com.ayushp0021.everythinglocal.core.models.Cart
import com.ayushp0021.everythinglocal.core.models.CartItem
import com.ayushp0021.everythinglocal.core.models.CartResponse
import com.ayushp0021.everythinglocal.core.models.DeliveryTierQuote
import com.ayushp0021.everythinglocal.core.models.MultiStoreParentOrder
import com.ayushp0021.everythinglocal.core.models.Order
import com.ayushp0021.everythinglocal.core.models.Product
import kotlin.math.roundToInt

/**
 * Fallback MOV only used for client-side display when the backend omits
 * `meetsMinimumOrderValue` / `shortfallPaise`. Server values always take priority.
 */
const val DISPLAY_FALLBACK_MOV_PAISE = 29900

data class CartStoreGroup(
    val storeId: String,
    val storeName: String,
    val items: List<CartItem>,
    val subtotalPaise: Int
)

data class CartSnapshot(
    val cart: Cart = Cart(),
    val subtotalPaise: Int = 0,
    val shortfallPaise: Int = 0,
    val meetsMinimumOrderValue: Boolean = false,
    val isServerMovAuthoritative: Boolean = false
)

data class OrderConfirmationData(
    val orderNumber: String,
    val status: String,
    val itemSubtotalPaise: Int,
    val deliveryFeePaise: Int,
    val totalAmountPaise: Int,
    val deliveryPriorityTier: String? = null,
    val deliveryAddress: String? = null,
    val parentOrder: MultiStoreParentOrder? = null,
    val childOrders: List<Order> = emptyList(),
    val singleOrder: Order? = null,
    val message: String? = null
)

data class CustomerNotificationItem(
    val id: String,
    val orderId: String,
    val orderNumber: String,
    val title: String,
    val body: String,
    val status: String,
    val timestamp: String
)

data class NotificationPreferences(
    val orderUpdatesEnabled: Boolean = true,
    val deliveryAlertsEnabled: Boolean = true,
    val appTipsEnabled: Boolean = false
)

enum class FulfillmentOption(val apiValue: String, val label: String) {
    DELIVERY("DELIVERY", "Home Delivery"),
    PICKUP("PICKUP", "Store Pickup")
}

object CustomerLogic {

    fun defaultIndoreLocation(): com.ayushp0021.everythinglocal.core.models.GeocodedLocation =
        com.ayushp0021.everythinglocal.core.models.GeocodedLocation(
            id = "hub-indore-vijay-nagar",
            name = "Vijay Nagar, Indore",
            locality = "Vijay Nagar",
            subLocality = "Scheme 54",
            city = "Indore",
            state = "Madhya Pradesh",
            stateCode = "MP",
            pincode = "452010",
            latitude = 22.7533,
            longitude = 75.8937,
            formattedAddress = "Vijay Nagar, Indore, Madhya Pradesh - 452010",
            isServiceable = true,
            deliveryEta = "15-20 min",
            isInsideIndia = true
        )

    fun computeCartSnapshot(response: CartResponse): CartSnapshot {
        val cart = response.cart ?: Cart()
        val computedSubtotal = cart.items.sumOf {
            val unit = if (it.unitPricePaise > 0) it.unitPricePaise else it.product.pricePaise
            unit * it.quantity
        }
        val subtotal = response.subtotalPaise ?: if (cart.subtotalPaise > 0) cart.subtotalPaise else computedSubtotal
        val hasServerMov = response.meetsMinimumOrderValue != null || response.shortfallPaise != null
        val meetsMov = response.meetsMinimumOrderValue ?: (subtotal >= DISPLAY_FALLBACK_MOV_PAISE)
        val shortfall = response.shortfallPaise ?: (DISPLAY_FALLBACK_MOV_PAISE - subtotal).coerceAtLeast(0)

        return CartSnapshot(
            cart = cart.copy(subtotalPaise = subtotal),
            subtotalPaise = subtotal,
            shortfallPaise = shortfall.coerceAtLeast(0),
            meetsMinimumOrderValue = meetsMov,
            isServerMovAuthoritative = hasServerMov
        )
    }

    fun groupCartByStore(cart: Cart): List<CartStoreGroup> {
        if (cart.items.isEmpty()) return emptyList()
        val grouped = linkedMapOf<String, MutableList<CartItem>>()
        val names = mutableMapOf<String, String>()
        for (item in cart.items) {
            val storeId = item.product.storeId.ifBlank { cart.storeId ?: "default-store" }
            val storeName = item.product.store?.name?.takeIf { it.isNotBlank() }
                ?: cart.store?.name?.takeIf { it.isNotBlank() }
                ?: "Neighbourhood Store"
            grouped.getOrPut(storeId) { mutableListOf() }.add(item)
            names.putIfAbsent(storeId, storeName)
        }
        return grouped.map { (storeId, items) ->
            val subtotal = items.sumOf {
                val unit = if (it.unitPricePaise > 0) it.unitPricePaise else it.product.pricePaise
                unit * it.quantity
            }
            CartStoreGroup(
                storeId = storeId,
                storeName = names[storeId] ?: "Neighbourhood Store",
                items = items,
                subtotalPaise = subtotal
            )
        }
    }

    fun selectBestFeasibleTier(
        quotes: List<DeliveryTierQuote>,
        currentTier: String
    ): String {
        val current = quotes.firstOrNull { it.tier == currentTier }
        if (current != null && current.feasible) return current.tier
        return quotes.firstOrNull { it.feasible }?.tier ?: currentTier
    }

    fun calculateDiscountPercent(mrpPaise: Int, pricePaise: Int): Int {
        if (mrpPaise <= 0 || pricePaise >= mrpPaise) return 0
        return (((mrpPaise - pricePaise).toDouble() / mrpPaise.toDouble()) * 100.0).roundToInt()
            .coerceIn(0, 99)
    }

    fun calculateSavingsPaise(mrpPaise: Int, pricePaise: Int): Int {
        return if (mrpPaise > pricePaise) mrpPaise - pricePaise else 0
    }

    fun deriveNotificationsFromOrders(orders: List<Order>): List<CustomerNotificationItem> {
        val list = mutableListOf<CustomerNotificationItem>()
        for (order in orders) {
            val label = order.orderNumber.ifBlank { "#${order.id.take(8)}" }
            if (order.events.isNotEmpty()) {
                for (event in order.events) {
                    val eventStatus = event.status.ifBlank { order.status }
                    list.add(
                        CustomerNotificationItem(
                            id = "${order.id}_${event.id.ifBlank { eventStatus }}_${event.createdAt}",
                            orderId = order.id,
                            orderNumber = label,
                            title = statusHeadline(eventStatus, label),
                            body = event.note?.takeIf { it.isNotBlank() }
                                ?: statusDescription(eventStatus, order.store?.name),
                            status = eventStatus,
                            timestamp = event.createdAt.ifBlank { order.createdAt }
                        )
                    )
                }
            } else {
                list.add(
                    CustomerNotificationItem(
                        id = "${order.id}_${order.status}",
                        orderId = order.id,
                        orderNumber = label,
                        title = statusHeadline(order.status, label),
                        body = statusDescription(order.status, order.store?.name),
                        status = order.status,
                        timestamp = order.createdAt
                    )
                )
            }
        }
        return list.sortedByDescending { it.timestamp }
    }

    fun statusHeadline(status: String, orderLabel: String): String = when (status.uppercase()) {
        "PLACED" -> "Order $orderLabel placed"
        "ACCEPTED" -> "Order $orderLabel accepted"
        "PREPARING" -> "Order $orderLabel is being packed"
        "READY_FOR_PICKUP" -> "Order $orderLabel ready for pickup"
        "OUT_FOR_DELIVERY" -> "Order $orderLabel out for delivery"
        "DELIVERED" -> "Order $orderLabel delivered"
        "COLLECTED" -> "Order $orderLabel collected"
        "REJECTED" -> "Order $orderLabel was declined"
        "CANCELLED" -> "Order $orderLabel cancelled"
        else -> "Update for order $orderLabel"
    }

    fun statusDescription(status: String, storeName: String?): String {
        val store = storeName?.takeIf { it.isNotBlank() } ?: "your local store"
        return when (status.uppercase()) {
            "PLACED" -> "Sent to $store for confirmation."
            "ACCEPTED" -> "$store confirmed your order."
            "PREPARING" -> "$store is carefully packing your items."
            "READY_FOR_PICKUP" -> "Your order at $store is packed and ready."
            "OUT_FOR_DELIVERY" -> "A delivery partner is on the way to your address."
            "DELIVERED" -> "Your order from $store has been delivered."
            "COLLECTED" -> "Picked up from $store. Thank you for shopping local!"
            "REJECTED" -> "$store could not fulfill this order."
            "CANCELLED" -> "This order was cancelled."
            else -> "Status updated to ${status.replace('_', ' ')}."
        }
    }

    fun buildProductCategories(products: List<Product>): List<String> {
        val unique = products.mapNotNull { it.category.trim().takeIf(String::isNotBlank) }.distinct()
        return listOf("all") + unique
    }

    fun tierShortLabel(tier: String): String = when (tier) {
        "EXPRESS_20" -> "Express"
        "PRIORITY_40" -> "Priority"
        "STANDARD_60" -> "Standard"
        "SCHEDULED_120" -> "Scheduled"
        else -> tier.replace('_', ' ')
    }
}

package com.ayushp0021.everythinglocal.ui

import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.data.*

data class CustomerUiState(
    // App bootstrapping & onboarding
    val isSplashVisible: Boolean = true,
    val hasCompletedOnboarding: Boolean = false,
    val isHydrated: Boolean = false,

    // Auth
    val user: User? = null,
    val isLoggedIn: Boolean = false,
    val isAuthLoading: Boolean = false,
    val authError: String? = null,
    val showAuthPrompt: Boolean = false,
    val sessionExpiredBanner: String? = null,

    // Location & Addresses
    val selectedLocation: GeocodedLocation = CustomerLogic.defaultIndoreLocation(),
    val recentLocations: List<GeocodedLocation> = emptyList(),
    val serviceability: ServiceabilityInfo? = null,
    val savedAddresses: List<CustomerAddress> = emptyList(),
    val isAddressLoading: Boolean = false,
    val addressError: String? = null,
    val isGpsDetecting: Boolean = false,
    val gpsError: String? = null,
    val pincodeCheckResult: PincodeCheckResponse? = null,
    val isPincodeChecking: Boolean = false,
    val unserviceableCartNotice: String? = null,

    // Discovery & Home
    val isLoading: Boolean = false,
    val stores: List<Store> = emptyList(),
    val selectedCategory: String = "all",
    val homeError: String? = null,

    // Store Detail
    val selectedStore: Store? = null,
    val isStoreDetailLoading: Boolean = false,
    val storeDetailError: String? = null,

    // Search
    val searchQuery: String = "",
    val searchCategory: String = "all",
    val searchResults: List<Product> = emptyList(),
    val isSearching: Boolean = false,
    val searchError: String? = null,
    val searchSort: SearchSortOption = SearchSortOption.RELEVANCE,

    // Product Detail
    val selectedProduct: Product? = null,

    // Local Wishlist & Recently Viewed
    val wishlist: List<Product> = emptyList(),
    val recentlyViewed: List<Product> = emptyList(),

    // Multi-store Cart & Checkout
    val cartSnapshot: CartSnapshot = CartSnapshot(),
    val isCartLoading: Boolean = false,
    val cartError: String? = null,
    val deliveryQuotes: List<DeliveryTierQuote> = emptyList(),
    val isQuoteLoading: Boolean = false,
    val quoteError: String? = null,
    val selectedDeliveryTier: String = "PRIORITY_40",
    val fulfillmentOption: FulfillmentOption = FulfillmentOption.DELIVERY,
    val isCheckingOut: Boolean = false,
    val checkoutError: String? = null,
    val lastConfirmation: OrderConfirmationData? = null,

    // Orders & Tracking
    val orders: List<Order> = emptyList(),
    val isOrdersLoading: Boolean = false,
    val ordersError: String? = null,
    val selectedOrderDetail: Order? = null,
    val isOrderDetailLoading: Boolean = false,
    val orderDetailError: String? = null,

    // Notifications (derived from real orders + local toggle prefs)
    val notifications: List<CustomerNotificationItem> = emptyList(),
    val notificationPrefs: NotificationPreferences = NotificationPreferences(),

    // Transient feedback
    val snackbarMessage: String? = null
) {
    val cart: Cart get() = cartSnapshot.cart
    val totalCartItems: Int get() = cartSnapshot.cart.items.sumOf { it.quantity }
    val storeGroups: List<CartStoreGroup> get() = CustomerLogic.groupCartByStore(cartSnapshot.cart)
    val activeQuote: DeliveryTierQuote?
        get() = deliveryQuotes.firstOrNull { it.tier == selectedDeliveryTier }
    val wishlistIds: Set<String> get() = wishlist.map { it.id }.toSet()

    fun getItemQuantity(productId: String): Int =
        cartSnapshot.cart.items.firstOrNull { it.productId == productId }?.quantity ?: 0
}

enum class SearchSortOption(val label: String) {
    RELEVANCE("Relevance"),
    PRICE_LOW("Price: Low to High"),
    PRICE_HIGH("Price: High to Low"),
    AVAILABLE("In Stock First")
}

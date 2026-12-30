package com.ayushp0021.everythinglocal.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ayushp0021.everythinglocal.core.authentication.AuthEvent
import com.ayushp0021.everythinglocal.core.authentication.AuthEventBus
import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.common.Validators
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.EverythingLocalApi
import com.ayushp0021.everythinglocal.data.*
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch

class CustomerViewModel(
    private val repository: CustomerRepository,
    private val localStore: CustomerLocalStore,
    private val locationHelper: CustomerLocationHelper
) : ViewModel() {

    val wholesaleApi: EverythingLocalApi get() = repository.api
    val environment: AppEnvironment get() = repository.environmentConfig.environment
    val apiBaseUrl: String get() = repository.environmentConfig.normalizedApiBaseUrl

    private val _uiState = MutableStateFlow(CustomerUiState())
    val uiState: StateFlow<CustomerUiState> = _uiState.asStateFlow()

    private var searchDebounceJob: Job? = null

    init {
        observeLocalStore()
        observeAuthEvents()
        bootstrap()
    }

    private fun observeLocalStore() {
        viewModelScope.launch {
            localStore.onboardingCompletedFlow.collect { done ->
                _uiState.update { it.copy(hasCompletedOnboarding = done, isHydrated = true) }
            }
        }
        viewModelScope.launch {
            localStore.wishlistFlow.collect { list ->
                _uiState.update { it.copy(wishlist = list) }
            }
        }
        viewModelScope.launch {
            localStore.recentlyViewedFlow.collect { list ->
                _uiState.update { it.copy(recentlyViewed = list) }
            }
        }
        viewModelScope.launch {
            localStore.selectedLocationFlow.collect { loc ->
                if (loc != null) {
                    _uiState.update { it.copy(selectedLocation = loc) }
                }
            }
        }
        viewModelScope.launch {
            localStore.recentLocationsFlow.collect { list ->
                _uiState.update { it.copy(recentLocations = list) }
            }
        }
        viewModelScope.launch {
            localStore.notificationPrefsFlow.collect { prefs ->
                _uiState.update { it.copy(notificationPrefs = prefs) }
            }
        }
    }

    private fun observeAuthEvents() {
        val bus = repository.sessionManager?.authEventBus ?: return
        viewModelScope.launch {
            bus.events.collect { event ->
                if (event is AuthEvent.SessionExpired) {
                    _uiState.update {
                        it.copy(
                            user = null,
                            isLoggedIn = false,
                            cartSnapshot = CartSnapshot(),
                            orders = emptyList(),
                            savedAddresses = emptyList(),
                            notifications = emptyList(),
                            sessionExpiredBanner = event.reason.ifBlank { "Your session expired. Please sign in again." }
                        )
                    }
                }
            }
        }
    }

    private fun bootstrap() {
        viewModelScope.launch {
            val savedLoc = localStore.selectedLocationFlow.firstOrNull()
            if (savedLoc != null) {
                _uiState.update { it.copy(selectedLocation = savedLoc) }
            }

            val cachedUser = repository.hydrateSession()
            if (cachedUser != null) {
                _uiState.update { it.copy(user = cachedUser, isLoggedIn = true) }
                when (val me = repository.fetchCurrentUser()) {
                    is RepoResult.Success -> _uiState.update { it.copy(user = me.data, isLoggedIn = true) }
                    is RepoResult.Failure -> Unit
                }
                refreshAuthenticatedData()
            }

            refreshServiceability()
            loadNearbyStores()
            performSearch("")

            delay(1100L)
            _uiState.update { it.copy(isSplashVisible = false) }
        }
    }

    private fun refreshAuthenticatedData() {
        refreshCart()
        loadOrders()
        loadAddresses()
    }

    fun dismissSplash() {
        _uiState.update { it.copy(isSplashVisible = false) }
    }

    fun completeOnboarding() {
        viewModelScope.launch {
            localStore.setOnboardingCompleted(true)
            _uiState.update { it.copy(hasCompletedOnboarding = true) }
        }
    }

    // --- Auth ---

    fun login(emailOrPhone: String, password: String, onSuccess: () -> Unit = {}) {
        if (emailOrPhone.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(authError = "Please enter both email/phone and password.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isAuthLoading = true, authError = null, sessionExpiredBanner = null) }
            when (val res = repository.login(emailOrPhone, password)) {
                is RepoResult.Success -> {
                    _uiState.update {
                        it.copy(
                            user = res.data,
                            isLoggedIn = true,
                            isAuthLoading = false,
                            showAuthPrompt = false,
                            authError = null,
                            snackbarMessage = "Welcome back, ${res.data.name}!"
                        )
                    }
                    refreshAuthenticatedData()
                    onSuccess()
                }
                is RepoResult.Failure -> {
                    _uiState.update {
                        it.copy(isAuthLoading = false, authError = res.error.message)
                    }
                }
            }
        }
    }

    fun register(name: String, email: String, phone: String, password: String, onSuccess: () -> Unit = {}) {
        if (name.trim().length < 2) {
            _uiState.update { it.copy(authError = "Please enter your full name.") }
            return
        }
        if (!Validators.isValidEmail(email.trim())) {
            _uiState.update { it.copy(authError = "Please enter a valid email address.") }
            return
        }
        if (phone.isNotBlank() && !Validators.isValidIndianMobile(phone.trim())) {
            _uiState.update { it.copy(authError = "Enter a valid 10-digit Indian mobile number.") }
            return
        }
        if (password.length < 6) {
            _uiState.update { it.copy(authError = "Password must be at least 6 characters.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isAuthLoading = true, authError = null, sessionExpiredBanner = null) }
            when (val res = repository.register(name, email, phone.ifBlank { null }, password)) {
                is RepoResult.Success -> {
                    _uiState.update {
                        it.copy(
                            user = res.data,
                            isLoggedIn = true,
                            isAuthLoading = false,
                            showAuthPrompt = false,
                            authError = null,
                            snackbarMessage = "Account created! Welcome, ${res.data.name}."
                        )
                    }
                    refreshAuthenticatedData()
                    onSuccess()
                }
                is RepoResult.Failure -> {
                    _uiState.update { it.copy(isAuthLoading = false, authError = res.error.message) }
                }
            }
        }
    }

    fun clearAuthError() {
        _uiState.update { it.copy(authError = null) }
    }

    fun dismissSessionExpiredBanner() {
        _uiState.update { it.copy(sessionExpiredBanner = null) }
    }

    fun logout() {
        viewModelScope.launch {
            repository.logout()
            _uiState.update {
                it.copy(
                    user = null,
                    isLoggedIn = false,
                    cartSnapshot = CartSnapshot(),
                    deliveryQuotes = emptyList(),
                    orders = emptyList(),
                    selectedOrderDetail = null,
                    savedAddresses = emptyList(),
                    notifications = emptyList(),
                    snackbarMessage = "Signed out safely."
                )
            }
        }
    }

    // --- Location & Addresses ---

    fun detectGpsLocation(onResult: (GeocodedLocation?) -> Unit = {}) {
        viewModelScope.launch {
            _uiState.update { it.copy(isGpsDetecting = true, gpsError = null) }
            val coordsResult = locationHelper.getCurrentCoordinates()
            coordsResult.fold(
                onSuccess = { (lat, lng) ->
                    when (val rev = repository.reverseGeocode(lat, lng)) {
                        is RepoResult.Success -> {
                            val loc = rev.data.copy(latitude = lat, longitude = lng)
                            _uiState.update { it.copy(isGpsDetecting = false, gpsError = null) }
                            selectLocation(loc)
                            onResult(loc)
                        }
                        is RepoResult.Failure -> {
                            val fallback = GeocodedLocation(
                                id = "gps-${System.currentTimeMillis()}",
                                name = "Detected (${String.format("%.3f", lat)}, ${String.format("%.3f", lng)})",
                                locality = "Current Area",
                                city = "Indore",
                                state = "India",
                                latitude = lat,
                                longitude = lng,
                                formattedAddress = "Coordinates: ${String.format("%.4f", lat)}, ${String.format("%.4f", lng)}"
                            )
                            _uiState.update { it.copy(isGpsDetecting = false, gpsError = null) }
                            selectLocation(fallback)
                            onResult(fallback)
                        }
                    }
                },
                onFailure = { err ->
                    _uiState.update {
                        it.copy(
                            isGpsDetecting = false,
                            gpsError = err.message ?: "Could not detect GPS location."
                        )
                    }
                    onResult(null)
                }
            )
        }
    }

    fun selectLocation(loc: GeocodedLocation) {
        viewModelScope.launch {
            localStore.saveSelectedLocation(loc)
            _uiState.update {
                it.copy(selectedLocation = loc, gpsError = null, pincodeCheckResult = null)
            }
            refreshServiceability(loc.latitude, loc.longitude)
            loadNearbyStores(_uiState.value.selectedCategory)
            validateCurrentCartLocation(loc)
            if (_uiState.value.cart.items.isNotEmpty()) {
                fetchDeliveryQuotes()
            }
        }
    }

    fun selectSavedAddress(address: CustomerAddress) {
        val loc = GeocodedLocation(
            id = "saved-${address.id}",
            name = "${address.label}: ${address.addressLine}",
            locality = address.landmark?.takeIf { it.isNotBlank() } ?: address.city,
            road = address.addressLine,
            city = address.city,
            state = "Madhya Pradesh",
            pincode = address.pincode,
            latitude = address.latitude.takeIf { it != 0.0 } ?: _uiState.value.selectedLocation.latitude,
            longitude = address.longitude.takeIf { it != 0.0 } ?: _uiState.value.selectedLocation.longitude,
            formattedAddress = "${address.addressLine}, ${address.city} - ${address.pincode}"
        )
        selectLocation(loc)
    }

    fun checkPincode(pincode: String) {
        if (!Validators.isValidPincode(pincode.trim())) {
            _uiState.update { it.copy(gpsError = "Please enter a valid 6-digit PIN code.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isPincodeChecking = true, gpsError = null) }
            when (val res = repository.checkPincode(pincode.trim())) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isPincodeChecking = false, pincodeCheckResult = res.data)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isPincodeChecking = false, gpsError = res.error.message)
                }
            }
        }
    }

    private fun refreshServiceability(
        lat: Double = _uiState.value.selectedLocation.latitude,
        lng: Double = _uiState.value.selectedLocation.longitude
    ) {
        viewModelScope.launch {
            when (val res = repository.getServiceability(lat, lng)) {
                is RepoResult.Success -> _uiState.update { it.copy(serviceability = res.data) }
                is RepoResult.Failure -> Unit
            }
        }
    }

    private fun validateCurrentCartLocation(loc: GeocodedLocation) {
        val items = _uiState.value.cart.items
        if (items.isEmpty()) {
            _uiState.update { it.copy(unserviceableCartNotice = null) }
            return
        }
        viewModelScope.launch {
            when (val res = repository.validateCartLocation(items, loc.latitude, loc.longitude, loc.city)) {
                is RepoResult.Success -> {
                    val notice = if (!res.data.isAllServiceable && res.data.unserviceableCount > 0) {
                        res.data.message.ifBlank {
                            "${res.data.unserviceableCount} item(s) may be outside delivery range for ${loc.locality}."
                        }
                    } else null
                    _uiState.update { it.copy(unserviceableCartNotice = notice) }
                }
                is RepoResult.Failure -> Unit
            }
        }
    }

    fun loadAddresses() {
        if (!_uiState.value.isLoggedIn) return
        viewModelScope.launch {
            _uiState.update { it.copy(isAddressLoading = true, addressError = null) }
            when (val res = repository.getAddresses()) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isAddressLoading = false, savedAddresses = res.data)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isAddressLoading = false, addressError = res.error.message)
                }
            }
        }
    }

    fun addAddress(
        label: String,
        addressLine: String,
        landmark: String,
        city: String,
        pincode: String,
        isDefault: Boolean,
        onSuccess: () -> Unit = {}
    ) {
        if (addressLine.trim().length < 5) {
            _uiState.update { it.copy(addressError = "Please enter a complete street/house address.") }
            return
        }
        if (!Validators.isValidPincode(pincode.trim())) {
            _uiState.update { it.copy(addressError = "Enter a valid 6-digit PIN code.") }
            return
        }
        val loc = _uiState.value.selectedLocation
        viewModelScope.launch {
            _uiState.update { it.copy(isAddressLoading = true, addressError = null) }
            val req = CreateAddressRequest(
                label = label.ifBlank { "Home" },
                addressLine = addressLine.trim(),
                landmark = landmark.trim().takeIf { it.isNotBlank() },
                city = city.trim().ifBlank { loc.city },
                pincode = pincode.trim(),
                latitude = loc.latitude,
                longitude = loc.longitude,
                isDefault = isDefault || _uiState.value.savedAddresses.isEmpty()
            )
            when (val res = repository.createAddress(req)) {
                is RepoResult.Success -> {
                    _uiState.update { it.copy(snackbarMessage = "Address saved.") }
                    loadAddresses()
                    onSuccess()
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isAddressLoading = false, addressError = res.error.message)
                }
            }
        }
    }

    fun deleteAddress(id: String) {
        viewModelScope.launch {
            when (val res = repository.deleteAddress(id)) {
                is RepoResult.Success -> {
                    _uiState.update { it.copy(snackbarMessage = "Address removed.") }
                    loadAddresses()
                }
                is RepoResult.Failure -> _uiState.update { it.copy(addressError = res.error.message) }
            }
        }
    }

    fun setDefaultAddress(id: String) {
        viewModelScope.launch {
            when (val res = repository.setDefaultAddress(id)) {
                is RepoResult.Success -> {
                    _uiState.update { it.copy(snackbarMessage = "Default address updated.") }
                    loadAddresses()
                }
                is RepoResult.Failure -> _uiState.update { it.copy(addressError = res.error.message) }
            }
        }
    }

    // --- Discovery & Store Detail ---

    fun loadNearbyStores(category: String = _uiState.value.selectedCategory) {
        val loc = _uiState.value.selectedLocation
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, selectedCategory = category, homeError = null) }
            when (val res = repository.getNearbyStores(loc.latitude, loc.longitude, category)) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isLoading = false, stores = res.data, homeError = null)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isLoading = false, homeError = res.error.message)
                }
            }
        }
    }

    fun openStoreDetail(storeId: String) {
        val existing = _uiState.value.stores.firstOrNull { it.id == storeId }
        val loc = _uiState.value.selectedLocation
        viewModelScope.launch {
            _uiState.update {
                it.copy(selectedStore = existing, isStoreDetailLoading = true, storeDetailError = null)
            }
            when (val res = repository.getStoreDetail(storeId, loc.latitude, loc.longitude)) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isStoreDetailLoading = false, selectedStore = res.data, storeDetailError = null)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(
                        isStoreDetailLoading = false,
                        storeDetailError = if (existing == null) res.error.message else null
                    )
                }
            }
        }
    }

    // --- Search ---

    fun onSearchQueryChanged(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
        searchDebounceJob?.cancel()
        searchDebounceJob = viewModelScope.launch {
            delay(320L)
            performSearch(query, _uiState.value.searchCategory)
        }
    }

    fun onSearchCategoryChanged(category: String) {
        _uiState.update { it.copy(searchCategory = category) }
        performSearch(_uiState.value.searchQuery, category)
    }

    fun onSearchSortChanged(sort: SearchSortOption) {
        _uiState.update { it.copy(searchSort = sort) }
    }

    fun performSearch(query: String, category: String = _uiState.value.searchCategory) {
        val loc = _uiState.value.selectedLocation
        viewModelScope.launch {
            _uiState.update { it.copy(isSearching = true, searchError = null) }
            when (val res = repository.searchProducts(query, category, loc.latitude, loc.longitude)) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isSearching = false, searchResults = res.data, searchError = null)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isSearching = false, searchError = res.error.message)
                }
            }
        }
    }

    // --- Product Detail, Wishlist & Recently Viewed ---

    fun openProductDetail(product: Product) {
        _uiState.update { it.copy(selectedProduct = product) }
        viewModelScope.launch {
            localStore.addRecentlyViewed(product)
        }
    }

    fun toggleWishlist(product: Product) {
        viewModelScope.launch {
            val added = localStore.toggleWishlist(product)
            _uiState.update {
                it.copy(snackbarMessage = if (added) "Saved to wishlist (on device)" else "Removed from wishlist")
            }
        }
    }

    fun removeFromWishlist(productId: String) {
        viewModelScope.launch {
            localStore.removeFromWishlist(productId)
        }
    }

    fun clearWishlist() {
        viewModelScope.launch {
            localStore.clearWishlist()
            _uiState.update { it.copy(snackbarMessage = "Wishlist cleared.") }
        }
    }

    fun clearRecentlyViewed() {
        viewModelScope.launch {
            localStore.clearRecentlyViewed()
            _uiState.update { it.copy(snackbarMessage = "Recently viewed history cleared.") }
        }
    }

    // --- Cart (Server-Authoritative) ---

    fun refreshCart() {
        if (!_uiState.value.isLoggedIn) return
        viewModelScope.launch {
            _uiState.update { it.copy(isCartLoading = true, cartError = null) }
            when (val res = repository.getCartSnapshot()) {
                is RepoResult.Success -> {
                    _uiState.update {
                        it.copy(isCartLoading = false, cartSnapshot = res.data, cartError = null)
                    }
                    if (res.data.cart.items.isNotEmpty()) {
                        fetchDeliveryQuotes()
                    } else {
                        _uiState.update { it.copy(deliveryQuotes = emptyList(), quoteError = null) }
                    }
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isCartLoading = false, cartError = res.error.message)
                }
            }
        }
    }

    fun addToCart(storeId: String, productId: String, quantityDelta: Int = 1, onRequireAuth: () -> Unit = {}) {
        if (!_uiState.value.isLoggedIn) {
            onRequireAuth()
            return
        }
        val currentQty = _uiState.value.getItemQuantity(productId)
        val targetQty = (currentQty + quantityDelta).coerceAtLeast(1)
        updateCartQuantity(storeId, productId, targetQty, onRequireAuth)
    }

    fun updateCartQuantity(
        storeId: String,
        productId: String,
        quantity: Int,
        onRequireAuth: () -> Unit = {}
    ) {
        if (!_uiState.value.isLoggedIn) {
            onRequireAuth()
            return
        }
        val resolvedStoreId = storeId.ifBlank {
            _uiState.value.cart.items.firstOrNull { it.productId == productId }?.product?.storeId
                ?: _uiState.value.cart.storeId
                ?: "default-store"
        }
        viewModelScope.launch {
            _uiState.update { it.copy(cartError = null, checkoutError = null) }
            when (val res = repository.upsertCartItem(resolvedStoreId, productId, quantity.coerceAtLeast(0))) {
                is RepoResult.Success -> {
                    _uiState.update {
                        it.copy(
                            cartSnapshot = res.data,
                            snackbarMessage = if (quantity <= 0) "Item removed" else "Cart updated"
                        )
                    }
                    if (res.data.cart.items.isNotEmpty()) {
                        fetchDeliveryQuotes()
                    } else {
                        _uiState.update { it.copy(deliveryQuotes = emptyList()) }
                    }
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(cartError = res.error.message, snackbarMessage = res.error.message)
                }
            }
        }
    }

    fun removeCartItem(itemId: String) {
        viewModelScope.launch {
            when (val res = repository.removeCartItem(itemId)) {
                is RepoResult.Success -> {
                    _uiState.update { it.copy(cartSnapshot = res.data, snackbarMessage = "Item removed") }
                    if (res.data.cart.items.isNotEmpty()) fetchDeliveryQuotes()
                    else _uiState.update { it.copy(deliveryQuotes = emptyList()) }
                }
                is RepoResult.Failure -> _uiState.update { it.copy(cartError = res.error.message) }
            }
        }
    }

    fun clearCart() {
        viewModelScope.launch {
            when (val res = repository.clearCart()) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(
                        cartSnapshot = res.data,
                        deliveryQuotes = emptyList(),
                        unserviceableCartNotice = null,
                        snackbarMessage = "Cart cleared"
                    )
                }
                is RepoResult.Failure -> _uiState.update { it.copy(cartError = res.error.message) }
            }
        }
    }

    fun fetchDeliveryQuotes() {
        val cart = _uiState.value.cart
        if (cart.items.isEmpty()) return
        val loc = _uiState.value.selectedLocation
        viewModelScope.launch {
            _uiState.update { it.copy(isQuoteLoading = true, quoteError = null) }
            when (val res = repository.getDeliveryQuotes(cart, loc.latitude, loc.longitude)) {
                is RepoResult.Success -> {
                    val bestTier = CustomerLogic.selectBestFeasibleTier(
                        res.data,
                        _uiState.value.selectedDeliveryTier
                    )
                    _uiState.update {
                        it.copy(
                            isQuoteLoading = false,
                            deliveryQuotes = res.data,
                            selectedDeliveryTier = bestTier,
                            quoteError = null
                        )
                    }
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isQuoteLoading = false, quoteError = res.error.message)
                }
            }
        }
    }

    fun selectDeliveryTier(tier: String) {
        val quote = _uiState.value.deliveryQuotes.firstOrNull { it.tier == tier }
        if (quote != null && !quote.feasible) return
        _uiState.update { it.copy(selectedDeliveryTier = tier) }
    }

    fun selectFulfillmentOption(option: FulfillmentOption) {
        _uiState.update { it.copy(fulfillmentOption = option, checkoutError = null) }
    }

    fun placeOrder(onSuccess: () -> Unit, onRequireAuth: () -> Unit) {
        val snapshot = _uiState.value
        if (!snapshot.isLoggedIn) {
            onRequireAuth()
            return
        }
        if (snapshot.cart.items.isEmpty()) {
            _uiState.update { it.copy(checkoutError = "Your cart is empty.") }
            return
        }
        val loc = snapshot.selectedLocation
        viewModelScope.launch {
            _uiState.update { it.copy(isCheckingOut = true, checkoutError = null) }
            val result = if (snapshot.fulfillmentOption == FulfillmentOption.PICKUP && snapshot.storeGroups.size == 1) {
                repository.checkoutSingleStore(
                    storeId = snapshot.storeGroups.first().storeId,
                    fulfillmentMode = "PICKUP"
                )
            } else {
                val formattedAddress = loc.formattedAddress.ifBlank {
                    listOf(loc.name, loc.locality, loc.city).filter { it.isNotBlank() }.joinToString(", ")
                }
                repository.checkoutMultiStore(
                    deliveryPriorityTier = snapshot.selectedDeliveryTier,
                    customerLat = loc.latitude,
                    customerLng = loc.longitude,
                    deliveryAddress = formattedAddress
                )
            }

            when (result) {
                is RepoResult.Success -> {
                    _uiState.update {
                        it.copy(
                            isCheckingOut = false,
                            checkoutError = null,
                            lastConfirmation = result.data,
                            deliveryQuotes = emptyList(),
                            cartSnapshot = CartSnapshot()
                        )
                    }
                    refreshCart()
                    loadOrders()
                    onSuccess()
                }
                is RepoResult.Failure -> {
                    // Never simulate success when backend rejects the order
                    _uiState.update {
                        it.copy(isCheckingOut = false, checkoutError = result.error.message)
                    }
                }
            }
        }
    }

    fun clearCheckoutError() {
        _uiState.update { it.copy(checkoutError = null) }
    }

    // --- Orders & Tracking ---

    fun loadOrders() {
        if (!_uiState.value.isLoggedIn) return
        viewModelScope.launch {
            _uiState.update { it.copy(isOrdersLoading = true, ordersError = null) }
            when (val res = repository.getOrders()) {
                is RepoResult.Success -> {
                    val derived = CustomerLogic.deriveNotificationsFromOrders(res.data)
                    _uiState.update {
                        it.copy(
                            isOrdersLoading = false,
                            orders = res.data,
                            notifications = derived,
                            ordersError = null
                        )
                    }
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(isOrdersLoading = false, ordersError = res.error.message)
                }
            }
        }
    }

    fun openOrderDetail(orderId: String) {
        val fallback = _uiState.value.orders.firstOrNull { it.id == orderId }
        viewModelScope.launch {
            _uiState.update {
                it.copy(selectedOrderDetail = fallback, isOrderDetailLoading = true, orderDetailError = null)
            }
            when (val res = repository.getOrderDetail(orderId)) {
                is RepoResult.Success -> _uiState.update {
                    it.copy(isOrderDetailLoading = false, selectedOrderDetail = res.data, orderDetailError = null)
                }
                is RepoResult.Failure -> _uiState.update {
                    it.copy(
                        isOrderDetailLoading = false,
                        orderDetailError = if (fallback == null) res.error.message else null
                    )
                }
            }
        }
    }

    // --- Notification Preferences ---

    fun updateNotificationPrefs(prefs: NotificationPreferences) {
        viewModelScope.launch {
            localStore.updateNotificationPrefs(prefs)
            _uiState.update { it.copy(notificationPrefs = prefs) }
        }
    }

    fun consumeSnackbar() {
        _uiState.update { it.copy(snackbarMessage = null) }
    }
}

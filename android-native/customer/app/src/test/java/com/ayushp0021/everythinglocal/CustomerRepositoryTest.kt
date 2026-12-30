package com.ayushp0021.everythinglocal

import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.common.EnvironmentConfig
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.EverythingLocalApi
import com.ayushp0021.everythinglocal.data.CustomerRepository
import com.ayushp0021.everythinglocal.data.RepoResult
import com.ayushp0021.everythinglocal.data.SessionStore
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.JsonElement
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.*
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.io.IOException

class CustomerRepositoryTest {

    private val stagingConfig = EnvironmentConfig(
        environment = AppEnvironment.STAGING,
        apiBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev/api/",
        imageBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev",
        enableHttpLogging = false,
        allowDebugUrlOverride = false
    )

    private class FakeSessionStore : SessionStore {
        override var cachedToken: String? = null
        var savedName: String? = null
        var savedEmail: String? = null
        var savedRole: String? = null
        override suspend fun hydrate() {}
        override suspend fun saveSession(token: String, userId: String, email: String, name: String, role: String) {
            cachedToken = token
            savedEmail = email
            savedName = name
            savedRole = role
        }
        override suspend fun clearSession() {
            cachedToken = null
            savedName = null
            savedEmail = null
            savedRole = null
        }
        override suspend fun getUserName(): String? = savedName
        override suspend fun getUserEmail(): String? = savedEmail
        override suspend fun getUserRole(): String? = savedRole
    }

    private open class StubApi : EverythingLocalApi {
        var lastUpsertRequest: CartItemUpsertRequest? = null
        var lastMultiStoreRequest: MultiStoreCheckoutRequest? = null
        var createdAddresses = mutableListOf<CreateAddressRequest>()
        var deletedAddressIds = mutableListOf<String>()
        var failMultiStoreWith: Throwable? = null
        var failStoresWith: Throwable? = null
        var storedCartResponse = CartResponse(cart = Cart(), subtotalPaise = 0, shortfallPaise = 29900, meetsMinimumOrderValue = false)

        override suspend fun login(req: LoginRequest): AuthResponse =
            AuthResponse(token = "jwt-staging-123", user = User(id = "u1", email = req.emailOrPhone, name = "Asha", role = "CUSTOMER"))
        override suspend fun register(req: RegisterRequest): AuthResponse =
            AuthResponse(token = "jwt-reg-456", user = User(id = "u2", email = req.email, name = req.name, role = req.role))
        override suspend fun getProfile(): AuthResponse = throw UnsupportedOperationException()
        override suspend fun getMe(): AuthMeResponse =
            AuthMeResponse(user = User(id = "u1", email = "asha@example.com", name = "Asha", role = "CUSTOMER"))
        override suspend fun getNearbyStores(lat: Double, lng: Double, category: String?): StoresResponse {
            failStoresWith?.let { throw it }
            return StoresResponse(totalFound = 1, stores = listOf(Store(id = "s1", name = "Indore Fresh", category = category ?: "grocery")))
        }
        override suspend fun getStoreDetail(storeId: String, lat: Double, lng: Double): Store =
            Store(id = storeId, name = "Indore Fresh", products = listOf(Product(id = "p1", storeId = storeId, name = "Milk", pricePaise = 6000)))
        override suspend fun searchProducts(q: String, category: String?, lat: Double?, lng: Double?): ProductsSearchResponse =
            ProductsSearchResponse(totalMatches = 1, products = listOf(Product(id = "p1", storeId = "s1", name = "Milk", pricePaise = 6000)))
        override suspend fun getCart(): CartResponse = storedCartResponse
        override suspend fun addToCart(body: Map<String, String>): CartResponse = storedCartResponse
        override suspend fun upsertCartItem(body: CartItemUpsertRequest): CartResponse {
            lastUpsertRequest = body
            return storedCartResponse
        }
        override suspend fun removeCartItem(itemId: String): CartResponse = storedCartResponse
        override suspend fun clearCart(): CartResponse {
            storedCartResponse = CartResponse(cart = Cart(), subtotalPaise = 0, shortfallPaise = 29900, meetsMinimumOrderValue = false)
            return storedCartResponse
        }
        override suspend fun getDeliveryQuotes(body: DeliveryQuoteRequest): DeliveryQuoteResponse =
            DeliveryQuoteResponse(
                quotes = listOf(
                    DeliveryTierQuote(tier = "EXPRESS_20", feasible = false, unfeasibleReason = "Too far"),
                    DeliveryTierQuote(tier = "PRIORITY_40", feasible = true, pricing = DeliveryTierPricing(totalDeliveryFeePaise = 3500))
                )
            )
        override suspend fun checkout(body: Map<String, String>): SingleOrderResponse =
            SingleOrderResponse(Order(id = "ord-single", orderNumber = "EB-S-1", status = "PLACED", totalAmountPaise = 25000))
        override suspend fun checkoutMultiStore(body: MultiStoreCheckoutRequest): MultiStoreCheckoutResponse {
            lastMultiStoreRequest = body
            failMultiStoreWith?.let { throw it }
            return MultiStoreCheckoutResponse(
                parentOrder = MultiStoreParentOrder(
                    id = "pord-1",
                    orderNumber = "EB-P-900",
                    status = "PLACED",
                    itemSubtotalPaise = 32000,
                    deliveryFeePaise = 3500,
                    totalAmountPaise = 35500,
                    deliveryPriorityTier = body.deliveryPriorityTier,
                    deliveryAddress = body.deliveryAddress
                ),
                childOrders = listOf(Order(id = "cord-1", orderNumber = "EB-C-1", status = "PLACED", totalAmountPaise = 32000)),
                message = "Order placed successfully"
            )
        }
        override suspend fun getCustomerOrders(): OrdersResponse =
            OrdersResponse(listOf(Order(id = "ord-1", orderNumber = "EB-1", status = "DELIVERED", totalAmountPaise = 35500)))
        override suspend fun getOrderDetail(orderId: String): SingleOrderResponse =
            SingleOrderResponse(
                Order(
                    id = orderId,
                    orderNumber = "EB-1",
                    status = "DELIVERED",
                    events = listOf(OrderEvent(id = "ev1", status = "PLACED"))
                )
            )
        override suspend fun getCustomerAddresses(): CustomerAddressesResponse =
            CustomerAddressesResponse(listOf(CustomerAddress(id = "a1", label = "Home", addressLine = "12 MG Road", city = "Indore", pincode = "452001", isDefault = true)))
        override suspend fun createCustomerAddress(body: CreateAddressRequest): Map<String, JsonElement> {
            createdAddresses.add(body)
            return emptyMap()
        }
        override suspend fun deleteCustomerAddress(id: String): Map<String, JsonElement> {
            deletedAddressIds.add(id)
            return emptyMap()
        }
        override suspend fun setDefaultCustomerAddress(id: String): Map<String, JsonElement> = emptyMap()
        override suspend fun getLocationServiceability(lat: Double, lng: Double): ServiceabilityInfo =
            ServiceabilityInfo(isServiceable = true, estimatedDeliveryText = "20-35 min")
        override suspend fun reverseGeocode(lat: Double, lng: Double): ReverseGeocodeResponse =
            ReverseGeocodeResponse(GeocodedLocation(name = "Vijay Nagar", city = "Indore", pincode = "452010", latitude = lat, longitude = lng))
        override suspend fun checkPincode(pincode: String): PincodeCheckResponse =
            PincodeCheckResponse(pincode = pincode, isServiceable = true, state = "MP", hub = "Indore Hub", estimatedDeliveryText = "25 min")
        override suspend fun validateCartLocation(body: CartValidationRequest): CartValidationResponse =
            CartValidationResponse(isAllServiceable = true, unserviceableCount = 0)

        // Non-customer endpoints unused in CustomerRepositoryTest
        override suspend fun getMerchantStore(): Store = throw UnsupportedOperationException()
        override suspend fun getMerchantProducts(): List<Product> = throw UnsupportedOperationException()
        override suspend fun lookupBarcode(barcode: String): CatalogueLookupResponse = throw UnsupportedOperationException()
        override suspend fun searchCatalogue(query: String): List<Product> = throw UnsupportedOperationException()
        override suspend fun createProduct(product: Product): Product = throw UnsupportedOperationException()
        override suspend fun updateProduct(id: String, updates: Map<String, String>): Product = throw UnsupportedOperationException()
        override suspend fun deleteProduct(id: String): Map<String, Boolean> = throw UnsupportedOperationException()
        override suspend fun getMerchantOrders(): OrdersResponse = throw UnsupportedOperationException()
        override suspend fun updateOrderStatus(orderId: String, req: OrderStatusUpdateRequest): SingleOrderResponse = throw UnsupportedOperationException()
        override suspend fun uploadImage(image: MultipartBody.Part): ImageUploadResponse = throw UnsupportedOperationException()
        override suspend fun startOnboarding(req: StartOnboardingRequest): StartOnboardingResponse = throw UnsupportedOperationException()
        override suspend fun verifyPhoneOtp(req: VerifyPhoneOtpRequest): ApplicationResponse = throw UnsupportedOperationException()
        override suspend fun getApplication(ref: String): ApplicationResponse = throw UnsupportedOperationException()
        override suspend fun updateOnboardingStep(ref: String, stepNum: Int, body: Map<String, String>): ApplicationResponse = throw UnsupportedOperationException()
        override suspend fun submitOnboardingApplication(ref: String): ApplicationResponse = throw UnsupportedOperationException()
        override suspend fun uploadOnboardingDocument(ref: String, document: MultipartBody.Part, docType: RequestBody): ApplicationResponse = throw UnsupportedOperationException()
        override suspend fun sendDeliveryOtp(req: Map<String, String>): DeliverySendOtpResponse = throw UnsupportedOperationException()
        override suspend fun verifyDeliveryOtp(req: Map<String, String>): DeliveryAuthResponse = throw UnsupportedOperationException()
        override suspend fun getDeliveryProfile(): DeliveryProfileResponse = throw UnsupportedOperationException()
        override suspend fun applyDeliveryOnboarding(req: DeliveryOnboardingRequest): DeliveryOnboardingResponse = throw UnsupportedOperationException()
        override suspend fun updateDeliveryAvailability(req: Map<String, String>): Map<String, String> = throw UnsupportedOperationException()
        override suspend fun updateDeliveryLocation(req: Map<String, String>): Map<String, String> = throw UnsupportedOperationException()
        override suspend fun getDeliveryTaskOffers(): DeliveryTaskOffersResponse = throw UnsupportedOperationException()
        override suspend fun acceptDeliveryTask(id: String): DeliveryTaskResponse = throw UnsupportedOperationException()
        override suspend fun rejectDeliveryTask(id: String, req: Map<String, String>): DeliveryTaskResponse = throw UnsupportedOperationException()
        override suspend fun arriveAtStore(id: String): DeliveryTaskResponse = throw UnsupportedOperationException()
        override suspend fun confirmPickup(id: String, req: Map<String, String>): DeliveryTaskResponse = throw UnsupportedOperationException()
        override suspend fun verifyDeliveryAndComplete(id: String, req: Map<String, String>): DeliveryTaskResponse = throw UnsupportedOperationException()
        override suspend fun reportDeliveryIncident(id: String, req: Map<String, String>): Map<String, String> = throw UnsupportedOperationException()
        override suspend fun getDeliveryEarnings(): DeliveryEarningsResponse = throw UnsupportedOperationException()
        override suspend fun getDeliverySettlements(): DeliverySettlementsResponse = throw UnsupportedOperationException()
        override suspend fun getWholesaleCategories(): WholesaleCategoriesResponse = throw UnsupportedOperationException()
        override suspend fun getWholesaleProducts(q: String?, categoryId: String?): WholesaleProductsResponse = throw UnsupportedOperationException()
        override suspend fun getWholesaleCart(): WholesaleCartResponse = throw UnsupportedOperationException()
        override suspend fun addToWholesaleCart(body: WholesaleCartAddRequest): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun checkoutWholesale(body: WholesaleCheckoutRequest): WholesaleOrdersResponse = throw UnsupportedOperationException()
        override suspend fun getWholesaleBuyerOrders(): WholesaleOrdersResponse = throw UnsupportedOperationException()
        override suspend fun submitWholesaleRfq(body: WholesaleRfqCreateRequest): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun getWholesaleBuyerRfqs(): WholesaleRfqsResponse = throw UnsupportedOperationException()
        override suspend fun acceptWholesaleQuotation(quotationId: String): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun registerWholesaler(body: Map<String, String>): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun getWholesalerConsoleOverview(): WholesalerConsoleOverviewResponse = throw UnsupportedOperationException()
        override suspend fun createWholesaleProduct(body: WholesaleProductCreateRequest): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun updateWholesaleInventory(productId: String, body: Map<String, Int>): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun updateWholesaleOrderStatus(orderId: String, body: Map<String, String>): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun submitWholesalerQuote(rfqId: String, body: WholesaleQuoteCreateRequest): WholesaleActionResponse = throw UnsupportedOperationException()
        override suspend fun createWholesaleWarehouse(body: Map<String, String>): WholesaleActionResponse = throw UnsupportedOperationException()
    }

    @Test
    fun loginAndRegister_saveEncryptedSessionAndFetchMe() = runBlocking {
        val session = FakeSessionStore()
        val repo = CustomerRepository(StubApi(), session, stagingConfig)

        val loginResult = repo.login("asha@example.com", "secret123")
        assertTrue(loginResult is RepoResult.Success)
        assertEquals("jwt-staging-123", session.cachedToken)
        assertTrue(repo.hasActiveToken())

        val meResult = repo.fetchCurrentUser()
        assertTrue(meResult is RepoResult.Success)
        assertEquals("Asha", meResult.getOrNull()?.name)

        repo.logout()
        assertNull(session.cachedToken)
    }

    @Test
    fun cartUpsert_sendsNumericQuantityIncludingZeroForRemoval() = runBlocking {
        val api = StubApi()
        val repo = CustomerRepository(api, FakeSessionStore(), stagingConfig)

        val addRes = repo.upsertCartItem("s1", "p1", 2)
        assertTrue(addRes is RepoResult.Success)
        assertEquals(2, api.lastUpsertRequest?.quantity)
        assertEquals("s1", api.lastUpsertRequest?.storeId)

        repo.upsertCartItem("s1", "p1", 0)
        assertEquals(0, api.lastUpsertRequest?.quantity)
    }

    @Test
    fun checkoutMultiStore_returnsRealServerConfirmation() = runBlocking {
        val api = StubApi()
        val repo = CustomerRepository(api, FakeSessionStore(), stagingConfig)

        val result = repo.checkoutMultiStore("PRIORITY_40", 22.75, 75.89, "Vijay Nagar, Indore")
        assertTrue(result is RepoResult.Success)
        val conf = result.getOrNull()!!
        assertEquals("EB-P-900", conf.orderNumber)
        assertEquals(35500, conf.totalAmountPaise)
        assertEquals(1, conf.childOrders.size)
        assertEquals("PRIORITY_40", api.lastMultiStoreRequest?.deliveryPriorityTier)
    }

    @Test
    fun checkoutMultiStore_neverSimulatesSuccessWhenServerRejects() = runBlocking {
        val api = StubApi()
        val errorBody = """{"error":"Minimum order value of Rs 299 not met"}"""
            .toResponseBody("application/json".toMediaType())
        api.failMultiStoreWith = HttpException(Response.error<MultiStoreCheckoutResponse>(400, errorBody))
        val repo = CustomerRepository(api, FakeSessionStore(), stagingConfig)

        val result = repo.checkoutMultiStore("PRIORITY_40", 22.75, 75.89, "Vijay Nagar, Indore")
        assertTrue("Server rejection must return Failure, never simulated Success", result is RepoResult.Failure)
        val errMsg = result.errorOrNull()?.message.orEmpty()
        assertTrue(errMsg.contains("Minimum order value", ignoreCase = true))
    }

    @Test
    fun getNearbyStores_mapsNetworkFailureCleanly() = runBlocking {
        val api = StubApi()
        api.failStoresWith = IOException("No internet")
        val repo = CustomerRepository(api, FakeSessionStore(), stagingConfig)

        val result = repo.getNearbyStores(22.75, 75.89)
        assertTrue(result is RepoResult.Failure)
        assertNotNull(result.errorOrNull()?.message)
    }

    @Test
    fun ordersAddressesAndLocationApis_succeedWithVerifiedContracts() = runBlocking {
        val api = StubApi()
        val repo = CustomerRepository(api, FakeSessionStore(), stagingConfig)

        assertEquals(1, repo.getOrders().getOrNull()?.size)
        assertEquals(1, repo.getOrderDetail("ord-1").getOrNull()?.events?.size)
        assertEquals(1, repo.getAddresses().getOrNull()?.size)

        repo.createAddress(CreateAddressRequest("Work", "45 AB Road", null, "Indore", "452010", 22.75, 75.89, false))
        assertEquals(1, api.createdAddresses.size)

        repo.deleteAddress("a1")
        assertEquals(listOf("a1"), api.deletedAddressIds)

        assertEquals(true, repo.checkPincode("452010").getOrNull()?.isServiceable)
        assertEquals("20-35 min", repo.getServiceability(22.75, 75.89).getOrNull()?.estimatedDeliveryText)
    }
}

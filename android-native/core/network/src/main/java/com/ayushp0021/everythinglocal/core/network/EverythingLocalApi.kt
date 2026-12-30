package com.ayushp0021.everythinglocal.core.network

import com.ayushp0021.everythinglocal.core.models.*
import okhttp3.MultipartBody
import retrofit2.http.*

interface EverythingLocalApi {

    // --- Auth Endpoints ---
    @POST("auth/login")
    suspend fun login(@Body req: LoginRequest): AuthResponse

    @POST("auth/register")
    suspend fun register(@Body req: RegisterRequest): AuthResponse

    @GET("auth/me")
    suspend fun getProfile(): AuthResponse

    @GET("auth/me")
    suspend fun getMe(): AuthMeResponse

    // --- Customer Endpoints ---
    @GET("customer/stores")
    suspend fun getNearbyStores(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double,
        @Query("category") category: String? = null
    ): StoresResponse

    @GET("customer/stores/{storeId}")
    suspend fun getStoreDetail(
        @Path("storeId") storeId: String,
        @Query("lat") lat: Double,
        @Query("lng") lng: Double
    ): Store

    @GET("customer/products/search")
    suspend fun searchProducts(
        @Query("q") query: String,
        @Query("category") category: String? = null,
        @Query("lat") lat: Double? = null,
        @Query("lng") lng: Double? = null
    ): ProductsSearchResponse

    @GET("customer/cart")
    suspend fun getCart(): CartResponse

    @POST("customer/cart/items")
    suspend fun addToCart(
        @Body body: Map<String, String> // storeId, productId, quantity
    ): CartResponse

    @POST("customer/cart/items")
    suspend fun upsertCartItem(
        @Body body: CartItemUpsertRequest
    ): CartResponse

    @DELETE("customer/cart/items/{itemId}")
    suspend fun removeCartItem(@Path("itemId") itemId: String): CartResponse

    @DELETE("customer/cart")
    suspend fun clearCart(): CartResponse

    @POST("customer/delivery/quote")
    suspend fun getDeliveryQuotes(
        @Body body: DeliveryQuoteRequest
    ): DeliveryQuoteResponse

    @POST("customer/orders/checkout")
    suspend fun checkout(
        @Body body: Map<String, String>
    ): SingleOrderResponse

    @POST("customer/orders/multi-store")
    suspend fun checkoutMultiStore(
        @Body body: MultiStoreCheckoutRequest
    ): MultiStoreCheckoutResponse

    @GET("customer/orders")
    suspend fun getCustomerOrders(): OrdersResponse

    @GET("customer/orders/{id}")
    suspend fun getOrderDetail(@Path("id") orderId: String): SingleOrderResponse

    // --- Customer Addresses ---
    @GET("customer/addresses")
    suspend fun getCustomerAddresses(): CustomerAddressesResponse

    @POST("customer/addresses")
    suspend fun createCustomerAddress(
        @Body body: CreateAddressRequest
    ): Map<String, kotlinx.serialization.json.JsonElement>

    @DELETE("customer/addresses/{id}")
    suspend fun deleteCustomerAddress(
        @Path("id") id: String
    ): Map<String, kotlinx.serialization.json.JsonElement>

    @PUT("customer/addresses/{id}/default")
    suspend fun setDefaultCustomerAddress(
        @Path("id") id: String
    ): Map<String, kotlinx.serialization.json.JsonElement>

    // --- Location Endpoints ---
    @GET("location/serviceability")
    suspend fun getLocationServiceability(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double
    ): ServiceabilityInfo

    @GET("location/reverse")
    suspend fun reverseGeocode(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double
    ): ReverseGeocodeResponse

    @GET("location/pincode/{pincode}")
    suspend fun checkPincode(
        @Path("pincode") pincode: String
    ): PincodeCheckResponse

    @POST("location/validate-cart")
    suspend fun validateCartLocation(
        @Body body: CartValidationRequest
    ): CartValidationResponse

    // --- Merchant Endpoints ---
    @GET("merchant/store")
    suspend fun getMerchantStore(): Store

    @GET("merchant/products")
    suspend fun getMerchantProducts(): List<Product>

    @GET("merchant/catalogue/lookup")
    suspend fun lookupBarcode(@Query("barcode") barcode: String): CatalogueLookupResponse

    @GET("merchant/catalogue/search")
    suspend fun searchCatalogue(@Query("q") query: String): List<Product>

    @POST("merchant/products")
    suspend fun createProduct(@Body product: Product): Product

    @PUT("merchant/products/{id}")
    suspend fun updateProduct(@Path("id") id: String, @Body updates: Map<String, String>): Product

    @DELETE("merchant/products/{id}")
    suspend fun deleteProduct(@Path("id") id: String): Map<String, Boolean>

    @GET("merchant/orders")
    suspend fun getMerchantOrders(): OrdersResponse

    @POST("merchant/orders/{id}/status")
    suspend fun updateOrderStatus(
        @Path("id") orderId: String,
        @Body req: OrderStatusUpdateRequest
    ): SingleOrderResponse

    // --- Upload Endpoint ---
    @Multipart
    @POST("upload/image")
    suspend fun uploadImage(
        @Part image: MultipartBody.Part
    ): ImageUploadResponse

    // --- Merchant Partner Onboarding Endpoints ---
    @POST("onboarding/start")
    suspend fun startOnboarding(@Body req: StartOnboardingRequest): StartOnboardingResponse

    @POST("onboarding/verify-phone-otp")
    suspend fun verifyPhoneOtp(@Body req: VerifyPhoneOtpRequest): ApplicationResponse

    @GET("onboarding/application/{ref}")
    suspend fun getApplication(@Path("ref") ref: String): ApplicationResponse

    @PUT("onboarding/application/{ref}/step/{stepNum}")
    suspend fun updateOnboardingStep(
        @Path("ref") ref: String,
        @Path("stepNum") stepNum: Int,
        @Body body: Map<String, String>
    ): ApplicationResponse

    @POST("onboarding/application/{ref}/submit")
    suspend fun submitOnboardingApplication(@Path("ref") ref: String): ApplicationResponse

    @Multipart
    @POST("onboarding/application/{ref}/documents")
    suspend fun uploadOnboardingDocument(
        @Path("ref") ref: String,
        @Part document: MultipartBody.Part,
        @Part("docType") docType: okhttp3.RequestBody
    ): ApplicationResponse

    // --- Delivery Partner Endpoints ---
    @POST("delivery-partner/auth/send-otp")
    suspend fun sendDeliveryOtp(@Body req: Map<String, String>): DeliverySendOtpResponse

    @POST("delivery-partner/auth/verify-otp")
    suspend fun verifyDeliveryOtp(@Body req: Map<String, String>): DeliveryAuthResponse

    @GET("delivery-partner/profile")
    suspend fun getDeliveryProfile(): DeliveryProfileResponse

    @POST("delivery-partner/onboarding/apply")
    suspend fun applyDeliveryOnboarding(@Body req: DeliveryOnboardingRequest): DeliveryOnboardingResponse

    @POST("delivery-partner/availability")
    suspend fun updateDeliveryAvailability(@Body req: Map<String, String>): Map<String, String>

    @POST("delivery-partner/location")
    suspend fun updateDeliveryLocation(@Body req: Map<String, String>): Map<String, String>

    @GET("delivery-partner/tasks/requests")
    suspend fun getDeliveryTaskOffers(): DeliveryTaskOffersResponse

    @POST("delivery-partner/tasks/{id}/accept")
    suspend fun acceptDeliveryTask(@Path("id") id: String): DeliveryTaskResponse

    @POST("delivery-partner/tasks/{id}/reject")
    suspend fun rejectDeliveryTask(@Path("id") id: String, @Body req: Map<String, String>): DeliveryTaskResponse

    @POST("delivery-partner/tasks/{id}/at-store")
    suspend fun arriveAtStore(@Path("id") id: String): DeliveryTaskResponse

    @POST("delivery-partner/tasks/{id}/pickup")
    suspend fun confirmPickup(@Path("id") id: String, @Body req: Map<String, String>): DeliveryTaskResponse

    @POST("delivery-partner/tasks/{id}/deliver")
    suspend fun verifyDeliveryAndComplete(@Path("id") id: String, @Body req: Map<String, String>): DeliveryTaskResponse

    @POST("delivery-partner/tasks/{id}/incident")
    suspend fun reportDeliveryIncident(@Path("id") id: String, @Body req: Map<String, String>): Map<String, String>

    @GET("delivery-partner/earnings")
    suspend fun getDeliveryEarnings(): DeliveryEarningsResponse

    @GET("delivery-partner/settlements")
    suspend fun getDeliverySettlements(): DeliverySettlementsResponse

    // --- Wholesale Marketplace & Wholesaler Endpoints ---
    @GET("wholesale/categories")
    suspend fun getWholesaleCategories(): WholesaleCategoriesResponse

    @GET("wholesale/products")
    suspend fun getWholesaleProducts(
        @Query("q") q: String? = null,
        @Query("categoryId") categoryId: String? = null
    ): WholesaleProductsResponse

    @GET("wholesale/cart")
    suspend fun getWholesaleCart(): WholesaleCartResponse

    @POST("wholesale/cart/items")
    suspend fun addToWholesaleCart(@Body body: WholesaleCartAddRequest): WholesaleActionResponse

    @POST("wholesale/orders/checkout")
    suspend fun checkoutWholesale(@Body body: WholesaleCheckoutRequest): WholesaleOrdersResponse

    @GET("wholesale/orders")
    suspend fun getWholesaleBuyerOrders(): WholesaleOrdersResponse

    @POST("wholesale/rfqs")
    suspend fun submitWholesaleRfq(@Body body: WholesaleRfqCreateRequest): WholesaleActionResponse

    @GET("wholesale/rfqs")
    suspend fun getWholesaleBuyerRfqs(): WholesaleRfqsResponse

    @POST("wholesale/quotations/{id}/accept")
    suspend fun acceptWholesaleQuotation(@Path("id") quotationId: String): WholesaleActionResponse

    @POST("wholesale/onboarding/register")
    suspend fun registerWholesaler(@Body body: Map<String, String>): WholesaleActionResponse

    @GET("wholesale/console/overview")
    suspend fun getWholesalerConsoleOverview(): WholesalerConsoleOverviewResponse

    @POST("wholesale/console/products")
    suspend fun createWholesaleProduct(@Body body: WholesaleProductCreateRequest): WholesaleActionResponse

    @PATCH("wholesale/console/products/{id}/inventory")
    suspend fun updateWholesaleInventory(
        @Path("id") productId: String,
        @Body body: Map<String, Int>
    ): WholesaleActionResponse

    @PATCH("wholesale/console/orders/{id}/status")
    suspend fun updateWholesaleOrderStatus(
        @Path("id") orderId: String,
        @Body body: Map<String, String>
    ): WholesaleActionResponse

    @POST("wholesale/console/rfqs/{id}/quote")
    suspend fun submitWholesalerQuote(
        @Path("id") rfqId: String,
        @Body body: WholesaleQuoteCreateRequest
    ): WholesaleActionResponse

    @POST("wholesale/warehouses")
    suspend fun createWholesaleWarehouse(@Body body: Map<String, String>): WholesaleActionResponse
}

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

    @DELETE("customer/cart/items/{itemId}")
    suspend fun removeCartItem(@Path("itemId") itemId: String): CartResponse

    @DELETE("customer/cart")
    suspend fun clearCart(): CartResponse

    @POST("customer/orders/checkout")
    suspend fun checkout(
        @Body body: Map<String, String>
    ): SingleOrderResponse

    @GET("customer/orders")
    suspend fun getCustomerOrders(): OrdersResponse

    @GET("customer/orders/{id}")
    suspend fun getOrderDetail(@Path("id") orderId: String): SingleOrderResponse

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

    @POST("wholesale/console/rfqs/{id}/reject")
    suspend fun rejectWholesaleRfq(@Path("id") rfqId: String): WholesaleActionResponse

    @POST("wholesale/warehouses")
    suspend fun createWholesaleWarehouse(@Body body: Map<String, String>): WholesaleActionResponse

    // --- AI Smart Grocery List Endpoints ---
    @GET("v1/smart-lists")
    suspend fun getSmartLists(): SmartListsResponse

    @POST("v1/smart-lists")
    suspend fun createSmartList(@Body body: SmartListCreateRequest): SmartListCreateResponse

    @GET("v1/smart-lists/{id}")
    suspend fun getSmartListDetail(@Path("id") id: String): SmartListDetailResponse

    @POST("v1/smart-lists/{id}/process")
    suspend fun processSmartList(
        @Path("id") id: String,
        @Body body: SmartListProcessRequest
    ): SmartListProcessResponse

    @POST("v1/smart-lists/{id}/match-products")
    suspend fun matchSmartListProducts(
        @Path("id") id: String,
        @Body body: Map<String, Double>
    ): SmartListMatchResponse

    @POST("v1/smart-lists/{id}/optimise")
    suspend fun optimiseSmartList(
        @Path("id") id: String,
        @Body body: Map<String, String>
    ): SmartListOptimiseResponse

    @POST("v1/smart-lists/{id}/approve")
    suspend fun approveSmartList(@Path("id") id: String): Map<String, String>

    @POST("v1/smart-lists/{id}/add-to-cart")
    suspend fun addSmartListToCart(
        @Path("id") id: String,
        @Body body: SmartListAddToCartRequest
    ): SmartListAddToCartResponse

    // --- Food Categories & Dishes Endpoints ---
    @GET("verticals/food-categories")
    suspend fun getFoodCategories(
        @Query("q") q: String? = null,
        @Query("vegOnly") vegOnly: Boolean? = null
    ): FoodCategoriesResponse

    @GET("verticals/food-categories/{slug}/items")
    suspend fun getFoodCategoryItems(
        @Path("slug") slug: String,
        @Query("vegOnly") vegOnly: Boolean? = null,
        @Query("q") q: String? = null
    ): FoodCategoryItemsResponse

    // --- Smart Grocery Remembering, Autocomplete & Preferences Memory ---
    @GET("v1/smart-lists/autocomplete")
    suspend fun autocompleteSmartListProducts(@Query("q") q: String): SmartListAutocompleteResponse

    @GET("v1/smart-lists/preferences")
    suspend fun getSmartListPreferences(): SmartListPreferencesResponse

    @PUT("v1/smart-lists/preferences")
    suspend fun updateSmartListPreferences(@Body body: SmartListPreferencesDto): Map<String, Boolean>

    @DELETE("v1/smart-lists/preferences")
    suspend fun deleteSmartListPreferences(): Map<String, Boolean>

    @POST("v1/smart-lists/{id}/duplicate")
    suspend fun duplicateSmartList(@Path("id") id: String): SmartListCreateResponse

    // --- Healthcare Doctor Appointment Endpoints ---
    @GET("v1/healthcare/specialities")
    suspend fun getMedicalSpecialities(): MedicalSpecialitiesResponse

    @GET("v1/healthcare/doctors")
    suspend fun getVerifiedDoctors(
        @Query("q") q: String? = null,
        @Query("speciality") speciality: String? = null
    ): DoctorsListResponse

    @GET("v1/healthcare/doctors/{id}/slots")
    suspend fun getDoctorSlots(
        @Path("id") doctorId: String,
        @Query("date") date: String
    ): DoctorSlotsResponse

    @POST("v1/healthcare/appointments")
    suspend fun bookDoctorAppointment(@Body body: DoctorBookRequest): DoctorAppointmentResponse

    @GET("v1/healthcare/appointments/my")
    suspend fun getMyDoctorAppointments(): MyAppointmentsResponse

    @POST("v1/healthcare/appointments/{id}/cancel")
    suspend fun cancelDoctorAppointment(@Path("id") id: String, @Body body: Map<String, String>): DoctorAppointmentResponse
}

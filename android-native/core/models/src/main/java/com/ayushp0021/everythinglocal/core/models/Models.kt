package com.ayushp0021.everythinglocal.core.models

import kotlinx.serialization.Serializable

@Serializable
data class User(
    val id: String,
    val email: String,
    val phone: String? = null,
    val name: String,
    val role: String, // CUSTOMER, MERCHANT, ADMIN
    val storeId: String? = null,
    val store: Store? = null,
    val stores: List<Store> = emptyList()
)

@Serializable
data class Store(
    val id: String,
    val name: String,
    val slug: String? = null,
    val description: String? = null,
    val category: String = "grocery",
    val addressLine: String = "",
    val city: String = "Indore",
    val pincode: String = "",
    val latitude: Double = 0.0,
    val longitude: Double = 0.0,
    val distanceKm: Double = 0.0,
    val isServiceable: Boolean = true,
    val isPickupAvailable: Boolean = true,
    val serviceRadiusKm: Double = 3.0,
    val rating: Double = 4.8,
    val reviewCount: Int = 0,
    val isOpen: Boolean = true,
    val isVerified: Boolean = true,
    val sampleProducts: List<Product> = emptyList()
)

@Serializable
data class Product(
    val id: String,
    val storeId: String = "",
    val name: String,
    val description: String? = null,
    val category: String = "grocery",
    val mrpPaise: Int = 0,
    val pricePaise: Int = 0,
    val stock: Int = 0,
    val isAvailable: Boolean = true,
    val imageUrl: String? = null,
    val sku: String? = null,
    val barcode: String? = null,
    val brand: String? = null,
    val packageSize: String? = null,
    val store: Store? = null
)

@Serializable
data class Cart(
    val id: String = "",
    val storeId: String? = null,
    val store: Store? = null,
    val items: List<CartItem> = emptyList(),
    val subtotalPaise: Int = 0
)

@Serializable
data class CartItem(
    val id: String = "",
    val productId: String,
    val product: Product,
    val quantity: Int = 1,
    val unitPricePaise: Int = 0
)

@Serializable
data class Order(
    val id: String,
    val orderNumber: String = "",
    val customerId: String = "",
    val storeId: String = "",
    val store: Store? = null,
    val status: String, // PLACED, ACCEPTED, REJECTED, PREPARING, READY_FOR_PICKUP, OUT_FOR_DELIVERY, DELIVERED, COLLECTED, CANCELLED
    val fulfillmentMode: String = "PICKUP", // PICKUP, MERCHANT_DELIVERY, PLATFORM_DELIVERY
    val itemSubtotalPaise: Int = 0,
    val deliveryFeePaise: Int = 0,
    val taxPaise: Int = 0,
    val discountPaise: Int = 0,
    val totalAmountPaise: Int = 0,
    val createdAt: String = "",
    val items: List<OrderItem> = emptyList()
)

@Serializable
data class OrderItem(
    val id: String = "",
    val productId: String = "",
    val product: Product? = null,
    val quantity: Int = 1,
    val unitPricePaise: Int = 0
)

@Serializable
data class OrderQuote(
    val itemSubtotalPaise: Int,
    val deliveryFeePaise: Int,
    val totalAmountPaise: Int,
    val isMOVMet: Boolean,
    val minOrderValuePaise: Int = 19900
)

@Serializable
data class CatalogueLookupResponse(
    val matchFound: Boolean,
    val source: String? = null,
    val product: Product? = null,
    val error: String? = null
)

@Serializable
data class ImageUploadResponse(
    val success: Boolean,
    val url: String,
    val filename: String = "",
    val size: Long = 0,
    val provider: String = "local"
)

@Serializable
data class LoginRequest(
    val emailOrPhone: String,
    val password: String
)

@Serializable
data class RegisterRequest(
    val email: String,
    val phone: String? = null,
    val name: String,
    val password: String,
    val role: String = "CUSTOMER"
)

@Serializable
data class AuthResponse(
    val message: String = "",
    val token: String,
    val user: User
)

@Serializable
data class StoresResponse(
    val totalFound: Int = 0,
    val stores: List<Store> = emptyList()
)

@Serializable
data class ProductsSearchResponse(
    val totalMatches: Int = 0,
    val products: List<Product> = emptyList()
)

@Serializable
data class CartResponse(
    val success: Boolean = true,
    val cart: Cart? = null
)

@Serializable
data class OrdersResponse(
    val orders: List<Order> = emptyList()
)

@Serializable
data class SingleOrderResponse(
    val order: Order
)

@Serializable
data class OrderStatusUpdateRequest(
    val status: String
)

@Serializable
data class MerchantApplicationDto(
    val id: String = "",
    val referenceNumber: String = "",
    val status: String = "DRAFT",
    val currentStep: Int = 1,
    val ownerName: String = "",
    val ownerPhone: String = "",
    val ownerEmail: String = "",
    val isPhoneVerified: Boolean = false,
    val businessName: String? = null,
    val storeName: String? = null,
    val panNumber: String? = null,
    val gstin: String? = null,
    val fssaiNumber: String? = null,
    val drugLicenseNumber: String? = null,
    val category: String? = "Grocery & Daily Staples",
    val addressLine: String? = null,
    val city: String? = "Indore",
    val pincode: String? = "452001",
    val deliveryRadiusKm: Double = 3.0,
    val commissionRatePct: Double = 3.5,
    val adminFeedback: String? = null,
    val rejectionReason: String? = null
)

@Serializable
data class StartOnboardingRequest(
    val ownerName: String,
    val ownerPhone: String,
    val ownerEmail: String,
    val password: String,
    val communicationConsent: Boolean = true
)

@Serializable
data class StartOnboardingResponse(
    val message: String,
    val token: String? = null,
    val application: MerchantApplicationDto
)

@Serializable
data class VerifyPhoneOtpRequest(
    val referenceNumber: String,
    val otp: String
)

@Serializable
data class ApplicationResponse(
    val application: MerchantApplicationDto
)

// --- Delivery Partner Models ---
@Serializable
data class DeliveryPartnerProfile(
    val id: String,
    val userId: String,
    val riderCode: String,
    val vehicleType: String = "SCOOTER",
    val vehicleNumber: String = "",
    val drivingLicenceNumber: String = "",
    val panNumber: String? = null,
    val bankAccountNumber: String? = null,
    val bankIfsc: String? = null,
    val isVerified: Boolean = false,
    val isActive: Boolean = true,
    val isOnline: Boolean = false,
    val currentLatitude: Double? = null,
    val currentLongitude: Double? = null,
    val rating: Double = 5.0,
    val totalDeliveries: Int = 0,
    val approvalStatus: String = "UNDER_REVIEW",
    val serviceArea: String = "Indore - All Zones"
)

@Serializable
data class DeliveryTaskDto(
    val id: String,
    val taskNumber: String,
    val parentOrderId: String? = null,
    val merchantOrderId: String? = null,
    val riderId: String? = null,
    val status: String, // AVAILABLE, OFFERED, ACCEPTED, AT_STORE, PICKED_UP, EN_ROUTE, DELIVERED
    val pickupLocationName: String,
    val pickupAddress: String,
    val pickupLatitude: Double = 0.0,
    val pickupLongitude: Double = 0.0,
    val deliveryAddress: String,
    val deliveryLatitude: Double = 0.0,
    val deliveryLongitude: Double = 0.0,
    val estimatedDistanceKm: Double = 2.5,
    val estimatedMinutes: Int = 30,
    val riderBasePayoutPaise: Int = 3000,
    val surgePayoutPaise: Int = 0,
    val totalPayoutPaise: Int = 3000,
    val pickupOtp: String? = null,
    val deliveryOtpAttempts: Int = 0,
    val deliveryOtpMaxAttempts: Int = 5,
    val acceptanceDeadline: String? = null
)

@Serializable
data class DeliveryTaskOfferDto(
    val id: String,
    val taskId: String,
    val partnerId: String,
    val status: String,
    val expiresAt: String,
    val task: DeliveryTaskDto
)

@Serializable
data class DeliverySendOtpResponse(
    val success: Boolean = true,
    val message: String = "",
    val phone: String? = null,
    val devOtp: String? = null,
    val error: String? = null
)

@Serializable
data class DeliveryAuthResponse(
    val success: Boolean,
    val token: String,
    val isNewUser: Boolean = false,
    val user: User,
    val partnerProfile: DeliveryPartnerProfile? = null
)

@Serializable
data class DeliveryProfileResponse(
    val partner: DeliveryPartnerProfile
)

@Serializable
data class DeliveryTaskOffersResponse(
    val offers: List<DeliveryTaskOfferDto> = emptyList()
)

@Serializable
data class DeliveryTaskResponse(
    val success: Boolean,
    val task: DeliveryTaskDto,
    val payoutPaise: Int? = null
)

@Serializable
data class DeliveryEarningEntryDto(
    val id: String,
    val type: String,
    val amountPaise: Int,
    val description: String,
    val settlementStatus: String,
    val createdAt: String
)

@Serializable
data class DeliveryEarningsResponse(
    val partnerCode: String,
    val rating: Double = 5.0,
    val totalDeliveries: Int = 0,
    val totalEarningsPaise: Int = 0,
    val unsettledEarningsPaise: Int = 0,
    val earnings: List<DeliveryEarningEntryDto> = emptyList()
)

@Serializable
data class DeliverySettlementDto(
    val id: String,
    val payoutReference: String,
    val netPayoutPaise: Int,
    val status: String,
    val processedAt: String
)

@Serializable
data class DeliverySettlementsResponse(
    val settlements: List<DeliverySettlementDto> = emptyList()
)

@Serializable
data class DeliveryOnboardingRequest(
    val name: String,
    val drivingLicenceNumber: String,
    val panNumber: String? = null,
    val vehicleType: String,
    val vehicleNumber: String,
    val bankAccountNumber: String,
    val bankIfsc: String,
    val emergencyContactName: String? = null,
    val emergencyContactPhone: String? = null,
    val serviceArea: String = "Indore - All Zones"
)

@Serializable
data class DeliveryOnboardingResponse(
    val success: Boolean,
    val message: String,
    val profile: DeliveryPartnerProfile
)

// ============================================================================
// WHOLESALE MARKETPLACE & WHOLESALER APP MODELS
// ============================================================================

@Serializable
data class WholesaleCategoryDto(
    val id: String,
    val name: String,
    val slug: String,
    val description: String? = null,
    val icon: String? = null
)

@Serializable
data class WholesaleCategoriesResponse(
    val categories: List<WholesaleCategoryDto> = emptyList()
)

@Serializable
data class WholesalerSummaryDto(
    val id: String,
    val businessName: String,
    val slug: String? = null,
    val businessType: String = "WHOLESALER",
    val city: String = "Indore",
    val state: String = "Madhya Pradesh",
    val isVerified: Boolean = false
)

@Serializable
data class WholesalePriceTierDto(
    val id: String = "",
    val minQty: Int,
    val maxQty: Int? = null,
    val pricePaise: Int
)

@Serializable
data class WholesaleInventoryDto(
    val id: String = "",
    val availableQty: Int = 0,
    val reservedQty: Int = 0,
    val lowStockThreshold: Int = 20
)

@Serializable
data class WholesaleProductDto(
    val id: String,
    val wholesalerId: String = "",
    val categoryId: String = "",
    val title: String,
    val slug: String = "",
    val brand: String? = null,
    val description: String = "",
    val mainImageUrl: String = "",
    val sku: String = "",
    val hsnCode: String? = null,
    val unitOfMeasurement: String = "pieces",
    val packageSize: String? = null,
    val moq: Int = 10,
    val basePricePaise: Int = 0,
    val listingType: String = "TIERED",
    val dispatchTime: String = "24-48 Hours",
    val taxClassification: String = "GST_5",
    val approvalStatus: String = "APPROVED",
    val category: WholesaleCategoryDto? = null,
    val wholesaler: WholesalerSummaryDto? = null,
    val priceTiers: List<WholesalePriceTierDto> = emptyList(),
    val inventories: List<WholesaleInventoryDto> = emptyList()
)

@Serializable
data class WholesaleProductsResponse(
    val products: List<WholesaleProductDto> = emptyList()
)

@Serializable
data class WholesaleWarehouseDto(
    val id: String,
    val name: String,
    val addressLine: String,
    val city: String,
    val state: String,
    val pincode: String,
    val contactPhone: String? = null,
    val isDefault: Boolean = false
)

@Serializable
data class WholesalerProfileDto(
    val id: String,
    val userId: String,
    val businessName: String,
    val legalBusinessName: String,
    val businessType: String = "WHOLESALER",
    val hasGst: Boolean = false,
    val gstin: String? = null,
    val panNumber: String? = null,
    val businessAddress: String = "",
    val city: String = "Indore",
    val state: String = "Madhya Pradesh",
    val pincode: String = "",
    val contactName: String = "",
    val contactPhone: String = "",
    val contactEmail: String = "",
    val verificationStatus: String = "PENDING",
    val isVerified: Boolean = false,
    val warehouses: List<WholesaleWarehouseDto> = emptyList()
)

@Serializable
data class WholesaleConsoleMetricsDto(
    val totalOrders: Int = 0,
    val totalGmvPaise: Int = 0,
    val revenuePaise: Int = 0,
    val pendingOrders: Int = 0,
    val productsListed: Int = 0,
    val lowStock: Int = 0,
    val pendingRfqs: Int = 0,
    val acceptedQuotations: Int = 0,
    val averageOrderValuePaise: Int = 0
)

@Serializable
data class WholesaleBuyerSummaryDto(
    val id: String = "",
    val name: String = "",
    val email: String? = null,
    val phone: String? = null
)

@Serializable
data class WholesaleShipmentSummaryDto(
    val id: String = "",
    val carrierName: String? = null,
    val trackingNumber: String? = null,
    val lrNumber: String? = null,
    val vehicleDetails: String? = null,
    val status: String = "DISPATCHED"
)

@Serializable
data class WholesaleOrderItemDto(
    val id: String = "",
    val productId: String,
    val productTitle: String,
    val sku: String = "",
    val unitOfMeasurement: String = "pieces",
    val quantity: Int,
    val agreedUnitPricePaise: Int,
    val lineTotalPaise: Int
)

@Serializable
data class WholesaleOrderDto(
    val id: String,
    val orderNumber: String,
    val status: String,
    val paymentStatus: String = "PENDING",
    val paymentMethod: String = "ONLINE",
    val fulfillmentMethod: String = "TRANSPORTER",
    val subtotalPaise: Int = 0,
    val taxPaise: Int = 0,
    val totalPaise: Int = 0,
    val invoiceNumber: String? = null,
    val wholesaler: WholesalerSummaryDto? = null,
    val buyer: WholesaleBuyerSummaryDto? = null,
    val shipments: List<WholesaleShipmentSummaryDto> = emptyList(),
    val items: List<WholesaleOrderItemDto> = emptyList(),
    val createdAt: String = ""
)

@Serializable
data class WholesaleOrdersResponse(
    val orders: List<WholesaleOrderDto> = emptyList()
)

@Serializable
data class WholesaleQuotationDto(
    val id: String,
    val quotedUnitPricePaise: Int,
    val quotedQty: Int,
    val deliveryChargePaise: Int = 0,
    val taxPaise: Int = 0,
    val totalPaise: Int,
    val validUntil: String,
    val termsAndConditions: String? = null,
    val status: String
)

@Serializable
data class WholesaleRfqDto(
    val id: String,
    val rfqNumber: String,
    val requestedQty: Int,
    val deliveryCity: String,
    val deliveryPincode: String,
    val status: String,
    val requirements: String? = null,
    val product: WholesaleProductDto? = null,
    val wholesaler: WholesalerSummaryDto? = null,
    val buyer: WholesaleBuyerSummaryDto? = null,
    val quotations: List<WholesaleQuotationDto> = emptyList()
)

@Serializable
data class WholesaleRfqsResponse(
    val rfqs: List<WholesaleRfqDto> = emptyList()
)

@Serializable
data class WholesalerConsoleOverviewResponse(
    val profile: WholesalerProfileDto,
    val metrics: WholesaleConsoleMetricsDto,
    val products: List<WholesaleProductDto> = emptyList(),
    val orders: List<WholesaleOrderDto> = emptyList(),
    val rfqs: List<WholesaleRfqDto> = emptyList()
)

@Serializable
data class WholesaleCartSummaryDto(
    val itemCount: Int = 0,
    val subtotalPaise: Int = 0,
    val taxPaise: Int = 0,
    val totalPaise: Int = 0
)

@Serializable
data class WholesaleCartItemDto(
    val id: String,
    val productId: String,
    val quantity: Int,
    val unitPricePaise: Int = 0,
    val lineTotalPaise: Int = 0,
    val product: WholesaleProductDto
)

@Serializable
data class WholesaleCartResponse(
    val items: List<WholesaleCartItemDto> = emptyList(),
    val summary: WholesaleCartSummaryDto = WholesaleCartSummaryDto()
)

@Serializable
data class WholesaleCartAddRequest(
    val productId: String,
    val quantity: Int
)

@Serializable
data class WholesaleShippingAddressDto(
    val addressLine: String,
    val city: String,
    val state: String = "Madhya Pradesh",
    val pincode: String
)

@Serializable
data class WholesaleCheckoutRequest(
    val shippingAddress: WholesaleShippingAddressDto,
    val paymentMethod: String = "ONLINE",
    val fulfillmentMethod: String = "TRANSPORTER",
    val notes: String? = null
)

@Serializable
data class WholesaleRfqCreateRequest(
    val productId: String,
    val requestedQty: Int,
    val deliveryCity: String,
    val deliveryState: String = "Madhya Pradesh",
    val deliveryPincode: String,
    val deliveryAddress: String,
    val requirements: String? = null
)

@Serializable
data class WholesaleProductCreateRequest(
    val categoryId: String,
    val title: String,
    val brand: String? = null,
    val description: String,
    val sku: String,
    val unitOfMeasurement: String = "pieces",
    val moq: Int = 10,
    val basePricePaise: Int,
    val listingType: String = "TIERED",
    val initialStock: Int = 100,
    val priceTiers: List<WholesalePriceTierDto> = emptyList()
)

@Serializable
data class WholesaleQuoteCreateRequest(
    val quotedUnitPricePaise: Int,
    val quotedQty: Int,
    val deliveryChargePaise: Int = 0,
    val validDays: Int = 7,
    val termsAndConditions: String? = null
)

@Serializable
data class WholesaleActionResponse(
    val message: String? = null
)

// --- AI Smart Grocery List Models ---
@Serializable
data class SmartListSummaryDto(
    val id: String,
    val title: String,
    val status: String = "DRAFT",
    val monthlyBudgetPaise: Int? = null,
    val totalEstimatedPaise: Int = 0,
    val estimatedSavingsPaise: Int = 0,
    val itemCount: Int = 0,
    val createdAt: String = ""
)

@Serializable
data class SmartListBudgetGuardianDto(
    val currentMonthSpendPaise: Int = 0,
    val previousMonthSpendPaise: Int = 0
)

@Serializable
data class SmartListsResponse(
    val lists: List<SmartListSummaryDto> = emptyList(),
    val budgetGuardian: SmartListBudgetGuardianDto = SmartListBudgetGuardianDto()
)

@Serializable
data class SmartListCreateRequest(
    val title: String? = null,
    val monthlyBudgetPaise: Int? = 800000
)

@Serializable
data class SmartListCreateResponse(
    val list: SmartListSummaryDto
)

@Serializable
data class SmartListItemDto(
    val id: String,
    val rawText: String = "",
    val productName: String,
    val brand: String? = null,
    val quantity: Double = 1.0,
    val unit: String = "pack",
    val ocrConfidence: Double = 1.0,
    val matchConfidence: Double = 0.0,
    val isAmbiguous: Boolean = false,
    val isEssential: Boolean = true,
    val isApproved: Boolean = true,
    val selectedProductId: String? = null,
    val selectedStoreId: String? = null,
    val substitutionStatus: String = "NONE"
)

@Serializable
data class SmartListDetailResponse(
    val list: SmartListSummaryDto,
    val items: List<SmartListItemDto> = emptyList()
)

@Serializable
data class SmartListProcessRequest(
    val rawText: String? = null,
    val uploadId: String? = null
)

@Serializable
data class SmartListProcessResponse(
    val items: List<SmartListItemDto> = emptyList()
)

@Serializable
data class SmartListMerchantQuoteDto(
    val productId: String,
    val storeId: String,
    val storeName: String,
    val locality: String = "",
    val productName: String,
    val brand: String? = null,
    val imageUrl: String? = null,
    val pricePaise: Int,
    val mrpPaise: Int? = null,
    val discountPct: Int = 0,
    val stock: Int = 0,
    val unitPricePaisePer100: Int = 0,
    val etaMinutes: Int = 20,
    val distanceKm: Double = 1.0,
    val verifiedAt: String = ""
)

@Serializable
data class SmartListMatchEntryDto(
    val item: SmartListItemDto,
    val matchConfidence: Double = 0.0,
    val bestMatch: SmartListMerchantQuoteDto? = null,
    val merchantQuotes: List<SmartListMerchantQuoteDto> = emptyList(),
    val alternatives: List<SmartListMerchantQuoteDto> = emptyList()
)

@Serializable
data class SmartListMatchResponse(
    val matches: List<SmartListMatchEntryDto> = emptyList()
)

@Serializable
data class SmartListOptimisedItemDto(
    val listItemId: String = "",
    val productId: String,
    val productName: String,
    val requestedQty: Int = 1,
    val pricePaise: Int = 0,
    val lineTotalPaise: Int = 0
)

@Serializable
data class SmartListStoreAllocationDto(
    val storeId: String,
    val storeName: String,
    val subtotalPaise: Int = 0,
    val deliveryFeePaise: Int = 0,
    val meetsMinOrder: Boolean = true,
    val shortfallPaise: Int = 0,
    val items: List<SmartListOptimisedItemDto> = emptyList()
)

@Serializable
data class SmartListStrategyResultDto(
    val strategy: String,
    val description: String = "",
    val allocations: List<SmartListStoreAllocationDto> = emptyList(),
    val subtotalPaise: Int = 0,
    val deliveryFeesPaise: Int = 0,
    val totalPayablePaise: Int = 0,
    val merchantCount: Int = 0,
    val unmatchedCount: Int = 0
)

@Serializable
data class SmartListStrategyMapDto(
    val LOWEST_COST: SmartListStrategyResultDto,
    val FEWER_STORES: SmartListStrategyResultDto,
    val PREFERRED_BRANDS: SmartListStrategyResultDto,
    val SINGLE_STORE: SmartListStrategyResultDto
)

@Serializable
data class SmartListOptimiseResponse(
    val recommended: SmartListStrategyResultDto,
    val estimatedSavingsPaise: Int = 0,
    val strategies: SmartListStrategyMapDto
)

@Serializable
data class SmartListCartLineRequest(
    val productId: String,
    val quantity: Int
)

@Serializable
data class SmartListAddToCartRequest(
    val idempotencyKey: String,
    val items: List<SmartListCartLineRequest>
)

@Serializable
data class SmartListAddToCartResponse(
    val success: Boolean = true,
    val addedCount: Int = 0,
    val deduplicated: Boolean = false
)

// --- Food Categories & Dishes Models ---
@Serializable
data class FoodCategoryDto(
    val id: String,
    val name: String,
    val slug: String,
    val imageUrl: String,
    val keywords: String = "",
    val isVeg: Int = 1,
    val displayOrder: Int = 0,
    val isActive: Int = 1
)

@Serializable
data class FoodCategoriesResponse(
    val categories: List<FoodCategoryDto> = emptyList(),
    val total: Int = 0,
    val city: String = "Indore"
)

@Serializable
data class FoodDishItemDto(
    val id: String,
    val restaurantId: String,
    val storeId: String = "",
    val storeName: String = "",
    val name: String,
    val description: String? = null,
    val pricePaise: Int = 0,
    val isVeg: Boolean = true,
    val isJain: Boolean = false,
    val prepMinutes: Int = 20,
    val rating: Double = 4.5,
    val imageUrl: String? = null
)

@Serializable
data class FoodCategoryItemsResponse(
    val category: FoodCategoryDto? = null,
    val items: List<FoodDishItemDto> = emptyList(),
    val city: String = "Indore"
)

// --- Smart Grocery Remembering, Autocomplete & Preferences Memory ---
@Serializable
data class SmartListAutocompleteDto(
    val productId: String,
    val name: String,
    val brand: String? = null,
    val packageSize: String? = null,
    val pricePaise: Int = 0,
    val storeName: String = ""
)

@Serializable
data class SmartListAutocompleteResponse(
    val suggestions: List<SmartListAutocompleteDto> = emptyList()
)

@Serializable
data class SmartListPreferencesDto(
    val preferredBrands: List<String> = emptyList(),
    val vegOnly: Boolean = false,
    val suggestionsEnabled: Boolean = true
)

@Serializable
data class SmartListPreferencesResponse(
    val preferences: SmartListPreferencesDto = SmartListPreferencesDto()
)

// --- Healthcare Doctor Appointment Models ---
@Serializable
data class MedicalSpecialityDto(
    val id: String,
    val name: String,
    val slug: String,
    val description: String = ""
)

@Serializable
data class MedicalSpecialitiesResponse(
    val specialities: List<MedicalSpecialityDto> = emptyList(),
    val city: String = "Indore"
)

@Serializable
data class DoctorProfileDto(
    val id: String,
    val fullName: String,
    val qualifications: String,
    val specialityName: String = "",
    val specialitySlug: String = "",
    val registrationNumber: String,
    val registrationCouncil: String = "MPMC",
    val yearsExperience: Int? = null,
    val clinicName: String,
    val clinicAddress: String,
    val locality: String = "Indore",
    val consultationFeePaise: Int = 50000,
    val supportsOnline: Boolean = false,
    val supportsPayAtClinic: Boolean = true,
    val startTime: String = "10:00",
    val endTime: String = "19:00",
    val distanceKm: Double? = null
)

@Serializable
data class DoctorsListResponse(
    val doctors: List<DoctorProfileDto> = emptyList(),
    val city: String = "Indore"
)

@Serializable
data class DoctorSlotDto(
    val time: String,
    val available: Boolean = true
)

@Serializable
data class DoctorSlotsResponse(
    val date: String,
    val slots: List<DoctorSlotDto> = emptyList()
)

@Serializable
data class DoctorBookRequest(
    val doctorId: String,
    val appointmentDate: String,
    val slotTime: String,
    val consultationType: String = "IN_CLINIC",
    val paymentMode: String = "PAY_AT_CLINIC",
    val consentAccepted: Boolean = true
)

@Serializable
data class DoctorAppointmentDto(
    val id: String,
    val appointmentNumber: String,
    val doctorId: String,
    val doctorName: String = "",
    val clinicName: String = "",
    val locality: String = "",
    val specialityName: String = "",
    val appointmentDate: String,
    val slotTime: String,
    val totalPaise: Int = 0,
    val status: String = "CONFIRMED",
    val paymentMode: String = "PAY_AT_CLINIC",
    val paymentStatus: String = "PENDING"
)

@Serializable
data class DoctorAppointmentResponse(
    val appointment: DoctorAppointmentDto
)

@Serializable
data class MyAppointmentsResponse(
    val appointments: List<DoctorAppointmentDto> = emptyList()
)

package com.ayushp0021.everythinglocal.data

import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.common.AppError
import com.ayushp0021.everythinglocal.core.common.EnvironmentConfig
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.ApiErrorParser
import com.ayushp0021.everythinglocal.core.network.EverythingLocalApi
import com.ayushp0021.everythinglocal.core.network.NetworkClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

/**
 * Result wrapper returning either a real server response or a parsed AppError.
 */
sealed class RepoResult<out T> {
    data class Success<T>(val data: T) : RepoResult<T>()
    data class Failure(val error: AppError) : RepoResult<Nothing>()

    val isSuccess: Boolean get() = this is Success
    fun getOrNull(): T? = (this as? Success)?.data
    fun errorOrNull(): AppError? = (this as? Failure)?.error
}

interface SessionStore {
    val cachedToken: String?
    suspend fun hydrate()
    suspend fun saveSession(token: String, userId: String, email: String, name: String, role: String)
    suspend fun clearSession()
    suspend fun getUserName(): String?
    suspend fun getUserEmail(): String?
    suspend fun getUserRole(): String?
}

class AndroidSessionStore(private val sessionManager: SessionManager) : SessionStore {
    override val cachedToken: String? get() = sessionManager.cachedToken
    override suspend fun hydrate() = sessionManager.hydrate()
    override suspend fun saveSession(token: String, userId: String, email: String, name: String, role: String) =
        sessionManager.saveSession(token = token, userId = userId, email = email, name = name, role = role)
    override suspend fun clearSession() = sessionManager.clearSession()
    override suspend fun getUserName(): String? = sessionManager.userNameFlow.firstOrNull()
    override suspend fun getUserEmail(): String? = sessionManager.userEmailFlow.firstOrNull()
    override suspend fun getUserRole(): String? = sessionManager.userRoleFlow.firstOrNull()
}

class CustomerRepository(
    val api: EverythingLocalApi,
    private val sessionStore: SessionStore,
    val environmentConfig: EnvironmentConfig,
    val sessionManager: SessionManager? = null
) {
    constructor(
        sessionManager: SessionManager,
        environmentConfig: EnvironmentConfig,
        authScope: CoroutineScope = CoroutineScope(SupervisorJob() + Dispatchers.IO),
        networkClient: NetworkClient = NetworkClient(
            environmentConfig = environmentConfig,
            tokenProvider = { sessionManager.cachedToken },
            debugBaseUrlOverrideProvider = { sessionManager.cachedCustomBaseUrl },
            onUnauthorized = {
                authScope.launch { sessionManager.handleSessionExpired() }
            }
        )
    ) : this(
        api = networkClient.api,
        sessionStore = AndroidSessionStore(sessionManager),
        environmentConfig = environmentConfig,
        sessionManager = sessionManager
    )

    private suspend inline fun <T> safeCall(crossinline block: suspend () -> T): RepoResult<T> =
        withContext(Dispatchers.IO) {
            try {
                RepoResult.Success(block())
            } catch (t: Throwable) {
                RepoResult.Failure(ApiErrorParser.fromThrowable(t))
            }
        }

    // --- Auth & Session ---

    suspend fun hydrateSession(): User? {
        sessionStore.hydrate()
        if (sessionStore.cachedToken.isNullOrBlank()) return null
        val name = sessionStore.getUserName() ?: return null
        val email = sessionStore.getUserEmail() ?: ""
        val role = sessionStore.getUserRole() ?: "CUSTOMER"
        return User(id = "", email = email, name = name, role = role)
    }

    suspend fun fetchCurrentUser(): RepoResult<User> = safeCall {
        val me = api.getMe()
        me.user
    }

    suspend fun login(emailOrPhone: String, password: String): RepoResult<User> = safeCall {
        val res = api.login(LoginRequest(emailOrPhone = emailOrPhone.trim(), password = password))
        sessionStore.saveSession(
            token = res.token,
            userId = res.user.id,
            email = res.user.email,
            name = res.user.name,
            role = res.user.role
        )
        res.user
    }

    suspend fun register(
        name: String,
        email: String,
        phone: String?,
        password: String
    ): RepoResult<User> = safeCall {
        val res = api.register(
            RegisterRequest(
                name = name.trim(),
                email = email.trim(),
                phone = phone?.trim()?.takeIf { it.isNotBlank() },
                password = password,
                role = "CUSTOMER"
            )
        )
        sessionStore.saveSession(
            token = res.token,
            userId = res.user.id,
            email = res.user.email,
            name = res.user.name,
            role = res.user.role
        )
        res.user
    }

    suspend fun logout() = withContext(Dispatchers.IO) {
        sessionStore.clearSession()
    }

    fun hasActiveToken(): Boolean = !sessionStore.cachedToken.isNullOrBlank()

    // --- Discovery & Search ---

    suspend fun getNearbyStores(
        lat: Double,
        lng: Double,
        category: String? = null
    ): RepoResult<List<Store>> = safeCall {
        val catParam = if (category == null || category == "all") null else category
        api.getNearbyStores(lat, lng, catParam).stores
    }

    suspend fun getStoreDetail(storeId: String, lat: Double, lng: Double): RepoResult<Store> = safeCall {
        api.getStoreDetail(storeId, lat, lng)
    }

    suspend fun searchProducts(
        query: String,
        category: String? = null,
        lat: Double,
        lng: Double
    ): RepoResult<List<Product>> = safeCall {
        val catParam = if (category == null || category == "all") null else category
        api.searchProducts(query, catParam, lat, lng).products
    }

    // --- Cart (Server-Authoritative) ---

    suspend fun getCartSnapshot(): RepoResult<CartSnapshot> = safeCall {
        CustomerLogic.computeCartSnapshot(api.getCart())
    }

    suspend fun upsertCartItem(
        storeId: String,
        productId: String,
        quantity: Int
    ): RepoResult<CartSnapshot> = safeCall {
        val response = api.upsertCartItem(
            CartItemUpsertRequest(
                storeId = storeId,
                productId = productId,
                quantity = quantity.coerceAtLeast(0)
            )
        )
        // Re-fetch authoritative cart snapshot so top-level MOV/shortfall stay in sync
        if (response.subtotalPaise != null || response.meetsMinimumOrderValue != null) {
            CustomerLogic.computeCartSnapshot(response)
        } else {
            CustomerLogic.computeCartSnapshot(api.getCart())
        }
    }

    suspend fun removeCartItem(itemId: String): RepoResult<CartSnapshot> = safeCall {
        api.removeCartItem(itemId)
        CustomerLogic.computeCartSnapshot(api.getCart())
    }

    suspend fun clearCart(): RepoResult<CartSnapshot> = safeCall {
        api.clearCart()
        CartSnapshot()
    }

    // --- Delivery Quotes & Checkout ---

    suspend fun getDeliveryQuotes(
        cart: Cart,
        customerLat: Double,
        customerLng: Double
    ): RepoResult<List<DeliveryTierQuote>> = safeCall {
        val groups = CustomerLogic.groupCartByStore(cart)
        val storeIds = groups.map { it.storeId }
        val itemsPayload = cart.items.map { item ->
            DeliveryQuoteItemRequest(
                storeId = item.product.storeId.ifBlank { cart.storeId ?: "default-store" },
                quantity = item.quantity,
                weightKg = 0.5
            )
        }
        api.getDeliveryQuotes(
            DeliveryQuoteRequest(
                storeIds = storeIds,
                customerLat = customerLat,
                customerLng = customerLng,
                items = itemsPayload
            )
        ).quotes
    }

    suspend fun checkoutMultiStore(
        deliveryPriorityTier: String,
        customerLat: Double,
        customerLng: Double,
        deliveryAddress: String,
        idempotencyKey: String = "IDEMP-PORD-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(8)}"
    ): RepoResult<OrderConfirmationData> = safeCall {
        val res = api.checkoutMultiStore(
            MultiStoreCheckoutRequest(
                deliveryPriorityTier = deliveryPriorityTier,
                customerLat = customerLat,
                customerLng = customerLng,
                deliveryAddress = deliveryAddress,
                idempotencyKey = idempotencyKey
            )
        )
        val parent = res.parentOrder
        if (parent != null) {
            OrderConfirmationData(
                orderNumber = parent.orderNumber.ifBlank { parent.id },
                status = parent.status,
                itemSubtotalPaise = parent.itemSubtotalPaise,
                deliveryFeePaise = parent.deliveryFeePaise,
                totalAmountPaise = parent.totalAmountPaise,
                deliveryPriorityTier = parent.deliveryPriorityTier ?: deliveryPriorityTier,
                deliveryAddress = parent.deliveryAddress ?: deliveryAddress,
                parentOrder = parent,
                childOrders = res.childOrders,
                message = res.message
            )
        } else {
            val firstChild = res.childOrders.firstOrNull()
                ?: throw IllegalStateException(res.message ?: "Server did not return an order confirmation.")
            OrderConfirmationData(
                orderNumber = firstChild.orderNumber.ifBlank { firstChild.id },
                status = firstChild.status,
                itemSubtotalPaise = firstChild.itemSubtotalPaise,
                deliveryFeePaise = firstChild.deliveryFeePaise,
                totalAmountPaise = firstChild.totalAmountPaise,
                deliveryPriorityTier = deliveryPriorityTier,
                deliveryAddress = deliveryAddress,
                childOrders = res.childOrders,
                singleOrder = firstChild,
                message = res.message
            )
        }
    }

    suspend fun checkoutSingleStore(
        storeId: String,
        fulfillmentMode: String,
        idempotencyKey: String = "IDEMP-ORD-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(8)}"
    ): RepoResult<OrderConfirmationData> = safeCall {
        val order = api.checkout(
            mapOf(
                "storeId" to storeId,
                "fulfillmentMode" to fulfillmentMode,
                "idempotencyKey" to idempotencyKey
            )
        ).order
        OrderConfirmationData(
            orderNumber = order.orderNumber.ifBlank { order.id },
            status = order.status,
            itemSubtotalPaise = order.itemSubtotalPaise,
            deliveryFeePaise = order.deliveryFeePaise,
            totalAmountPaise = order.totalAmountPaise,
            deliveryPriorityTier = order.deliveryPriorityTier,
            deliveryAddress = order.deliveryAddress,
            singleOrder = order
        )
    }

    // --- Orders ---

    suspend fun getOrders(): RepoResult<List<Order>> = safeCall {
        api.getCustomerOrders().orders
    }

    suspend fun getOrderDetail(orderId: String): RepoResult<Order> = safeCall {
        api.getOrderDetail(orderId).order
    }

    // --- Saved Addresses ---

    suspend fun getAddresses(): RepoResult<List<CustomerAddress>> = safeCall {
        api.getCustomerAddresses().addresses
    }

    suspend fun createAddress(req: CreateAddressRequest): RepoResult<Unit> = safeCall {
        api.createCustomerAddress(req)
        Unit
    }

    suspend fun deleteAddress(id: String): RepoResult<Unit> = safeCall {
        api.deleteCustomerAddress(id)
        Unit
    }

    suspend fun setDefaultAddress(id: String): RepoResult<Unit> = safeCall {
        api.setDefaultCustomerAddress(id)
        Unit
    }

    // --- Location Services ---

    suspend fun getServiceability(lat: Double, lng: Double): RepoResult<ServiceabilityInfo> = safeCall {
        api.getLocationServiceability(lat, lng)
    }

    suspend fun reverseGeocode(lat: Double, lng: Double): RepoResult<GeocodedLocation> = safeCall {
        api.reverseGeocode(lat, lng).address
            ?: throw IllegalStateException("No address details returned for this location.")
    }

    suspend fun checkPincode(pincode: String): RepoResult<PincodeCheckResponse> = safeCall {
        api.checkPincode(pincode.trim())
    }

    suspend fun validateCartLocation(
        items: List<CartItem>,
        lat: Double,
        lng: Double,
        city: String?
    ): RepoResult<CartValidationResponse> = safeCall {
        api.validateCartLocation(
            CartValidationRequest(items = items, lat = lat, lng = lng, city = city)
        )
    }
}

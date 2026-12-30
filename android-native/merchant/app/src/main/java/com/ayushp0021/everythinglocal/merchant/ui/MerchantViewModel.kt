package com.ayushp0021.everythinglocal.merchant.ui

import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ayushp0021.everythinglocal.core.models.Order
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.core.models.Store
import com.ayushp0021.everythinglocal.merchant.data.MerchantRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.launch

data class MerchantUiState(
    val store: Store? = null,
    val products: List<Product> = emptyList(),
    val orders: List<Order> = emptyList(),
    val isAuthenticated: Boolean = false,
    val isStoreOpen: Boolean = true,
    val scannedBarcode: String? = null,
    val lookupMatch: Product? = null,
    val uploadedImageUrl: String? = null,
    val isLoading: Boolean = false,
    val statusMessage: String? = null,
    val errorMessage: String? = null,
    val diagnosticsEndpoint: String? = null
)

class MerchantViewModel(
    val repository: MerchantRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(MerchantUiState())
    val uiState: StateFlow<MerchantUiState> = _uiState.asStateFlow()

    val environment get() = repository.environmentConfig.environment

    init {
        checkSessionAndLoad()
        observeAuthEvents()
    }

    private fun observeAuthEvents() {
        viewModelScope.launch {
            repository.sessionManager.authEventBus.events.collect { event ->
                if (event is com.ayushp0021.everythinglocal.core.authentication.AuthEvent.SessionExpired) {
                    _uiState.value = MerchantUiState(errorMessage = event.reason)
                }
            }
        }
    }

    fun checkSessionAndLoad() {
        viewModelScope.launch {
            val token = repository.sessionManager.getToken()
            if (token.isNullOrBlank()) {
                _uiState.value = _uiState.value.copy(
                    isAuthenticated = false,
                    store = null,
                    products = emptyList(),
                    orders = emptyList(),
                    isLoading = false,
                    errorMessage = null
                )
            } else {
                _uiState.value = _uiState.value.copy(isAuthenticated = true)
                loadDashboard()
            }
        }
    }

    fun loadDashboard() {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
            val currentUrl = repository.sessionManager.getCustomBaseUrl()
                ?: com.ayushp0021.everythinglocal.merchant.BuildConfig.API_BASE_URL
            _uiState.value = _uiState.value.copy(diagnosticsEndpoint = currentUrl)

            try {
                val store = repository.getStore()
                val products = repository.getProducts()
                val orders = repository.getOrders()

                _uiState.value = _uiState.value.copy(
                    store = store,
                    products = products,
                    orders = orders,
                    isStoreOpen = store.isOpen,
                    isAuthenticated = true,
                    isLoading = false,
                    errorMessage = null
                )
            } catch (e: Exception) {
                val token = repository.sessionManager.getToken()
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    isAuthenticated = !token.isNullOrBlank(),
                    errorMessage = e.message ?: "Failed to connect to EveryBazaar server."
                )
            }
        }
    }

    fun toggleStoreOpenStatus(isOpen: Boolean) {
        viewModelScope.launch {
            val currentStore = _uiState.value.store ?: return@launch
            try {
                _uiState.value = _uiState.value.copy(
                    store = currentStore.copy(isOpen = isOpen),
                    isStoreOpen = isOpen,
                    statusMessage = if (isOpen) "Store marked OPEN for customer orders." else "Store temporarily paused."
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Failed to update store status: ${e.message}")
            }
        }
    }

    fun updateStoreRadius(radiusKm: Float) {
        viewModelScope.launch {
            val currentStore = _uiState.value.store ?: return@launch
            _uiState.value = _uiState.value.copy(
                store = currentStore.copy(serviceRadiusKm = radiusKm.toDouble()),
                statusMessage = "Fulfilment radius updated to ${String.format("%.1f", radiusKm)} km."
            )
        }
    }

    fun onBarcodeScanned(barcode: String) {
        _uiState.value = _uiState.value.copy(scannedBarcode = barcode, isLoading = true)
        viewModelScope.launch {
            val response = repository.lookupBarcode(barcode)
            _uiState.value = _uiState.value.copy(
                lookupMatch = response.product,
                uploadedImageUrl = response.product?.imageUrl ?: _uiState.value.uploadedImageUrl,
                isLoading = false,
                statusMessage = if (response.matchFound) "Product found in catalogue!" else "No barcode match. Please enter details manually."
            )
        }
    }

    fun uploadProductImage(uri: Uri) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true)
            try {
                val res = repository.uploadImageFromUri(uri)
                if (res.success) {
                    _uiState.value = _uiState.value.copy(
                        uploadedImageUrl = res.url,
                        isLoading = false,
                        statusMessage = "Image uploaded successfully!"
                    )
                }
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    errorMessage = "Image upload failed: ${e.message}"
                )
            }
        }
    }

    fun saveProduct(
        name: String,
        category: String,
        mrpPaise: Int,
        pricePaise: Int,
        stock: Int,
        brand: String?,
        packageSize: String?,
        barcode: String?,
        sku: String? = null,
        description: String? = null,
        onSuccess: () -> Unit
    ) {
        val currentStoreId = _uiState.value.store?.id ?: return
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true)
            try {
                val newProduct = Product(
                    id = "",
                    storeId = currentStoreId,
                    name = name,
                    category = category,
                    mrpPaise = mrpPaise,
                    pricePaise = pricePaise,
                    stock = stock,
                    imageUrl = _uiState.value.uploadedImageUrl,
                    barcode = barcode ?: _uiState.value.scannedBarcode,
                    sku = sku,
                    description = description,
                    brand = brand,
                    packageSize = packageSize
                )
                repository.createProduct(newProduct)
                loadDashboard()
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    statusMessage = "Product added to store catalogue!",
                    scannedBarcode = null,
                    lookupMatch = null,
                    uploadedImageUrl = null
                )
                onSuccess()
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(
                    isLoading = false,
                    errorMessage = "Failed to save product: ${e.message}"
                )
            }
        }
    }

    fun quickRestock(productId: String, addedUnits: Int) {
        val current = _uiState.value.products.find { it.id == productId } ?: return
        val newStock = current.stock + addedUnits
        updateStock(productId, newStock)
    }

    fun updateStock(productId: String, newStock: Int) {
        viewModelScope.launch {
            try {
                repository.updateProduct(productId, mapOf("stock" to newStock.toString()))
                val updatedList = _uiState.value.products.map {
                    if (it.id == productId) it.copy(stock = newStock, isAvailable = newStock > 0) else it
                }
                _uiState.value = _uiState.value.copy(
                    products = updatedList,
                    statusMessage = "Stock updated to $newStock units."
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Stock update failed: ${e.message}")
            }
        }
    }

    fun toggleProductAvailability(productId: String, isAvailable: Boolean) {
        viewModelScope.launch {
            try {
                repository.updateProduct(productId, mapOf("isAvailable" to isAvailable.toString()))
                val updatedList = _uiState.value.products.map {
                    if (it.id == productId) it.copy(isAvailable = isAvailable) else it
                }
                _uiState.value = _uiState.value.copy(
                    products = updatedList,
                    statusMessage = if (isAvailable) "Product marked in stock" else "Product marked unavailable"
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Availability toggle failed: ${e.message}")
            }
        }
    }

    fun updateProductPrice(productId: String, pricePaise: Int, mrpPaise: Int) {
        viewModelScope.launch {
            try {
                repository.updateProduct(productId, mapOf(
                    "price" to (pricePaise / 100.0).toString(),
                    "mrp" to (mrpPaise / 100.0).toString(),
                    "pricePaise" to pricePaise.toString(),
                    "mrpPaise" to mrpPaise.toString()
                ))
                val updatedList = _uiState.value.products.map {
                    if (it.id == productId) it.copy(pricePaise = pricePaise, mrpPaise = mrpPaise) else it
                }
                _uiState.value = _uiState.value.copy(
                    products = updatedList,
                    statusMessage = "Product pricing updated successfully!"
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Update failed: ${e.message}")
            }
        }
    }

    fun deleteProduct(productId: String) {
        viewModelScope.launch {
            try {
                repository.deleteProduct(productId)
                val updatedList = _uiState.value.products.filter { it.id != productId }
                _uiState.value = _uiState.value.copy(
                    products = updatedList,
                    statusMessage = "Product removed from store catalogue."
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Delete failed: ${e.message}")
            }
        }
    }

    fun updateOrderStatus(orderId: String, newStatus: String) {
        viewModelScope.launch {
            try {
                val updated = repository.updateOrderStatus(orderId, newStatus)
                val updatedOrders = _uiState.value.orders.map {
                    if (it.id == orderId) updated else it
                }
                _uiState.value = _uiState.value.copy(
                    orders = updatedOrders,
                    statusMessage = "Order transitioned to $newStatus."
                )
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(errorMessage = "Status update failed: ${e.message}")
            }
        }
    }

    fun clearMessages() {
        _uiState.value = _uiState.value.copy(statusMessage = null, errorMessage = null)
    }

    fun login(emailOrPhone: String, pass: String, onSuccess: () -> Unit, onError: (String) -> Unit) {
        viewModelScope.launch {
            _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
            try {
                val user = repository.login(emailOrPhone, pass)
                if (user.role != "MERCHANT" && user.role != "ADMIN") {
                    onError("Account is registered as ${user.role}. Only approved MERCHANT partners can access the merchant console.")
                    _uiState.value = _uiState.value.copy(isLoading = false)
                    return@launch
                }
                _uiState.value = _uiState.value.copy(isAuthenticated = true)
                loadDashboard()
                onSuccess()
            } catch (e: Exception) {
                _uiState.value = _uiState.value.copy(isLoading = false, errorMessage = e.message)
                onError(e.message ?: "Authentication failed")
            }
        }
    }

    fun logout(onSuccess: () -> Unit) {
        viewModelScope.launch {
            repository.logout()
            _uiState.value = MerchantUiState(isAuthenticated = false)
            onSuccess()
        }
    }

    fun setCustomBaseUrl(url: String?) {
        viewModelScope.launch {
            repository.sessionManager.setCustomBaseUrl(url)
            loadDashboard()
        }
    }

    suspend fun getCustomBaseUrl(): String? {
        return repository.sessionManager.getCustomBaseUrl()
    }
}

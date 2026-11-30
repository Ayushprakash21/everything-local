package com.ayushp0021.everythinglocal.delivery.viewmodel

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.delivery.data.DeliveryRepository
import kotlinx.coroutines.Job
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import retrofit2.HttpException
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException

data class DeliveryUiState(
    val isLoggedIn: Boolean = false,
    val isLoading: Boolean = false,
    val resendCooldownSeconds: Int = 0,
    val errorMessage: String? = null,
    val successMessage: String? = null,
    val profile: DeliveryPartnerProfile? = null,
    val isOnline: Boolean = false,
    val pendingOffers: List<DeliveryTaskOfferDto> = emptyList(),
    val activeTask: DeliveryTaskDto? = null,
    val earnings: DeliveryEarningsResponse? = null,
    val settlements: List<DeliverySettlementDto> = emptyList(),
    val isEmergencyDialogOpen: Boolean = false
)

class DeliveryViewModel(
    private val repository: DeliveryRepository
) : ViewModel() {

    private val TAG = "DeliveryViewModel"
    private val _uiState = MutableStateFlow(DeliveryUiState(isLoggedIn = repository.isLoggedIn()))
    val uiState: StateFlow<DeliveryUiState> = _uiState.asStateFlow()

    private var loginJob: Job? = null
    private var countdownJob: Job? = null

    init {
        if (_uiState.value.isLoggedIn) {
            refreshDashboard()
        }
    }

    private fun startResendCountdown() {
        countdownJob?.cancel()
        countdownJob = viewModelScope.launch {
            for (sec in 60 downTo 0) {
                _uiState.update { it.copy(resendCooldownSeconds = sec) }
                kotlinx.coroutines.delay(1000L)
            }
        }
    }

    fun clearMessages() {
        _uiState.update { it.copy(errorMessage = null, successMessage = null) }
    }

    private fun mapErrorToMessage(throwable: Throwable, fallbackContext: String): String {
        return when (throwable) {
            is TimeoutCancellationException, is SocketTimeoutException ->
                "Request timed out. Please check your internet connection and try again."
            is UnknownHostException ->
                "Network unavailable. Unable to connect to EveryBazaar server. Please check your mobile data or Wi-Fi."
            is ConnectException ->
                "Cannot reach EveryBazaar server. Please verify your connection."
            is HttpException -> {
                when (throwable.code()) {
                    400 -> "Invalid request. Please verify the mobile number or OTP."
                    401 -> "Authentication session expired. Please sign in again."
                    403 -> "Access restricted. Partner verification required."
                    404 -> "Service endpoint temporarily unreachable. Please try again."
                    in 500..599 -> "EveryBazaar server is temporarily busy. Please try again in a few moments."
                    else -> "Server returned code ${throwable.code()}. Please retry."
                }
            }
            is IOException ->
                "Network connection issue encountered. Please check your internet connection."
            else ->
                throwable.localizedMessage?.takeIf { it.isNotBlank() } ?: "$fallbackContext. Please try again."
        }
    }

    fun refreshDashboard() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                withTimeout(15_000L) {
                    repository.getProfile().onSuccess { profile ->
                        _uiState.update { it.copy(profile = profile, isOnline = profile.isOnline) }
                    }
                    repository.getTaskOffers().onSuccess { offers ->
                        _uiState.update { it.copy(pendingOffers = offers) }
                    }
                    repository.getEarnings().onSuccess { earnings ->
                        _uiState.update { it.copy(earnings = earnings) }
                    }
                }
            } catch (e: Exception) {
                Log.w(TAG, "Dashboard refresh error: ${e.message}")
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    /**
     * Request OTP with guaranteed loading reset and concurrency debouncing
     */
    fun sendOtp(phone: String, onSent: () -> Unit) {
        if (_uiState.value.isLoading) {
            Log.w(TAG, "sendOtp ignored: Request already in progress.")
            return
        }

        val cleaned = phone.replace(Regex("[^0-9]"), "").takeLast(10)
        if (cleaned.length != 10) {
            _uiState.update {
                it.copy(
                    errorMessage = "Please enter a valid 10-digit Indian mobile number.",
                    isLoading = false
                )
            }
            return
        }

        loginJob?.cancel()
        loginJob = viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, successMessage = null) }
            Log.d(TAG, "Initiating sendOtp request for phone suffix ...${cleaned.takeLast(4)}")
            try {
                withTimeout(15_000L) {
                    val result = repository.sendOtp(cleaned)
                    result.fold(
                        onSuccess = { res ->
                            if (res.success) {
                                Log.d(TAG, "sendOtp succeeded for mobile ...${cleaned.takeLast(4)}")
                                startResendCountdown()
                                _uiState.update {
                                    it.copy(
                                        successMessage = res.message.ifBlank { "OTP sent successfully to +91 $cleaned" }
                                    )
                                }
                                onSent()
                            } else {
                                val msg = res.error ?: res.message.ifBlank { "Unable to send OTP. Please try again." }
                                Log.w(TAG, "sendOtp returned failure from server: $msg")
                                _uiState.update { it.copy(errorMessage = msg) }
                            }
                        },
                        onFailure = { err ->
                            val msg = mapErrorToMessage(err, "Unable to send OTP")
                            Log.e(TAG, "sendOtp failed: $msg", err)
                            _uiState.update { it.copy(errorMessage = msg) }
                        }
                    )
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "sendOtp timed out after 15s")
                _uiState.update {
                    it.copy(errorMessage = "Connection timed out. Please check your internet connection and try again.")
                }
            } catch (e: Exception) {
                val msg = mapErrorToMessage(e, "Unexpected error requesting OTP")
                Log.e(TAG, "sendOtp unexpected exception", e)
                _uiState.update { it.copy(errorMessage = msg) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    /**
     * Verify OTP with guaranteed loading reset and concurrency debouncing
     */
    fun verifyOtp(phone: String, otp: String, onSuccess: () -> Unit) {
        if (_uiState.value.isLoading) {
            Log.w(TAG, "verifyOtp ignored: Request already in progress.")
            return
        }

        val cleaned = phone.replace(Regex("[^0-9]"), "").takeLast(10)
        val cleanedOtp = otp.trim()
        if (cleanedOtp.length != 6) {
            _uiState.update {
                it.copy(
                    errorMessage = "Please enter the complete 6-digit verification code.",
                    isLoading = false
                )
            }
            return
        }

        loginJob?.cancel()
        loginJob = viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, successMessage = null) }
            Log.d(TAG, "Initiating verifyOtp request for phone suffix ...${cleaned.takeLast(4)}")
            try {
                withTimeout(15_000L) {
                    val result = repository.verifyOtp(cleaned, cleanedOtp)
                    result.fold(
                        onSuccess = { res ->
                            if (res.success && res.token.isNotBlank()) {
                                countdownJob?.cancel()
                                Log.d(TAG, "verifyOtp succeeded. Partner userId=${res.user.id}, role=${res.user.role}")
                                _uiState.update { state ->
                                    state.copy(
                                        isLoggedIn = true,
                                        profile = res.partnerProfile,
                                        successMessage = "Signed in successfully"
                                    )
                                }
                                refreshDashboard()
                                onSuccess()
                            } else {
                                Log.w(TAG, "verifyOtp returned unsuccessful status")
                                _uiState.update {
                                    it.copy(errorMessage = "Invalid verification code. Please check and try again.")
                                }
                            }
                        },
                        onFailure = { err ->
                            val msg = mapErrorToMessage(err, "OTP verification failed")
                            Log.e(TAG, "verifyOtp failed: $msg", err)
                            _uiState.update { it.copy(errorMessage = msg) }
                        }
                    )
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "verifyOtp timed out after 15s")
                _uiState.update {
                    it.copy(errorMessage = "Verification timed out. Please check your internet connection and try again.")
                }
            } catch (e: Exception) {
                val msg = mapErrorToMessage(e, "Unexpected error verifying OTP")
                Log.e(TAG, "verifyOtp unexpected exception", e)
                _uiState.update { it.copy(errorMessage = msg) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun submitOnboarding(
        name: String,
        dlNumber: String,
        panNumber: String,
        vehicleType: String,
        vehicleNumber: String,
        bankAccount: String,
        bankIfsc: String,
        emergencyName: String,
        emergencyPhone: String,
        serviceArea: String,
        onSuccess: () -> Unit
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                withTimeout(15_000L) {
                    val req = DeliveryOnboardingRequest(
                        name = name,
                        drivingLicenceNumber = dlNumber,
                        panNumber = panNumber.ifBlank { null },
                        vehicleType = vehicleType,
                        vehicleNumber = vehicleNumber,
                        bankAccountNumber = bankAccount,
                        bankIfsc = bankIfsc,
                        emergencyContactName = emergencyName.ifBlank { null },
                        emergencyContactPhone = emergencyPhone.ifBlank { null },
                        serviceArea = serviceArea
                    )
                    repository.submitOnboarding(req).fold(
                        onSuccess = { res ->
                            _uiState.update {
                                it.copy(
                                    profile = res.profile,
                                    successMessage = "EveryBazaar application submitted for verification"
                                )
                            }
                            onSuccess()
                        },
                        onFailure = { err ->
                            val msg = mapErrorToMessage(err, "Onboarding submission failed")
                            _uiState.update { it.copy(errorMessage = msg) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Submission failed")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun toggleOnline(targetOnline: Boolean, emergencyReason: String? = null) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val gps = if (targetOnline) repository.getDeviceLocationOrNull() else null
                if (targetOnline && gps == null) {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = "Live GPS location is required to go online. Please enable location permissions and GPS."
                        )
                    }
                    return@launch
                }
                withTimeout(15_000L) {
                    repository.updateAvailability(
                        isOnline = targetOnline,
                        lat = gps?.first,
                        lon = gps?.second,
                        emergencyReason = emergencyReason
                    ).fold(
                        onSuccess = { online ->
                            _uiState.update {
                                it.copy(
                                    isOnline = online,
                                    activeTask = if (!online && emergencyReason != null) null else it.activeTask,
                                    successMessage = if (online) "You are now ONLINE. Ready for trips!" else "You are now OFFLINE."
                                )
                            }
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Failed to update status")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Failed to update status")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun acceptOffer(taskId: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                withTimeout(15_000L) {
                    repository.acceptTask(taskId).fold(
                        onSuccess = { task ->
                            _uiState.update {
                                it.copy(
                                    activeTask = task,
                                    pendingOffers = it.pendingOffers.filter { o -> o.taskId != taskId },
                                    successMessage = "Trip accepted! Proceed to merchant."
                                )
                            }
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Acceptance failed")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Failed to accept trip")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun rejectOffer(taskId: String, reason: String = "Courier busy") {
        viewModelScope.launch {
            repository.rejectTask(taskId, reason)
            _uiState.update { it.copy(pendingOffers = it.pendingOffers.filter { o -> o.taskId != taskId }) }
        }
    }

    fun arriveAtStore(taskId: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                withTimeout(15_000L) {
                    repository.arriveAtStore(taskId).fold(
                        onSuccess = { task ->
                            _uiState.update { it.copy(activeTask = task, successMessage = "Arrived at store.") }
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Failed to update arrival")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Arrival error")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun confirmPickup(taskId: String, otp: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                withTimeout(15_000L) {
                    repository.confirmPickup(taskId, otp).fold(
                        onSuccess = { task ->
                            _uiState.update { it.copy(activeTask = task, successMessage = "Order picked up! Proceed to customer.") }
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Pickup failed")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Pickup error")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun completeDelivery(taskId: String, otp: String, notes: String? = null) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                withTimeout(15_000L) {
                    repository.deliverWithOtp(taskId, otp, notes).fold(
                        onSuccess = { res ->
                            _uiState.update {
                                it.copy(
                                    activeTask = null,
                                    successMessage = "Trip completed! Earned ₹${(res.payoutPaise ?: 3500) / 100}"
                                )
                            }
                            refreshDashboard()
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Delivery verification failed")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Delivery completion error")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun reportIncident(taskId: String, type: String, description: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                withTimeout(15_000L) {
                    repository.reportIncident(taskId, type, description).fold(
                        onSuccess = {
                            _uiState.update {
                                it.copy(
                                    activeTask = null,
                                    successMessage = "Incident logged. Trip reassigned to support."
                                )
                            }
                            refreshDashboard()
                        },
                        onFailure = { err ->
                            _uiState.update { it.copy(errorMessage = mapErrorToMessage(err, "Incident logging failed")) }
                        }
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = mapErrorToMessage(e, "Failed to log incident")) }
            } finally {
                _uiState.update { it.copy(isLoading = false) }
            }
        }
    }

    fun setEmergencyDialog(open: Boolean) {
        _uiState.update { it.copy(isEmergencyDialogOpen = open) }
    }

    fun logout() {
        viewModelScope.launch {
            repository.logout()
            _uiState.value = DeliveryUiState(isLoggedIn = false)
        }
    }
}

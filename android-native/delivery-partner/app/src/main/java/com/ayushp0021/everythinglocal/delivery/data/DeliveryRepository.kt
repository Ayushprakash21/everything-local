package com.ayushp0021.everythinglocal.delivery.data

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.util.Log
import androidx.core.content.ContextCompat
import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.EverythingLocalApi
import com.ayushp0021.everythinglocal.core.network.NetworkClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext

class DeliveryRepository(
    private val context: Context,
    val sessionManager: SessionManager,
    private val networkClient: NetworkClient = NetworkClient(
        tokenProvider = { runBlocking { sessionManager.getToken() } },
        baseUrlProvider = {
            runBlocking {
                sessionManager.getCustomBaseUrl()
            } ?: com.ayushp0021.everythinglocal.delivery.BuildConfig.API_BASE_URL
        },
        isDebug = com.ayushp0021.everythinglocal.delivery.BuildConfig.DEBUG
    )
) {
    private val api: EverythingLocalApi = networkClient.api
    private val TAG = "DeliveryRepository"

    suspend fun sendOtp(phone: String): Result<DeliverySendOtpResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val phoneSuffix = phone.takeLast(4)
            Log.d(TAG, "Initiating sendOtp request for mobile ending in ...$phoneSuffix")
            val res = api.sendDeliveryOtp(mapOf("phone" to phone))
            Log.d(TAG, "sendOtp response received: success=${res.success}")
            res
        }
    }

    suspend fun verifyOtp(phone: String, otp: String): Result<DeliveryAuthResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val phoneSuffix = phone.takeLast(4)
            Log.d(TAG, "Initiating verifyOtp request for mobile ending in ...$phoneSuffix")
            val res = api.verifyDeliveryOtp(mapOf("phone" to phone, "otp" to otp))
            if (res.success && res.token.isNotBlank()) {
                sessionManager.saveSession(
                    token = res.token,
                    userId = res.user.id,
                    email = res.user.email,
                    name = res.user.name,
                    role = res.user.role
                )
                Log.d(TAG, "Partner session securely persisted for userId=${res.user.id}, role=${res.user.role}")
            }
            res
        }
    }

    suspend fun getProfile(): Result<DeliveryPartnerProfile> = withContext(Dispatchers.IO) {
        runCatching {
            api.getDeliveryProfile().partner
        }
    }

    suspend fun submitOnboarding(req: DeliveryOnboardingRequest): Result<DeliveryOnboardingResponse> = withContext(Dispatchers.IO) {
        runCatching {
            Log.d(TAG, "Submitting delivery partner onboarding for vehicle=${req.vehicleType}")
            api.applyDeliveryOnboarding(req)
        }
    }

    fun getDeviceLocationOrNull(): Pair<Double, Double>? {
        val hasFine = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val hasCoarse = ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        if (!hasFine && !hasCoarse) return null
        val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
        val providers = lm.getProviders(true)
        var best: Location? = null
        val maxAgeMs = 5 * 60 * 1000L
        val now = System.currentTimeMillis()
        for (p in providers) {
            @Suppress("MissingPermission")
            val loc = lm.getLastKnownLocation(p) ?: continue
            if (now - loc.time > maxAgeMs) continue
            if (best == null || loc.accuracy < best.accuracy) {
                best = loc
            }
        }
        return best?.let { it.latitude to it.longitude }
    }

    suspend fun updateAvailability(
        isOnline: Boolean,
        lat: Double? = null,
        lon: Double? = null,
        emergencyReason: String? = null
    ): Result<Boolean> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = mutableMapOf(
                "isOnline" to isOnline.toString()
            )
            if (lat != null && lon != null) {
                payload["latitude"] = lat.toString()
                payload["longitude"] = lon.toString()
            }
            if (emergencyReason != null) {
                payload["emergencyReason"] = emergencyReason
            }
            api.updateDeliveryAvailability(payload)
            isOnline
        }
    }

    suspend fun updateLocation(lat: Double, lon: Double, taskId: String? = null): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = mutableMapOf(
                "latitude" to lat.toString(),
                "longitude" to lon.toString()
            )
            if (taskId != null) {
                payload["taskId"] = taskId
            }
            api.updateDeliveryLocation(payload)
            Unit
        }
    }

    suspend fun getTaskOffers(): Result<List<DeliveryTaskOfferDto>> = withContext(Dispatchers.IO) {
        runCatching {
            api.getDeliveryTaskOffers().offers
        }
    }

    suspend fun acceptTask(taskId: String): Result<DeliveryTaskDto> = withContext(Dispatchers.IO) {
        runCatching {
            api.acceptDeliveryTask(taskId).task
        }
    }

    suspend fun rejectTask(taskId: String, reason: String): Result<DeliveryTaskDto> = withContext(Dispatchers.IO) {
        runCatching {
            api.rejectDeliveryTask(taskId, mapOf("reason" to reason)).task
        }
    }

    suspend fun arriveAtStore(taskId: String): Result<DeliveryTaskDto> = withContext(Dispatchers.IO) {
        runCatching {
            api.arriveAtStore(taskId).task
        }
    }

    suspend fun confirmPickup(taskId: String, otp: String): Result<DeliveryTaskDto> = withContext(Dispatchers.IO) {
        runCatching {
            api.confirmPickup(taskId, mapOf("otp" to otp)).task
        }
    }

    suspend fun deliverWithOtp(taskId: String, otp: String, notes: String? = null): Result<DeliveryTaskResponse> = withContext(Dispatchers.IO) {
        runCatching {
            val payload = mutableMapOf("otp" to otp)
            if (notes != null) payload["recipientNotes"] = notes
            api.verifyDeliveryAndComplete(taskId, payload)
        }
    }

    suspend fun reportIncident(taskId: String, type: String, description: String): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            api.reportDeliveryIncident(taskId, mapOf("incidentType" to type, "description" to description))
            Unit
        }
    }

    suspend fun getEarnings(): Result<DeliveryEarningsResponse> = withContext(Dispatchers.IO) {
        runCatching {
            api.getDeliveryEarnings()
        }
    }

    suspend fun getSettlements(): Result<DeliverySettlementsResponse> = withContext(Dispatchers.IO) {
        runCatching {
            api.getDeliverySettlements()
        }
    }

    fun isLoggedIn(): Boolean = runBlocking { sessionManager.getToken() != null }

    suspend fun logout() = withContext(Dispatchers.IO) {
        sessionManager.clearSession()
    }
}

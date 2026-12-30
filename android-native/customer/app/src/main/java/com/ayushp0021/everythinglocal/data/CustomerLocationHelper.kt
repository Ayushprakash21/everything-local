package com.ayushp0021.everythinglocal.data

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume

/**
 * Real device GPS reader using Android LocationManager (zero Play Services dependency).
 * Never returns simulated coordinates on failure or denied permission.
 */
class CustomerLocationHelper(private val context: Context) {

    fun hasLocationPermission(): Boolean {
        val fine = ContextCompat.checkSelfPermission(
            context, Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            context, Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        return fine || coarse
    }

    @SuppressLint("MissingPermission")
    suspend fun getCurrentCoordinates(timeoutMs: Long = 8000L): Result<Pair<Double, Double>> {
        if (!hasLocationPermission()) {
            return Result.failure(
                SecurityException("Location permission was denied. Please enter your area or PIN code.")
            )
        }
        val manager = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
            ?: return Result.failure(IllegalStateException("Location service is unavailable on this device."))

        val provider = when {
            manager.isProviderEnabled(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
            manager.isProviderEnabled(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
            manager.isProviderEnabled(LocationManager.PASSIVE_PROVIDER) -> LocationManager.PASSIVE_PROVIDER
            else -> return Result.failure(
                IllegalStateException("GPS is turned off. Enable location services or search by PIN code.")
            )
        }

        // First try recent last-known location if reasonably fresh (within 5 minutes)
        val lastKnown = listOf(
            LocationManager.GPS_PROVIDER,
            LocationManager.NETWORK_PROVIDER
        ).mapNotNull { prov ->
            runCatching {
                if (manager.isProviderEnabled(prov)) manager.getLastKnownLocation(prov) else null
            }.getOrNull()
        }.maxByOrNull { it.time }

        if (lastKnown != null && (System.currentTimeMillis() - lastKnown.time) < 5 * 60 * 1000L) {
            return Result.success(lastKnown.latitude to lastKnown.longitude)
        }

        val fresh = withTimeoutOrNull(timeoutMs) {
            requestSingleLocation(manager, provider)
        } ?: lastKnown

        return if (fresh != null) {
            Result.success(fresh.latitude to fresh.longitude)
        } else {
            Result.failure(
                IllegalStateException("Could not determine GPS coordinates in time. Please enter your PIN code.")
            )
        }
    }

    @SuppressLint("MissingPermission")
    private suspend fun requestSingleLocation(
        manager: LocationManager,
        provider: String
    ): Location? = suspendCancellableCoroutine { cont ->
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            val cancellationSignal = CancellationSignal()
            cont.invokeOnCancellation { cancellationSignal.cancel() }
            try {
                manager.getCurrentLocation(
                    provider,
                    cancellationSignal,
                    ContextCompat.getMainExecutor(context)
                ) { loc ->
                    if (cont.isActive) cont.resume(loc)
                }
            } catch (_: Exception) {
                if (cont.isActive) cont.resume(null)
            }
        } else {
            val listener = object : LocationListener {
                override fun onLocationChanged(location: Location) {
                    manager.removeUpdates(this)
                    if (cont.isActive) cont.resume(location)
                }
                @Deprecated("Deprecated in Java")
                override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                override fun onProviderEnabled(provider: String) {}
                override fun onProviderDisabled(provider: String) {}
            }
            cont.invokeOnCancellation { manager.removeUpdates(listener) }
            try {
                @Suppress("DEPRECATION")
                manager.requestSingleUpdate(provider, listener, Looper.getMainLooper())
            } catch (_: Exception) {
                if (cont.isActive) cont.resume(null)
            }
        }
    }
}

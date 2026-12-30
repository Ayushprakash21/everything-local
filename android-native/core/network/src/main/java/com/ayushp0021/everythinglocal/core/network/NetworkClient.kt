package com.ayushp0021.everythinglocal.core.network

import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.common.AppLogger
import com.ayushp0021.everythinglocal.core.common.EnvironmentConfig
import com.jakewharton.retrofit2.converter.kotlinx.serialization.asConverterFactory
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit

open class BackendUnavailableException(
    val endpoint: String,
    cause: Throwable? = null,
    message: String = "Unable to connect to EveryBazaar backend. Please verify your internet connection."
) : IOException(message, cause)

/**
 * Strictly environment-isolated Retrofit/OkHttp client.
 *
 * Security invariants:
 * - Zero hardcoded production or staging fallback URLs inside core:network.
 * - Dynamic base-URL overrides are honored ONLY when environment == DEBUG and allowDebugUrlOverride == true.
 * - Authorization and Cookie headers are redacted from HTTP logs.
 * - HTTP 401/403 trigger explicit callbacks without swallowing errors or retrying silently.
 */
class NetworkClient(
    val environmentConfig: EnvironmentConfig,
    private val tokenProvider: () -> String? = { null },
    private val storeIdProvider: () -> String? = { null },
    private val debugBaseUrlOverrideProvider: () -> String? = { null },
    private val onUnauthorized: () -> Unit = {},
    private val onForbidden: (String) -> Unit = {}
) {
    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
        isLenient = true
    }

    private fun resolveEffectiveBaseUrl(): String {
        if (environmentConfig.environment == AppEnvironment.DEBUG && environmentConfig.allowDebugUrlOverride) {
            val overrideUrl = debugBaseUrlOverrideProvider()?.trim()
            if (!overrideUrl.isNullOrBlank()) {
                return if (overrideUrl.endsWith("/")) overrideUrl else "$overrideUrl/"
            }
        }
        return environmentConfig.normalizedApiBaseUrl
    }

    private val dynamicUrlInterceptor = Interceptor { chain ->
        var request = chain.request()
        if (environmentConfig.environment == AppEnvironment.DEBUG && environmentConfig.allowDebugUrlOverride) {
            val currentHttpUrl = resolveEffectiveBaseUrl().toHttpUrlOrNull()
            if (currentHttpUrl != null) {
                val basePrefix = currentHttpUrl.encodedPath.removeSuffix("/")
                val reqPath = request.url.encodedPath.removePrefix("/api").removePrefix("/")
                val updatedUrl = request.url.newBuilder()
                    .scheme(currentHttpUrl.scheme)
                    .host(currentHttpUrl.host)
                    .port(currentHttpUrl.port)
                    .encodedPath("$basePrefix/$reqPath")
                    .build()
                request = request.newBuilder().url(updatedUrl).build()
            }
        }
        chain.proceed(request)
    }

    private val authInterceptor = Interceptor { chain ->
        val original = chain.request()
        val builder = original.newBuilder()
            .header("X-App-Environment", environmentConfig.environment.label)

        tokenProvider()?.let { token ->
            if (token.isNotBlank()) {
                builder.header("Authorization", "Bearer $token")
            }
        }

        storeIdProvider()?.let { storeId ->
            if (storeId.isNotBlank()) {
                builder.header("x-store-id", storeId)
            }
        }

        val response = chain.proceed(builder.build())
        when (response.code) {
            401 -> onUnauthorized()
            403 -> onForbidden("Access denied for this account or store.")
        }
        response
    }

    private val connectivityInterceptor = Interceptor { chain ->
        val request = chain.request()
        try {
            chain.proceed(request)
        } catch (e: ConnectException) {
            throw BackendUnavailableException(
                endpoint = request.url.encodedPath,
                cause = e,
                message = "Cannot connect to server (${request.url.host}). Please check your connection."
            )
        } catch (e: UnknownHostException) {
            throw BackendUnavailableException(
                endpoint = request.url.encodedPath,
                cause = e,
                message = "Unable to resolve server host (${request.url.host}). Please check your network."
            )
        } catch (e: SocketTimeoutException) {
            throw BackendUnavailableException(
                endpoint = request.url.encodedPath,
                cause = e,
                message = "Connection timed out. Please try again."
            )
        } catch (e: IOException) {
            throw e
        }
    }

    private val loggingInterceptor = HttpLoggingInterceptor { message ->
        android.util.Log.d("EveryBazaarHTTP", AppLogger.redact(message))
    }.apply {
        level = if (environmentConfig.enableHttpLogging) {
            HttpLoggingInterceptor.Level.BASIC
        } else {
            HttpLoggingInterceptor.Level.NONE
        }
        redactHeader("Authorization")
        redactHeader("Cookie")
        redactHeader("Set-Cookie")
    }

    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(dynamicUrlInterceptor)
        .addInterceptor(authInterceptor)
        .addInterceptor(connectivityInterceptor)
        .apply {
            if (environmentConfig.enableHttpLogging) {
                addInterceptor(loggingInterceptor)
            }
        }
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    val api: EverythingLocalApi = Retrofit.Builder()
        .baseUrl(environmentConfig.normalizedApiBaseUrl)
        .client(okHttpClient)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(EverythingLocalApi::class.java)
}

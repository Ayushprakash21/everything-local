package com.ayushp0021.everythinglocal.core.network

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
    cause: Throwable? = null,
    message: String = "We're having trouble connecting. Try again."
) : IOException(message, cause)

class NetworkClient(
    private val tokenProvider: () -> String? = { null },
    private val storeIdProvider: () -> String? = { null },
    val baseUrlProvider: () -> String,
    private val isDebug: Boolean = false
) {
    private fun resolveValidatedBaseUrl(): okhttp3.HttpUrl {
        val raw = baseUrlProvider().trim()
        require(raw.isNotEmpty()) {
            "API base URL is not configured for this build variant."
        }
        val normalized = if (raw.endsWith("/")) raw else "$raw/"
        return normalized.toHttpUrlOrNull()
            ?: throw IllegalStateException("Invalid API base URL configured: $normalized")
    }

    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
        isLenient = true
    }

    // Strictly uses the build-variant baseUrlProvider; never falls back silently to production.
    private val dynamicUrlInterceptor = Interceptor { chain ->
        var request = chain.request()
        val currentHttpUrl = resolveValidatedBaseUrl()
        val updatedUrl = request.url.newBuilder()
            .scheme(currentHttpUrl.scheme)
            .host(currentHttpUrl.host)
            .port(currentHttpUrl.port)
            .encodedPath(
                if (request.url.encodedPath.startsWith(currentHttpUrl.encodedPath)) {
                    request.url.encodedPath
                } else {
                    val basePrefix = currentHttpUrl.encodedPath.removeSuffix("/")
                    val reqPath = request.url.encodedPath.removePrefix("/api").removePrefix("/")
                    "$basePrefix/$reqPath"
                }
            )
            .build()
        request = request.newBuilder().url(updatedUrl).build()
        chain.proceed(request)
    }

    private val authInterceptor = Interceptor { chain ->
        val original = chain.request()
        val builder = original.newBuilder()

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

        chain.proceed(builder.build())
    }

    // Connectivity Interceptor: Catches raw socket exceptions and surfaces human-friendly messages
    private val connectivityInterceptor = Interceptor { chain ->
        val request = chain.request()
        try {
            chain.proceed(request)
        } catch (e: ConnectException) {
            throw BackendUnavailableException(
                cause = e,
                message = "We're having trouble connecting. Try again."
            )
        } catch (e: UnknownHostException) {
            throw BackendUnavailableException(
                cause = e,
                message = "We're having trouble connecting. Try again."
            )
        } catch (e: SocketTimeoutException) {
            throw BackendUnavailableException(
                cause = e,
                message = "Connection timed out. Please try again."
            )
        } catch (e: IOException) {
            throw e
        }
    }

    private val loggingInterceptor = HttpLoggingInterceptor().apply {
        level = if (isDebug) HttpLoggingInterceptor.Level.BODY else HttpLoggingInterceptor.Level.NONE
    }

    private val okHttpClient = OkHttpClient.Builder()
        .addInterceptor(dynamicUrlInterceptor)
        .addInterceptor(authInterceptor)
        .addInterceptor(connectivityInterceptor)
        .apply {
            if (isDebug) {
                addInterceptor(loggingInterceptor)
            }
        }
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    val api: EverythingLocalApi = Retrofit.Builder()
        .baseUrl(resolveValidatedBaseUrl())
        .client(okHttpClient)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(EverythingLocalApi::class.java)
}

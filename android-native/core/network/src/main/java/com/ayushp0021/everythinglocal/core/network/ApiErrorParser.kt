package com.ayushp0021.everythinglocal.core.network

import com.ayushp0021.everythinglocal.core.common.AppError
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import retrofit2.HttpException
import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException

object ApiErrorParser {
    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

    fun extractMessage(rawBody: String?): String? {
        if (rawBody.isNullOrBlank()) return null
        return runCatching {
            val obj = json.parseToJsonElement(rawBody).jsonObject
            obj["error"]?.jsonPrimitive?.content?.takeIf { it.isNotBlank() }
                ?: obj["message"]?.jsonPrimitive?.content?.takeIf { it.isNotBlank() }
        }.getOrNull()
    }

    fun fromThrowable(throwable: Throwable): AppError {
        return when (throwable) {
            is SocketTimeoutException -> AppError.Timeout()
            is UnknownHostException -> AppError.Network("Unable to reach server host. Check your connection.", throwable)
            is BackendUnavailableException -> AppError.Network(throwable.message ?: "Server unreachable.", throwable)
            is HttpException -> fromHttpCode(throwable.code(), runCatching { throwable.response()?.errorBody()?.string() }.getOrNull())
            is IOException -> AppError.Network("Network error occurred. Please check your connection.", throwable)
            else -> AppError.Unknown(throwable.message ?: "Something went wrong. Please try again.", throwable)
        }
    }

    fun fromHttpCode(code: Int, rawBody: String? = null): AppError {
        val serverMsg = extractMessage(rawBody)
        return when (code) {
            400, 422 -> AppError.Validation(serverMsg ?: "Please check your input and try again.", code)
            401 -> AppError.Unauthorized(serverMsg ?: "Your session has expired. Please sign in again.", code)
            403 -> AppError.Forbidden(serverMsg ?: "You do not have permission to perform this action.", code)
            404 -> AppError.NotFound(serverMsg ?: "Requested resource was not found.", code)
            429 -> AppError.RateLimited(serverMsg ?: "Too many requests. Please wait a moment.", code)
            in 500..599 -> AppError.Server(serverMsg ?: "Server error. Please try again shortly.", code)
            else -> AppError.Unknown(serverMsg ?: "Request failed (HTTP $code).")
        }
    }
}

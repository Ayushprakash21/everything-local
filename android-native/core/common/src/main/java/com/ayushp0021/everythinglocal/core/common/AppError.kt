package com.ayushp0021.everythinglocal.core.common

sealed interface AppError {
    val message: String
    val httpCode: Int? get() = null

    data class Network(
        override val message: String = "No internet connection or server unreachable. Please retry.",
        val cause: Throwable? = null
    ) : AppError

    data class Timeout(
        override val message: String = "The request timed out. Please try again."
    ) : AppError

    data class Unauthorized(
        override val message: String = "Your session has expired. Please sign in again.",
        override val httpCode: Int = 401
    ) : AppError

    data class Forbidden(
        override val message: String = "You do not have permission to perform this action.",
        override val httpCode: Int = 403
    ) : AppError

    data class Validation(
        override val message: String,
        override val httpCode: Int? = 400
    ) : AppError

    data class NotFound(
        override val message: String = "Requested resource was not found.",
        override val httpCode: Int = 404
    ) : AppError

    data class RateLimited(
        override val message: String = "Too many requests. Please wait a moment and try again.",
        override val httpCode: Int = 429
    ) : AppError

    data class Server(
        override val message: String = "Server encountered an error. Please try again shortly.",
        override val httpCode: Int = 500
    ) : AppError

    data class Unknown(
        override val message: String = "Something went wrong. Please try again.",
        val cause: Throwable? = null
    ) : AppError
}

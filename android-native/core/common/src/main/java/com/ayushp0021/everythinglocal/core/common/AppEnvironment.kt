package com.ayushp0021.everythinglocal.core.common

enum class AppEnvironment(val label: String) {
    DEBUG("DEBUG"),
    STAGING("STAGING"),
    PRODUCTION("PRODUCTION");

    val isProduction: Boolean get() = this == PRODUCTION
    val isStaging: Boolean get() = this == STAGING

    companion object {
        fun fromBuildConfig(value: String): AppEnvironment {
            return entries.firstOrNull { it.label.equals(value.trim(), ignoreCase = true) }
                ?: throw IllegalStateException(
                    "Invalid BuildConfig.ENVIRONMENT='$value'. Expected one of: DEBUG, STAGING, PRODUCTION."
                )
        }
    }
}

enum class AppRole(val wireName: String) {
    CUSTOMER("CUSTOMER"),
    MERCHANT("MERCHANT"),
    RIDER("RIDER"),
    WHOLESALE_BUYER("WHOLESALE_BUYER"),
    WHOLESALER_SELLER("WHOLESALER")
}

data class EnvironmentConfig(
    val environment: AppEnvironment,
    val apiBaseUrl: String,
    val imageBaseUrl: String,
    val enableHttpLogging: Boolean = false,
    val allowDebugUrlOverride: Boolean = false
) {
    init {
        val normalizedApi = apiBaseUrl.trim()
        require(normalizedApi.isNotBlank()) { "apiBaseUrl must not be blank" }
        require(normalizedApi.startsWith("https://") || (environment == AppEnvironment.DEBUG && isLocalHttp(normalizedApi))) {
            "Non-HTTPS apiBaseUrl is forbidden outside local debug hosts: $normalizedApi"
        }
        require(normalizedApi.endsWith("/")) {
            "apiBaseUrl must end with '/': $normalizedApi"
        }
        val normalizedImage = imageBaseUrl.trim()
        require(normalizedImage.isNotBlank()) { "imageBaseUrl must not be blank" }
        require(normalizedImage.startsWith("https://") || (environment == AppEnvironment.DEBUG && isLocalHttp(normalizedImage))) {
            "Non-HTTPS imageBaseUrl is forbidden outside local debug hosts: $normalizedImage"
        }
        if (environment != AppEnvironment.DEBUG) {
            require(!allowDebugUrlOverride) {
                "Dynamic URL override must be disabled in ${environment.label} builds"
            }
        }
        if (environment == AppEnvironment.STAGING) {
            val host = normalizedApi.substringAfter("://").substringBefore("/").substringBefore(":").lowercase()
            require(!host.startsWith("everything-local-api.")) {
                "Staging build must never point to production API host"
            }
        }
        if (environment == AppEnvironment.PRODUCTION) {
            val host = normalizedApi.substringAfter("://").substringBefore("/").substringBefore(":").lowercase()
            require(!host.contains("api-dev") && !host.contains("staging")) {
                "Production build must never point to staging/dev API host"
            }
        }
    }

    val normalizedApiBaseUrl: String get() = apiBaseUrl.trim()
    val normalizedImageBaseUrl: String get() = imageBaseUrl.trim().trimEnd('/')

    private fun isLocalHttp(url: String): Boolean {
        val lower = url.lowercase()
        return lower.startsWith("http://10.0.2.2") ||
            lower.startsWith("http://127.0.0.1") ||
            lower.startsWith("http://localhost")
    }
}

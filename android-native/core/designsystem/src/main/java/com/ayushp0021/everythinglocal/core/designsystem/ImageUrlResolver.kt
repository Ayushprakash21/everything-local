package com.ayushp0021.everythinglocal.core.designsystem

/**
 * Normalizes and resolves relative product/asset image URLs against the active
 * build environment's configured media origin (`BuildConfig.IMAGE_BASE_URL`).
 *
 * Security invariant: zero hardcoded localhost, emulator, or production fallback URLs.
 */
object ImageUrlResolver {
    @Volatile
    private var configuredBaseUrl: String? = null

    /**
     * Configures the environment-specific image origin (called once on app startup).
     */
    fun configure(baseUrl: String) {
        val trimmed = baseUrl.trim().trimEnd('/')
        require(trimmed.startsWith("https://") || isAllowedDebugLocalHost(trimmed)) {
            "ImageUrlResolver baseUrl must use HTTPS (or localhost in debug): $trimmed"
        }
        configuredBaseUrl = trimmed
    }

    /**
     * Resolves a raw image URL from the database or API.
     * - null / blank -> null
     * - absolute http/https URLs -> unchanged
     * - relative paths (/product-images/...) -> prepends configured image origin
     */
    fun resolve(rawUrl: String?): String? {
        if (rawUrl.isNullOrBlank()) return null
        val trimmed = rawUrl.trim()
        if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return trimmed
        }
        val base = configuredBaseUrl ?: return null
        val cleanPath = if (trimmed.startsWith("/")) trimmed else "/$trimmed"
        return "$base$cleanPath"
    }

    private fun isAllowedDebugLocalHost(url: String): Boolean {
        val lower = url.lowercase()
        return lower.startsWith("http://10.0.2.2") ||
            lower.startsWith("http://127.0.0.1") ||
            lower.startsWith("http://localhost")
    }
}

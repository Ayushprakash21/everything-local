package com.ayushp0021.everythinglocal.core.common

/**
 * Secret-safe logging helper. Redacts tokens, OTPs, passwords, and sensitive header values.
 */
object AppLogger {
    private val SENSITIVE_PATTERNS = listOf(
        Regex("(?i)(bearer\\s+)[A-Za-z0-9\\-._~+/]+=*"),
        Regex("(?i)(\"(?:password|pass|token|auth_token|otp|devOtp|secret|jwt)\"\\s*:\\s*\")[^\"]*(\")"),
        Regex("(?i)((?:password|token|otp|authorization|cookie)=)[^&\\s]+")
    )

    fun redact(raw: String): String {
        var result = raw
        result = SENSITIVE_PATTERNS[0].replace(result) { "${it.groupValues[1]}[REDACTED]" }
        result = SENSITIVE_PATTERNS[1].replace(result) { "${it.groupValues[1]}[REDACTED]${it.groupValues[2]}" }
        result = SENSITIVE_PATTERNS[2].replace(result) { "${it.groupValues[1]}[REDACTED]" }
        return result
    }

    fun maskPhone(phone: String): String {
        val digits = phone.filter { it.isDigit() }
        return if (digits.length >= 4) "******${digits.takeLast(4)}" else "[REDACTED]"
    }

    fun maskEmail(email: String): String {
        val at = email.indexOf('@')
        if (at <= 1) return "[REDACTED]"
        return "${email.first()}***${email.substring(at)}"
    }
}

package com.ayushp0021.everythinglocal.core.common

object Validators {
    private val EMAIL_REGEX = Regex("^[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}$")
    private val INDIAN_MOBILE_REGEX = Regex("^[6-9][0-9]{9}$")
    private val OTP_6_REGEX = Regex("^[0-9]{6}$")
    private val PINCODE_REGEX = Regex("^[1-9][0-9]{5}$")
    private val GSTIN_REGEX = Regex("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$")

    fun isValidEmail(value: String): Boolean = EMAIL_REGEX.matches(value.trim())

    fun isValidIndianMobile(value: String): Boolean {
        val digits = value.filter { it.isDigit() }.removePrefix("91").takeLast(10)
        return INDIAN_MOBILE_REGEX.matches(digits) && value.filter { it.isDigit() }.let { it.length == 10 || (it.length == 12 && it.startsWith("91")) }
    }

    fun isValidEmailOrMobile(value: String): Boolean =
        isValidEmail(value) || isValidIndianMobile(value)

    fun isValidOtp(value: String): Boolean = OTP_6_REGEX.matches(value.trim())

    fun isValidPincode(value: String): Boolean = PINCODE_REGEX.matches(value.trim())

    fun isValidGstin(value: String): Boolean = GSTIN_REGEX.matches(value.trim().uppercase())

    fun isValidPassword(value: String, minLength: Int = 6): Boolean = value.length >= minLength

    fun isValidWholesaleQuantity(quantity: Int, moq: Int): Boolean = quantity >= moq.coerceAtLeast(1)

    fun normalizePhoneDigits(value: String): String {
        val digits = value.filter { it.isDigit() }
        return if (digits.length == 12 && digits.startsWith("91")) digits.substring(2) else digits
    }
}

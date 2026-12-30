package com.ayushp0021.everythinglocal.core.common

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ValidatorsAndLoggerTest {

    @Test
    fun redactMasksBearerTokensAndJsonSecrets() {
        val raw = "Authorization: Bearer abc.def.ghi {\"password\":\"superSecret\",\"otp\":\"123456\"}"
        val safe = AppLogger.redact(raw)
        assertFalse(safe.contains("abc.def.ghi"))
        assertFalse(safe.contains("superSecret"))
        assertFalse(safe.contains("123456"))
        assertTrue(safe.contains("[REDACTED]"))
    }

    @Test
    fun maskPhoneAndEmailHideIdentifiers() {
        assertEquals("******3210", AppLogger.maskPhone("+91 98765 43210"))
        assertEquals("u***@everybazaar.in", AppLogger.maskEmail("user@everybazaar.in"))
    }

    @Test
    fun validatorsAcceptAndRejectExpectedFormats() {
        assertTrue(Validators.isValidEmail("buyer@everybazaar.in"))
        assertFalse(Validators.isValidEmail("not-an-email"))
        assertTrue(Validators.isValidIndianMobile("9876543210"))
        assertFalse(Validators.isValidIndianMobile("1234567890"))
        assertTrue(Validators.isValidOtp("482910"))
        assertFalse(Validators.isValidOtp("4829"))
        assertTrue(Validators.isValidPincode("452001"))
        assertFalse(Validators.isValidPincode("052001"))
        assertTrue(Validators.isValidWholesaleQuantity(10, 5))
        assertFalse(Validators.isValidWholesaleQuantity(4, 5))
    }
}

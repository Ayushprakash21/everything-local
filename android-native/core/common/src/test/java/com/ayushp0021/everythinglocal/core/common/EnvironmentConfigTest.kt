package com.ayushp0021.everythinglocal.core.common

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EnvironmentConfigTest {

    @Test
    fun stagingWithValidDevUrlSucceeds() {
        val config = EnvironmentConfig(
            environment = AppEnvironment.STAGING,
            apiBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev/api/",
            imageBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev",
            enableHttpLogging = true,
            allowDebugUrlOverride = false
        )
        assertTrue(config.environment.isStaging)
        assertFalse(config.environment.isProduction)
    }

    @Test(expected = IllegalArgumentException::class)
    fun stagingRejectsProductionHost() {
        EnvironmentConfig(
            environment = AppEnvironment.STAGING,
            apiBaseUrl = "https://everything-local-api.example.workers.dev/api/",
            imageBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev"
        )
    }

    @Test(expected = IllegalArgumentException::class)
    fun productionRejectsStagingHost() {
        EnvironmentConfig(
            environment = AppEnvironment.PRODUCTION,
            apiBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev/api/",
            imageBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev"
        )
    }

    @Test(expected = IllegalArgumentException::class)
    fun stagingRejectsDebugUrlOverride() {
        EnvironmentConfig(
            environment = AppEnvironment.STAGING,
            apiBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev/api/",
            imageBaseUrl = "https://everybazaar-api-dev.everything-local.workers.dev",
            allowDebugUrlOverride = true
        )
    }

    @Test(expected = IllegalArgumentException::class)
    fun stagingRejectsCleartextHttp() {
        EnvironmentConfig(
            environment = AppEnvironment.STAGING,
            apiBaseUrl = "http://10.0.2.2:4000/api/",
            imageBaseUrl = "http://10.0.2.2:4000"
        )
    }

    @Test
    fun debugAllowsLocalEmulatorHttpAndOverride() {
        val config = EnvironmentConfig(
            environment = AppEnvironment.DEBUG,
            apiBaseUrl = "http://10.0.2.2:4000/api/",
            imageBaseUrl = "http://10.0.2.2:4000",
            enableHttpLogging = true,
            allowDebugUrlOverride = true
        )
        assertEquals("http://10.0.2.2:4000", config.normalizedImageBaseUrl)
    }

    @Test(expected = IllegalStateException::class)
    fun fromBuildConfigRejectsUnknownEnvironment() {
        AppEnvironment.fromBuildConfig("RELEASE")
    }
}

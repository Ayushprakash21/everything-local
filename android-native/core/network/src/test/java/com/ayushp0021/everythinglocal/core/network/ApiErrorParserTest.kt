package com.ayushp0021.everythinglocal.core.network

import com.ayushp0021.everythinglocal.core.common.AppError
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import retrofit2.HttpException
import retrofit2.Response
import java.net.SocketTimeoutException

class ApiErrorParserTest {

    @Test
    fun mapsHttp401ToUnauthorized() {
        val body = """{"error":"Token expired"}""".toResponseBody("application/json".toMediaType())
        val ex = HttpException(Response.error<Any>(401, body))
        val parsed = ApiErrorParser.fromThrowable(ex)
        assertTrue(parsed is AppError.Unauthorized)
        assertEquals("Token expired", parsed.message)
    }

    @Test
    fun mapsHttp403ToForbidden() {
        val body = """{"message":"Store access denied"}""".toResponseBody("application/json".toMediaType())
        val ex = HttpException(Response.error<Any>(403, body))
        val parsed = ApiErrorParser.fromThrowable(ex)
        assertTrue(parsed is AppError.Forbidden)
        assertEquals("Store access denied", parsed.message)
    }

    @Test
    fun mapsTimeoutToAppErrorTimeout() {
        val parsed = ApiErrorParser.fromThrowable(SocketTimeoutException("read timed out"))
        assertTrue(parsed is AppError.Timeout)
    }

    @Test
    fun mapsBackendUnavailableToNetwork() {
        val parsed = ApiErrorParser.fromThrowable(BackendUnavailableException("/api/stores"))
        assertTrue(parsed is AppError.Network)
    }
}

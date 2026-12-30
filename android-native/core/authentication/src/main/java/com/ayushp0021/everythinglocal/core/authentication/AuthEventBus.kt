package com.ayushp0021.everythinglocal.core.authentication

import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow

sealed interface AuthEvent {
    data class SessionExpired(val reason: String = "Your session has expired. Please sign in again.") : AuthEvent
    data object LoggedOut : AuthEvent
    data class Forbidden(val message: String = "You do not have permission to access this resource.") : AuthEvent
}

class AuthEventBus {
    private val _events = MutableSharedFlow<AuthEvent>(extraBufferCapacity = 8)
    val events: SharedFlow<AuthEvent> = _events.asSharedFlow()

    fun emit(event: AuthEvent) {
        _events.tryEmit(event)
    }
}

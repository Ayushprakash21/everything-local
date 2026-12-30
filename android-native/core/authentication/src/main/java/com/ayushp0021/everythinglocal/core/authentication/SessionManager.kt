package com.ayushp0021.everythinglocal.core.authentication

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import java.util.concurrent.atomic.AtomicReference

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "everything_local_session")

data class AuthSession(
    val userId: String,
    val email: String,
    val name: String,
    val role: String,
    val storeId: String? = null
)

class SessionManager(
    private val context: Context,
    private val tokenCipher: TokenCipher = AndroidKeystoreTokenCipher(),
    val authEventBus: AuthEventBus = AuthEventBus()
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val _cachedToken = AtomicReference<String?>(null)
    private val _cachedStoreId = AtomicReference<String?>(null)
    private val _cachedCustomBaseUrl = AtomicReference<String?>(null)
    private val _sessionState = MutableStateFlow<AuthSession?>(null)

    val cachedToken: String? get() = _cachedToken.get()
    val cachedStoreId: String? get() = _cachedStoreId.get()
    val cachedCustomBaseUrl: String? get() = _cachedCustomBaseUrl.get()
    val sessionStateFlow: StateFlow<AuthSession?> = _sessionState.asStateFlow()

    companion object {
        private val KEY_TOKEN = stringPreferencesKey("auth_token")
        private val KEY_USER_ID = stringPreferencesKey("user_id")
        private val KEY_USER_EMAIL = stringPreferencesKey("user_email")
        private val KEY_USER_NAME = stringPreferencesKey("user_name")
        private val KEY_USER_ROLE = stringPreferencesKey("user_role")
        private val KEY_STORE_ID = stringPreferencesKey("store_id")
        private val KEY_CUSTOM_BASE_URL = stringPreferencesKey("custom_base_url")
    }

    init {
        scope.launch {
            hydrate()
        }
    }

    val tokenFlow: Flow<String?> = context.dataStore.data.map { prefs ->
        val raw = prefs[KEY_TOKEN] ?: return@map null
        tokenCipher.decrypt(raw)
    }
    val userIdFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_ID] }
    val userEmailFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_EMAIL] }
    val userRoleFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_ROLE] }
    val storeIdFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_STORE_ID] }
    val userNameFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_NAME] }
    val customBaseUrlFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_CUSTOM_BASE_URL] }

    suspend fun hydrate() {
        val prefs = context.dataStore.data.firstOrNull() ?: return
        val rawToken = prefs[KEY_TOKEN]
        val decrypted = rawToken?.let { tokenCipher.decrypt(it) }
        if (rawToken != null && decrypted == null) {
            // Legacy unencrypted or corrupted token — purge immediately and require fresh sign-in.
            clearSession(emitEvent = false)
            return
        }
        val storeId = prefs[KEY_STORE_ID]
        val customUrl = prefs[KEY_CUSTOM_BASE_URL]
        _cachedToken.set(decrypted)
        _cachedStoreId.set(storeId)
        _cachedCustomBaseUrl.set(customUrl)
        val userId = prefs[KEY_USER_ID]
        if (!decrypted.isNullOrBlank() && !userId.isNullOrBlank()) {
            _sessionState.value = AuthSession(
                userId = userId,
                email = prefs[KEY_USER_EMAIL].orEmpty(),
                name = prefs[KEY_USER_NAME].orEmpty(),
                role = prefs[KEY_USER_ROLE].orEmpty(),
                storeId = storeId
            )
        } else {
            _sessionState.value = null
        }
    }

    suspend fun saveSession(
        token: String,
        userId: String,
        email: String,
        name: String,
        role: String,
        storeId: String? = null
    ) {
        val encrypted = tokenCipher.encrypt(token)
        _cachedToken.set(token)
        _cachedStoreId.set(storeId)
        _sessionState.value = AuthSession(userId, email, name, role, storeId)
        context.dataStore.edit { prefs ->
            prefs[KEY_TOKEN] = encrypted
            prefs[KEY_USER_ID] = userId
            prefs[KEY_USER_EMAIL] = email
            prefs[KEY_USER_NAME] = name
            prefs[KEY_USER_ROLE] = role
            if (storeId != null) {
                prefs[KEY_STORE_ID] = storeId
            } else {
                prefs.remove(KEY_STORE_ID)
            }
        }
    }

    suspend fun getToken(): String? {
        _cachedToken.get()?.let { return it }
        val decrypted = tokenFlow.firstOrNull()
        _cachedToken.set(decrypted)
        return decrypted
    }

    suspend fun getUserId(): String? = context.dataStore.data.map { it[KEY_USER_ID] }.firstOrNull()

    suspend fun getUserEmail(): String? = context.dataStore.data.map { it[KEY_USER_EMAIL] }.firstOrNull()

    suspend fun getUserName(): String? = context.dataStore.data.map { it[KEY_USER_NAME] }.firstOrNull()

    suspend fun getStoreId(): String? {
        _cachedStoreId.get()?.let { return it }
        val id = context.dataStore.data.map { it[KEY_STORE_ID] }.firstOrNull()
        _cachedStoreId.set(id)
        return id
    }

    suspend fun setStoreId(storeId: String) {
        _cachedStoreId.set(storeId)
        _sessionState.value = _sessionState.value?.copy(storeId = storeId)
        context.dataStore.edit { it[KEY_STORE_ID] = storeId }
    }

    suspend fun getUserRole(): String? = context.dataStore.data.map { it[KEY_USER_ROLE] }.firstOrNull()

    suspend fun setCustomBaseUrl(url: String?) {
        val cleaned = url?.trim()?.takeIf { it.isNotBlank() }
        _cachedCustomBaseUrl.set(cleaned)
        context.dataStore.edit { prefs ->
            if (cleaned == null) {
                prefs.remove(KEY_CUSTOM_BASE_URL)
            } else {
                prefs[KEY_CUSTOM_BASE_URL] = cleaned
            }
        }
    }

    suspend fun getCustomBaseUrl(): String? {
        _cachedCustomBaseUrl.get()?.let { return it }
        val url = context.dataStore.data.map { it[KEY_CUSTOM_BASE_URL] }.firstOrNull()
        _cachedCustomBaseUrl.set(url)
        return url
    }

    suspend fun handleSessionExpired(reason: String = "Your session has expired. Please sign in again.") {
        clearSession(emitEvent = false)
        authEventBus.emit(AuthEvent.SessionExpired(reason))
    }

    suspend fun clearSession(emitEvent: Boolean = true) {
        _cachedToken.set(null)
        _cachedStoreId.set(null)
        _sessionState.value = null
        context.dataStore.edit { prefs ->
            val customUrl = prefs[KEY_CUSTOM_BASE_URL]
            prefs.clear()
            if (customUrl != null) {
                prefs[KEY_CUSTOM_BASE_URL] = customUrl
            }
        }
        if (emitEvent) {
            authEventBus.emit(AuthEvent.LoggedOut)
        }
    }
}

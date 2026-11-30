package com.ayushp0021.everythinglocal.core.authentication

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.flow.map
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "everything_local_session")

class SessionManager(private val context: Context) {

    companion object {
        private const val KEYSTORE_ALIAS = "everybazaar_session_aes_key"
        private const val ANDROID_KEYSTORE = "AndroidKeyStore"
        private const val TRANSFORMATION = "AES/GCM/NoPadding"
        private const val GCM_TAG_BITS = 128

        private val KEY_TOKEN = stringPreferencesKey("auth_token_enc")
        private val KEY_USER_ID = stringPreferencesKey("user_id")
        private val KEY_USER_EMAIL = stringPreferencesKey("user_email")
        private val KEY_USER_NAME = stringPreferencesKey("user_name")
        private val KEY_USER_ROLE = stringPreferencesKey("user_role")
        private val KEY_STORE_ID = stringPreferencesKey("store_id")
        private val KEY_CUSTOM_BASE_URL = stringPreferencesKey("custom_base_url")
    }

    private fun getOrCreateKey(): SecretKey {
        val ks = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
        val existing = ks.getKey(KEYSTORE_ALIAS, null) as? SecretKey
        if (existing != null) return existing
        val keyGen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
        keyGen.init(
            KeyGenParameterSpec.Builder(
                KEYSTORE_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return keyGen.generateKey()
    }

    private fun encrypt(plainText: String): String {
        val cipher = Cipher.getInstance(TRANSFORMATION)
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
        val iv = cipher.iv
        val encrypted = cipher.doFinal(plainText.toByteArray(Charsets.UTF_8))
        val combined = ByteArray(1 + iv.size + encrypted.size)
        combined[0] = iv.size.toByte()
        System.arraycopy(iv, 0, combined, 1, iv.size)
        System.arraycopy(encrypted, 0, combined, 1 + iv.size, encrypted.size)
        return Base64.encodeToString(combined, Base64.NO_WRAP)
    }

    private fun decrypt(encoded: String?): String? {
        if (encoded.isNullOrBlank()) return null
        return try {
            val combined = Base64.decode(encoded, Base64.NO_WRAP)
            val ivLen = combined[0].toInt() and 0xFF
            val iv = combined.copyOfRange(1, 1 + ivLen)
            val cipherText = combined.copyOfRange(1 + ivLen, combined.size)
            val cipher = Cipher.getInstance(TRANSFORMATION)
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(GCM_TAG_BITS, iv))
            String(cipher.doFinal(cipherText), Charsets.UTF_8)
        } catch (_: Exception) {
            null
        }
    }

    val tokenFlow: Flow<String?> = context.dataStore.data.map { prefs -> decrypt(prefs[KEY_TOKEN]) }
    val userIdFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_ID] }
    val userEmailFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_EMAIL] }
    val userRoleFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_ROLE] }
    val storeIdFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_STORE_ID] }
    val userNameFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_USER_NAME] }
    val customBaseUrlFlow: Flow<String?> = context.dataStore.data.map { prefs -> prefs[KEY_CUSTOM_BASE_URL] }

    suspend fun saveSession(
        token: String,
        userId: String,
        email: String,
        name: String,
        role: String,
        storeId: String? = null
    ) {
        val encryptedToken = encrypt(token)
        context.dataStore.edit { prefs ->
            prefs[KEY_TOKEN] = encryptedToken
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

    suspend fun getToken(): String? = decrypt(context.dataStore.data.map { it[KEY_TOKEN] }.firstOrNull())
    suspend fun getUserId(): String? = context.dataStore.data.map { it[KEY_USER_ID] }.firstOrNull()
    suspend fun getUserEmail(): String? = context.dataStore.data.map { it[KEY_USER_EMAIL] }.firstOrNull()
    suspend fun getUserName(): String? = context.dataStore.data.map { it[KEY_USER_NAME] }.firstOrNull()
    suspend fun getStoreId(): String? = context.dataStore.data.map { it[KEY_STORE_ID] }.firstOrNull()
    suspend fun setStoreId(storeId: String) { context.dataStore.edit { it[KEY_STORE_ID] = storeId } }
    suspend fun getUserRole(): String? = context.dataStore.data.map { it[KEY_USER_ROLE] }.firstOrNull()

    suspend fun setCustomBaseUrl(url: String?) {
        context.dataStore.edit { prefs ->
            if (url.isNullOrBlank()) prefs.remove(KEY_CUSTOM_BASE_URL)
            else prefs[KEY_CUSTOM_BASE_URL] = url.trim()
        }
    }

    suspend fun getCustomBaseUrl(): String? = context.dataStore.data.map { it[KEY_CUSTOM_BASE_URL] }.firstOrNull()

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            prefs.remove(KEY_TOKEN)
            prefs.remove(KEY_USER_ID)
            prefs.remove(KEY_USER_EMAIL)
            prefs.remove(KEY_USER_NAME)
            prefs.remove(KEY_USER_ROLE)
            prefs.remove(KEY_STORE_ID)
        }
    }
}

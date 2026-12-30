package com.ayushp0021.everythinglocal.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ayushp0021.everythinglocal.core.models.GeocodedLocation
import com.ayushp0021.everythinglocal.core.models.Product
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

private val Context.customerDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "everybazaar_customer_prefs"
)

/**
 * Local device-only persistence for features that do not have backend API endpoints:
 * onboarding flag, wishlist, recently viewed products, cached location selection,
 * recent locations, and local notification toggles.
 */
class CustomerLocalStore(private val context: Context) {

    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    companion object {
        private val KEY_ONBOARDING_DONE = booleanPreferencesKey("onboarding_done")
        private val KEY_WISHLIST = stringPreferencesKey("wishlist_products_json")
        private val KEY_RECENTLY_VIEWED = stringPreferencesKey("recently_viewed_products_json")
        private val KEY_SELECTED_LOCATION = stringPreferencesKey("selected_location_json")
        private val KEY_RECENT_LOCATIONS = stringPreferencesKey("recent_locations_json")
        private val KEY_NOTIF_ORDER_UPDATES = booleanPreferencesKey("notif_order_updates")
        private val KEY_NOTIF_DELIVERY_ALERTS = booleanPreferencesKey("notif_delivery_alerts")
        private val KEY_NOTIF_APP_TIPS = booleanPreferencesKey("notif_app_tips")
        private const val MAX_RECENTLY_VIEWED = 20
        private const val MAX_RECENT_LOCATIONS = 6
    }

    val onboardingCompletedFlow: Flow<Boolean> = context.customerDataStore.data.map {
        it[KEY_ONBOARDING_DONE] ?: false
    }

    val wishlistFlow: Flow<List<Product>> = context.customerDataStore.data.map { prefs ->
        decodeList(prefs[KEY_WISHLIST], Product.serializer())
    }

    val recentlyViewedFlow: Flow<List<Product>> = context.customerDataStore.data.map { prefs ->
        decodeList(prefs[KEY_RECENTLY_VIEWED], Product.serializer())
    }

    val selectedLocationFlow: Flow<GeocodedLocation?> = context.customerDataStore.data.map { prefs ->
        prefs[KEY_SELECTED_LOCATION]?.let { raw ->
            runCatching { json.decodeFromString(GeocodedLocation.serializer(), raw) }.getOrNull()
        }
    }

    val recentLocationsFlow: Flow<List<GeocodedLocation>> = context.customerDataStore.data.map { prefs ->
        decodeList(prefs[KEY_RECENT_LOCATIONS], GeocodedLocation.serializer())
    }

    val notificationPrefsFlow: Flow<NotificationPreferences> = context.customerDataStore.data.map { prefs ->
        NotificationPreferences(
            orderUpdatesEnabled = prefs[KEY_NOTIF_ORDER_UPDATES] ?: true,
            deliveryAlertsEnabled = prefs[KEY_NOTIF_DELIVERY_ALERTS] ?: true,
            appTipsEnabled = prefs[KEY_NOTIF_APP_TIPS] ?: false
        )
    }

    suspend fun setOnboardingCompleted(done: Boolean) {
        context.customerDataStore.edit { it[KEY_ONBOARDING_DONE] = done }
    }

    suspend fun toggleWishlist(product: Product): Boolean {
        var added = false
        context.customerDataStore.edit { prefs ->
            val current = decodeList(prefs[KEY_WISHLIST], Product.serializer()).toMutableList()
            val idx = current.indexOfFirst { it.id == product.id }
            if (idx >= 0) {
                current.removeAt(idx)
                added = false
            } else {
                current.add(0, product)
                added = true
            }
            prefs[KEY_WISHLIST] = json.encodeToString(ListSerializer(Product.serializer()), current)
        }
        return added
    }

    suspend fun removeFromWishlist(productId: String) {
        context.customerDataStore.edit { prefs ->
            val current = decodeList(prefs[KEY_WISHLIST], Product.serializer())
                .filterNot { it.id == productId }
            prefs[KEY_WISHLIST] = json.encodeToString(ListSerializer(Product.serializer()), current)
        }
    }

    suspend fun clearWishlist() {
        context.customerDataStore.edit { it.remove(KEY_WISHLIST) }
    }

    suspend fun addRecentlyViewed(product: Product) {
        context.customerDataStore.edit { prefs ->
            val current = decodeList(prefs[KEY_RECENTLY_VIEWED], Product.serializer())
                .filterNot { it.id == product.id }
                .toMutableList()
            current.add(0, product)
            val trimmed = current.take(MAX_RECENTLY_VIEWED)
            prefs[KEY_RECENTLY_VIEWED] = json.encodeToString(ListSerializer(Product.serializer()), trimmed)
        }
    }

    suspend fun clearRecentlyViewed() {
        context.customerDataStore.edit { it.remove(KEY_RECENTLY_VIEWED) }
    }

    suspend fun saveSelectedLocation(location: GeocodedLocation) {
        context.customerDataStore.edit { prefs ->
            prefs[KEY_SELECTED_LOCATION] = json.encodeToString(GeocodedLocation.serializer(), location)
            val recent = decodeList(prefs[KEY_RECENT_LOCATIONS], GeocodedLocation.serializer())
                .filterNot { it.id == location.id || (it.name.isNotBlank() && it.name == location.name) }
                .toMutableList()
            recent.add(0, location)
            prefs[KEY_RECENT_LOCATIONS] = json.encodeToString(
                ListSerializer(GeocodedLocation.serializer()),
                recent.take(MAX_RECENT_LOCATIONS)
            )
        }
    }

    suspend fun updateNotificationPrefs(prefsValue: NotificationPreferences) {
        context.customerDataStore.edit { prefs ->
            prefs[KEY_NOTIF_ORDER_UPDATES] = prefsValue.orderUpdatesEnabled
            prefs[KEY_NOTIF_DELIVERY_ALERTS] = prefsValue.deliveryAlertsEnabled
            prefs[KEY_NOTIF_APP_TIPS] = prefsValue.appTipsEnabled
        }
    }

    private fun <T> decodeList(
        raw: String?,
        serializer: kotlinx.serialization.KSerializer<T>
    ): List<T> {
        if (raw.isNullOrBlank()) return emptyList()
        return runCatching {
            json.decodeFromString(ListSerializer(serializer), raw)
        }.getOrDefault(emptyList())
    }
}

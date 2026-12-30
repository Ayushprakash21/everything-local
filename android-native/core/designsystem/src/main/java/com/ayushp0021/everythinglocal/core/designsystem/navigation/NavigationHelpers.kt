package com.ayushp0021.everythinglocal.core.designsystem.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.vector.ImageVector

/**
 * Shared bottom-navigation tab descriptor reused across all four EveryBazaar apps.
 */
data class EveryBazaarNavTab(
    val route: String,
    val label: String,
    val icon: ImageVector,
    val badgeCount: Int = 0
)

/**
 * Standardized cross-app route prefix conventions.
 */
object EveryBazaarRoutes {
    const val LOGIN = "login"
    const val SPLASH = "splash"
    const val HOME = "home"
    const val ORDERS = "orders"
    const val PROFILE = "profile"
    const val SETTINGS = "settings"
}

package com.ayushp0021.everythinglocal.core.designsystem

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.ayushp0021.everythinglocal.core.common.AppRole

// Backward-compatible aliases for existing app screens during Phase 2.
val AmberPrimary = EveryBazaarColors.Warning
val AmberDark = Color(0xFFD97706)
val AmberLight = Color(0xFFFEF3C7)

val NavyDark = EveryBazaarColors.Navy
val SellerPurple = EveryBazaarColors.ServicesPurple

val ForestGreen = Color(0xFF064E3B)
val ForestGreenMedium = EveryBazaarColors.WholesaleForest
val ForestGreenLight = EveryBazaarColors.SuccessBg

val SurfaceOffWhite = EveryBazaarColors.SurfaceBackground
val CardSurface = EveryBazaarColors.SurfaceCard
val TextDark = EveryBazaarColors.TextPrimary
val TextMuted = EveryBazaarColors.TextSecondary
val DividerColor = EveryBazaarColors.BorderDefault
val ErrorRed = EveryBazaarColors.Error

private fun colorSchemeForRole(role: AppRole): ColorScheme {
    val rolePrimary = when (role) {
        AppRole.CUSTOMER -> EveryBazaarColors.Navy
        AppRole.MERCHANT -> EveryBazaarColors.MerchantOrange
        AppRole.RIDER -> EveryBazaarColors.DeliveryBlue
        AppRole.WHOLESALE_BUYER,
        AppRole.WHOLESALER_SELLER -> EveryBazaarColors.WholesaleForest
    }
    val roleContainer = when (role) {
        AppRole.CUSTOMER -> Color(0xFFE7ECF4)
        AppRole.MERCHANT -> Color(0xFFFFF7ED)
        AppRole.RIDER -> Color(0xFFE0F2FE)
        AppRole.WHOLESALE_BUYER,
        AppRole.WHOLESALER_SELLER -> EveryBazaarColors.SuccessBg
    }

    return lightColorScheme(
        primary = rolePrimary,
        onPrimary = EveryBazaarColors.White,
        primaryContainer = roleContainer,
        onPrimaryContainer = rolePrimary,

        secondary = EveryBazaarColors.AccentGold,
        onSecondary = EveryBazaarColors.Navy,
        secondaryContainer = EveryBazaarColors.WarningBg,
        onSecondaryContainer = EveryBazaarColors.Navy,

        tertiary = EveryBazaarColors.SuccessGreen,
        onTertiary = EveryBazaarColors.White,
        tertiaryContainer = EveryBazaarColors.SuccessBg,
        onTertiaryContainer = Color(0xFF065F46),

        background = EveryBazaarColors.SurfaceBackground,
        onBackground = EveryBazaarColors.TextPrimary,
        surface = EveryBazaarColors.SurfaceCard,
        onSurface = EveryBazaarColors.TextPrimary,
        surfaceVariant = EveryBazaarColors.SurfaceSubtle,
        onSurfaceVariant = EveryBazaarColors.TextSecondary,

        outline = EveryBazaarColors.BorderDefault,
        outlineVariant = EveryBazaarColors.BorderLight,

        error = EveryBazaarColors.Error,
        onError = EveryBazaarColors.White,
        errorContainer = EveryBazaarColors.ErrorBg,
        onErrorContainer = Color(0xFF991B1B)
    )
}

@Composable
fun EveryBazaarTheme(
    role: AppRole = AppRole.CUSTOMER,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = colorSchemeForRole(role),
        typography = EveryBazaarTypography,
        shapes = EveryBazaarShapes,
        content = content
    )
}

@Composable
fun EverythingLocalTheme(
    content: @Composable () -> Unit
) = EveryBazaarTheme(role = AppRole.CUSTOMER, content = content)

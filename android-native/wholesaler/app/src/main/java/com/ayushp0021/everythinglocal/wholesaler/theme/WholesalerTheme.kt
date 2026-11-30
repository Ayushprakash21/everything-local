package com.ayushp0021.everythinglocal.wholesaler.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarTheme

// Official EveryBazaar Wholesale Color Palette
val WholesalerNavyPrimary = Color(0xFF0B1F3B)
val WholesalerNavyDark = Color(0xFF071324)
val WholesalerNavySurface = Color(0xFF132A4D)
val WholesalerOrangeAccent = Color(0xFFF5B82E)
val WholesalerOrangeDark = Color(0xFFD97706)
val WholesalerSuccessGreen = Color(0xFF10B981)
val WholesalerSuccessBg = Color(0xFFE8FDF3)
val WholesalerWarningAmber = Color(0xFFF59E0B)
val WholesalerWarningBg = Color(0xFFFFFBEB)
val WholesalerErrorRed = Color(0xFFEF4444)
val WholesalerErrorBg = Color(0xFFFEF2F2)
val WholesalerInfoBlue = Color(0xFF3B82F6)
val WholesalerInfoBg = Color(0xFFEFF6FF)
val WholesalerPurple = Color(0xFF8B5CF6)
val WholesalerPurpleBg = Color(0xFFF5F3FF)

// Neutral Surfaces
val WholesalerBgLight = Color(0xFFF8FAFC)
val WholesalerSurfaceLight = Color(0xFFFFFFFF)
val WholesalerSurfaceVariantLight = Color(0xFFF1F5F9)
val WholesalerBorderLight = Color(0xFFE2E8F0)
val WholesalerTextPrimary = Color(0xFF0F172A)
val WholesalerTextSecondary = Color(0xFF64748B)
val WholesalerTextMuted = Color(0xFF94A3B8)

private val LightColorScheme = lightColorScheme(
    primary = WholesalerNavyPrimary,
    onPrimary = Color.White,
    primaryContainer = WholesalerNavySurface,
    onPrimaryContainer = Color.White,
    secondary = WholesalerOrangeAccent,
    onSecondary = WholesalerNavyDark,
    secondaryContainer = Color(0xFFFEF3C7),
    onSecondaryContainer = WholesalerOrangeDark,
    tertiary = WholesalerSuccessGreen,
    onTertiary = Color.White,
    background = WholesalerBgLight,
    onBackground = WholesalerTextPrimary,
    surface = WholesalerSurfaceLight,
    onSurface = WholesalerTextPrimary,
    surfaceVariant = WholesalerSurfaceVariantLight,
    onSurfaceVariant = WholesalerTextSecondary,
    outline = WholesalerBorderLight,
    outlineVariant = Color(0xFFCBD5E1),
    error = WholesalerErrorRed,
    onError = Color.White
)

val WholesalerShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(12.dp),
    large = RoundedCornerShape(16.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

@Composable
fun WholesalerTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    EveryBazaarTheme(
        roleAccent = WholesalerOrangeAccent,
        content = content
    )
}

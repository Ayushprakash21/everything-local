package com.ayushp0021.everythinglocal.core.designsystem

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

// Canonical EveryBazaar Design Tokens (shared across all 4 native apps & website)
val NavyPrimary = Color(0xFF0B1F3B)
val AmberPrimary = Color(0xFFF5B82E)
val AmberDark = Color(0xFFD97706)
val AmberLight = Color(0xFFFEF3C7)

val NavyDark = Color(0xFF0B1F3B)
val SellerPurple = Color(0xFF7C3AED)

val ForestGreen = Color(0xFF064E3B)
val ForestGreenMedium = Color(0xFF15803D)
val ForestGreenLight = Color(0xFFECFDF5)

val SurfaceOffWhite = Color(0xFFF8F9FB)
val CardSurface = Color(0xFFFFFFFF)
val TextDark = Color(0xFF0F172A)
val TextMuted = Color(0xFF64748B)
val DividerColor = Color(0xFFE2E8F0)
val ErrorRed = Color(0xFFDC2626)

object EveryBazaarTokens {
    val SpaceXs = 4.dp
    val SpaceSm = 8.dp
    val SpaceMd = 16.dp
    val SpaceLg = 24.dp
    val CardRadius = 16.dp
    val HeroRadius = 22.dp
    val PillRadius = 999.dp
}

val EveryBazaarShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp)
)

@Composable
fun EveryBazaarTheme(
    roleAccent: Color = AmberPrimary,
    content: @Composable () -> Unit
) {
    val colorScheme = lightColorScheme(
        primary = NavyPrimary,
        onPrimary = Color.White,
        primaryContainer = ForestGreenLight,
        onPrimaryContainer = ForestGreen,
        secondary = roleAccent,
        onSecondary = TextDark,
        secondaryContainer = AmberLight,
        onSecondaryContainer = AmberDark,
        background = SurfaceOffWhite,
        onBackground = TextDark,
        surface = CardSurface,
        onSurface = TextDark,
        error = ErrorRed,
        onError = Color.White
    )
    MaterialTheme(
        colorScheme = colorScheme,
        shapes = EveryBazaarShapes,
        content = content
    )
}

@Composable
fun EverythingLocalTheme(
    content: @Composable () -> Unit
) = EveryBazaarTheme(content = content)

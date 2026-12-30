package com.ayushp0021.everythinglocal.core.designsystem

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Shapes
import androidx.compose.ui.unit.dp

/**
 * Corner radius scale mirroring `client/src/theme/tokens.ts` (`borderRadius`).
 */
val EveryBazaarShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),  // sm
    small = RoundedCornerShape(8.dp),       // md
    medium = RoundedCornerShape(12.dp),     // lg
    large = RoundedCornerShape(16.dp),      // xl
    extraLarge = RoundedCornerShape(20.dp)  // 2xl
)

object EveryBazaarSpacing {
    val xxs = 4.dp
    val xs = 8.dp
    val sm = 12.dp
    val md = 16.dp
    val lg = 20.dp
    val xl = 24.dp
    val xxl = 32.dp
}

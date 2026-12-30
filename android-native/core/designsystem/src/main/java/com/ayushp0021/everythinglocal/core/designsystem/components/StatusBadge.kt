package com.ayushp0021.everythinglocal.core.designsystem.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors

enum class BadgeTone {
    NEUTRAL,
    SUCCESS,
    WARNING,
    ERROR,
    INFO
}

@Composable
fun StatusBadge(
    label: String,
    tone: BadgeTone = BadgeTone.NEUTRAL,
    modifier: Modifier = Modifier
) {
    val (bg, fg) = when (tone) {
        BadgeTone.SUCCESS -> EveryBazaarColors.SuccessBg to Color(0xFF065F46)
        BadgeTone.WARNING -> EveryBazaarColors.WarningBg to Color(0xFF92400E)
        BadgeTone.ERROR -> EveryBazaarColors.ErrorBg to Color(0xFF991B1B)
        BadgeTone.INFO -> EveryBazaarColors.InfoBg to Color(0xFF1E40AF)
        BadgeTone.NEUTRAL -> EveryBazaarColors.SurfaceMuted to EveryBazaarColors.TextPrimary
    }

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(999.dp))
            .background(bg)
            .padding(horizontal = 10.dp, vertical = 4.dp)
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = fg
        )
    }
}

package com.ayushp0021.everythinglocal.core.designsystem.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.ayushp0021.everythinglocal.core.common.AppEnvironment
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors

/**
 * Displays a slim banner exclusively in non-production builds so QA and developers
 * always know which backend environment the APK targets.
 */
@Composable
fun EnvironmentBanner(
    environment: AppEnvironment,
    modifier: Modifier = Modifier
) {
    if (environment.isProduction) return

    val (bg, fg, label) = when (environment) {
        AppEnvironment.DEBUG -> Triple(
            EveryBazaarColors.WarningBg,
            EveryBazaarColors.Navy,
            "DEBUG • Connected to Staging API"
        )
        AppEnvironment.STAGING -> Triple(
            EveryBazaarColors.InfoBg,
            EveryBazaarColors.Navy,
            "STAGING ENVIRONMENT"
        )
        AppEnvironment.PRODUCTION -> return
    }

    Text(
        text = label,
        color = fg,
        style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
        textAlign = TextAlign.Center,
        modifier = modifier
            .fillMaxWidth()
            .background(bg)
            .padding(vertical = 4.dp, horizontal = 8.dp)
            .testTag("environment_banner")
    )
}

package com.ayushp0021.everythinglocal.delivery.theme

import androidx.compose.runtime.Composable
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarTheme

@Composable
fun DeliveryPartnerTheme(content: @Composable () -> Unit) {
    EveryBazaarTheme(
        roleAccent = CourierAmberAccent,
        content = content
    )
}

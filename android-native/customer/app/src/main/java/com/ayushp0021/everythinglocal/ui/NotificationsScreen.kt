package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.outlined.NotificationsNone
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.ui.components.OrderStatusChip

@Composable
fun NotificationsScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onOpenOrder: (String) -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    val prefs = state.notificationPrefs

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("notifications_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                }
                Text("Notifications", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
            }
        }

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Honest disclosure
            item {
                Surface(
                    color = EveryBazaarColors.InfoBg,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = "Order alerts are derived directly from your live order history. Push notifications are not configured on this staging build.",
                        style = MaterialTheme.typography.bodySmall,
                        color = EveryBazaarColors.Navy,
                        fontSize = 11.sp,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            // Local Preferences
            item {
                Card(
                    shape = EveryBazaarShapes.large,
                    colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Preferences (stored on device)", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                        PrefSwitchRow(
                            title = "Order status updates",
                            checked = prefs.orderUpdatesEnabled,
                            onCheckedChange = {
                                viewModel.updateNotificationPrefs(prefs.copy(orderUpdatesEnabled = it))
                            }
                        )
                        PrefSwitchRow(
                            title = "Delivery arrival alerts",
                            checked = prefs.deliveryAlertsEnabled,
                            onCheckedChange = {
                                viewModel.updateNotificationPrefs(prefs.copy(deliveryAlertsEnabled = it))
                            }
                        )
                        PrefSwitchRow(
                            title = "Local shopping tips",
                            checked = prefs.appTipsEnabled,
                            onCheckedChange = {
                                viewModel.updateNotificationPrefs(prefs.copy(appTipsEnabled = it))
                            }
                        )
                    }
                }
            }

            item {
                Text("Order Activity (${state.notifications.size})", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
            }

            if (state.notifications.isEmpty()) {
                item {
                    EmptyStateView(
                        icon = Icons.Outlined.NotificationsNone,
                        title = "No order updates yet",
                        description = if (state.isLoggedIn) {
                            "Status updates from your orders will appear here automatically."
                        } else {
                            "Sign in and place an order to see live order notifications here."
                        }
                    )
                }
            } else {
                items(state.notifications, key = { it.id }) { item ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onOpenOrder(item.orderId) },
                        shape = EveryBazaarShapes.medium,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = item.title,
                                    fontWeight = FontWeight.Bold,
                                    color = EveryBazaarColors.Navy,
                                    modifier = Modifier.weight(1f).padding(end = 8.dp)
                                )
                                OrderStatusChip(item.status)
                            }
                            Text(item.body, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
                            if (item.timestamp.isNotBlank()) {
                                Text(
                                    text = item.timestamp.take(19).replace('T', ' '),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = EveryBazaarColors.TextMuted
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PrefSwitchRow(
    title: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(title, style = MaterialTheme.typography.bodyMedium, color = EveryBazaarColors.Navy)
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}

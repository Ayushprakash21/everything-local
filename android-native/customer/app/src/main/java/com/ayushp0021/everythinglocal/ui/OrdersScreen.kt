package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.ErrorStateView
import com.ayushp0021.everythinglocal.ui.components.OrderStatusChip

private val orderFilters = listOf("ALL", "ACTIVE", "DELIVERED", "CANCELLED")

@Composable
fun OrdersScreen(
    viewModel: CustomerViewModel,
    onOrderClick: (String) -> Unit,
    onRequireAuth: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var activeFilter by remember { mutableStateOf("ALL") }

    LaunchedEffect(state.isLoggedIn) {
        if (state.isLoggedIn) viewModel.loadOrders()
    }

    val filteredOrders = remember(state.orders, activeFilter) {
        when (activeFilter) {
            "ACTIVE" -> state.orders.filter {
                it.status.uppercase() in setOf("PLACED", "ACCEPTED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY")
            }
            "DELIVERED" -> state.orders.filter {
                it.status.uppercase() in setOf("DELIVERED", "COLLECTED")
            }
            "CANCELLED" -> state.orders.filter {
                it.status.uppercase() in setOf("CANCELLED", "REJECTED")
            }
            else -> state.orders
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "My Orders",
                        style = MaterialTheme.typography.titleLarge,
                        color = EveryBazaarColors.Navy
                    )
                    if (state.isLoggedIn) {
                        IconButton(
                            onClick = { viewModel.loadOrders() },
                            modifier = Modifier.testTag("orders_refresh_button")
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = "Refresh orders", tint = EveryBazaarColors.Navy)
                        }
                    }
                }
                if (state.isLoggedIn) {
                    Spacer(modifier = Modifier.height(6.dp))
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(orderFilters) { filter ->
                            FilterChip(
                                selected = activeFilter == filter,
                                onClick = { activeFilter = filter },
                                label = { Text(filter.lowercase().replaceFirstChar { it.uppercase() }) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = EveryBazaarColors.Navy,
                                    selectedLabelColor = EveryBazaarColors.White
                                ),
                                modifier = Modifier.testTag("order_filter_$filter")
                            )
                        }
                    }
                }
            }
        }

        when {
            !state.isLoggedIn -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    EmptyStateView(
                        icon = Icons.AutoMirrored.Outlined.ReceiptLong,
                        title = "Sign in to view orders",
                        description = "Track live order status and review past receipts.",
                        actionLabel = "Sign In / Register",
                        onAction = onRequireAuth
                    )
                }
            }
            state.isOrdersLoading && state.orders.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = EveryBazaarColors.Navy)
                }
            }
            !state.ordersError.isNullOrBlank() && state.orders.isEmpty() -> {
                ErrorStateView(
                    message = state.ordersError ?: "Failed to load orders.",
                    onRetry = { viewModel.loadOrders() }
                )
            }
            filteredOrders.isEmpty() -> {
                EmptyStateView(
                    icon = Icons.AutoMirrored.Outlined.ReceiptLong,
                    title = if (state.orders.isEmpty()) "No orders yet" else "No orders in this filter",
                    description = if (state.orders.isEmpty()) {
                        "Place your first order from nearby stores to track it here."
                    } else {
                        "Switch to All to view your full order history."
                    }
                )
            }
            else -> {
                LazyColumn(
                    contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 110.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(filteredOrders, key = { it.id }) { order ->
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { onOrderClick(order.id) }
                                .testTag("order_card_${order.id}"),
                            shape = EveryBazaarShapes.large,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White),
                            border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault)
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(
                                            text = order.orderNumber.ifBlank { "#${order.id.take(8)}" },
                                            style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.ExtraBold),
                                            color = EveryBazaarColors.Navy
                                        )
                                        Text(
                                            text = order.store?.name ?: "EveryBazaar Order",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.TextSecondary
                                        )
                                    }
                                    OrderStatusChip(order.status)
                                }

                                HorizontalDivider(color = EveryBazaarColors.BorderLight)

                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column {
                                        Text(
                                            text = "${order.items.size} item(s) • ${order.fulfillmentMode.replace('_', ' ')}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.TextSecondary
                                        )
                                        if (order.createdAt.isNotBlank()) {
                                            Text(
                                                text = order.createdAt.take(10),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = EveryBazaarColors.TextMuted
                                            )
                                        }
                                    }
                                    Text(
                                        text = Formatters.formatPaise(order.totalAmountPaise),
                                        fontSize = 15.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

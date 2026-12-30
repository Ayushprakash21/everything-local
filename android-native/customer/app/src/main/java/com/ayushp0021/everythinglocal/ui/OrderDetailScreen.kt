package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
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
import com.ayushp0021.everythinglocal.core.designsystem.components.ErrorStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.LoadingView
import com.ayushp0021.everythinglocal.ui.components.OrderEventTimeline
import com.ayushp0021.everythinglocal.ui.components.OrderStatusChip

@Composable
fun OrderDetailScreen(
    orderId: String,
    viewModel: CustomerViewModel,
    onBack: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()

    LaunchedEffect(orderId) {
        viewModel.openOrderDetail(orderId)
    }

    val order = state.selectedOrderDetail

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
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.testTag("order_detail_back")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                    }
                    Text(
                        text = order?.orderNumber?.ifBlank { "Order Details" } ?: "Order Details",
                        style = MaterialTheme.typography.titleMedium,
                        color = EveryBazaarColors.Navy
                    )
                }
                IconButton(onClick = { viewModel.openOrderDetail(orderId) }) {
                    Icon(Icons.Default.Refresh, contentDescription = "Refresh order status", tint = EveryBazaarColors.Navy)
                }
            }
        }

        when {
            state.isOrderDetailLoading && order == null -> LoadingView("Fetching order status...")
            !state.orderDetailError.isNullOrBlank() && order == null -> ErrorStateView(
                message = state.orderDetailError ?: "Unable to load order.",
                onRetry = { viewModel.openOrderDetail(orderId) }
            )
            order != null -> {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Status & Header Card
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = EveryBazaarShapes.large,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(
                                        text = order.orderNumber.ifBlank { "#${order.id.take(8)}" },
                                        style = MaterialTheme.typography.titleLarge,
                                        color = EveryBazaarColors.Navy
                                    )
                                    Text(
                                        text = order.store?.name ?: "Local Store",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.TextSecondary
                                    )
                                }
                                OrderStatusChip(order.status)
                            }
                            Text(
                                text = "Fulfillment: ${order.fulfillmentMode.replace('_', ' ')}",
                                style = MaterialTheme.typography.bodySmall,
                                color = EveryBazaarColors.TextSecondary
                            )
                            order.deliveryAddress?.takeIf { it.isNotBlank() }?.let { addr ->
                                Text(
                                    text = "Address: $addr",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = EveryBazaarColors.Navy
                                )
                            }
                        }
                    }

                    // Timeline Card
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = EveryBazaarShapes.large,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Text("Order Tracking", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
                            OrderEventTimeline(events = order.events, currentStatus = order.status)
                        }
                    }

                    // Items Card
                    Card(
                        modifier = Modifier.fillMaxWidth(),
                        shape = EveryBazaarShapes.large,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text("Items (${order.items.size})", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
                            order.items.forEach { item ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = "${item.quantity}× ${item.product?.name ?: item.productId}",
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = EveryBazaarColors.Navy,
                                        modifier = Modifier.weight(1f).padding(end = 8.dp)
                                    )
                                    Text(
                                        text = Formatters.formatPaise(item.unitPricePaise * item.quantity),
                                        fontWeight = FontWeight.SemiBold,
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                            }
                            HorizontalDivider(color = EveryBazaarColors.BorderDefault)
                            ReceiptRow("Item Subtotal", Formatters.formatPaise(order.itemSubtotalPaise))
                            ReceiptRow("Delivery Fee", Formatters.formatPaise(order.deliveryFeePaise))
                            if (order.taxPaise > 0) ReceiptRow("Taxes", Formatters.formatPaise(order.taxPaise))
                            if (order.discountPaise > 0) ReceiptRow("Discount", "-${Formatters.formatPaise(order.discountPaise)}")
                            HorizontalDivider(color = EveryBazaarColors.BorderDefault)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text("Total Paid / Payable", fontWeight = FontWeight.ExtraBold, color = EveryBazaarColors.Navy)
                                Text(
                                    Formatters.formatPaise(order.totalAmountPaise),
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 16.sp,
                                    color = EveryBazaarColors.WholesaleForest
                                )
                            }
                        }
                    }
                    Spacer(modifier = Modifier.height(24.dp))
                }
            }
        }
    }
}

@Composable
private fun ReceiptRow(label: String, value: String) {
    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        Text(label, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
        Text(value, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.Navy)
    }
}

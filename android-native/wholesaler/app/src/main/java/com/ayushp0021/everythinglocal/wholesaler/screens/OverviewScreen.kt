package com.ayushp0021.everythinglocal.wholesaler.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.wholesaler.WholesalerUiState
import com.ayushp0021.everythinglocal.wholesaler.components.*
import com.ayushp0021.everythinglocal.wholesaler.theme.*

@Composable
fun OverviewScreen(
    state: WholesalerUiState,
    onNavigateTab: (Int) -> Unit,
    onOpenAddProduct: () -> Unit,
    onOpenAdjustStock: (WholesaleProductDto) -> Unit,
    onOpenQuoteDialog: (WholesaleRfqDto) -> Unit
) {
    var selectedDateRange by remember { mutableStateOf("All Time") }

    // Dynamic metrics calculated based on date range & actual backend orders
    val metrics = state.metrics
    val totalOrders = state.orders.size
    val pendingOrders = state.orders.count { it.status in listOf("PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY_TO_DISPATCH") }
    val openRfqs = state.rfqs.filter { it.status == "OPEN" }
    val lowStockProducts = state.products.filter { p ->
        val avail = p.inventories.firstOrNull()?.availableQty ?: 0
        val thresh = p.inventories.firstOrNull()?.lowStockThreshold ?: 20
        avail <= thresh
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerBgLight),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // 1. Date Filter Segmented Row
        item {
            DateFilterRow(
                selectedRange = selectedDateRange,
                onSelectRange = { selectedDateRange = it }
            )
        }

        // 2. High-Priority Alert Banner if Open RFQs or Low Stock exist
        if (openRfqs.isNotEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = WholesalerWarningBg),
                    border = BorderStroke(1.dp, WholesalerWarningAmber.copy(alpha = 0.4f))
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(WholesalerWarningAmber.copy(alpha = 0.15f)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Filled.RequestQuote, contentDescription = null, tint = WholesalerOrangeDark, modifier = Modifier.size(20.dp))
                        }
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "${openRfqs.size} Buyer Inquiry Needing Quotation",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = WholesalerOrangeDark
                            )
                            Text(
                                text = "Latest: ${openRfqs.first().product?.title ?: "Inquiry"} (${openRfqs.first().deliveryCity})",
                                style = MaterialTheme.typography.bodySmall,
                                color = WholesalerTextSecondary,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                        Button(
                            onClick = { onOpenQuoteDialog(openRfqs.first()) },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerOrangeDark),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Text("Quote", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // 3. Performance Metrics Grid (2x3 Grid)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Business Performance",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerTextPrimary
                )

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MetricCard(
                        title = "Gross Revenue",
                        value = formatInr(metrics.totalGmvPaise),
                        subtitle = "Total transacted GMV",
                        icon = Icons.Filled.TrendingUp,
                        iconBgColor = WholesalerSuccessBg,
                        iconTintColor = WholesalerSuccessGreen,
                        modifier = Modifier.weight(1f)
                    )
                    MetricCard(
                        title = "Realized Revenue",
                        value = formatInr(metrics.revenuePaise),
                        subtitle = "Paid & completed",
                        icon = Icons.Filled.AccountBalanceWallet,
                        iconBgColor = WholesalerInfoBg,
                        iconTintColor = WholesalerInfoBlue,
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MetricCard(
                        title = "Pending Orders",
                        value = pendingOrders.toString(),
                        subtitle = "Require fulfillment",
                        icon = Icons.Filled.LocalShipping,
                        iconBgColor = if (pendingOrders > 0) WholesalerWarningBg else WholesalerBgLight,
                        iconTintColor = if (pendingOrders > 0) WholesalerOrangeDark else WholesalerTextSecondary,
                        modifier = Modifier.weight(1f),
                        onClick = { onNavigateTab(2) } // Orders
                    )
                    MetricCard(
                        title = "Total Orders",
                        value = totalOrders.toString(),
                        subtitle = "Across all buyers",
                        icon = Icons.Filled.ReceiptLong,
                        iconBgColor = WholesalerNavyPrimary.copy(alpha = 0.08f),
                        iconTintColor = WholesalerNavyPrimary,
                        modifier = Modifier.weight(1f),
                        onClick = { onNavigateTab(2) }
                    )
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    MetricCard(
                        title = "Active Products",
                        value = state.products.size.toString(),
                        subtitle = "${lowStockProducts.size} Low stock alerts",
                        icon = Icons.Filled.Inventory2,
                        iconBgColor = WholesalerNavyPrimary.copy(alpha = 0.08f),
                        iconTintColor = WholesalerNavyPrimary,
                        modifier = Modifier.weight(1f),
                        onClick = { onNavigateTab(1) } // Products
                    )
                    MetricCard(
                        title = "Active RFQs",
                        value = state.rfqs.size.toString(),
                        subtitle = "${metrics.acceptedQuotations} Quotes accepted",
                        icon = Icons.Filled.RequestQuote,
                        iconBgColor = WholesalerPurpleBg,
                        iconTintColor = WholesalerPurple,
                        modifier = Modifier.weight(1f),
                        onClick = { onNavigateTab(3) } // RFQs
                    )
                }
            }
        }

        // 4. Quick Actions Carousel
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Quick Actions",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerTextPrimary
                )

                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        ActionCard(
                            label = "Add Product",
                            icon = Icons.Filled.AddBox,
                            color = WholesalerOrangeDark,
                            onClick = onOpenAddProduct
                        )
                    }
                    item {
                        ActionCard(
                            label = "Manage Orders",
                            icon = Icons.Filled.Assignment,
                            color = WholesalerNavyPrimary,
                            onClick = { onNavigateTab(2) }
                        )
                    }
                    item {
                        ActionCard(
                            label = "Review RFQs",
                            icon = Icons.Filled.Handshake,
                            color = WholesalerPurple,
                            onClick = { onNavigateTab(3) }
                        )
                    }
                    item {
                        ActionCard(
                            label = "Warehouse Stock",
                            icon = Icons.Filled.Warehouse,
                            color = WholesalerInfoBlue,
                            onClick = { onNavigateTab(4) }
                        )
                    }
                }
            }
        }

        // 5. Recent Orders Feed
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Recent Wholesale Orders",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerTextPrimary
                )
                TextButton(onClick = { onNavigateTab(2) }) {
                    Text("View All", color = WholesalerNavyPrimary, fontWeight = FontWeight.Bold)
                }
            }
        }

        if (state.orders.isEmpty()) {
            item {
                EmptyState(
                    title = "No Orders Yet",
                    message = "When retail merchants place wholesale orders, they will appear here.",
                    icon = Icons.Outlined.ReceiptLong
                )
            }
        } else {
            items(state.orders.take(4)) { order ->
                RecentOrderCard(
                    order = order,
                    onClick = { onNavigateTab(2) }
                )
            }
        }
    }
}

@Composable
fun ActionCard(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    color: Color,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .width(130.dp)
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        color = Color.White,
        border = BorderStroke(1.dp, WholesalerBorderLight),
        shadowElevation = 1.dp
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.Start
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(color.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center
            ) {
                Icon(imageVector = icon, contentDescription = null, tint = color, modifier = Modifier.size(20.dp))
            }
            Spacer(Modifier.height(10.dp))
            Text(
                text = label,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Bold,
                color = WholesalerTextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}

@Composable
fun RecentOrderCard(
    order: WholesaleOrderDto,
    onClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, WholesalerBorderLight),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = order.orderNumber,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                    Text(
                        text = order.buyer?.name ?: "Verified Merchant Buyer",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextSecondary
                    )
                }
                StatusChip(status = order.status)
            }

            Spacer(Modifier.height(8.dp))

            Divider(color = WholesalerBorderLight, thickness = 0.8.dp)

            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = "Fulfillment: ${order.fulfillmentMethod.replace("_", " ")}",
                        style = MaterialTheme.typography.labelSmall,
                        color = WholesalerTextSecondary
                    )
                    Text(
                        text = if (order.items.isNotEmpty()) "${order.items.size} Product item(s)" else "Consignment Lot",
                        style = MaterialTheme.typography.labelSmall,
                        color = WholesalerTextMuted
                    )
                }

                Text(
                    text = formatInr(order.totalPaise),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerTextPrimary
                )
            }
        }
    }
}

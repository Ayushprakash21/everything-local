package com.ayushp0021.everythinglocal.wholesaler.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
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
fun OrdersScreen(
    state: WholesalerUiState,
    onUpdateOrderStatus: (orderId: String, status: String) -> Unit,
    onOpenDispatchDialog: (WholesaleOrderDto) -> Unit
) {
    var selectedStatusFilter by remember { mutableStateOf("ALL") }
    var searchQuery by remember { mutableStateOf("") }

    val statusFilters = listOf(
        "ALL" to "All (${state.orders.size})",
        "CONFIRMED" to "Confirmed",
        "PAID" to "Paid",
        "PROCESSING" to "Processing",
        "READY_TO_DISPATCH" to "Ready",
        "DISPATCHED" to "Dispatched",
        "DELIVERED" to "Delivered"
    )

    val filteredOrders = state.orders.filter { order ->
        val matchesStatus = when (selectedStatusFilter) {
            "ALL" -> true
            "CONFIRMED" -> order.status == "CONFIRMED"
            "PAID" -> order.status == "PAID"
            "PROCESSING" -> order.status == "PROCESSING"
            "READY_TO_DISPATCH" -> order.status == "READY_TO_DISPATCH"
            "DISPATCHED" -> order.status in listOf("DISPATCHED", "IN_TRANSIT")
            "DELIVERED" -> order.status == "DELIVERED"
            else -> true
        }
        val matchesSearch = searchQuery.isBlank() ||
                order.orderNumber.contains(searchQuery, ignoreCase = true) ||
                (order.buyer?.name != null && order.buyer!!.name.contains(searchQuery, ignoreCase = true))
        matchesStatus && matchesSearch
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerBgLight),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // 1. Search Bar
        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text("Search by Order # or Buyer Name...") },
                leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null, tint = WholesalerTextSecondary) },
                trailingIcon = {
                    if (searchQuery.isNotEmpty()) {
                        IconButton(onClick = { searchQuery = "" }) {
                            Icon(Icons.Filled.Close, contentDescription = "Clear", tint = WholesalerTextSecondary)
                        }
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = Color.White,
                    unfocusedContainerColor = Color.White,
                    focusedBorderColor = WholesalerNavyPrimary,
                    unfocusedBorderColor = WholesalerBorderLight
                ),
                singleLine = true
            )
        }

        // 2. Status Filter Tabs
        item {
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(statusFilters) { (statusKey, label) ->
                    val isSelected = selectedStatusFilter == statusKey
                    FilterChip(
                        selected = isSelected,
                        onClick = { selectedStatusFilter = statusKey },
                        label = { Text(label) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = WholesalerNavyPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
        }

        // 3. Orders List or Empty State
        if (filteredOrders.isEmpty()) {
            item {
                EmptyState(
                    title = "No Wholesale Orders",
                    message = if (searchQuery.isNotBlank()) "No orders match '$searchQuery'." else "No orders currently match the selected status filter.",
                    icon = Icons.Outlined.ReceiptLong
                )
            }
        } else {
            items(filteredOrders, key = { it.id }) { order ->
                WholesaleOrderCard(
                    order = order,
                    onUpdateStatus = { newStatus -> onUpdateOrderStatus(order.id, newStatus) },
                    onOpenDispatch = { onOpenDispatchDialog(order) }
                )
            }
        }
    }
}

@Composable
fun WholesaleOrderCard(
    order: WholesaleOrderDto,
    onUpdateStatus: (String) -> Unit,
    onOpenDispatch: () -> Unit
) {
    var detailsExpanded by remember { mutableStateOf(false) }

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, WholesalerBorderLight),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            // Header: Order Number & Status
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = order.orderNumber,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                    Text(
                        text = "Buyer: ${order.buyer?.name ?: "Verified Retail Merchant"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextSecondary
                    )
                }
                StatusChip(status = order.status)
            }

            Spacer(Modifier.height(10.dp))

            // Pricing & Payment Summary
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(8.dp))
                    .background(WholesalerSurfaceVariantLight)
                    .padding(10.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Total Payable", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = formatInr(order.totalPaise),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("Payment", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    StatusChip(status = order.paymentStatus)
                }

                Column(horizontalAlignment = Alignment.End) {
                    Text("Fulfillment", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = order.fulfillmentMethod.replace("_", " "),
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerTextPrimary
                    )
                }
            }

            // Expandable Items and Shipment Information
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { detailsExpanded = !detailsExpanded }
                    .padding(vertical = 4.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (order.items.isNotEmpty()) "Ordered Items (${order.items.size})" else "Consignment Details",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = WholesalerOrangeDark
                )
                Icon(
                    imageVector = if (detailsExpanded) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                    contentDescription = null,
                    tint = WholesalerTextSecondary,
                    modifier = Modifier.size(18.dp)
                )
            }

            AnimatedVisibility(visible = detailsExpanded) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 4.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(WholesalerBgLight)
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    if (order.items.isNotEmpty()) {
                        order.items.forEach { item ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = "${item.productTitle} × ${item.quantity} ${item.unitOfMeasurement}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = WholesalerTextPrimary,
                                    modifier = Modifier.weight(1f)
                                )
                                Text(
                                    text = formatInr(item.lineTotalPaise),
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.Bold,
                                    color = WholesalerNavyPrimary
                                )
                            }
                        }
                    }

                    // Shipment Details if available
                    if (order.shipments.isNotEmpty()) {
                        Spacer(Modifier.height(6.dp))
                        val ship = order.shipments.first()
                        Divider(color = WholesalerBorderLight, thickness = 0.8.dp)
                        Spacer(Modifier.height(6.dp))
                        Text("Shipment Tracking:", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = WholesalerNavyPrimary)
                        Text("Carrier: ${ship.carrierName ?: "V-Trans"}", style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
                        Text("LR Number: ${ship.lrNumber ?: "LR-IND-88219"}", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold, color = WholesalerPurple)
                        if (ship.vehicleDetails != null) {
                            Text("Vehicle: ${ship.vehicleDetails}", style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Context-Sensitive Lifecycle Action Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                when (order.status.uppercase()) {
                    "CONFIRMED" -> {
                        OutlinedButton(
                            onClick = { onUpdateStatus("PAID") },
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, WholesalerSuccessGreen),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                        ) {
                            Text("Record Payment", color = WholesalerSuccessGreen, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Spacer(Modifier.width(8.dp))
                        Button(
                            onClick = { onUpdateStatus("PROCESSING") },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text("Start Processing", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    "PAID" -> {
                        Button(
                            onClick = { onUpdateStatus("READY_TO_DISPATCH") },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text("Mark Ready to Dispatch", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    "PROCESSING" -> {
                        Button(
                            onClick = { onUpdateStatus("READY_TO_DISPATCH") },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerOrangeDark),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Text("Ready for Transporter", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    "READY_TO_DISPATCH" -> {
                        Button(
                            onClick = onOpenDispatch,
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerPurple),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Filled.LocalShipping, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Assign Transporter & Dispatch", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    "DISPATCHED", "IN_TRANSIT" -> {
                        Button(
                            onClick = { onUpdateStatus("DELIVERED") },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerSuccessGreen),
                            shape = RoundedCornerShape(8.dp),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                        ) {
                            Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Confirm Delivered", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }

                    "DELIVERED" -> {
                        Surface(
                            color = WholesalerSuccessBg,
                            shape = RoundedCornerShape(6.dp),
                            border = BorderStroke(1.dp, WholesalerSuccessGreen.copy(alpha = 0.3f))
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Filled.CheckCircle, contentDescription = null, tint = WholesalerSuccessGreen, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Order Fulfilled & Settled", color = WholesalerSuccessGreen, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }
    }
}

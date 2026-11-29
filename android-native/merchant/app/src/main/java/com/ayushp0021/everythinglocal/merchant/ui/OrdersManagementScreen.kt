package com.ayushp0021.everythinglocal.merchant.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.Order

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersManagementScreen(
    viewModel: MerchantViewModel,
    initialTab: Int = 0
) {
    val state by viewModel.uiState.collectAsState()
    var selectedTab by remember { mutableIntStateOf(initialTab) }
    var selectedOrderForDetail by remember { mutableStateOf<Order?>(null) }
    var orderToReject by remember { mutableStateOf<Order?>(null) }
    var rejectionReason by remember { mutableStateOf("") }

    val tabs = listOf(
        "New",
        "Accepted",
        "Preparing",
        "Ready",
        "Completed",
        "Cancelled"
    )

    val filteredOrders = remember(state.orders, selectedTab) {
        when (selectedTab) {
            0 -> state.orders.filter { it.status == "PLACED" }
            1 -> state.orders.filter { it.status == "ACCEPTED" }
            2 -> state.orders.filter { it.status == "PREPARING" }
            3 -> state.orders.filter { it.status == "READY_FOR_PICKUP" }
            4 -> state.orders.filter { it.status == "DELIVERED" || it.status == "COLLECTED" }
            5 -> state.orders.filter { it.status == "CANCELLED" || it.status == "REJECTED" }
            else -> state.orders
        }
    }

    if (selectedOrderForDetail != null) {
        OrderDetailDialog(
            order = selectedOrderForDetail!!,
            onDismiss = { selectedOrderForDetail = null },
            onUpdateStatus = { newStatus ->
                viewModel.updateOrderStatus(selectedOrderForDetail!!.id, newStatus)
                selectedOrderForDetail = null
            }
        )
    }

    if (orderToReject != null) {
        AlertDialog(
            onDismissRequest = { orderToReject = null },
            title = { Text("Reject Order", fontWeight = FontWeight.Bold, color = Color(0xFFDC2626)) },
            text = {
                Column {
                    Text("Please select or enter the statutory operational reason for rejecting order ${orderToReject!!.orderNumber}:", fontSize = 13.sp, color = TextDark)
                    Spacer(modifier = Modifier.height(10.dp))
                    listOf(
                        "Items currently out of stock",
                        "Store temporarily closed / kitchen busy",
                        "Delivery address outside serviceable radius",
                        "Customer requested cancellation"
                    ).forEach { reason ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { rejectionReason = reason }
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = rejectionReason == reason,
                                onClick = { rejectionReason = reason },
                                colors = RadioButtonDefaults.colors(selectedColor = ForestGreen)
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(reason, fontSize = 12.sp)
                        }
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = rejectionReason,
                        onValueChange = { rejectionReason = it },
                        placeholder = { Text("Custom reason...") },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (rejectionReason.isNotBlank()) {
                            viewModel.updateOrderStatus(orderToReject!!.id, "REJECTED")
                            orderToReject = null
                            rejectionReason = ""
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFDC2626))
                ) {
                    Text("Confirm Rejection")
                }
            },
            dismissButton = {
                TextButton(onClick = { orderToReject = null }) { Text("Back") }
            }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Live Order Dispatch", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text(
                            "${state.store?.name ?: "Merchant Console"} • Real-Time Fulfilment",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { viewModel.loadDashboard() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ForestGreen)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
        ) {
            // Scrollable Category / State Tabs
            ScrollableTabRow(
                selectedTabIndex = selectedTab,
                containerColor = Color.White,
                contentColor = ForestGreen,
                edgePadding = 12.dp
            ) {
                tabs.forEachIndexed { index, title ->
                    val count = when (index) {
                        0 -> state.orders.count { it.status == "PLACED" }
                        1 -> state.orders.count { it.status == "ACCEPTED" }
                        2 -> state.orders.count { it.status == "PREPARING" }
                        3 -> state.orders.count { it.status == "READY_FOR_PICKUP" }
                        4 -> state.orders.count { it.status == "DELIVERED" || it.status == "COLLECTED" }
                        5 -> state.orders.count { it.status == "CANCELLED" || it.status == "REJECTED" }
                        else -> 0
                    }
                    Tab(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        text = {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    title,
                                    fontWeight = if (selectedTab == index) FontWeight.Bold else FontWeight.Medium,
                                    fontSize = 13.sp
                                )
                                if (count > 0) {
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Surface(
                                        color = if (selectedTab == index) ForestGreen else Color(0xFFE2E8F0),
                                        shape = RoundedCornerShape(10.dp)
                                    ) {
                                        Text(
                                            "$count",
                                            color = if (selectedTab == index) Color.White else TextDark,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                        }
                    )
                }
            }

            if (filteredOrders.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(
                            Icons.Default.ReceiptLong,
                            contentDescription = null,
                            tint = Color(0xFFCBD5E1),
                            modifier = Modifier.size(56.dp)
                        )
                        Spacer(modifier = Modifier.height(12.dp))
                        Text(
                            "No orders in ${tabs[selectedTab]}",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = TextDark
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            "New customer orders matching this state will appear here in real-time.",
                            fontSize = 12.sp,
                            color = TextMuted,
                            modifier = Modifier.padding(horizontal = 24.dp)
                        )
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(filteredOrders, key = { it.id }) { order ->
                        ComprehensiveOrderCard(
                            order = order,
                            onViewDetail = { selectedOrderForDetail = order },
                            onAccept = { viewModel.updateOrderStatus(order.id, "ACCEPTED") },
                            onReject = { orderToReject = order },
                            onStartPreparing = { viewModel.updateOrderStatus(order.id, "PREPARING") },
                            onMarkReady = { viewModel.updateOrderStatus(order.id, "READY_FOR_PICKUP") }
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ComprehensiveOrderCard(
    order: Order,
    onViewDetail: () -> Unit,
    onAccept: () -> Unit,
    onReject: () -> Unit,
    onStartPreparing: () -> Unit,
    onMarkReady: () -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onViewDetail() }
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            // Header Row: Order ID, Fulfilment Tag, Status Badge
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        order.orderNumber.ifBlank { "Order #${order.id.takeLast(6).uppercase()}" },
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                        color = Color(0xFF0B1F3B)
                    )
                    Text(
                        order.createdAt.take(16).replace("T", " "),
                        fontSize = 11.sp,
                        color = TextMuted
                    )
                }

                Surface(
                    color = when (order.status) {
                        "PLACED" -> AmberLight
                        "ACCEPTED" -> Color(0xFFDBEAFE)
                        "PREPARING" -> Color(0xFFFEF3C7)
                        "READY_FOR_PICKUP" -> ForestGreenLight
                        "DELIVERED", "COLLECTED" -> Color(0xFFDCFCE7)
                        else -> Color(0xFFF1F5F9)
                    },
                    shape = RoundedCornerShape(6.dp)
                ) {
                    Text(
                        order.status.replace("_", " "),
                        fontWeight = FontWeight.Bold,
                        fontSize = 11.sp,
                        color = when (order.status) {
                            "PLACED" -> AmberDark
                            "ACCEPTED" -> Color(0xFF1D4ED8)
                            "PREPARING" -> Color(0xFFB45309)
                            "READY_FOR_PICKUP", "DELIVERED", "COLLECTED" -> ForestGreen
                            else -> TextDark
                        },
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))
            HorizontalDivider(color = Color(0xFFF1F5F9))
            Spacer(modifier = Modifier.height(10.dp))

            // Items Summary
            if (order.items.isNotEmpty()) {
                order.items.forEach { item ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "${item.quantity}x ${item.product?.name ?: "Catalogue Item"}",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                            color = TextDark,
                            modifier = Modifier.weight(1f)
                        )
                        Text(
                            Formatters.formatPaise(item.unitPricePaise * item.quantity),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = TextDark
                        )
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                }
            } else {
                Text("Standard Retail Pack", fontSize = 12.sp, color = TextMuted)
            }

            Spacer(modifier = Modifier.height(10.dp))

            // Footer: Mode, Payment status, Total
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        if (order.fulfillmentMode == "PICKUP") Icons.Default.Storefront else Icons.Default.DirectionsBike,
                        contentDescription = null,
                        tint = ForestGreen,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        if (order.fulfillmentMode == "PICKUP") "Store Pickup" else "15-20 Min Delivery",
                        fontSize = 12.sp,
                        color = ForestGreen,
                        fontWeight = FontWeight.SemiBold
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Total: ", fontSize = 12.sp, color = TextMuted)
                    Text(
                        Formatters.formatPaise(order.totalAmountPaise),
                        fontWeight = FontWeight.Black,
                        fontSize = 15.sp,
                        color = Color(0xFF0B1F3B)
                    )
                }
            }

            // Action Buttons based on order state
            when (order.status) {
                "PLACED" -> {
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedButton(
                            onClick = onReject,
                            colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFDC2626)),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Reject", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = onAccept,
                            colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.weight(1.5f)
                        ) {
                            Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Accept Order", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
                "ACCEPTED" -> {
                    Spacer(modifier = Modifier.height(12.dp))
                    Button(
                        onClick = onStartPreparing,
                        colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.HourglassTop, contentDescription = null, tint = TextDark, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Start Packing & Preparation", color = TextDark, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
                "PREPARING" -> {
                    Spacer(modifier = Modifier.height(12.dp))
                    Button(
                        onClick = onMarkReady,
                        colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Ready for Pickup / Rider Handover", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
                "READY_FOR_PICKUP" -> {
                    Spacer(modifier = Modifier.height(8.dp))
                    Surface(
                        color = Color(0xFFF1F5F9),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Info, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                "Awaiting customer collection or EveryBazaar delivery partner pickup.",
                                fontSize = 11.sp,
                                color = TextDark
                            )
                        }
                    }
                }
            }
        }
    }
}

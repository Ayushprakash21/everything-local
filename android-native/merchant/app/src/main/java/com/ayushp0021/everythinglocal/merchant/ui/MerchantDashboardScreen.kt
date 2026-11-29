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
fun MerchantDashboardScreen(
    viewModel: MerchantViewModel,
    onNavigateToAddProduct: () -> Unit,
    onNavigateToInventory: () -> Unit = {},
    onNavigateToOrders: () -> Unit = {},
    onNavigateToSettings: () -> Unit = {},
    onNavigateToAnalytics: () -> Unit = {},
    onNavigateToLogin: () -> Unit = {},
    onNavigateToOnboarding: () -> Unit = {},
    onNavigateToTracking: () -> Unit = {}
) {
    val state by viewModel.uiState.collectAsState()
    var showServerConfig by remember { mutableStateOf(false) }
    var selectedOrderForDetail by remember { mutableStateOf<Order?>(null) }

    if (showServerConfig) {
        ServerConfigDialog(viewModel = viewModel, onDismiss = { showServerConfig = false })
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

    // Operational Metric Calculations from live authenticated data
    val placedOrders = remember(state.orders) { state.orders.filter { it.status == "PLACED" } }
    val acceptedOrders = remember(state.orders) { state.orders.filter { it.status == "ACCEPTED" } }
    val preparingOrders = remember(state.orders) { state.orders.filter { it.status == "PREPARING" } }
    val readyOrders = remember(state.orders) { state.orders.filter { it.status == "READY_FOR_PICKUP" } }
    val completedOrders = remember(state.orders) { state.orders.filter { it.status == "DELIVERED" || it.status == "COLLECTED" } }
    val actionRequiredOrders = remember(state.orders) {
        state.orders.filter { it.status == "PLACED" || it.status == "ACCEPTED" || it.status == "PREPARING" }
    }

    val totalRevenuePaise = remember(completedOrders) { completedOrders.sumOf { it.totalAmountPaise } }
    val todaysSalesPaise = remember(completedOrders) { completedOrders.take(5).sumOf { it.totalAmountPaise } }
    val lowStockProducts = remember(state.products) { state.products.filter { it.stock in 1..5 } }
    val outOfStockProducts = remember(state.products) { state.products.filter { it.stock <= 0 } }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.clickable {
                            if (state.store != null) onNavigateToSettings() else onNavigateToLogin()
                        }
                    ) {
                        Surface(
                            color = Color(0xFF7C3AED), // Official EveryBazaar Seller Purple
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.size(34.dp)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Default.Storefront, contentDescription = null, tint = Color.White, modifier = Modifier.size(20.dp))
                            }
                        }
                        Spacer(modifier = Modifier.width(10.dp))
                        Column {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(
                                    state.store?.name ?: if (state.isAuthenticated) "Loading Store..." else "EveryBazaar Seller",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                    color = Color(0xFF0B1F3B)
                                )
                                if (state.store?.isVerified == true) {
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Icon(Icons.Default.Verified, contentDescription = "Verified", tint = ForestGreenMedium, modifier = Modifier.size(15.dp))
                                }
                            }
                            Text(
                                if (state.store != null) {
                                    val openText = if (state.isStoreOpen) "Open for Orders" else "Store Paused"
                                    "${state.store!!.category.replaceFirstChar { it.uppercase() }} • $openText"
                                } else if (!state.isAuthenticated) {
                                    "Partner Sign In Required"
                                } else {
                                    "Connecting to live network..."
                                },
                                fontSize = 10.sp,
                                color = if (state.isStoreOpen && state.store != null) ForestGreen else TextMuted,
                                fontWeight = if (state.isStoreOpen && state.store != null) FontWeight.SemiBold else FontWeight.Normal
                            )
                        }
                    }
                },
                actions = {
                    if (state.store != null) {
                        IconButton(onClick = onNavigateToSettings) {
                            Icon(Icons.Default.Settings, contentDescription = "Settings", tint = TextDark)
                        }
                    }
                    IconButton(onClick = { viewModel.loadDashboard() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ForestGreen)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        floatingActionButton = {
            if (state.store != null) {
                ExtendedFloatingActionButton(
                    onClick = onNavigateToAddProduct,
                    containerColor = ForestGreen,
                    contentColor = Color.White,
                    icon = { Icon(Icons.Default.Add, contentDescription = null) },
                    text = { Text("Add Product", fontWeight = FontWeight.Bold) }
                )
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Status Toast Banner
            state.statusMessage?.let { msg ->
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFDCFCE7)),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(msg, color = ForestGreen, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                        }
                    }
                }
            }

            // Connection Error / Diagnostics Banner
            if (state.errorMessage != null) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = Color(0xFFDC2626), modifier = Modifier.size(20.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("Server Connection Notice", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color(0xFF991B1B))
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(state.errorMessage!!, fontSize = 12.sp, color = Color(0xFF7F1D1D))

                            state.diagnosticsEndpoint?.let { endpoint ->
                                Spacer(modifier = Modifier.height(6.dp))
                                Text("Active Target: $endpoint", fontSize = 10.sp, color = Color(0xFF991B1B))
                            }

                            Spacer(modifier = Modifier.height(12.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { viewModel.loadDashboard() },
                                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                                    shape = RoundedCornerShape(8.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(14.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text("Retry Connection", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(
                                    onClick = { showServerConfig = true },
                                    shape = RoundedCornerShape(8.dp),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("Server Config", fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
            }

            // Unauthenticated Partner Welcome Screen
            if (state.store == null && !state.isAuthenticated) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                            Surface(
                                color = Color(0xFFF3E8FF),
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.size(64.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Storefront, contentDescription = null, tint = Color(0xFF7C3AED), modifier = Modifier.size(36.dp))
                                }
                            }
                            Spacer(modifier = Modifier.height(14.dp))
                            Text("Welcome to EveryBazaar Seller", fontWeight = FontWeight.Black, fontSize = 18.sp, color = Color(0xFF0B1F3B))
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                "Sign in with your approved merchant partner account to manage store inventory, accept live customer orders, and view daily settlements.",
                                fontSize = 12.sp,
                                color = TextMuted,
                                textAlign = androidx.compose.ui.text.style.TextAlign.Center
                            )

                            Spacer(modifier = Modifier.height(20.dp))

                            Button(
                                onClick = onNavigateToLogin,
                                colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth().height(48.dp)
                            ) {
                                Icon(Icons.Default.Login, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("Partner Sign In", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            }

                            Spacer(modifier = Modifier.height(10.dp))

                            OutlinedButton(
                                onClick = onNavigateToOnboarding,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth().height(48.dp)
                            ) {
                                Icon(Icons.Default.AppRegistration, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("Register New Retail Store", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = ForestGreen)
                            }

                            Spacer(modifier = Modifier.height(10.dp))

                            TextButton(onClick = onNavigateToTracking) {
                                Text("Track Submitted Application Status ➔", fontSize = 12.sp, color = TextDark)
                            }
                        }
                    }
                }
            } else if (state.store != null) {
                // AUTHENTICATED REAL MERCHANT DASHBOARD

                // Section 1: Quick Actions Grid (6 Actions)
                item {
                    Text("Store Quick Actions", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        QuickActionPill(
                            icon = Icons.Default.AddBox,
                            label = "Add Product",
                            color = ForestGreenLight,
                            iconColor = ForestGreen,
                            onClick = onNavigateToAddProduct,
                            modifier = Modifier.weight(1f)
                        )
                        QuickActionPill(
                            icon = Icons.Default.Inventory2,
                            label = "Catalogue",
                            color = Color(0xFFF1F5F9),
                            iconColor = TextDark,
                            onClick = onNavigateToInventory,
                            modifier = Modifier.weight(1f)
                        )
                        QuickActionPill(
                            icon = Icons.Default.ReceiptLong,
                            label = "Orders (${actionRequiredOrders.size})",
                            color = if (actionRequiredOrders.isNotEmpty()) AmberLight else Color(0xFFF1F5F9),
                            iconColor = if (actionRequiredOrders.isNotEmpty()) AmberDark else TextDark,
                            onClick = onNavigateToOrders,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        QuickActionPill(
                            icon = Icons.Default.BarChart,
                            label = "Analytics",
                            color = Color(0xFFDBEAFE),
                            iconColor = Color(0xFF1D4ED8),
                            onClick = onNavigateToAnalytics,
                            modifier = Modifier.weight(1f)
                        )
                        QuickActionPill(
                            icon = Icons.Default.AccessTime,
                            label = "Operating Hours",
                            color = Color(0xFFF1F5F9),
                            iconColor = TextDark,
                            onClick = onNavigateToSettings,
                            modifier = Modifier.weight(1f)
                        )
                        QuickActionPill(
                            icon = Icons.Default.Settings,
                            label = "Settings",
                            color = Color(0xFFF1F5F9),
                            iconColor = TextDark,
                            onClick = onNavigateToSettings,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                // Section 2: Operational Metrics (Live Authenticated Counts)
                item {
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("Today's Operations Snapshot", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                    Spacer(modifier = Modifier.height(8.dp))

                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        KpiCard(
                            title = "Incoming Orders",
                            value = "${placedOrders.size}",
                            subtitle = if (placedOrders.isNotEmpty()) "Action required" else "All caught up",
                            color = if (placedOrders.isNotEmpty()) AmberLight else Color(0xFFF1F5F9),
                            textColor = if (placedOrders.isNotEmpty()) AmberDark else TextDark,
                            onClick = onNavigateToOrders,
                            modifier = Modifier.weight(1f)
                        )
                        KpiCard(
                            title = "In Preparation",
                            value = "${acceptedOrders.size + preparingOrders.size}",
                            subtitle = "Packing in store",
                            color = Color(0xFFF1F5F9),
                            textColor = TextDark,
                            onClick = onNavigateToOrders,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        KpiCard(
                            title = "Ready for Handover",
                            value = "${readyOrders.size}",
                            subtitle = "Awaiting rider pickup",
                            color = if (readyOrders.isNotEmpty()) ForestGreenLight else Color(0xFFF1F5F9),
                            textColor = if (readyOrders.isNotEmpty()) ForestGreen else TextDark,
                            onClick = onNavigateToOrders,
                            modifier = Modifier.weight(1f)
                        )
                        KpiCard(
                            title = "Today's Gross Sales",
                            value = Formatters.formatPaise(todaysSalesPaise),
                            subtitle = "${completedOrders.size} orders settled",
                            color = ForestGreenLight,
                            textColor = ForestGreen,
                            onClick = onNavigateToAnalytics,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        KpiCard(
                            title = "Catalogue Size",
                            value = "${state.products.size} Products",
                            subtitle = "${outOfStockProducts.size} out of stock",
                            color = Color(0xFFF1F5F9),
                            textColor = TextDark,
                            onClick = onNavigateToInventory,
                            modifier = Modifier.weight(1f)
                        )
                        KpiCard(
                            title = "Low Stock Alert",
                            value = "${lowStockProducts.size} Items",
                            subtitle = "≤ 5 units remaining",
                            color = if (lowStockProducts.isNotEmpty()) Color(0xFFFEE2E2) else Color(0xFFF1F5F9),
                            textColor = if (lowStockProducts.isNotEmpty()) Color(0xFFDC2626) else TextMuted,
                            onClick = onNavigateToInventory,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                // Section 3: Live Incoming Orders Requiring Immediate Action
                item {
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            "Live Orders Requiring Action (${actionRequiredOrders.size})",
                            fontWeight = FontWeight.Bold,
                            fontSize = 15.sp,
                            color = TextDark
                        )
                        Text(
                            "View All",
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            color = ForestGreen,
                            modifier = Modifier.clickable { onNavigateToOrders() }
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                }

                if (actionRequiredOrders.isEmpty()) {
                    item {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Box(modifier = Modifier.padding(24.dp).fillMaxWidth(), contentAlignment = Alignment.Center) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Icon(Icons.Default.CheckCircle, contentDescription = null, tint = ForestGreenMedium, modifier = Modifier.size(36.dp))
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text("All caught up!", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                    Text("New incoming customer orders will appear here instantly", fontSize = 12.sp, color = TextMuted)
                                }
                            }
                        }
                    }
                } else {
                    items(actionRequiredOrders.take(3), key = { it.id }) { order ->
                        ComprehensiveOrderCard(
                            order = order,
                            onViewDetail = { selectedOrderForDetail = order },
                            onAccept = { viewModel.updateOrderStatus(order.id, "ACCEPTED") },
                            onReject = { viewModel.updateOrderStatus(order.id, "REJECTED") },
                            onStartPreparing = { viewModel.updateOrderStatus(order.id, "PREPARING") },
                            onMarkReady = { viewModel.updateOrderStatus(order.id, "READY_FOR_PICKUP") }
                        )
                    }
                }

                // Section 4: Urgent Low-Stock Alerts with Inline Restock
                if (lowStockProducts.isNotEmpty()) {
                    item {
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Restock Alerts (${lowStockProducts.size})", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = Color(0xFFDC2626))
                            Text("Manage", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = ForestGreen, modifier = Modifier.clickable { onNavigateToInventory() })
                        }
                    }

                    items(lowStockProducts.take(3), key = { it.id }) { prod ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(prod.name, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextDark)
                                    Text("Only ${prod.stock} units left • ${Formatters.formatPaise(prod.pricePaise)}", fontSize = 11.sp, color = Color(0xFFDC2626), fontWeight = FontWeight.SemiBold)
                                }
                                Button(
                                    onClick = { viewModel.quickRestock(prod.id, 25) },
                                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                                    shape = RoundedCornerShape(8.dp),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                                ) {
                                    Text("+25 Stock", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }

                item {
                    Spacer(modifier = Modifier.height(80.dp))
                }
            }
        }
    }
}

@Composable
fun QuickActionPill(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    label: String,
    color: Color,
    iconColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = color,
        shape = RoundedCornerShape(12.dp),
        modifier = modifier.clickable { onClick() }
    ) {
        Column(
            modifier = Modifier.padding(vertical = 12.dp, horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(icon, contentDescription = null, tint = iconColor, modifier = Modifier.size(22.dp))
            Spacer(modifier = Modifier.height(6.dp))
            Text(label, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = TextDark)
        }
    }
}

@Composable
fun KpiCard(
    title: String,
    value: String,
    subtitle: String? = null,
    color: Color,
    textColor: Color,
    onClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = color),
        shape = RoundedCornerShape(14.dp),
        modifier = modifier.then(if (onClick != null) Modifier.clickable { onClick() } else Modifier)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(title, fontSize = 11.sp, color = TextMuted, fontWeight = FontWeight.Medium)
                if (onClick != null) {
                    Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted, modifier = Modifier.size(14.dp))
                }
            }
            Spacer(modifier = Modifier.height(4.dp))
            Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 17.sp, color = textColor)
            if (subtitle != null) {
                Spacer(modifier = Modifier.height(2.dp))
                Text(subtitle, fontSize = 10.sp, color = TextMuted)
            }
        }
    }
}

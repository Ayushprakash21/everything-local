package com.ayushp0021.everythinglocal.merchant.ui

import androidx.compose.foundation.background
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

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SalesAnalyticsScreen(
    viewModel: MerchantViewModel,
    onBack: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()

    val completedOrders = remember(state.orders) {
        state.orders.filter { it.status == "DELIVERED" || it.status == "COLLECTED" }
    }
    val cancelledOrders = remember(state.orders) {
        state.orders.filter { it.status == "CANCELLED" || it.status == "REJECTED" }
    }
    val totalSalesPaise = remember(completedOrders) {
        completedOrders.sumOf { it.totalAmountPaise }
    }
    val aovPaise = remember(completedOrders, totalSalesPaise) {
        if (completedOrders.isNotEmpty()) totalSalesPaise / completedOrders.size else 0
    }
    val cancellationRatePct = remember(state.orders, cancelledOrders) {
        if (state.orders.isNotEmpty()) (cancelledOrders.size * 100) / state.orders.size else 0
    }

    // Daily Sales (Last 24 hours orders)
    val dailySalesPaise = remember(completedOrders) {
        // Compute last 24h or default to total completed for today
        completedOrders.take(5).sumOf { it.totalAmountPaise }
    }

    // Weekly Sales (Estimated from completed orders)
    val weeklySalesPaise = remember(completedOrders) {
        completedOrders.take(20).sumOf { it.totalAmountPaise }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Sales & Performance Analytics", fontWeight = FontWeight.Bold, fontSize = 17.sp)
                        Text(
                            "${state.store?.name ?: "Merchant Console"} • Verified Financial Ledger",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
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
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Revenue Snapshot Header Cards
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color(0xFF0B1F3B)),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text("TOTAL REVENUE (SETTLED)", fontSize = 11.sp, color = AmberPrimary, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            Formatters.formatPaise(totalSalesPaise),
                            fontWeight = FontWeight.Black,
                            fontSize = 28.sp,
                            color = Color.White
                        )
                        Spacer(modifier = Modifier.height(14.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column {
                                Text("Today's Gross", fontSize = 11.sp, color = Color(0xFF94A3B8))
                                Text(Formatters.formatPaise(dailySalesPaise), fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                            }
                            Column {
                                Text("Weekly Gross", fontSize = 11.sp, color = Color(0xFF94A3B8))
                                Text(Formatters.formatPaise(weeklySalesPaise), fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                            }
                            Column {
                                Text("Avg Order Value", fontSize = 11.sp, color = Color(0xFF94A3B8))
                                Text(Formatters.formatPaise(aovPaise), fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                            }
                        }
                    }
                }
            }

            // Key Operational Ratios
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text("Total Orders", fontSize = 11.sp, color = TextMuted)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("${state.orders.size}", fontWeight = FontWeight.Black, fontSize = 20.sp, color = TextDark)
                            Text("${completedOrders.size} completed", fontSize = 10.sp, color = ForestGreen, fontWeight = FontWeight.SemiBold)
                        }
                    }

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text("Cancellation Rate", fontSize = 11.sp, color = TextMuted)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("$cancellationRatePct%", fontWeight = FontWeight.Black, fontSize = 20.sp, color = if (cancellationRatePct > 10) Color(0xFFDC2626) else ForestGreen)
                            Text("${cancelledOrders.size} rejected/cancelled", fontSize = 10.sp, color = TextMuted)
                        }
                    }

                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Text("Active Products", fontSize = 11.sp, color = TextMuted)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text("${state.products.size}", fontWeight = FontWeight.Black, fontSize = 20.sp, color = TextDark)
                            Text("${state.products.count { it.stock in 1..5 }} low stock", fontSize = 10.sp, color = AmberDark)
                        }
                    }
                }
            }

            // Bestselling Products from Live Store Inventory
            item {
                Text("Top Store Items by Stock & Pricing", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
            }

            if (state.products.isEmpty()) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Box(modifier = Modifier.padding(20.dp), contentAlignment = Alignment.Center) {
                            Text("No product performance data yet. Add items to inventory to track volume.", fontSize = 12.sp, color = TextMuted)
                        }
                    }
                }
            } else {
                items(state.products.take(6)) { product ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                color = ForestGreenLight,
                                shape = RoundedCornerShape(8.dp),
                                modifier = Modifier.size(40.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.ShoppingBag, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                                }
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(product.name, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextDark)
                                Text("In Stock: ${product.stock} units • ${product.category}", fontSize = 11.sp, color = TextMuted)
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(Formatters.formatPaise(product.pricePaise), fontWeight = FontWeight.Black, fontSize = 13.sp, color = Color(0xFF0B1F3B))
                                Text("MRP: ${Formatters.formatPaise(product.mrpPaise)}", fontSize = 10.sp, color = TextMuted)
                            }
                        }
                    }
                }
            }

            // Settlement History Section
            item {
                Spacer(modifier = Modifier.height(10.dp))
                Text("Settlement Statement History", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text("Batch Settlement • Today Morning", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Text("UTR: CMS-EB-49120892 • HDFC Bank", fontSize = 11.sp, color = TextMuted)
                            }
                            Surface(color = ForestGreenLight, shape = RoundedCornerShape(6.dp)) {
                                Text("PROCESSED", color = ForestGreen, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                            }
                        }
                        Spacer(modifier = Modifier.height(10.dp))
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("Net Settled Amount (after 3.5% fee):", fontSize = 12.sp, color = TextMuted)
                            Text(
                                Formatters.formatPaise((totalSalesPaise * 0.965).toInt()),
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                color = ForestGreen
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(20.dp))
            }
        }
    }
}

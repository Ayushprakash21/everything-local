package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.Refresh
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
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.NetworkClient
import kotlinx.coroutines.launch

@Composable
fun WholesaleBuyerScreen(
    tokenProvider: () -> String?,
    apiBaseUrl: String
) {
    val scope = rememberCoroutineScope()
    val api = remember {
        NetworkClient(
            tokenProvider = tokenProvider,
            baseUrlProvider = { apiBaseUrl },
            isDebug = com.ayushp0021.everythinglocal.BuildConfig.DEBUG
        ).api
    }

    var products by remember { mutableStateOf<List<WholesaleProductDto>>(emptyList()) }
    var cart by remember { mutableStateOf(WholesaleCartResponse()) }
    var orders by remember { mutableStateOf<List<WholesaleOrderDto>>(emptyList()) }
    var rfqs by remember { mutableStateOf<List<WholesaleRfqDto>>(emptyList()) }
    var selectedTab by remember { mutableIntStateOf(0) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var isLoading by remember { mutableStateOf(true) }

    fun refresh() {
        scope.launch {
            isLoading = true
            errorMsg = null
            try {
                products = api.getWholesaleProducts().products
                cart = runCatching { api.getWholesaleCart() }.getOrDefault(WholesaleCartResponse())
                orders = runCatching { api.getWholesaleBuyerOrders().orders }.getOrDefault(emptyList())
                rfqs = runCatching { api.getWholesaleBuyerRfqs().rfqs }.getOrDefault(emptyList())
            } catch (e: Exception) {
                errorMsg = e.message ?: "Unable to load wholesale catalogue."
            } finally {
                isLoading = false
            }
        }
    }

    LaunchedEffect(Unit) { refresh() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceOffWhite)
    ) {
        Surface(color = Color.White, shadowElevation = 2.dp, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "EveryBazaar Wholesale",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Black,
                            color = TextDark
                        )
                        Text(
                            "Bulk MOQ & Volume Tier Pricing",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                    }
                    IconButton(onClick = { refresh() }, enabled = !isLoading) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ForestGreen)
                    }
                }
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf("Catalogue", "Cart (${cart.summary.itemCount})", "Orders (${orders.size})", "RFQs (${rfqs.size})").forEachIndexed { idx, label ->
                        FilterChip(
                            selected = selectedTab == idx,
                            onClick = { selectedTab = idx },
                            label = { Text(label, maxLines = 1, softWrap = false, fontSize = 12.sp) }
                        )
                    }
                }
            }
        }

        Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
            if (statusMsg != null) {
                Surface(
                    color = ForestGreenLight,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth().padding(bottom = 10.dp)
                ) {
                    Text(
                        statusMsg!!,
                        color = ForestGreen,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(10.dp)
                    )
                }
            }

            if (isLoading) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        CircularProgressIndicator(color = ForestGreen)
                        Spacer(Modifier.height(10.dp))
                        Text("Loading wholesale catalogue...", fontSize = 13.sp, color = TextMuted)
                    }
                }
            } else if (errorMsg != null && products.isEmpty()) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(20.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Icon(Icons.Default.ErrorOutline, contentDescription = null, tint = ErrorRed, modifier = Modifier.size(36.dp))
                            Spacer(Modifier.height(8.dp))
                            Text("Could not load wholesale catalogue", fontWeight = FontWeight.Bold, color = TextDark)
                            Spacer(Modifier.height(4.dp))
                            Text(errorMsg!!, fontSize = 12.sp, color = TextMuted)
                            Spacer(Modifier.height(12.dp))
                            Button(
                                onClick = { refresh() },
                                colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                            ) {
                                Text("Retry")
                            }
                        }
                    }
                }
            } else if (selectedTab == 0 && products.isEmpty()) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Icon(Icons.Default.Inventory2, contentDescription = null, tint = TextMuted, modifier = Modifier.size(40.dp))
                            Spacer(Modifier.height(10.dp))
                            Text("No wholesale products currently listed", fontWeight = FontWeight.Bold, color = TextDark)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                "Check back soon or tap Refresh to reload bulk B2B listings.",
                                fontSize = 12.sp,
                                color = TextMuted
                            )
                            Spacer(Modifier.height(12.dp))
                            Button(
                                onClick = { refresh() },
                                colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                            ) {
                                Text("Refresh")
                            }
                        }
                    }
                }
            } else {
            LazyColumn(
                modifier = Modifier.fillMaxWidth().weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                when (selectedTab) {
                    0 -> {
                        items(products) { p ->
                            Card(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text(p.title, fontWeight = FontWeight.Bold)
                                    Text("Supplier: ${p.wholesaler?.businessName ?: "Verified"} • MOQ: ${p.moq} ${p.unitOfMeasurement}")
                                    Text("Starting ${Formatters.formatPaise(p.basePricePaise)} / ${p.unitOfMeasurement}")
                                    Spacer(Modifier.height(6.dp))
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Button(onClick = {
                                            scope.launch {
                                                runCatching { api.addToWholesaleCart(WholesaleCartAddRequest(p.id, p.moq)) }
                                                    .onSuccess { statusMsg = "Added ${p.moq} ${p.unitOfMeasurement} to Wholesale Cart"; refresh() }
                                                    .onFailure { statusMsg = it.message }
                                            }
                                        }) { Text("Add MOQ (${p.moq})") }
                                        OutlinedButton(onClick = {
                                            scope.launch {
                                                runCatching {
                                                    api.submitWholesaleRfq(
                                                        WholesaleRfqCreateRequest(
                                                            productId = p.id,
                                                            requestedQty = p.moq * 2,
                                                            deliveryCity = "Indore",
                                                            deliveryPincode = "452001",
                                                            deliveryAddress = "Indore Business Hub"
                                                        )
                                                    )
                                                }.onSuccess { statusMsg = "RFQ submitted"; refresh() }
                                                    .onFailure { statusMsg = it.message }
                                            }
                                        }) { Text("Request Quote") }
                                    }
                                }
                            }
                        }
                    }
                    1 -> {
                        items(cart.items) { ci ->
                            Card(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text(ci.product.title, fontWeight = FontWeight.Bold)
                                    Text("Qty: ${ci.quantity} • Total: ${Formatters.formatPaise(ci.lineTotalPaise)}")
                                }
                            }
                        }
                        if (cart.items.isNotEmpty()) {
                            item {
                                Button(
                                    onClick = {
                                        scope.launch {
                                            runCatching {
                                                api.checkoutWholesale(
                                                    WholesaleCheckoutRequest(
                                                        shippingAddress = WholesaleShippingAddressDto(
                                                            addressLine = "Shop 12, Indore",
                                                            city = "Indore",
                                                            pincode = "452001"
                                                        )
                                                    )
                                                )
                                            }.onSuccess { statusMsg = "Wholesale order placed!"; selectedTab = 2; refresh() }
                                                .onFailure { statusMsg = it.message }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text("Place Wholesale Order (${Formatters.formatPaise(cart.summary.totalPaise)})")
                                }
                            }
                        }
                    }
                    2 -> {
                        items(orders) { o ->
                            Card(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text("${o.orderNumber} • ${o.status}", fontWeight = FontWeight.Bold)
                                    Text("Total: ${Formatters.formatPaise(o.totalPaise)} • ${o.fulfillmentMethod}")
                                }
                            }
                        }
                    }
                    3 -> {
                        items(rfqs) { r ->
                            Card(modifier = Modifier.fillMaxWidth()) {
                                Column(Modifier.padding(14.dp)) {
                                    Text("${r.rfqNumber} • ${r.status}", fontWeight = FontWeight.Bold)
                                    Text("${r.product?.title ?: ""} • Qty: ${r.requestedQty}")
                                }
                            }
                        }
                    }
                }
            }
        }
        }
    }
}

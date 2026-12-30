package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.ShoppingBag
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
import com.ayushp0021.everythinglocal.data.CustomerLogic
import com.ayushp0021.everythinglocal.data.DISPLAY_FALLBACK_MOV_PAISE
import com.ayushp0021.everythinglocal.data.FulfillmentOption
import com.ayushp0021.everythinglocal.ui.components.CustomerQuantityStepper

@Composable
fun CartScreen(
    viewModel: CustomerViewModel,
    onCheckoutSuccess: () -> Unit,
    onBack: () -> Unit,
    onRequireAuth: () -> Unit,
    onOpenLocationPicker: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    val snapshot = state.cartSnapshot
    val storeGroups = state.storeGroups
    val activeQuote = state.activeQuote
    val deliveryFeePaise = if (state.fulfillmentOption == FulfillmentOption.PICKUP && storeGroups.size == 1) {
        0
    } else {
        activeQuote?.pricing?.totalDeliveryFeePaise ?: 0
    }
    val grandTotalPaise = snapshot.subtotalPaise + deliveryFeePaise
    val movTarget = (snapshot.subtotalPaise + snapshot.shortfallPaise).takeIf { it > 0 } ?: DISPLAY_FALLBACK_MOV_PAISE
    val movProgress = (snapshot.subtotalPaise.toFloat() / movTarget.toFloat()).coerceIn(0f, 1f)

    LaunchedEffect(state.isLoggedIn) {
        if (state.isLoggedIn) viewModel.refreshCart()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        // Header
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
                        modifier = Modifier.testTag("cart_back_button")
                    ) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                    }
                    Column {
                        Text(
                            text = "Your Hyperlocal Cart",
                            style = MaterialTheme.typography.titleMedium,
                            color = EveryBazaarColors.Navy
                        )
                        Text(
                            text = "${storeGroups.size} store(s) • ${state.totalCartItems} item(s)",
                            style = MaterialTheme.typography.labelSmall,
                            color = EveryBazaarColors.TextSecondary
                        )
                    }
                }
                if (state.cart.items.isNotEmpty()) {
                    TextButton(
                        onClick = { viewModel.clearCart() },
                        modifier = Modifier.testTag("cart_clear_button")
                    ) {
                        Text("Clear", color = EveryBazaarColors.Error, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        when {
            !state.isLoggedIn -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    EmptyStateView(
                        icon = Icons.Outlined.ShoppingBag,
                        title = "Sign in to manage your cart",
                        description = "Add groceries and essentials from nearby stores with server-verified pricing.",
                        actionLabel = "Sign In / Register",
                        onAction = onRequireAuth
                    )
                }
            }
            state.isCartLoading && state.cart.items.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = EveryBazaarColors.Navy)
                }
            }
            state.cart.items.isEmpty() -> {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    EmptyStateView(
                        icon = Icons.Outlined.ShoppingBag,
                        title = "Your cart is empty",
                        description = "Browse nearby stores and add everyday essentials to start your order.",
                        actionLabel = "Explore Stores",
                        onAction = onBack
                    )
                }
            }
            else -> {
                LazyColumn(
                    modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Unserviceable cart safety notice
                    if (!state.unserviceableCartNotice.isNullOrBlank()) {
                        item {
                            Surface(
                                color = EveryBazaarColors.WarningBg,
                                shape = EveryBazaarShapes.medium,
                                border = BorderStroke(1.dp, EveryBazaarColors.Warning)
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.Top
                                ) {
                                    Icon(Icons.Default.WarningAmber, contentDescription = null, tint = EveryBazaarColors.Warning)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = state.unserviceableCartNotice ?: "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                            }
                        }
                    }

                    // Multi-store consolidated banner
                    if (storeGroups.size > 1) {
                        item {
                            Surface(
                                color = EveryBazaarColors.Navy,
                                shape = EveryBazaarShapes.medium,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Default.Layers, contentDescription = null, tint = EveryBazaarColors.AccentGold)
                                    Spacer(modifier = Modifier.width(10.dp))
                                    Column {
                                        Text(
                                            text = "Consolidated Multi-Store Basket",
                                            color = EveryBazaarColors.White,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp
                                        )
                                        Text(
                                            text = "Items from ${storeGroups.size} stores will be delivered in one checkout.",
                                            color = EveryBazaarColors.TextMuted,
                                            fontSize = 11.sp
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // MOV Progress Bar (server-authoritative when provided)
                    item {
                        Card(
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
                                        text = if (snapshot.meetsMinimumOrderValue) {
                                            "Minimum order value met"
                                        } else {
                                            "Add ${Formatters.formatPaise(snapshot.shortfallPaise)} more to reach MOV"
                                        },
                                        style = MaterialTheme.typography.titleSmall,
                                        color = if (snapshot.meetsMinimumOrderValue) EveryBazaarColors.WholesaleForest else EveryBazaarColors.Navy
                                    )
                                    Text(
                                        text = if (snapshot.isServerMovAuthoritative) "Verified" else "Est.",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = EveryBazaarColors.TextSecondary
                                    )
                                }
                                LinearProgressIndicator(
                                    progress = { movProgress },
                                    color = if (snapshot.meetsMinimumOrderValue) EveryBazaarColors.SuccessGreen else EveryBazaarColors.AccentGold,
                                    trackColor = EveryBazaarColors.SurfaceMuted,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(6.dp)
                                )
                            }
                        }
                    }

                    // Store-grouped Cart Items
                    items(storeGroups, key = { it.storeId }) { group ->
                        Card(
                            shape = EveryBazaarShapes.large,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White),
                            border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault)
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            Icons.Default.Storefront,
                                            contentDescription = null,
                                            tint = EveryBazaarColors.WholesaleForest,
                                            modifier = Modifier.size(18.dp)
                                        )
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Text(
                                            text = group.storeName,
                                            style = MaterialTheme.typography.titleSmall,
                                            color = EveryBazaarColors.Navy
                                        )
                                    }
                                    Text(
                                        text = Formatters.formatPaise(group.subtotalPaise),
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp,
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                                HorizontalDivider(color = EveryBazaarColors.BorderLight)

                                group.items.forEach { item ->
                                    val unitPrice = if (item.unitPricePaise > 0) item.unitPricePaise else item.product.pricePaise
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f).padding(end = 8.dp)) {
                                            Text(
                                                text = item.product.name,
                                                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                                color = EveryBazaarColors.Navy
                                            )
                                            Text(
                                                text = "${Formatters.formatPaise(unitPrice)} × ${item.quantity} = ${Formatters.formatPaise(unitPrice * item.quantity)}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = EveryBazaarColors.TextSecondary
                                            )
                                        }
                                        CustomerQuantityStepper(
                                            quantity = item.quantity,
                                            onAdd = {
                                                viewModel.updateCartQuantity(group.storeId, item.productId, item.quantity + 1, onRequireAuth)
                                            },
                                            onChange = { qty ->
                                                viewModel.updateCartQuantity(group.storeId, item.productId, qty, onRequireAuth)
                                            },
                                            compact = true,
                                            testTagPrefix = "cart_qty_${item.productId}"
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Delivery Address Card
                    item {
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable(onClick = onOpenLocationPicker),
                            shape = EveryBazaarShapes.large,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                        ) {
                            Row(
                                modifier = Modifier.padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.LocationOn, contentDescription = null, tint = EveryBazaarColors.AccentGoldHover)
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Delivering to", style = MaterialTheme.typography.labelSmall, color = EveryBazaarColors.TextSecondary)
                                    Text(
                                        text = state.selectedLocation.formattedAddress.ifBlank { state.selectedLocation.name },
                                        style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                                Text("Change", color = EveryBazaarColors.WholesaleForest, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                    }

                    // Fulfillment Option (Single store can switch Delivery / Pickup)
                    if (storeGroups.size == 1) {
                        item {
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                FulfillmentOption.entries.forEach { option ->
                                    val selected = state.fulfillmentOption == option
                                    FilterChip(
                                        selected = selected,
                                        onClick = { viewModel.selectFulfillmentOption(option) },
                                        label = { Text(option.label) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = EveryBazaarColors.Navy,
                                            selectedLabelColor = EveryBazaarColors.White
                                        ),
                                        modifier = Modifier.testTag("fulfillment_${option.apiValue.lowercase()}")
                                    )
                                }
                            }
                        }
                    }

                    // 4-Tier Server Delivery Quotes
                    if (state.fulfillmentOption == FulfillmentOption.DELIVERY || storeGroups.size > 1) {
                        item {
                            Card(
                                shape = EveryBazaarShapes.large,
                                colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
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
                                        Text(
                                            text = "Delivery Speed",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = EveryBazaarColors.Navy
                                        )
                                        if (state.isQuoteLoading) {
                                            CircularProgressIndicator(modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                                        }
                                    }

                                    if (!state.quoteError.isNullOrBlank()) {
                                        Text(
                                            text = "Live quote unavailable: ${state.quoteError}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.Error
                                        )
                                    }

                                    state.deliveryQuotes.forEach { quote ->
                                        val isSelected = quote.tier == state.selectedDeliveryTier
                                        Surface(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clickable(enabled = quote.feasible) {
                                                    viewModel.selectDeliveryTier(quote.tier)
                                                }
                                                .testTag("delivery_tier_${quote.tier}"),
                                            shape = EveryBazaarShapes.medium,
                                            border = BorderStroke(
                                                width = if (isSelected) 2.dp else 1.dp,
                                                color = when {
                                                    !quote.feasible -> EveryBazaarColors.BorderLight
                                                    isSelected -> EveryBazaarColors.WholesaleForest
                                                    else -> EveryBazaarColors.BorderDefault
                                                }
                                            ),
                                            color = when {
                                                !quote.feasible -> EveryBazaarColors.SurfaceSubtle
                                                isSelected -> EveryBazaarColors.SuccessBg
                                                else -> EveryBazaarColors.White
                                            }
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(12.dp),
                                                horizontalArrangement = Arrangement.SpaceBetween,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Column(modifier = Modifier.weight(1f)) {
                                                    Text(
                                                        text = quote.tierName.ifBlank { CustomerLogic.tierShortLabel(quote.tier) },
                                                        fontWeight = FontWeight.Bold,
                                                        color = if (quote.feasible) EveryBazaarColors.Navy else EveryBazaarColors.TextMuted,
                                                        fontSize = 13.sp
                                                    )
                                                    Text(
                                                        text = if (quote.feasible) {
                                                            "Est. ${quote.promisedMinutes} min"
                                                        } else {
                                                            quote.unfeasibleReason ?: "Unavailable for this route"
                                                        },
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = if (quote.feasible) EveryBazaarColors.TextSecondary else EveryBazaarColors.Error
                                                    )
                                                }
                                                Text(
                                                    text = if (quote.feasible) Formatters.formatPaise(quote.pricing.totalDeliveryFeePaise) else "N/A",
                                                    fontWeight = FontWeight.ExtraBold,
                                                    color = if (quote.feasible) EveryBazaarColors.Navy else EveryBazaarColors.TextMuted
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Transparent Bill Breakdown + COD Info
                    item {
                        Card(
                            shape = EveryBazaarShapes.large,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text("Bill Summary", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                                BillRow("Items Subtotal", Formatters.formatPaise(snapshot.subtotalPaise))
                                if (activeQuote != null && state.fulfillmentOption == FulfillmentOption.DELIVERY) {
                                    if (activeQuote.pricing.basePaise > 0) {
                                        BillRow("Delivery Base Fee", Formatters.formatPaise(activeQuote.pricing.basePaise), subtle = true)
                                    }
                                    if (activeQuote.pricing.distancePaise > 0) {
                                        BillRow("Distance Fee", Formatters.formatPaise(activeQuote.pricing.distancePaise), subtle = true)
                                    }
                                    if (activeQuote.pricing.extraPickupStopPaise > 0) {
                                        BillRow("Extra Store Pickup Stop", Formatters.formatPaise(activeQuote.pricing.extraPickupStopPaise), subtle = true)
                                    }
                                    if (activeQuote.pricing.prioritySurchargePaise > 0) {
                                        BillRow("Priority Surcharge", Formatters.formatPaise(activeQuote.pricing.prioritySurchargePaise), subtle = true)
                                    }
                                    if (activeQuote.pricing.weightSurchargePaise > 0) {
                                        BillRow("Weight Surcharge", Formatters.formatPaise(activeQuote.pricing.weightSurchargePaise), subtle = true)
                                    }
                                }
                                BillRow(
                                    label = "Total Delivery Fee",
                                    value = if (deliveryFeePaise == 0 && state.fulfillmentOption == FulfillmentOption.PICKUP) "FREE (Pickup)"
                                    else if (activeQuote != null) Formatters.formatPaise(deliveryFeePaise)
                                    else "Pending quote"
                                )
                                HorizontalDivider(color = EveryBazaarColors.BorderDefault)
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = "Grand Total",
                                        style = MaterialTheme.typography.titleMedium,
                                        color = EveryBazaarColors.Navy
                                    )
                                    Text(
                                        text = Formatters.formatPaise(grandTotalPaise),
                                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                                Surface(
                                    color = EveryBazaarColors.SurfaceSubtle,
                                    shape = RoundedCornerShape(8.dp),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Row(
                                        modifier = Modifier.padding(10.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(Icons.Default.Payments, contentDescription = null, tint = EveryBazaarColors.WholesaleForest, modifier = Modifier.size(18.dp))
                                        Spacer(modifier = Modifier.width(8.dp))
                                        Text(
                                            text = "Payment: Cash on Delivery / Pay at Store (server-confirmed)",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.Navy
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Server checkout error banner (never simulate success!)
                    if (!state.checkoutError.isNullOrBlank()) {
                        item {
                            Surface(
                                color = EveryBazaarColors.ErrorBg,
                                shape = EveryBazaarShapes.medium,
                                border = BorderStroke(1.dp, EveryBazaarColors.Error),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("checkout_error_banner")
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Default.ErrorOutline, contentDescription = "Error", tint = EveryBazaarColors.Error)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = state.checkoutError ?: "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.Error,
                                        modifier = Modifier.weight(1f)
                                    )
                                }
                            }
                        }
                    }
                }

                // Bottom Checkout CTA
                Surface(
                    color = EveryBazaarColors.White,
                    shadowElevation = 8.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier
                            .navigationBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 12.dp)
                    ) {
                        Button(
                            onClick = {
                                viewModel.placeOrder(
                                    onSuccess = onCheckoutSuccess,
                                    onRequireAuth = onRequireAuth
                                )
                            },
                            enabled = !state.isCheckingOut,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(52.dp)
                                .testTag("checkout_place_order_button"),
                            shape = EveryBazaarShapes.medium,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = EveryBazaarColors.Navy,
                                contentColor = EveryBazaarColors.White
                            )
                        ) {
                            if (state.isCheckingOut) {
                                CircularProgressIndicator(
                                    color = EveryBazaarColors.AccentGold,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(20.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text("Confirming order with server...")
                            } else {
                                Text(
                                    text = "Place Order • ${Formatters.formatPaise(grandTotalPaise)}",
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 15.sp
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
private fun BillRow(label: String, value: String, subtle: Boolean = false) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(
            text = label,
            style = if (subtle) MaterialTheme.typography.bodySmall else MaterialTheme.typography.bodyMedium,
            color = if (subtle) EveryBazaarColors.TextMuted else EveryBazaarColors.TextSecondary
        )
        Text(
            text = value,
            style = if (subtle) MaterialTheme.typography.bodySmall else MaterialTheme.typography.bodyMedium,
            color = if (subtle) EveryBazaarColors.TextSecondary else EveryBazaarColors.Navy
        )
    }
}

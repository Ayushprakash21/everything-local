package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.data.CustomerLogic
import com.ayushp0021.everythinglocal.ui.components.OrderStatusChip

@Composable
fun OrderConfirmationScreen(
    viewModel: CustomerViewModel,
    onTrackOrders: () -> Unit,
    onContinueShopping: () -> Unit
) {
    BackHandler { onContinueShopping() }

    val state by viewModel.uiState.collectAsState()
    val confirmation = state.lastConfirmation

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Spacer(modifier = Modifier.height(16.dp))

        Surface(
            color = EveryBazaarColors.SuccessBg,
            shape = CircleShape,
            modifier = Modifier.size(88.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Default.CheckCircle,
                    contentDescription = "Order confirmed",
                    tint = EveryBazaarColors.SuccessGreen,
                    modifier = Modifier.size(52.dp)
                )
            }
        }

        Text(
            text = "Order Confirmed!",
            style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.ExtraBold),
            color = EveryBazaarColors.Navy
        )

        if (confirmation != null) {
            Text(
                text = confirmation.message?.takeIf { it.isNotBlank() }
                    ?: "Your order has been received by the server and sent to the store(s).",
                style = MaterialTheme.typography.bodyMedium,
                color = EveryBazaarColors.TextSecondary,
                textAlign = TextAlign.Center
            )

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
                            Text("Order Reference", style = MaterialTheme.typography.labelSmall, color = EveryBazaarColors.TextSecondary)
                            Text(
                                text = confirmation.orderNumber,
                                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                                color = EveryBazaarColors.Navy
                            )
                        }
                        OrderStatusChip(confirmation.status)
                    }

                    HorizontalDivider(color = EveryBazaarColors.BorderLight)

                    confirmation.deliveryPriorityTier?.let { tier ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Delivery Tier", color = EveryBazaarColors.TextSecondary, fontSize = 13.sp)
                            Text(CustomerLogic.tierShortLabel(tier), color = EveryBazaarColors.Navy, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                    }

                    confirmation.deliveryAddress?.takeIf { it.isNotBlank() }?.let { addr ->
                        Column {
                            Text("Delivery Address", color = EveryBazaarColors.TextSecondary, fontSize = 12.sp)
                            Text(addr, color = EveryBazaarColors.Navy, fontSize = 13.sp)
                        }
                    }

                    if (confirmation.childOrders.isNotEmpty()) {
                        HorizontalDivider(color = EveryBazaarColors.BorderLight)
                        Text(
                            text = "Store Sub-Orders (${confirmation.childOrders.size})",
                            style = MaterialTheme.typography.titleSmall,
                            color = EveryBazaarColors.Navy
                        )
                        confirmation.childOrders.forEach { child ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(
                                    text = child.store?.name ?: child.orderNumber.ifBlank { child.id.take(8) },
                                    fontSize = 13.sp,
                                    color = EveryBazaarColors.TextSecondary
                                )
                                Text(
                                    text = Formatters.formatPaise(child.totalAmountPaise),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = EveryBazaarColors.Navy
                                )
                            }
                        }
                    }

                    HorizontalDivider(color = EveryBazaarColors.BorderDefault)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Items Subtotal", color = EveryBazaarColors.TextSecondary, fontSize = 13.sp)
                        Text(Formatters.formatPaise(confirmation.itemSubtotalPaise), color = EveryBazaarColors.Navy, fontSize = 13.sp)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Delivery Fee", color = EveryBazaarColors.TextSecondary, fontSize = 13.sp)
                        Text(Formatters.formatPaise(confirmation.deliveryFeePaise), color = EveryBazaarColors.Navy, fontSize = 13.sp)
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Total", fontWeight = FontWeight.ExtraBold, color = EveryBazaarColors.Navy)
                        Text(
                            Formatters.formatPaise(confirmation.totalAmountPaise),
                            fontWeight = FontWeight.ExtraBold,
                            color = EveryBazaarColors.WholesaleForest
                        )
                    }
                }
            }
        }

        Button(
            onClick = onTrackOrders,
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
                .testTag("confirmation_track_orders_button"),
            shape = EveryBazaarShapes.medium,
            colors = ButtonDefaults.buttonColors(containerColor = EveryBazaarColors.Navy)
        ) {
            Text("Track My Orders", fontWeight = FontWeight.Bold)
        }

        OutlinedButton(
            onClick = onContinueShopping,
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp)
                .testTag("confirmation_continue_button"),
            shape = EveryBazaarShapes.medium
        ) {
            Text("Continue Shopping", color = EveryBazaarColors.Navy, fontWeight = FontWeight.Bold)
        }
    }
}

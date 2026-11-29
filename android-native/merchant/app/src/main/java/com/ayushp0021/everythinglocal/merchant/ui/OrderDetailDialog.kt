package com.ayushp0021.everythinglocal.merchant.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.Order

@Composable
fun OrderDetailDialog(
    order: Order,
    onDismiss: () -> Unit,
    onUpdateStatus: (String) -> Unit
) {
    val statusBg = when (order.status) {
        "PLACED" -> Color(0xFFEFF6FF)
        "ACCEPTED" -> Color(0xFFF0FDF4)
        "PREPARING" -> Color(0xFFFEF3C7)
        "READY_FOR_PICKUP" -> Color(0xFFECFDF5)
        "DELIVERED", "COLLECTED" -> Color(0xFFF1F5F9)
        "CANCELLED", "REJECTED" -> Color(0xFFFEF2F2)
        else -> Color(0xFFF8FAFC)
    }

    val statusColor = when (order.status) {
        "PLACED" -> Color(0xFF2563EB)
        "ACCEPTED" -> ForestGreen
        "PREPARING" -> AmberDark
        "READY_FOR_PICKUP" -> Color(0xFF059669)
        "DELIVERED", "COLLECTED" -> Color(0xFF475569)
        "CANCELLED", "REJECTED" -> Color(0xFFDC2626)
        else -> TextDark
    }

    Dialog(onDismissRequest = onDismiss) {
        Card(
            shape = RoundedCornerShape(20.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            modifier = Modifier
                .fillMaxWidth()
                .padding(vertical = 16.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
            ) {
                // Header: Order Number & Close
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "Order #${order.orderNumber.ifBlank { order.id.takeLast(8).uppercase() }}",
                            fontWeight = FontWeight.Black,
                            fontSize = 18.sp,
                            color = NavyDark
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = if (order.createdAt.isNotBlank()) "Placed on ${order.createdAt.take(19).replace("T", " ")}" else "Active Hyperlocal Order",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                    IconButton(onClick = onDismiss, modifier = Modifier.size(32.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = TextMuted)
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Status Badge & Fulfilment Badge
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        color = statusBg,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.padding(bottom = 4.dp)
                    ) {
                        Text(
                            text = order.status.replace("_", " "),
                            color = statusColor,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp)
                        )
                    }

                    Surface(
                        color = Color(0xFFF1F5F9),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp)
                        ) {
                            Icon(
                                if (order.fulfillmentMode == "PICKUP") Icons.Default.ShoppingBag else Icons.Default.LocalShipping,
                                contentDescription = null,
                                tint = TextMuted,
                                modifier = Modifier.size(13.dp)
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = order.fulfillmentMode.replace("_", " "),
                                color = TextDark,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }

                Divider(modifier = Modifier.padding(vertical = 12.dp), color = Color(0xFFE2E8F0))

                // Items list
                Text("Order Items (${order.items.size})", fontWeight = FontWeight.Bold, fontSize = 13.sp, color = NavyDark)
                Spacer(modifier = Modifier.height(8.dp))

                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 200.dp)
                ) {
                    if (order.items.isEmpty()) {
                        item {
                            Text("No items listed in order.", fontSize = 12.sp, color = TextMuted)
                        }
                    } else {
                        items(order.items) { item ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = item.product?.name ?: "Product (${item.productId.take(8)})",
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 13.sp,
                                        color = TextDark
                                    )
                                    Text(
                                        text = "Qty: ${item.quantity} × ₹${String.format("%.2f", item.unitPricePaise / 100.0)}",
                                        fontSize = 11.sp,
                                        color = TextMuted
                                    )
                                }
                                Text(
                                    text = "₹${String.format("%.2f", (item.quantity * item.unitPricePaise) / 100.0)}",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp,
                                    color = TextDark
                                )
                            }
                        }
                    }
                }

                Divider(modifier = Modifier.padding(vertical = 12.dp), color = Color(0xFFE2E8F0))

                // Financial Breakdown
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Item Subtotal", fontSize = 12.sp, color = TextMuted)
                        Text("₹${String.format("%.2f", order.itemSubtotalPaise / 100.0)}", fontSize = 12.sp, color = TextDark)
                    }
                    if (order.deliveryFeePaise > 0) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Delivery Fee", fontSize = 12.sp, color = TextMuted)
                            Text("₹${String.format("%.2f", order.deliveryFeePaise / 100.0)}", fontSize = 12.sp, color = TextDark)
                        }
                    }
                    if (order.taxPaise > 0) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Taxes (GST)", fontSize = 12.sp, color = TextMuted)
                            Text("₹${String.format("%.2f", order.taxPaise / 100.0)}", fontSize = 12.sp, color = TextDark)
                        }
                    }
                    if (order.discountPaise > 0) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Discount", fontSize = 12.sp, color = ForestGreen)
                            Text("-₹${String.format("%.2f", order.discountPaise / 100.0)}", fontSize = 12.sp, color = ForestGreen)
                        }
                    }
                    Spacer(modifier = Modifier.height(4.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Total Amount", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = NavyDark)
                        Text(
                            "₹${String.format("%.2f", order.totalAmountPaise / 100.0)}",
                            fontWeight = FontWeight.Black,
                            fontSize = 16.sp,
                            color = ForestGreen
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Action buttons according to valid lifecycle
                when (order.status) {
                    "PLACED" -> {
                        Button(
                            onClick = { onUpdateStatus("ACCEPTED") },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("Accept Order (Start Processing)", fontWeight = FontWeight.Bold)
                        }
                    }
                    "ACCEPTED" -> {
                        Button(
                            onClick = { onUpdateStatus("PREPARING") },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("Start Packing (PREPARING)", fontWeight = FontWeight.Bold, color = Color.White)
                        }
                    }
                    "PREPARING" -> {
                        Button(
                            onClick = { onUpdateStatus("READY_FOR_PICKUP") },
                            modifier = Modifier.fillMaxWidth(),
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF7C3AED)),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("Mark Ready for Pickup", fontWeight = FontWeight.Bold, color = Color.White)
                        }
                    }
                    else -> {
                        OutlinedButton(
                            onClick = onDismiss,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Text("Close", color = TextDark)
                        }
                    }
                }
            }
        }
    }
}

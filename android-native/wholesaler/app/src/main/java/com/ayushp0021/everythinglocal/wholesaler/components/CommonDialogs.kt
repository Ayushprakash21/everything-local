package com.ayushp0021.everythinglocal.wholesaler.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.wholesaler.theme.*

// 1. Quick Inventory Adjustment Dialog
@Composable
fun AdjustStockDialog(
    product: WholesaleProductDto,
    onDismiss: () -> Unit,
    onConfirm: (Int, Int) -> Unit
) {
    val currentAvailable = product.inventories.firstOrNull()?.availableQty ?: 100
    val currentThreshold = product.inventories.firstOrNull()?.lowStockThreshold ?: 20

    var availableQtyText by remember { mutableStateOf(currentAvailable.toString()) }
    var thresholdText by remember { mutableStateOf(currentThreshold.toString()) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            border = BorderStroke(1.dp, WholesalerBorderLight),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Adjust Inventory", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = WholesalerTextSecondary)
                    }
                }

                Spacer(Modifier.height(8.dp))
                Text(
                    text = product.title,
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = WholesalerNavyPrimary
                )
                Text(
                    text = "SKU: ${product.sku} • Unit: ${product.unitOfMeasurement}",
                    style = MaterialTheme.typography.bodySmall,
                    color = WholesalerTextSecondary
                )

                Spacer(Modifier.height(16.dp))

                OutlinedTextField(
                    value = availableQtyText,
                    onValueChange = { availableQtyText = it },
                    label = { Text("Available Stock Qty (${product.unitOfMeasurement})") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                Spacer(Modifier.height(12.dp))

                OutlinedTextField(
                    value = thresholdText,
                    onValueChange = { thresholdText = it },
                    label = { Text("Low Stock Alert Threshold") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                if (errorMsg != null) {
                    Spacer(Modifier.height(8.dp))
                    Text(errorMsg!!, color = WholesalerErrorRed, style = MaterialTheme.typography.bodySmall)
                }

                Spacer(Modifier.height(20.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) {
                        Text("Cancel", color = WholesalerTextSecondary)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            val newQty = availableQtyText.toIntOrNull()
                            val newThresh = thresholdText.toIntOrNull()
                            if (newQty == null || newQty < 0) {
                                errorMsg = "Please enter valid available stock"
                            } else if (newThresh == null || newThresh < 1) {
                                errorMsg = "Threshold must be at least 1"
                            } else {
                                onConfirm(newQty, newThresh)
                                onDismiss()
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Update Stock", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// 2. Transporter & Dispatch Order Dialog
@Composable
fun DispatchOrderDialog(
    order: WholesaleOrderDto,
    onDismiss: () -> Unit,
    onConfirm: (carrierName: String, lrNumber: String, vehicleDetails: String) -> Unit
) {
    var carrierName by remember { mutableStateOf("V-Trans India Ltd.") }
    var lrNumber by remember { mutableStateOf("LR-IND-${(10000..99999).random()}") }
    var vehicleNumber by remember { mutableStateOf("MP-09-GH-4122") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            border = BorderStroke(1.dp, WholesalerBorderLight),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Dispatch Consignment", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = WholesalerTextSecondary)
                    }
                }

                Spacer(Modifier.height(8.dp))
                Text(
                    text = "Order #${order.orderNumber}",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerNavyPrimary
                )
                Text(
                    text = "Total Value: ${formatInr(order.totalPaise)}",
                    style = MaterialTheme.typography.bodySmall,
                    color = WholesalerTextSecondary
                )

                Spacer(Modifier.height(16.dp))

                OutlinedTextField(
                    value = carrierName,
                    onValueChange = { carrierName = it },
                    label = { Text("Transporter / Logistics Partner") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                Spacer(Modifier.height(10.dp))

                OutlinedTextField(
                    value = lrNumber,
                    onValueChange = { lrNumber = it },
                    label = { Text("Lorry Receipt (LR / GR) Number") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                Spacer(Modifier.height(10.dp))

                OutlinedTextField(
                    value = vehicleNumber,
                    onValueChange = { vehicleNumber = it },
                    label = { Text("Vehicle Registration Number") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                if (errorMsg != null) {
                    Spacer(Modifier.height(8.dp))
                    Text(errorMsg!!, color = WholesalerErrorRed, style = MaterialTheme.typography.bodySmall)
                }

                Spacer(Modifier.height(20.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) {
                        Text("Cancel", color = WholesalerTextSecondary)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            if (carrierName.isBlank() || lrNumber.isBlank()) {
                                errorMsg = "Transporter name and LR number are required"
                            } else {
                                onConfirm(carrierName.trim(), lrNumber.trim(), vehicleNumber.trim())
                                onDismiss()
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Confirm Dispatch", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// 3. Submit RFQ Quotation Dialog
@Composable
fun SubmitQuoteDialog(
    rfq: WholesaleRfqDto,
    onDismiss: () -> Unit,
    onSubmit: (unitPricePaise: Int, qty: Int, deliveryChargePaise: Int, validDays: Int, terms: String) -> Unit
) {
    val basePriceRupees = (rfq.product?.basePricePaise ?: 10000) / 100
    var unitPriceText by remember { mutableStateOf(basePriceRupees.toString()) }
    var qtyText by remember { mutableStateOf(rfq.requestedQty.toString()) }
    var freightText by remember { mutableStateOf("1500") }
    var validDays by remember { mutableIntStateOf(7) }
    var terms by remember { mutableStateOf("F.O.R. ${rfq.deliveryCity}. Payment via Bank Transfer within 7 days of delivery.") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            border = BorderStroke(1.dp, WholesalerBorderLight),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Prepare B2B Quotation", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = WholesalerTextSecondary)
                    }
                }

                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Ref: ${rfq.rfqNumber} • ${rfq.deliveryCity}",
                    style = MaterialTheme.typography.bodySmall,
                    color = WholesalerTextSecondary
                )
                Text(
                    text = rfq.product?.title ?: "Wholesale Product",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerNavyPrimary
                )

                Spacer(Modifier.height(14.dp))

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = unitPriceText,
                        onValueChange = { unitPriceText = it },
                        label = { Text("Rate / Unit (₹)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp)
                    )

                    OutlinedTextField(
                        value = qtyText,
                        onValueChange = { qtyText = it },
                        label = { Text("Quoted Qty") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(10.dp)
                    )
                }

                Spacer(Modifier.height(10.dp))

                OutlinedTextField(
                    value = freightText,
                    onValueChange = { freightText = it },
                    label = { Text("Freight / Shipping Charges (₹)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp)
                )

                Spacer(Modifier.height(10.dp))

                Text("Quotation Validity", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(3, 7, 15, 30).forEach { days ->
                        val isSelected = validDays == days
                        Surface(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { validDays = days },
                            shape = RoundedCornerShape(8.dp),
                            color = if (isSelected) WholesalerNavyPrimary else WholesalerSurfaceVariantLight,
                            border = BorderStroke(1.dp, if (isSelected) WholesalerNavyPrimary else WholesalerBorderLight)
                        ) {
                            Text(
                                text = "$days Days",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                color = if (isSelected) Color.White else WholesalerTextSecondary,
                                modifier = Modifier.padding(vertical = 6.dp, horizontal = 4.dp),
                                textAlign = androidx.compose.ui.text.style.TextAlign.Center
                            )
                        }
                    }
                }

                Spacer(Modifier.height(10.dp))

                OutlinedTextField(
                    value = terms,
                    onValueChange = { terms = it },
                    label = { Text("Commercial Terms & Conditions") },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    maxLines = 2
                )

                if (errorMsg != null) {
                    Spacer(Modifier.height(8.dp))
                    Text(errorMsg!!, color = WholesalerErrorRed, style = MaterialTheme.typography.bodySmall)
                }

                Spacer(Modifier.height(18.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) {
                        Text("Cancel", color = WholesalerTextSecondary)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            val priceRupees = unitPriceText.toIntOrNull()
                            val qty = qtyText.toIntOrNull()
                            val freight = freightText.toIntOrNull() ?: 0

                            if (priceRupees == null || priceRupees <= 0) {
                                errorMsg = "Enter valid unit price"
                            } else if (qty == null || qty < (rfq.product?.moq ?: 1)) {
                                errorMsg = "Quantity must be at least MOQ (${rfq.product?.moq ?: 1})"
                            } else {
                                onSubmit(priceRupees * 100, qty, freight * 100, validDays, terms)
                                onDismiss()
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerOrangeDark),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Send Quotation", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

// 4. Add Product Dialog with Dynamic Bulk Pricing Tiers
@Composable
fun AddProductDialog(
    categories: List<WholesaleCategoryDto>,
    onDismiss: () -> Unit,
    onSubmit: (
        categoryId: String,
        title: String,
        brand: String,
        sku: String,
        unit: String,
        moq: Int,
        basePricePaise: Int,
        initialStock: Int,
        description: String,
        tiers: List<WholesalePriceTierDto>
    ) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var brand by remember { mutableStateOf("") }
    var sku by remember { mutableStateOf("WHS-${(1000..9999).random()}") }
    var selectedCategoryId by remember { mutableStateOf(categories.firstOrNull()?.id ?: "wcat-grocery-fmcg") }
    var unitOfMeasurement by remember { mutableStateOf("sacks") }
    var moqText by remember { mutableStateOf("10") }
    var basePriceText by remember { mutableStateOf("920") }
    var stockText by remember { mutableStateOf("250") }
    var description by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    // Dynamic Price Tiers
    data class TierInput(var minQty: String, var maxQty: String, var price: String)
    val tiersList = remember {
        mutableStateListOf(
            TierInput("10", "49", "920"),
            TierInput("50", "99", "890"),
            TierInput("100", "", "855")
        )
    }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            color = Color.White,
            border = BorderStroke(1.dp, WholesalerBorderLight),
            modifier = Modifier
                .fillMaxWidth()
                .fillMaxHeight(0.92f)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(20.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Add Wholesale Product", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    IconButton(onClick = onDismiss, modifier = Modifier.size(24.dp)) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = WholesalerTextSecondary)
                    }
                }

                LazyColumn(
                    modifier = Modifier
                        .weight(1f)
                        .padding(vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        OutlinedTextField(
                            value = title,
                            onValueChange = { title = it },
                            label = { Text("Product Title (e.g. MP Sharbati Atta 25kg)") },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp)
                        )
                    }

                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = brand,
                                onValueChange = { brand = it },
                                label = { Text("Brand (e.g. Malwa Gold)") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                            OutlinedTextField(
                                value = sku,
                                onValueChange = { sku = it },
                                label = { Text("SKU Code") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                        }
                    }

                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = unitOfMeasurement,
                                onValueChange = { unitOfMeasurement = it },
                                label = { Text("Unit (sacks, tins, bags, pcs)") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                            OutlinedTextField(
                                value = moqText,
                                onValueChange = { moqText = it },
                                label = { Text("MOQ (Min Order Qty)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                        }
                    }

                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = basePriceText,
                                onValueChange = { basePriceText = it },
                                label = { Text("Base Price / Unit (₹)") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                            OutlinedTextField(
                                value = stockText,
                                onValueChange = { stockText = it },
                                label = { Text("Available Stock Qty") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(10.dp)
                            )
                        }
                    }

                    item {
                        OutlinedTextField(
                            value = description,
                            onValueChange = { description = it },
                            label = { Text("Commercial Product Description & Specifications") },
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp),
                            minLines = 2
                        )
                    }

                    // Bulk Pricing Tiers Section
                    item {
                        Spacer(Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Bulk Pricing Tiers", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            TextButton(onClick = {
                                tiersList.add(TierInput("", "", ""))
                            }) {
                                Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Add Tier", fontSize = 12.sp)
                            }
                        }
                    }

                    itemsIndexed(tiersList) { idx, tier ->
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = WholesalerSurfaceVariantLight,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(8.dp),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                OutlinedTextField(
                                    value = tier.minQty,
                                    onValueChange = { tier.minQty = it },
                                    label = { Text("Min Qty", fontSize = 10.sp) },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1f),
                                    shape = RoundedCornerShape(6.dp)
                                )
                                OutlinedTextField(
                                    value = tier.maxQty,
                                    onValueChange = { tier.maxQty = it },
                                    label = { Text("Max Qty", fontSize = 10.sp) },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1f),
                                    shape = RoundedCornerShape(6.dp)
                                )
                                OutlinedTextField(
                                    value = tier.price,
                                    onValueChange = { tier.price = it },
                                    label = { Text("₹ / Unit", fontSize = 10.sp) },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1.2f),
                                    shape = RoundedCornerShape(6.dp)
                                )
                                if (tiersList.size > 1) {
                                    IconButton(
                                        onClick = { tiersList.removeAt(idx) },
                                        modifier = Modifier.size(28.dp)
                                    ) {
                                        Icon(Icons.Filled.Delete, contentDescription = "Delete", tint = WholesalerErrorRed, modifier = Modifier.size(16.dp))
                                    }
                                }
                            }
                        }
                    }

                    if (errorMsg != null) {
                        item {
                            Text(errorMsg!!, color = WholesalerErrorRed, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End
                ) {
                    TextButton(onClick = onDismiss) {
                        Text("Cancel", color = WholesalerTextSecondary)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = {
                            val moq = moqText.toIntOrNull()
                            val basePrice = basePriceText.toIntOrNull()
                            val stock = stockText.toIntOrNull()

                            if (title.isBlank()) {
                                errorMsg = "Product title is required"
                            } else if (moq == null || moq < 1) {
                                errorMsg = "MOQ must be at least 1"
                            } else if (basePrice == null || basePrice <= 0) {
                                errorMsg = "Enter valid base price"
                            } else {
                                val compiledTiers = tiersList.mapNotNull {
                                    val minQ = it.minQty.toIntOrNull()
                                    val maxQ = it.maxQty.toIntOrNull()
                                    val pr = it.price.toIntOrNull()
                                    if (minQ != null && pr != null) {
                                        WholesalePriceTierDto(minQty = minQ, maxQty = maxQ, pricePaise = pr * 100)
                                    } else null
                                }
                                onSubmit(
                                    selectedCategoryId,
                                    title.trim(),
                                    brand.trim(),
                                    sku.trim(),
                                    unitOfMeasurement.trim(),
                                    moq,
                                    basePrice * 100,
                                    stock ?: 100,
                                    description.trim(),
                                    compiledTiers
                                )
                                onDismiss()
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Text("Publish Product", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

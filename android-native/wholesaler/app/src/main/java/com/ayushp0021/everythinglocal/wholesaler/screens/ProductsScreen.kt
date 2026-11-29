package com.ayushp0021.everythinglocal.wholesaler.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.wholesaler.WholesalerUiState
import com.ayushp0021.everythinglocal.wholesaler.components.*
import com.ayushp0021.everythinglocal.wholesaler.theme.*

@Composable
fun ProductsScreen(
    state: WholesalerUiState,
    onOpenAddProduct: () -> Unit,
    onOpenAdjustStock: (WholesaleProductDto) -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategoryId by remember { mutableStateOf<String?>(null) }

    val filteredProducts = state.products.filter { p ->
        val matchesCategory = selectedCategoryId == null || p.categoryId == selectedCategoryId
        val matchesSearch = searchQuery.isBlank() ||
                p.title.contains(searchQuery, ignoreCase = true) ||
                (p.brand != null && p.brand!!.contains(searchQuery, ignoreCase = true)) ||
                p.sku.contains(searchQuery, ignoreCase = true)
        matchesCategory && matchesSearch
    }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(
                onClick = onOpenAddProduct,
                containerColor = WholesalerNavyPrimary,
                contentColor = Color.White,
                shape = RoundedCornerShape(16.dp)
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(Icons.Filled.Add, contentDescription = "Add Product")
                    Spacer(Modifier.width(8.dp))
                    Text("Add Product", fontWeight = FontWeight.Bold)
                }
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(WholesalerBgLight),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // 1. Search Bar
            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search by product name, SKU or brand...") },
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

            // 2. Category Filter Pills
            item {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    item {
                        FilterChip(
                            selected = selectedCategoryId == null,
                            onClick = { selectedCategoryId = null },
                            label = { Text("All Products (${state.products.size})") },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = WholesalerNavyPrimary,
                                selectedLabelColor = Color.White
                            )
                        )
                    }
                    items(state.categories) { cat ->
                        FilterChip(
                            selected = selectedCategoryId == cat.id,
                            onClick = { selectedCategoryId = cat.id },
                            label = { Text(cat.name) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = WholesalerNavyPrimary,
                                selectedLabelColor = Color.White
                            )
                        )
                    }
                }
            }

            // 3. Products List or Empty State
            if (filteredProducts.isEmpty()) {
                item {
                    EmptyState(
                        title = "No Products Found",
                        message = if (searchQuery.isNotBlank()) "No catalog records match '$searchQuery'." else "You haven't listed any wholesale products yet.",
                        icon = Icons.Outlined.Inventory2,
                        actionLabel = "Add First Product",
                        onAction = onOpenAddProduct
                    )
                }
            } else {
                items(filteredProducts, key = { it.id }) { product ->
                    WholesaleProductCard(
                        product = product,
                        onAdjustStock = { onOpenAdjustStock(product) }
                    )
                }
            }
        }
    }
}

@Composable
fun WholesaleProductCard(
    product: WholesaleProductDto,
    onAdjustStock: () -> Unit
) {
    var tiersExpanded by remember { mutableStateOf(false) }
    val availableStock = product.inventories.firstOrNull()?.availableQty ?: 0
    val threshold = product.inventories.firstOrNull()?.lowStockThreshold ?: 20
    val isLowStock = availableStock <= threshold

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, WholesalerBorderLight),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top
            ) {
                // Product Thumbnail loaded via Coil
                Box(
                    modifier = Modifier
                        .size(80.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(WholesalerSurfaceVariantLight),
                    contentAlignment = Alignment.Center
                ) {
                    val imageUrl = if (product.mainImageUrl.startsWith("http")) {
                        product.mainImageUrl
                    } else {
                        "https://everything-local.ayushprakash21.workers.dev${product.mainImageUrl}"
                    }
                    AsyncImage(
                        model = imageUrl,
                        contentDescription = product.title,
                        modifier = Modifier.fillMaxSize(),
                        contentScale = ContentScale.Crop
                    )
                }

                Spacer(Modifier.width(12.dp))

                // Title, SKU, Brand, & Category
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = WholesalerSurfaceVariantLight,
                            shape = RoundedCornerShape(4.dp)
                        ) {
                            Text(
                                text = product.sku,
                                style = MaterialTheme.typography.labelSmall,
                                color = WholesalerNavyPrimary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }

                        StatusChip(status = product.approvalStatus)
                    }

                    Spacer(Modifier.height(4.dp))

                    Text(
                        text = product.title,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerTextPrimary,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )

                    if (product.brand != null) {
                        Text(
                            text = "Brand: ${product.brand}",
                            style = MaterialTheme.typography.labelSmall,
                            color = WholesalerTextSecondary
                        )
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Pricing & Stock Details
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(8.dp))
                    .background(WholesalerSurfaceVariantLight)
                    .padding(horizontal = 10.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Base Rate", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = "${formatInr(product.basePricePaise)} / ${product.unitOfMeasurement}",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("MOQ", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = "${product.moq} ${product.unitOfMeasurement}",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerTextPrimary
                    )
                }

                Column(horizontalAlignment = Alignment.End) {
                    Text("Available Stock", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(if (isLowStock) WholesalerErrorRed else WholesalerSuccessGreen)
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = "$availableStock ${product.unitOfMeasurement}",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = if (isLowStock) WholesalerErrorRed else WholesalerTextPrimary
                        )
                    }
                }
            }

            // Expandable Price Tiers
            if (product.priceTiers.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { tiersExpanded = !tiersExpanded }
                        .padding(vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Filled.Layers,
                            contentDescription = null,
                            tint = WholesalerOrangeDark,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = "${product.priceTiers.size} Bulk Pricing Tiers Configured",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = WholesalerOrangeDark
                        )
                    }

                    Icon(
                        imageVector = if (tiersExpanded) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore,
                        contentDescription = "Expand Tiers",
                        tint = WholesalerTextSecondary,
                        modifier = Modifier.size(20.dp)
                    )
                }

                AnimatedVisibility(visible = tiersExpanded) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(top = 4.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(WholesalerBgLight)
                            .padding(8.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        product.priceTiers.forEach { tier ->
                            val rangeText = if (tier.maxQty != null) "${tier.minQty} – ${tier.maxQty} ${product.unitOfMeasurement}" else "${tier.minQty}+ ${product.unitOfMeasurement}"
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(rangeText, style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
                                Text(formatInr(tier.pricePaise), style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.Bold, color = WholesalerNavyPrimary)
                            }
                        }
                    }
                }
            }

            Spacer(Modifier.height(10.dp))

            // Action Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                OutlinedButton(
                    onClick = onAdjustStock,
                    shape = RoundedCornerShape(8.dp),
                    border = BorderStroke(1.dp, WholesalerNavyPrimary),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Filled.Edit, contentDescription = null, modifier = Modifier.size(14.dp), tint = WholesalerNavyPrimary)
                    Spacer(Modifier.width(6.dp))
                    Text("Adjust Inventory", color = WholesalerNavyPrimary, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

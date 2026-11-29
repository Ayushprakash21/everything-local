package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.Product

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SearchScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var text by remember { mutableStateOf(state.searchQuery) }
    var selectedProduct by remember { mutableStateOf<Product?>(null) }

    val trendingTags = listOf(
        "Sharbati Atta", "Amul Butter", "Tata Salt", "Madhur Sugar", "Pure Ghee",
        "Kachi Ghani Oil", "Fresh Milk", "Basmati Rice", "Paan Corner", "Elaichi Chai"
    )

    val quickCategories = listOf(
        Pair("Kirana & Staples", Icons.Default.ShoppingBag),
        Pair("Fruits & Vegetables", Icons.Default.Eco),
        Pair("Dairy, Bread & Eggs", Icons.Default.BakeryDining),
        Pair("Snacks & Beverages", Icons.Default.Fastfood),
        Pair("Medicines & Care", Icons.Default.LocalPharmacy),
        Pair("Home & Cleaning", Icons.Default.CleaningServices)
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceOffWhite)
    ) {
        // Search Header
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.Default.ArrowBack, contentDescription = "Back", tint = TextDark)
            }

            OutlinedTextField(
                value = text,
                onValueChange = {
                    text = it
                    viewModel.search(it)
                },
                placeholder = { Text("Search groceries, products, kirana...", fontSize = 14.sp) },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = TextMuted) },
                trailingIcon = {
                    if (text.isNotEmpty()) {
                        IconButton(onClick = {
                            text = ""
                            viewModel.search("")
                        }) {
                            Icon(Icons.Default.Clear, contentDescription = "Clear", tint = TextMuted)
                        }
                    }
                },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .clip(RoundedCornerShape(12.dp)),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = ForestGreen,
                    unfocusedBorderColor = DividerColor
                ),
                singleLine = true
            )
        }

        if (text.isBlank()) {
            // Blinkit-style discovery when search box is empty
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(20.dp)
            ) {
                item {
                    Text(
                        "Trending Searches in Indore",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = TextDark
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    OptInFlowRow(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        trendingTags.forEach { tag ->
                            Surface(
                                shape = RoundedCornerShape(20.dp),
                                color = Color.White,
                                border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFE2E8F0)),
                                modifier = Modifier.clickable {
                                    text = tag
                                    viewModel.search(tag)
                                }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(Icons.Default.TrendingUp, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(14.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(tag, fontSize = 13.sp, color = TextDark, fontWeight = FontWeight.Medium)
                                }
                            }
                        }
                    }
                }

                item {
                    Text(
                        "Explore Categories",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = TextDark
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        quickCategories.chunked(2).forEach { rowCats ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                rowCats.forEach { (catName, icon) ->
                                    Card(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clickable {
                                                text = catName
                                                viewModel.search(catName)
                                            },
                                        shape = RoundedCornerShape(14.dp),
                                        colors = CardDefaults.cardColors(containerColor = Color.White),
                                        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .size(36.dp)
                                                    .background(Color(0xFFECFDF5), RoundedCornerShape(10.dp)),
                                                contentAlignment = Alignment.Center
                                            ) {
                                                Icon(icon, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                                            }
                                            Spacer(modifier = Modifier.width(10.dp))
                                            Text(
                                                catName,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = TextDark,
                                                lineHeight = 15.sp
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } else if (state.searchResults.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Default.SearchOff, contentDescription = null, tint = TextMuted, modifier = Modifier.size(48.dp))
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("No matching products found for \"$text\"", color = TextMuted, fontSize = 14.sp)
                    Text("Try searching for Atta, Milk, Salt, or Oil", color = TextMuted, fontSize = 12.sp)
                }
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                contentPadding = PaddingValues(12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(state.searchResults) { product ->
                    val cartItem = state.cart.items.find { it.productId == product.id }
                    ProductCard(
                        product = product,
                        cartQuantity = cartItem?.quantity ?: 0,
                        onAdd = {
                            val sId = product.storeId.ifBlank { product.store?.id ?: "" }
                            if (sId.isNotBlank()) viewModel.addToCart(sId, product.id)
                        },
                        onIncrement = {
                            val sId = product.storeId.ifBlank { product.store?.id ?: "" }
                            if (sId.isNotBlank()) viewModel.addToCart(sId, product.id)
                        },
                        onDecrement = {
                            cartItem?.let { viewModel.removeFromCart(it.id) }
                        },
                        onClick = {
                            selectedProduct = product
                        }
                    )
                }
            }
        }
    }

    selectedProduct?.let { prod ->
        val cartItem = state.cart.items.find { it.productId == prod.id }
        AlertDialog(
            onDismissRequest = { selectedProduct = null },
            title = {
                Text(prod.name, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            },
            text = {
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(prod.category.replace('_', ' ').replaceFirstChar { it.uppercase() }, color = TextMuted, fontSize = 12.sp)
                        Text(Formatters.formatPaise(prod.pricePaise), fontWeight = FontWeight.Bold, color = ForestGreen, fontSize = 16.sp)
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(prod.description ?: "Verified fresh product from local Indore merchant.", fontSize = 13.sp)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val sId = prod.storeId.ifBlank { prod.store?.id ?: "" }
                        if (sId.isNotBlank()) viewModel.addToCart(sId, prod.id)
                        selectedProduct = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                ) {
                    Text(if ((cartItem?.quantity ?: 0) > 0) "Add More (${cartItem?.quantity})" else "Add to Cart")
                }
            },
            dismissButton = {
                TextButton(onClick = { selectedProduct = null }) {
                    Text("Close", color = TextMuted)
                }
            }
        )
    }
}

// FlowRow layout helper for tags
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun OptInFlowRow(
    modifier: Modifier = Modifier,
    horizontalArrangement: Arrangement.Horizontal = Arrangement.Start,
    verticalArrangement: Arrangement.Vertical = Arrangement.Top,
    content: @Composable FlowRowScope.() -> Unit
) {
    FlowRow(
        modifier = modifier,
        horizontalArrangement = horizontalArrangement,
        verticalArrangement = verticalArrangement,
        content = content
    )
}

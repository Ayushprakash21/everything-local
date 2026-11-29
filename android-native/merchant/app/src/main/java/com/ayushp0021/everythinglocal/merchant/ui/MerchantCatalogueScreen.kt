package com.ayushp0021.everythinglocal.merchant.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.Product

enum class StockFilter { ALL, IN_STOCK, LOW_STOCK, OUT_OF_STOCK }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MerchantCatalogueScreen(
    viewModel: MerchantViewModel,
    onNavigateToAddProduct: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf<String?>(null) }
    var selectedStockFilter by remember { mutableStateOf(StockFilter.ALL) }
    var selectedProductToEdit by remember { mutableStateOf<Product?>(null) }

    // Distinct categories extracted from live products
    val categories = remember(state.products) {
        state.products.map { it.category }.filter { it.isNotBlank() }.distinct()
    }

    val filteredProducts = remember(state.products, searchQuery, selectedCategory, selectedStockFilter) {
        state.products.filter { prod ->
            val matchesQuery = searchQuery.isBlank() ||
                    prod.name.contains(searchQuery, ignoreCase = true) ||
                    (prod.brand?.contains(searchQuery, ignoreCase = true) == true) ||
                    (prod.barcode?.contains(searchQuery, ignoreCase = true) == true) ||
                    (prod.sku?.contains(searchQuery, ignoreCase = true) == true)

            val matchesCategory = selectedCategory == null || prod.category.equals(selectedCategory, ignoreCase = true)

            val matchesStock = when (selectedStockFilter) {
                StockFilter.ALL -> true
                StockFilter.IN_STOCK -> prod.stock > 5
                StockFilter.LOW_STOCK -> prod.stock in 1..5
                StockFilter.OUT_OF_STOCK -> prod.stock <= 0
            }

            matchesQuery && matchesCategory && matchesStock
        }
    }

    if (selectedProductToEdit != null) {
        EditProductDialog(
            product = selectedProductToEdit!!,
            onDismiss = { selectedProductToEdit = null },
            onUpdateStock = { newStock ->
                viewModel.updateStock(selectedProductToEdit!!.id, newStock)
            },
            onUpdatePrice = { price, mrp ->
                viewModel.updateProductPrice(selectedProductToEdit!!.id, price, mrp)
            },
            onDelete = {
                viewModel.deleteProduct(selectedProductToEdit!!.id)
            }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            "Store Inventory (${state.products.size})",
                            fontWeight = FontWeight.Bold,
                            fontSize = 17.sp
                        )
                        Text(
                            "${state.store?.name ?: "Merchant Console"} • Real-Time Stock",
                            fontSize = 11.sp,
                            color = TextMuted
                        )
                    }
                },
                actions = {
                    IconButton(onClick = onNavigateToAddProduct) {
                        Icon(Icons.Default.AddCircle, contentDescription = "Add Product", tint = ForestGreen)
                    }
                    IconButton(onClick = { viewModel.loadDashboard() }) {
                        Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ForestGreen)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = onNavigateToAddProduct,
                containerColor = ForestGreen,
                contentColor = Color.White,
                icon = { Icon(Icons.Default.Add, contentDescription = null) },
                text = { Text("Add Product", fontWeight = FontWeight.Bold) }
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
        ) {
            // Search Input Field
            Surface(color = Color.White, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp)) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text("Search by product name, brand, SKU or barcode...", fontSize = 13.sp) },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = TextMuted) },
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                IconButton(onClick = { searchQuery = "" }) {
                                    Icon(Icons.Default.Clear, contentDescription = "Clear", tint = TextMuted)
                                }
                            }
                        },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    // Stock Filter Chips
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        FilterChip(
                            selected = selectedStockFilter == StockFilter.ALL,
                            onClick = { selectedStockFilter = StockFilter.ALL },
                            label = { Text("All (${state.products.size})", fontSize = 11.sp) }
                        )
                        FilterChip(
                            selected = selectedStockFilter == StockFilter.IN_STOCK,
                            onClick = { selectedStockFilter = StockFilter.IN_STOCK },
                            label = { Text("In Stock (${state.products.count { it.stock > 5 }})", fontSize = 11.sp) }
                        )
                        FilterChip(
                            selected = selectedStockFilter == StockFilter.LOW_STOCK,
                            onClick = { selectedStockFilter = StockFilter.LOW_STOCK },
                            label = { Text("Low Stock (${state.products.count { it.stock in 1..5 }})", fontSize = 11.sp) }
                        )
                        FilterChip(
                            selected = selectedStockFilter == StockFilter.OUT_OF_STOCK,
                            onClick = { selectedStockFilter = StockFilter.OUT_OF_STOCK },
                            label = { Text("Out of Stock (${state.products.count { it.stock <= 0 }})", fontSize = 11.sp) }
                        )
                    }

                    // Category Filter Row
                    if (categories.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(6.dp))
                        LazyRow(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            item {
                                FilterChip(
                                    selected = selectedCategory == null,
                                    onClick = { selectedCategory = null },
                                    label = { Text("All Categories", fontSize = 11.sp) }
                                )
                            }
                            items(categories) { cat ->
                                FilterChip(
                                    selected = selectedCategory == cat,
                                    onClick = { selectedCategory = if (selectedCategory == cat) null else cat },
                                    label = { Text(cat, fontSize = 11.sp) }
                                )
                            }
                        }
                    }
                }
            }

            // Products List or Empty States
            if (state.products.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.Inventory2, contentDescription = null, modifier = Modifier.size(64.dp), tint = Color(0xFFCBD5E1))
                        Spacer(modifier = Modifier.height(12.dp))
                        Text("No products in catalogue", fontWeight = FontWeight.Bold, fontSize = 16.sp, color = TextDark)
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            "Scan a barcode or enter product details manually to list items in your store catalogue.",
                            fontSize = 12.sp,
                            color = TextMuted,
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 24.dp)
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(
                            onClick = onNavigateToAddProduct,
                            colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Add First Product", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            } else if (filteredProducts.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.FilterListOff, contentDescription = null, modifier = Modifier.size(48.dp), tint = Color(0xFFCBD5E1))
                        Spacer(modifier = Modifier.height(10.dp))
                        Text("No matching products found", fontWeight = FontWeight.Bold, fontSize = 15.sp, color = TextDark)
                        Text("Try adjusting your search query or stock filters.", fontSize = 12.sp, color = TextMuted)
                        Spacer(modifier = Modifier.height(12.dp))
                        TextButton(onClick = {
                            searchQuery = ""
                            selectedCategory = null
                            selectedStockFilter = StockFilter.ALL
                        }) {
                            Text("Reset All Filters")
                        }
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    items(filteredProducts, key = { it.id }) { product ->
                        ProductCatalogueItemCard(
                            product = product,
                            onEdit = { selectedProductToEdit = product },
                            onQuickRestock = { units -> viewModel.quickRestock(product.id, units) },
                            onToggleAvailability = { isAvail -> viewModel.toggleProductAvailability(product.id, isAvail) }
                        )
                    }
                    item {
                        Spacer(modifier = Modifier.height(80.dp))
                    }
                }
            }
        }
    }
}

@Composable
fun ProductCatalogueItemCard(
    product: Product,
    onEdit: () -> Unit,
    onQuickRestock: (Int) -> Unit,
    onToggleAvailability: (Boolean) -> Unit
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onEdit() }
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Product Thumbnail
                Box(
                    modifier = Modifier
                        .size(56.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xFFF1F5F9)),
                    contentAlignment = Alignment.Center
                ) {
                    if (!product.imageUrl.isNullOrBlank()) {
                        AsyncImage(
                            model = product.imageUrl,
                            contentDescription = product.name,
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Crop
                        )
                    } else {
                        Icon(Icons.Default.ShoppingBag, contentDescription = null, tint = TextMuted, modifier = Modifier.size(28.dp))
                    }
                }

                Spacer(modifier = Modifier.width(12.dp))

                // Product Info
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        product.name,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                        color = Color(0xFF0B1F3B)
                    )
                    Text(
                        "${product.brand ?: "Generic"} • ${product.packageSize ?: "Standard"} • ${product.category}",
                        fontSize = 11.sp,
                        color = TextMuted
                    )

                    Spacer(modifier = Modifier.height(4.dp))

                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            Formatters.formatPaise(product.pricePaise),
                            fontWeight = FontWeight.Black,
                            fontSize = 14.sp,
                            color = Color(0xFF0B1F3B)
                        )
                        if (product.mrpPaise > product.pricePaise) {
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                "MRP ${Formatters.formatPaise(product.mrpPaise)}",
                                fontSize = 11.sp,
                                color = TextMuted,
                                style = androidx.compose.ui.text.TextStyle(textDecoration = androidx.compose.ui.text.style.TextDecoration.LineThrough)
                            )
                        }
                    }
                }

                // Status & Stock Pill
                Column(horizontalAlignment = Alignment.End) {
                    Surface(
                        color = when {
                            product.stock <= 0 -> Color(0xFFFEE2E2)
                            product.stock <= 5 -> Color(0xFFFEF3C7)
                            else -> Color(0xFFDCFCE7)
                        },
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            when {
                                product.stock <= 0 -> "OUT OF STOCK"
                                product.stock <= 5 -> "LOW: ${product.stock}"
                                else -> "${product.stock} IN STOCK"
                            },
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            color = when {
                                product.stock <= 0 -> Color(0xFFDC2626)
                                product.stock <= 5 -> AmberDark
                                else -> ForestGreen
                            },
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }

                    Spacer(modifier = Modifier.height(4.dp))
                    IconButton(onClick = onEdit, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.Edit, contentDescription = "Edit", tint = ForestGreen, modifier = Modifier.size(16.dp))
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
            HorizontalDivider(color = Color(0xFFF8FAFC))
            Spacer(modifier = Modifier.height(8.dp))

            // Action Row: Quick restock buttons & availability toggle
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = { onQuickRestock(10) },
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier.height(30.dp)
                    ) {
                        Text("+10 Stock", fontSize = 11.sp)
                    }
                    OutlinedButton(
                        onClick = { onQuickRestock(50) },
                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier.height(30.dp)
                    ) {
                        Text("+50 Stock", fontSize = 11.sp)
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        if (product.isAvailable) "Active" else "Hidden",
                        fontSize = 11.sp,
                        color = if (product.isAvailable) ForestGreen else TextMuted,
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Switch(
                        checked = product.isAvailable,
                        onCheckedChange = onToggleAvailability,
                        modifier = Modifier.height(24.dp),
                        colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                    )
                }
            }
        }
    }
}

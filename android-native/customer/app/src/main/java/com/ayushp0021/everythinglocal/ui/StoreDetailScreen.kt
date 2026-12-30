package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.Verified
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.ErrorStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.LoadingView
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.data.CustomerLogic
import com.ayushp0021.everythinglocal.ui.components.CustomerProductCard
import com.ayushp0021.everythinglocal.ui.components.categoryDisplayName
import com.ayushp0021.everythinglocal.ui.components.categoryIcon

@Composable
fun StoreDetailScreen(
    storeId: String,
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onProductClick: (Product) -> Unit,
    onRequireAuth: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    var selectedCategory by remember { mutableStateOf("all") }

    LaunchedEffect(storeId) {
        viewModel.openStoreDetail(storeId)
    }

    val store = state.selectedStore
    val allProducts = remember(store) {
        store?.let { (it.products + it.sampleProducts).distinctBy { p -> p.id } } ?: emptyList()
    }
    val categories = remember(allProducts) { CustomerLogic.buildProductCategories(allProducts) }
    val filteredProducts = remember(allProducts, selectedCategory) {
        if (selectedCategory == "all") allProducts
        else allProducts.filter { it.category.equals(selectedCategory, ignoreCase = true) }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("store_detail_back")
                ) {
                    Icon(
                        Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Back",
                        tint = EveryBazaarColors.Navy
                    )
                }
                Text(
                    text = store?.name ?: "Store Details",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy,
                    maxLines = 1
                )
            }
        }

        when {
            state.isStoreDetailLoading && store == null -> LoadingView("Loading store catalog...")
            !state.storeDetailError.isNullOrBlank() && store == null -> ErrorStateView(
                message = state.storeDetailError ?: "Unable to load store.",
                onRetry = { viewModel.openStoreDetail(storeId) }
            )
            store != null -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp, 14.dp, 16.dp, 110.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    // Store Header Card
                    item {
                        Card(
                            shape = EveryBazaarShapes.large,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                        ) {
                            Column(
                                modifier = Modifier.padding(16.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Surface(
                                        color = EveryBazaarColors.SuccessBg,
                                        shape = EveryBazaarShapes.medium,
                                        modifier = Modifier.size(52.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                imageVector = categoryIcon(store.category),
                                                contentDescription = store.category,
                                                tint = EveryBazaarColors.WholesaleForest,
                                                modifier = Modifier.size(28.dp)
                                            )
                                        }
                                    }
                                    Spacer(modifier = Modifier.width(12.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Text(
                                                text = store.name,
                                                style = MaterialTheme.typography.titleMedium,
                                                color = EveryBazaarColors.Navy
                                            )
                                            if (store.isVerified) {
                                                Spacer(modifier = Modifier.width(4.dp))
                                                Icon(
                                                    Icons.Default.Verified,
                                                    contentDescription = "Verified",
                                                    tint = EveryBazaarColors.SuccessGreen,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        }
                                        Text(
                                            text = categoryDisplayName(store.category),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.TextSecondary
                                        )
                                    }
                                }

                                if (!store.description.isNullOrBlank()) {
                                    Text(
                                        text = store.description ?: "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.TextSecondary
                                    )
                                }

                                if (store.addressLine.isNotBlank()) {
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Icon(
                                            Icons.Default.LocationOn,
                                            contentDescription = null,
                                            tint = EveryBazaarColors.TextSecondary,
                                            modifier = Modifier.size(15.dp)
                                        )
                                        Spacer(modifier = Modifier.width(4.dp))
                                        Text(
                                            text = "${store.addressLine}, ${store.city} ${store.pincode}".trim(),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = EveryBazaarColors.TextSecondary
                                        )
                                    }
                                }

                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Surface(
                                        color = EveryBazaarColors.WarningBg,
                                        shape = RoundedCornerShape(6.dp)
                                    ) {
                                        Row(
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Icon(
                                                Icons.Default.Star,
                                                contentDescription = null,
                                                tint = EveryBazaarColors.AccentGoldHover,
                                                modifier = Modifier.size(13.dp)
                                            )
                                            Spacer(modifier = Modifier.width(3.dp))
                                            Text(
                                                text = "${String.format("%.1f", store.rating)} (${store.reviewCount})",
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = EveryBazaarColors.Navy
                                            )
                                        }
                                    }
                                    Surface(
                                        color = if (store.isOpen) EveryBazaarColors.SuccessBg else EveryBazaarColors.ErrorBg,
                                        shape = RoundedCornerShape(6.dp)
                                    ) {
                                        Text(
                                            text = if (store.isOpen) "Open Now" else "Closed",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (store.isOpen) EveryBazaarColors.WholesaleForest else EveryBazaarColors.Error,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                        )
                                    }
                                    if (store.isPickupAvailable) {
                                        Surface(
                                            color = EveryBazaarColors.InfoBg,
                                            shape = RoundedCornerShape(6.dp)
                                        ) {
                                            Text(
                                                text = "Store Pickup",
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = EveryBazaarColors.DeliveryBlue,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Category chips within store
                    if (categories.size > 2) {
                        item {
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(categories) { cat ->
                                    FilterChip(
                                        selected = selectedCategory == cat,
                                        onClick = { selectedCategory = cat },
                                        label = { Text(categoryDisplayName(cat)) },
                                        colors = FilterChipDefaults.filterChipColors(
                                            selectedContainerColor = EveryBazaarColors.Navy,
                                            selectedLabelColor = EveryBazaarColors.White
                                        )
                                    )
                                }
                            }
                        }
                    }

                    item {
                        Text(
                            text = "Catalog (${filteredProducts.size})",
                            style = MaterialTheme.typography.titleMedium,
                            color = EveryBazaarColors.Navy
                        )
                    }

                    if (filteredProducts.isEmpty()) {
                        item {
                            EmptyStateView(
                                title = "No products listed",
                                description = "This store has not published items in this category yet."
                            )
                        }
                    } else {
                        items(filteredProducts.chunked(2)) { pair ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                pair.forEach { product ->
                                    val productWithStore = if (product.storeId.isBlank()) {
                                        product.copy(storeId = store.id, store = store)
                                    } else product.copy(store = product.store ?: store)
                                    Box(modifier = Modifier.weight(1f)) {
                                        CustomerProductCard(
                                            product = productWithStore,
                                            quantity = state.getItemQuantity(productWithStore.id),
                                            isWishlisted = productWithStore.id in state.wishlistIds,
                                            onCardClick = { onProductClick(productWithStore) },
                                            onToggleWishlist = { viewModel.toggleWishlist(productWithStore) },
                                            onAddClick = {
                                                viewModel.addToCart(store.id, productWithStore.id, 1, onRequireAuth)
                                            },
                                            onQuantityChange = { qty ->
                                                viewModel.updateCartQuantity(store.id, productWithStore.id, qty, onRequireAuth)
                                            }
                                        )
                                    }
                                }
                                if (pair.size == 1) Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }
        }
    }
}

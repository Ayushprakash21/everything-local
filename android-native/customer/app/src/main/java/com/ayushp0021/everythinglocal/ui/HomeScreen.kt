package com.ayushp0021.everythinglocal.ui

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
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.ErrorStateView
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.ui.components.CustomerProductCard
import com.ayushp0021.everythinglocal.ui.components.StoreDiscoveryCard
import com.ayushp0021.everythinglocal.ui.components.categoryDisplayName
import com.ayushp0021.everythinglocal.ui.components.categoryIcon

private val homeCategories = listOf(
    "all", "grocery", "dairy", "bakery", "pharmacy", "snacks", "beverages", "household"
)

@Composable
fun HomeScreen(
    viewModel: CustomerViewModel,
    onNavigateToSearch: () -> Unit,
    onNavigateToCart: () -> Unit,
    onNavigateToStore: (String) -> Unit,
    onNavigateToProduct: (Product) -> Unit,
    onNavigateToNotifications: () -> Unit,
    onNavigateToWishlist: () -> Unit,
    onRequireAuth: () -> Unit,
    onOpenLocationPicker: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()

    val featuredProducts = remember(state.stores, state.searchResults) {
        val fromStores = state.stores.flatMap { it.sampleProducts + it.products }
        (if (fromStores.isNotEmpty()) fromStores else state.searchResults).distinctBy { it.id }.take(10)
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground),
        contentPadding = PaddingValues(bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Web-matched Header
        item {
            Surface(
                color = EveryBazaarColors.White,
                shadowElevation = 2.dp,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .clickable(onClick = onOpenLocationPicker)
                                .testTag("home_location_selector")
                        ) {
                            CustomerBrandLogo(variant = LogoVariant.COMPACT)
                            Spacer(modifier = Modifier.height(6.dp))
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(
                                    Icons.Default.LocationOn,
                                    contentDescription = "Delivery location",
                                    tint = EveryBazaarColors.AccentGoldHover,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(
                                    text = state.selectedLocation.locality.ifBlank { state.selectedLocation.name.ifBlank { "Select Location" } },
                                    style = MaterialTheme.typography.titleSmall,
                                    color = EveryBazaarColors.Navy,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Icon(
                                    Icons.Default.KeyboardArrowDown,
                                    contentDescription = "Change location",
                                    tint = EveryBazaarColors.TextSecondary,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                            state.serviceability?.estimatedDeliveryText?.takeIf { it.isNotBlank() }?.let { eta ->
                                Text(
                                    text = "ETA $eta",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = EveryBazaarColors.WholesaleForest
                                )
                            }
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(
                                onClick = onNavigateToWishlist,
                                modifier = Modifier.testTag("home_wishlist_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.FavoriteBorder,
                                    contentDescription = "Wishlist",
                                    tint = EveryBazaarColors.Navy
                                )
                            }
                            BadgedBox(
                                badge = {
                                    if (state.notifications.isNotEmpty()) {
                                        Badge(containerColor = EveryBazaarColors.AccentGold) {
                                            Text(
                                                text = state.notifications.size.coerceAtMost(99).toString(),
                                                color = EveryBazaarColors.Navy,
                                                fontSize = 10.sp
                                            )
                                        }
                                    }
                                }
                            ) {
                                IconButton(
                                    onClick = onNavigateToNotifications,
                                    modifier = Modifier.testTag("home_notifications_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Outlined.Notifications,
                                        contentDescription = "Notifications",
                                        tint = EveryBazaarColors.Navy
                                    )
                                }
                            }
                            BadgedBox(
                                badge = {
                                    if (state.totalCartItems > 0) {
                                        Badge(containerColor = EveryBazaarColors.WholesaleForest) {
                                            Text(
                                                text = state.totalCartItems.toString(),
                                                color = EveryBazaarColors.White,
                                                fontSize = 10.sp
                                            )
                                        }
                                    }
                                }
                            ) {
                                IconButton(
                                    onClick = onNavigateToCart,
                                    modifier = Modifier.testTag("home_cart_button")
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.ShoppingCart,
                                        contentDescription = "Cart",
                                        tint = EveryBazaarColors.Navy
                                    )
                                }
                            }
                        }
                    }

                    // Search Shortcut Bar
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp)
                            .clickable(onClick = onNavigateToSearch)
                            .testTag("home_search_bar"),
                        shape = EveryBazaarShapes.medium,
                        color = EveryBazaarColors.SurfaceSubtle,
                        border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Default.Search,
                                contentDescription = "Search",
                                tint = EveryBazaarColors.TextSecondary,
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = "Search groceries, dairy, bakery, stores...",
                                style = MaterialTheme.typography.bodyMedium,
                                color = EveryBazaarColors.TextMuted
                            )
                        }
                    }
                }
            }
        }

        // Session expired banner if applicable
        if (!state.sessionExpiredBanner.isNullOrBlank()) {
            item {
                Surface(
                    color = EveryBazaarColors.WarningBg,
                    shape = EveryBazaarShapes.medium,
                    border = BorderStroke(1.dp, EveryBazaarColors.Warning.copy(alpha = 0.4f)),
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(Icons.Default.Info, contentDescription = null, tint = EveryBazaarColors.Warning)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = state.sessionExpiredBanner ?: "",
                            style = MaterialTheme.typography.bodySmall,
                            color = EveryBazaarColors.Navy,
                            modifier = Modifier.weight(1f)
                        )
                        TextButton(onClick = onRequireAuth) {
                            Text("Sign In", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Hero Banner
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .background(
                        Brush.horizontalGradient(
                            colors = listOf(EveryBazaarColors.DeepDark, EveryBazaarColors.Navy)
                        ),
                        shape = EveryBazaarShapes.large
                    )
                    .padding(18.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Surface(
                            color = EveryBazaarColors.AccentGold,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = "HYPERLOCAL MARKETPLACE",
                                color = EveryBazaarColors.Navy,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = "Everyday essentials from stores near you",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                            color = EveryBazaarColors.White
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Combine multiple stores in one basket with live delivery quotes.",
                            style = MaterialTheme.typography.bodySmall,
                            color = EveryBazaarColors.TextMuted
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Surface(
                        color = EveryBazaarColors.White.copy(alpha = 0.12f),
                        shape = CircleShape,
                        modifier = Modifier.size(56.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                Icons.Default.LocalShipping,
                                contentDescription = null,
                                tint = EveryBazaarColors.AccentGold,
                                modifier = Modifier.size(28.dp)
                            )
                        }
                    }
                }
            }
        }

        // Category Filter Row
        item {
            LazyRow(
                contentPadding = PaddingValues(horizontal = 16.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(homeCategories) { cat ->
                    val selected = state.selectedCategory == cat
                    FilterChip(
                        selected = selected,
                        onClick = { viewModel.loadNearbyStores(cat) },
                        label = { Text(categoryDisplayName(cat), fontWeight = FontWeight.SemiBold) },
                        leadingIcon = {
                            Icon(
                                imageVector = categoryIcon(cat),
                                contentDescription = null,
                                modifier = Modifier.size(16.dp)
                            )
                        },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = EveryBazaarColors.Navy,
                            selectedLabelColor = EveryBazaarColors.White,
                            selectedLeadingIconColor = EveryBazaarColors.AccentGold,
                            containerColor = EveryBazaarColors.White,
                            labelColor = EveryBazaarColors.Navy
                        ),
                        modifier = Modifier.testTag("home_category_$cat")
                    )
                }
            }
        }

        // Recently Viewed horizontal rail (local device history)
        if (state.recentlyViewed.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "Recently Viewed",
                            style = MaterialTheme.typography.titleMedium,
                            color = EveryBazaarColors.Navy
                        )
                        TextButton(onClick = onNavigateToWishlist) {
                            Text("View All", color = EveryBazaarColors.WholesaleForest)
                        }
                    }
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        items(state.recentlyViewed.take(8), key = { "recent_${it.id}" }) { product ->
                            Box(modifier = Modifier.width(168.dp)) {
                                CustomerProductCard(
                                    product = product,
                                    quantity = state.getItemQuantity(product.id),
                                    isWishlisted = product.id in state.wishlistIds,
                                    onCardClick = { onNavigateToProduct(product) },
                                    onToggleWishlist = { viewModel.toggleWishlist(product) },
                                    onAddClick = {
                                        viewModel.addToCart(product.storeId, product.id, 1, onRequireAuth)
                                    },
                                    onQuantityChange = { qty ->
                                        viewModel.updateCartQuantity(product.storeId, product.id, qty, onRequireAuth)
                                    }
                                )
                            }
                        }
                    }
                }
            }
        }

        // Nearby Stores Section
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Nearby Stores (${state.stores.size})",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy
                )
                TextButton(
                    onClick = { viewModel.loadNearbyStores() },
                    modifier = Modifier.testTag("home_refresh_stores_button")
                ) {
                    Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Refresh")
                }
            }
        }

        when {
            state.isLoading && state.stores.isEmpty() -> {
                item {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(32.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        CircularProgressIndicator(color = EveryBazaarColors.Navy)
                    }
                }
            }
            !state.homeError.isNullOrBlank() && state.stores.isEmpty() -> {
                item {
                    ErrorStateView(
                        title = "Couldn't load nearby stores",
                        message = state.homeError ?: "Please check your connection.",
                        onRetry = { viewModel.loadNearbyStores() }
                    )
                }
            }
            state.stores.isEmpty() -> {
                item {
                    EmptyStateView(
                        title = "No stores found nearby",
                        description = "Try switching category or selecting another delivery location.",
                        actionLabel = "Change Location",
                        onAction = onOpenLocationPicker
                    )
                }
            }
            else -> {
                items(state.stores, key = { it.id }) { store ->
                    StoreDiscoveryCard(
                        store = store,
                        onClick = { onNavigateToStore(store.id) },
                        modifier = Modifier.padding(horizontal = 16.dp)
                    )
                }
            }
        }

        // Featured Products Grid
        if (featuredProducts.isNotEmpty()) {
            item {
                Text(
                    text = "Popular Around You",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp)
                )
            }
            items(featuredProducts.chunked(2)) { pair ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    pair.forEach { product ->
                        Box(modifier = Modifier.weight(1f)) {
                            CustomerProductCard(
                                product = product,
                                quantity = state.getItemQuantity(product.id),
                                isWishlisted = product.id in state.wishlistIds,
                                onCardClick = { onNavigateToProduct(product) },
                                onToggleWishlist = { viewModel.toggleWishlist(product) },
                                onAddClick = {
                                    viewModel.addToCart(product.storeId, product.id, 1, onRequireAuth)
                                },
                                onQuantityChange = { qty ->
                                    viewModel.updateCartQuantity(product.storeId, product.id, qty, onRequireAuth)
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

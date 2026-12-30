package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.History
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.ui.components.CustomerProductCard

@Composable
fun WishlistAndRecentScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onProductClick: (Product) -> Unit,
    onRequireAuth: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    var activeTab by remember { mutableIntStateOf(0) } // 0 = Wishlist, 1 = Recently Viewed

    val activeList = if (activeTab == 0) state.wishlist else state.recentlyViewed

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Column {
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
                            modifier = Modifier.testTag("wishlist_back_button")
                        ) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                        }
                        Text(
                            text = "Saved & Recent",
                            style = MaterialTheme.typography.titleMedium,
                            color = EveryBazaarColors.Navy
                        )
                    }
                    if (activeList.isNotEmpty()) {
                        TextButton(
                            onClick = {
                                if (activeTab == 0) viewModel.clearWishlist()
                                else viewModel.clearRecentlyViewed()
                            },
                            modifier = Modifier.testTag("wishlist_clear_button")
                        ) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Clear", color = EveryBazaarColors.Error)
                        }
                    }
                }

                TabRow(
                    selectedTabIndex = activeTab,
                    containerColor = EveryBazaarColors.White,
                    contentColor = EveryBazaarColors.Navy
                ) {
                    Tab(
                        selected = activeTab == 0,
                        onClick = { activeTab = 0 },
                        text = { Text("Wishlist (${state.wishlist.size})") },
                        modifier = Modifier.testTag("tab_wishlist")
                    )
                    Tab(
                        selected = activeTab == 1,
                        onClick = { activeTab = 1 },
                        text = { Text("Recently Viewed (${state.recentlyViewed.size})") },
                        modifier = Modifier.testTag("tab_recently_viewed")
                    )
                }
            }
        }

        Surface(
            color = EveryBazaarColors.InfoBg,
            shape = RoundedCornerShape(8.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 10.dp)
        ) {
            Text(
                text = "Stored locally on this device (wishlist and viewing history are not synced to the server yet).",
                style = MaterialTheme.typography.bodySmall,
                color = EveryBazaarColors.Navy,
                fontSize = 11.sp,
                modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
            )
        }

        if (activeList.isEmpty()) {
            EmptyStateView(
                icon = if (activeTab == 0) Icons.Outlined.FavoriteBorder else Icons.Outlined.History,
                title = if (activeTab == 0) "Your wishlist is empty" else "No recently viewed items",
                description = if (activeTab == 0) {
                    "Tap the heart icon on any product to save it here for later."
                } else {
                    "Products you open will appear here automatically."
                }
            )
        } else {
            LazyColumn(
                contentPadding = PaddingValues(16.dp, 4.dp, 16.dp, 110.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(activeList.chunked(2)) { pair ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        pair.forEach { product ->
                            Box(modifier = Modifier.weight(1f)) {
                                CustomerProductCard(
                                    product = product,
                                    quantity = state.getItemQuantity(product.id),
                                    isWishlisted = product.id in state.wishlistIds,
                                    onCardClick = { onProductClick(product) },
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
}

package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.designsystem.components.ErrorStateView
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.ui.components.CustomerProductCard
import com.ayushp0021.everythinglocal.ui.components.categoryDisplayName

private val searchCategories = listOf(
    "all", "grocery", "dairy", "bakery", "pharmacy", "snacks", "beverages", "personal care", "household"
)

@Composable
fun SearchScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onProductClick: (Product) -> Unit,
    onRequireAuth: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()

    val sortedResults = remember(state.searchResults, state.searchSort) {
        when (state.searchSort) {
            SearchSortOption.RELEVANCE -> state.searchResults
            SearchSortOption.PRICE_LOW -> state.searchResults.sortedBy { it.pricePaise }
            SearchSortOption.PRICE_HIGH -> state.searchResults.sortedByDescending { it.pricePaise }
            SearchSortOption.AVAILABLE -> state.searchResults.sortedByDescending { it.isAvailable && it.stock > 0 }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        // Search Header
        Surface(color = EveryBazaarColors.White, shadowElevation = 2.dp) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    IconButton(
                        onClick = onBack,
                        modifier = Modifier.testTag("search_back_button")
                    ) {
                        Icon(
                            Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = "Back",
                            tint = EveryBazaarColors.Navy
                        )
                    }
                    OutlinedTextField(
                        value = state.searchQuery,
                        onValueChange = { viewModel.onSearchQueryChanged(it) },
                        placeholder = { Text("Search products or categories...") },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                        trailingIcon = {
                            if (state.searchQuery.isNotEmpty()) {
                                IconButton(onClick = { viewModel.onSearchQueryChanged("") }) {
                                    Icon(Icons.Default.Close, contentDescription = "Clear search")
                                }
                            }
                        },
                        singleLine = true,
                        shape = EveryBazaarShapes.medium,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("search_input_field")
                    )
                }

                // Category chips
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(searchCategories) { cat ->
                        FilterChip(
                            selected = state.searchCategory == cat,
                            onClick = { viewModel.onSearchCategoryChanged(cat) },
                            label = { Text(categoryDisplayName(cat)) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = EveryBazaarColors.Navy,
                                selectedLabelColor = EveryBazaarColors.White
                            ),
                            modifier = Modifier.testTag("search_category_$cat")
                        )
                    }
                }

                // Sort options
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(SearchSortOption.entries) { option ->
                        val selected = state.searchSort == option
                        AssistChip(
                            onClick = { viewModel.onSearchSortChanged(option) },
                            label = {
                                Text(
                                    option.label,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal
                                )
                            },
                            colors = AssistChipDefaults.assistChipColors(
                                containerColor = if (selected) EveryBazaarColors.AccentGold.copy(alpha = 0.25f) else EveryBazaarColors.SurfaceSubtle,
                                labelColor = EveryBazaarColors.Navy
                            )
                        )
                    }
                }
            }
        }

        when {
            state.isSearching && state.searchResults.isEmpty() -> {
                Box(
                    modifier = Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center
                ) {
                    CircularProgressIndicator(color = EveryBazaarColors.Navy)
                }
            }
            !state.searchError.isNullOrBlank() && state.searchResults.isEmpty() -> {
                ErrorStateView(
                    message = state.searchError ?: "Search failed.",
                    onRetry = { viewModel.performSearch(state.searchQuery, state.searchCategory) }
                )
            }
            sortedResults.isEmpty() -> {
                EmptyStateView(
                    title = "No matching products",
                    description = "Try a different keyword or switch the category filter.",
                    actionLabel = "Reset Filters",
                    onAction = {
                        viewModel.onSearchCategoryChanged("all")
                        viewModel.onSearchQueryChanged("")
                    }
                )
            }
            else -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 110.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    item {
                        Text(
                            text = "${sortedResults.size} result(s)",
                            style = MaterialTheme.typography.labelLarge,
                            color = EveryBazaarColors.TextSecondary
                        )
                    }
                    items(sortedResults.chunked(2)) { pair ->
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
}

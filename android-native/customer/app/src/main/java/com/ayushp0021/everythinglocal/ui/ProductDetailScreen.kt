package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.ImageUrlResolver
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.data.CustomerLogic
import com.ayushp0021.everythinglocal.ui.components.CustomerQuantityStepper
import com.ayushp0021.everythinglocal.ui.components.categoryDisplayName
import com.ayushp0021.everythinglocal.ui.components.categoryIcon

@Composable
fun ProductDetailScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onOpenStore: (String) -> Unit,
    onOpenCart: () -> Unit,
    onRequireAuth: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    val product = state.selectedProduct
    var showZoomDialog by remember { mutableStateOf(false) }

    if (product == null) {
        Column(modifier = Modifier.fillMaxSize()) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
            }
            EmptyStateView(
                title = "Product unavailable",
                description = "Please return to the catalog and pick another item."
            )
        }
        return
    }

    val resolvedImage = ImageUrlResolver.resolve(product.imageUrl)
    // Only display real product image URLs (never fabricate extra gallery URLs)
    val galleryUrls = remember(resolvedImage) {
        if (!resolvedImage.isNullOrBlank()) listOf(resolvedImage) else emptyList()
    }
    val pagerState = rememberPagerState(pageCount = { galleryUrls.size.coerceAtLeast(1) })
    val discountPct = CustomerLogic.calculateDiscountPercent(product.mrpPaise, product.pricePaise)
    val savingsPaise = CustomerLogic.calculateSavingsPaise(product.mrpPaise, product.pricePaise)
    val isWishlisted = product.id in state.wishlistIds
    val quantity = state.getItemQuantity(product.id)
    val isOutOfStock = !product.isAvailable || product.stock == 0

    val relatedProducts = remember(product.id, state.searchResults, state.stores) {
        val pool = (state.searchResults + state.stores.flatMap { it.sampleProducts + it.products })
            .distinctBy { it.id }
        pool.filter { it.id != product.id && (it.storeId == product.storeId || it.category == product.category) }
            .take(6)
    }

    if (showZoomDialog && resolvedImage != null) {
        Dialog(onDismissRequest = { showZoomDialog = false }) {
            Surface(
                shape = EveryBazaarShapes.large,
                color = EveryBazaarColors.White
            ) {
                Box(modifier = Modifier.fillMaxWidth().aspectRatio(1f)) {
                    AsyncImage(
                        model = resolvedImage,
                        contentDescription = product.name,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier.fillMaxSize().padding(16.dp)
                    )
                    IconButton(
                        onClick = { showZoomDialog = false },
                        modifier = Modifier.align(Alignment.TopEnd)
                    ) {
                        Icon(Icons.Default.Close, contentDescription = "Close zoom")
                    }
                }
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        // Top App Bar
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("product_detail_back")
                ) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                }
                Text(
                    text = categoryDisplayName(product.category),
                    style = MaterialTheme.typography.titleSmall,
                    color = EveryBazaarColors.TextSecondary
                )
                IconButton(
                    onClick = { viewModel.toggleWishlist(product) },
                    modifier = Modifier.testTag("product_detail_wishlist")
                ) {
                    Icon(
                        imageVector = if (isWishlisted) Icons.Default.Favorite else Icons.Outlined.FavoriteBorder,
                        contentDescription = if (isWishlisted) "Remove from wishlist" else "Save to wishlist",
                        tint = if (isWishlisted) EveryBazaarColors.Error else EveryBazaarColors.Navy
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Image Gallery Pager
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(290.dp)
                    .background(EveryBazaarColors.White)
            ) {
                HorizontalPager(
                    state = pagerState,
                    modifier = Modifier.fillMaxSize()
                ) { page ->
                    val url = galleryUrls.getOrNull(page)
                    if (!url.isNullOrBlank()) {
                        AsyncImage(
                            model = url,
                            contentDescription = product.name,
                            contentScale = ContentScale.Fit,
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(20.dp)
                                .clickable { showZoomDialog = true }
                        )
                    } else {
                        Box(
                            modifier = Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = categoryIcon(product.category),
                                contentDescription = product.name,
                                tint = EveryBazaarColors.TextMuted,
                                modifier = Modifier.size(84.dp)
                            )
                        }
                    }
                }

                if (discountPct > 0) {
                    Surface(
                        color = EveryBazaarColors.AccentGold,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(14.dp)
                    ) {
                        Text(
                            text = "$discountPct% OFF",
                            color = EveryBazaarColors.Navy,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                        )
                    }
                }

                if (galleryUrls.size > 1) {
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .padding(bottom = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        repeat(galleryUrls.size) { idx ->
                            Box(
                                modifier = Modifier
                                    .size(if (pagerState.currentPage == idx) 10.dp else 7.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (pagerState.currentPage == idx) EveryBazaarColors.Navy
                                        else EveryBazaarColors.BorderDefault
                                    )
                            )
                        }
                    }
                }
            }

            // Details Card
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                shape = EveryBazaarShapes.large,
                colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (!product.brand.isNullOrBlank()) {
                            Surface(color = EveryBazaarColors.SurfaceSubtle, shape = RoundedCornerShape(6.dp)) {
                                Text(
                                    text = product.brand ?: "",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = EveryBazaarColors.Navy,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                        }
                        if (!product.packageSize.isNullOrBlank()) {
                            Surface(color = EveryBazaarColors.InfoBg, shape = RoundedCornerShape(6.dp)) {
                                Text(
                                    text = product.packageSize ?: "",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    color = EveryBazaarColors.DeliveryBlue,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                        }
                        Surface(
                            color = if (isOutOfStock) EveryBazaarColors.ErrorBg else EveryBazaarColors.SuccessBg,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = if (isOutOfStock) "Out of Stock" else "In Stock (${product.stock})",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (isOutOfStock) EveryBazaarColors.Error else EveryBazaarColors.WholesaleForest,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                            )
                        }
                    }

                    Text(
                        text = product.name,
                        style = MaterialTheme.typography.titleLarge,
                        color = EveryBazaarColors.Navy
                    )

                    // Price & Savings
                    Surface(
                        color = EveryBazaarColors.SurfaceSubtle,
                        shape = EveryBazaarShapes.medium,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = Formatters.formatPaise(product.pricePaise),
                                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.ExtraBold),
                                    color = EveryBazaarColors.Navy
                                )
                                if (product.mrpPaise > product.pricePaise) {
                                    Text(
                                        text = "MRP ${Formatters.formatPaise(product.mrpPaise)}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.TextMuted,
                                        textDecoration = TextDecoration.LineThrough
                                    )
                                }
                            }
                            if (savingsPaise > 0) {
                                Surface(
                                    color = EveryBazaarColors.SuccessBg,
                                    shape = RoundedCornerShape(8.dp)
                                ) {
                                    Text(
                                        text = "You save ${Formatters.formatPaise(savingsPaise)}",
                                        color = EveryBazaarColors.WholesaleForest,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 12.sp,
                                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                                    )
                                }
                            }
                        }
                    }

                    if (!product.description.isNullOrBlank()) {
                        Text("Description", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                        Text(
                            text = product.description ?: "",
                            style = MaterialTheme.typography.bodyMedium,
                            color = EveryBazaarColors.TextSecondary
                        )
                    }

                    if (!product.sku.isNullOrBlank()) {
                        Text(
                            text = "SKU: ${product.sku}",
                            style = MaterialTheme.typography.labelSmall,
                            color = EveryBazaarColors.TextMuted
                        )
                    }
                }
            }

            // Store Attribution Card
            if (product.storeId.isNotBlank()) {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp)
                        .clickable { onOpenStore(product.storeId) },
                    shape = EveryBazaarShapes.large,
                    colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White),
                    border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault)
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            Icons.Default.Storefront,
                            contentDescription = null,
                            tint = EveryBazaarColors.WholesaleForest,
                            modifier = Modifier.size(28.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = product.store?.name ?: "Visit Store",
                                style = MaterialTheme.typography.titleSmall,
                                color = EveryBazaarColors.Navy
                            )
                            Text(
                                text = "Tap to browse full store catalog",
                                style = MaterialTheme.typography.bodySmall,
                                color = EveryBazaarColors.TextSecondary
                            )
                        }
                        Icon(Icons.Default.ChevronRight, contentDescription = "Open store")
                    }
                }
            }

            // Similar products
            if (relatedProducts.isNotEmpty()) {
                Text(
                    text = "More Like This",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy,
                    modifier = Modifier.padding(horizontal = 16.dp)
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    relatedProducts.take(2).forEach { rel ->
                        Card(
                            modifier = Modifier
                                .weight(1f)
                                .clickable { viewModel.openProductDetail(rel) },
                            shape = EveryBazaarShapes.medium,
                            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text(rel.name, style = MaterialTheme.typography.titleSmall, maxLines = 2, color = EveryBazaarColors.Navy)
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(
                                    Formatters.formatPaise(rel.pricePaise),
                                    fontWeight = FontWeight.Bold,
                                    color = EveryBazaarColors.WholesaleForest
                                )
                            }
                        }
                    }
                    if (relatedProducts.size == 1) Spacer(modifier = Modifier.weight(1f))
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
        }

        // Sticky Footer Action Bar
        Surface(
            color = EveryBazaarColors.White,
            shadowElevation = 8.dp,
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = if (quantity > 0) "Subtotal (${quantity})" else "Unit Price",
                        style = MaterialTheme.typography.labelSmall,
                        color = EveryBazaarColors.TextSecondary
                    )
                    Text(
                        text = Formatters.formatPaise(product.pricePaise * quantity.coerceAtLeast(1)),
                        style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.ExtraBold),
                        color = EveryBazaarColors.Navy
                    )
                }

                if (isOutOfStock) {
                    Button(
                        onClick = {},
                        enabled = false,
                        shape = EveryBazaarShapes.medium
                    ) {
                        Text("Out of Stock")
                    }
                } else {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        CustomerQuantityStepper(
                            quantity = quantity,
                            onAdd = { viewModel.addToCart(product.storeId, product.id, 1, onRequireAuth) },
                            onChange = { qty -> viewModel.updateCartQuantity(product.storeId, product.id, qty, onRequireAuth) },
                            testTagPrefix = "detail_qty"
                        )
                        if (quantity > 0) {
                            Button(
                                onClick = onOpenCart,
                                shape = EveryBazaarShapes.medium,
                                colors = ButtonDefaults.buttonColors(containerColor = EveryBazaarColors.WholesaleForest)
                            ) {
                                Text("Cart")
                            }
                        }
                    }
                }
            }
        }
    }
}

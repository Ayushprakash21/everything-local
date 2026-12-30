package com.ayushp0021.everythinglocal.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material.icons.outlined.LocalGroceryStore
import androidx.compose.material.icons.outlined.LocalPharmacy
import androidx.compose.material.icons.outlined.Restaurant
import androidx.compose.material.icons.outlined.Storefront
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.ImageUrlResolver
import com.ayushp0021.everythinglocal.core.models.OrderEvent
import com.ayushp0021.everythinglocal.core.models.Product
import com.ayushp0021.everythinglocal.core.models.Store
import com.ayushp0021.everythinglocal.data.CustomerLogic

fun categoryIcon(category: String): ImageVector = when (category.lowercase()) {
    "grocery", "staples", "dairy" -> Icons.Outlined.LocalGroceryStore
    "pharmacy", "health", "medicine" -> Icons.Outlined.LocalPharmacy
    "bakery", "food", "restaurant", "snacks", "beverages" -> Icons.Outlined.Restaurant
    "electronics" -> Icons.Default.Devices
    "personal care" -> Icons.Default.Spa
    "household" -> Icons.Default.CleaningServices
    else -> Icons.Outlined.Storefront
}

fun categoryDisplayName(category: String): String = when (category.lowercase()) {
    "all" -> "All"
    "grocery" -> "Grocery"
    "pharmacy" -> "Pharmacy"
    "bakery" -> "Bakery"
    "dairy" -> "Dairy"
    "snacks" -> "Snacks"
    "beverages" -> "Beverages"
    "personal care" -> "Personal Care"
    "household" -> "Household"
    "electronics" -> "Electronics"
    else -> category.replaceFirstChar { it.uppercase() }
}

/**
 * Web-matched square product card mirroring `client/src/components/ProductCard.tsx`:
 * - 1:1 image container with `% OFF` badge (top-left), wishlist heart (top-right),
 *   pack size pill (bottom-left), ETA badge (bottom-right)
 * - 2-line title, store label, price + strikethrough MRP + "Save ₹X"
 * - `ADD` button or compact `[- qty +]` stepper with accessible 48.dp touch targets.
 */
@Composable
fun CustomerProductCard(
    product: Product,
    quantity: Int,
    isWishlisted: Boolean,
    onCardClick: () -> Unit,
    onToggleWishlist: () -> Unit,
    onAddClick: () -> Unit,
    onQuantityChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    etaText: String = "20-40 min"
) {
    val discountPct = CustomerLogic.calculateDiscountPercent(product.mrpPaise, product.pricePaise)
    val savingsPaise = CustomerLogic.calculateSavingsPaise(product.mrpPaise, product.pricePaise)
    val resolvedUrl = ImageUrlResolver.resolve(product.imageUrl)
    val isOutOfStock = !product.isAvailable || product.stock == 0

    Card(
        modifier = modifier
            .fillMaxWidth()
            .testTag("product_card_${product.id}")
            .clickable(onClick = onCardClick),
        shape = EveryBazaarShapes.large,
        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.SurfaceCard),
        border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            // 1:1 Image Frame
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .clip(EveryBazaarShapes.medium)
                    .background(EveryBazaarColors.SurfaceSubtle)
            ) {
                if (!resolvedUrl.isNullOrBlank()) {
                    AsyncImage(
                        model = resolvedUrl,
                        contentDescription = product.name,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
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
                            modifier = Modifier.size(40.dp)
                        )
                    }
                }

                // Top-left % OFF badge
                if (discountPct > 0) {
                    Surface(
                        color = EveryBazaarColors.AccentGold,
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier
                            .align(Alignment.TopStart)
                            .padding(6.dp)
                    ) {
                        Text(
                            text = "$discountPct% OFF",
                            color = EveryBazaarColors.Navy,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }

                // Top-right wishlist button (48.dp touch target)
                Box(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .size(48.dp)
                        .clickable(onClick = onToggleWishlist)
                        .testTag("wishlist_btn_${product.id}"),
                    contentAlignment = Alignment.TopEnd
                ) {
                    Surface(
                        color = EveryBazaarColors.White.copy(alpha = 0.92f),
                        shape = CircleShape,
                        shadowElevation = 2.dp,
                        modifier = Modifier
                            .padding(6.dp)
                            .size(30.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (isWishlisted) Icons.Default.Favorite else Icons.Outlined.FavoriteBorder,
                                contentDescription = if (isWishlisted) "Remove from wishlist" else "Save to wishlist",
                                tint = if (isWishlisted) EveryBazaarColors.Error else EveryBazaarColors.TextSecondary,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }

                // Bottom-left package size badge
                if (!product.packageSize.isNullOrBlank()) {
                    Surface(
                        color = EveryBazaarColors.Navy.copy(alpha = 0.85f),
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(6.dp)
                    ) {
                        Text(
                            text = product.packageSize ?: "",
                            color = EveryBazaarColors.White,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }

                // Bottom-right ETA pill
                Surface(
                    color = EveryBazaarColors.White.copy(alpha = 0.94f),
                    shape = RoundedCornerShape(6.dp),
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(6.dp)
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.Default.Schedule,
                            contentDescription = null,
                            tint = EveryBazaarColors.WholesaleForest,
                            modifier = Modifier.size(10.dp)
                        )
                        Spacer(modifier = Modifier.width(2.dp))
                        Text(
                            text = etaText,
                            color = EveryBazaarColors.TextPrimary,
                            fontSize = 9.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }

                if (isOutOfStock) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(Color.Black.copy(alpha = 0.45f)),
                        contentAlignment = Alignment.Center
                    ) {
                        Surface(
                            color = EveryBazaarColors.White,
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text(
                                text = "Out of Stock",
                                color = EveryBazaarColors.Error,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Store / Brand tag
            val subtitle = product.store?.name?.takeIf { it.isNotBlank() }
                ?: product.brand?.takeIf { it.isNotBlank() }
                ?: categoryDisplayName(product.category)
            Text(
                text = subtitle,
                style = MaterialTheme.typography.labelSmall,
                color = EveryBazaarColors.TextSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(modifier = Modifier.height(2.dp))

            // 2-line Title
            Text(
                text = product.name,
                style = MaterialTheme.typography.titleSmall,
                color = EveryBazaarColors.TextPrimary,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                minLines = 2
            )

            if (savingsPaise > 0) {
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = "Save ${Formatters.formatPaise(savingsPaise)}",
                    color = EveryBazaarColors.WholesaleForest,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            // Price & Add / Stepper Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = Formatters.formatPaise(product.pricePaise),
                        style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.ExtraBold),
                        color = EveryBazaarColors.Navy
                    )
                    if (product.mrpPaise > product.pricePaise) {
                        Text(
                            text = Formatters.formatPaise(product.mrpPaise),
                            fontSize = 11.sp,
                            color = EveryBazaarColors.TextMuted,
                            textDecoration = TextDecoration.LineThrough
                        )
                    }
                }

                if (!isOutOfStock) {
                    CustomerQuantityStepper(
                        quantity = quantity,
                        onAdd = onAddClick,
                        onChange = onQuantityChange,
                        testTagPrefix = "qty_${product.id}",
                        compact = true
                    )
                }
            }
        }
    }
}

/**
 * Compact ADD button / [- qty +] stepper with guaranteed 48.dp touch height.
 */
@Composable
fun CustomerQuantityStepper(
    quantity: Int,
    onAdd: () -> Unit,
    onChange: (Int) -> Unit,
    modifier: Modifier = Modifier,
    testTagPrefix: String = "qty",
    compact: Boolean = false
) {
    if (quantity <= 0) {
        Box(
            modifier = modifier
                .minimumInteractiveComponentSize()
                .testTag("${testTagPrefix}_add")
                .clickable(onClick = onAdd),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = EveryBazaarColors.SuccessBg,
                border = BorderStroke(1.dp, EveryBazaarColors.WholesaleForest)
            ) {
                Text(
                    text = if (compact) "ADD" else "ADD TO CART",
                    color = EveryBazaarColors.WholesaleForest,
                    fontSize = if (compact) 11.sp else 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                    modifier = Modifier.padding(
                        horizontal = if (compact) 12.dp else 18.dp,
                        vertical = if (compact) 6.dp else 10.dp
                    )
                )
            }
        }
    } else {
        Surface(
            modifier = modifier,
            shape = RoundedCornerShape(10.dp),
            color = EveryBazaarColors.Navy
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .size(width = if (compact) 30.dp else 44.dp, height = if (compact) 32.dp else 44.dp)
                        .testTag("${testTagPrefix}_minus")
                        .clickable { onChange(quantity - 1) },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Remove,
                        contentDescription = "Decrease quantity",
                        tint = EveryBazaarColors.White,
                        modifier = Modifier.size(16.dp)
                    )
                }
                Text(
                    text = quantity.toString(),
                    color = EveryBazaarColors.White,
                    fontSize = if (compact) 12.sp else 14.sp,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.padding(horizontal = if (compact) 4.dp else 8.dp)
                )
                Box(
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .size(width = if (compact) 30.dp else 44.dp, height = if (compact) 32.dp else 44.dp)
                        .testTag("${testTagPrefix}_plus")
                        .clickable { onChange(quantity + 1) },
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Add,
                        contentDescription = "Increase quantity",
                        tint = EveryBazaarColors.AccentGold,
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
        }
    }
}

@Composable
fun StoreDiscoveryCard(
    store: Store,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .testTag("store_card_${store.id}")
            .clickable(onClick = onClick),
        shape = EveryBazaarShapes.large,
        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.SurfaceCard),
        border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Surface(
                shape = EveryBazaarShapes.medium,
                color = if (store.isOpen) EveryBazaarColors.SuccessBg else EveryBazaarColors.SurfaceSubtle,
                modifier = Modifier.size(56.dp)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = categoryIcon(store.category),
                        contentDescription = store.category,
                        tint = if (store.isOpen) EveryBazaarColors.WholesaleForest else EveryBazaarColors.TextMuted,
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
                        color = EveryBazaarColors.Navy,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false)
                    )
                    if (store.isVerified) {
                        Spacer(modifier = Modifier.width(4.dp))
                        Icon(
                            imageVector = Icons.Default.Verified,
                            contentDescription = "Verified store",
                            tint = EveryBazaarColors.SuccessGreen,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(2.dp))

                Text(
                    text = buildString {
                        append(categoryDisplayName(store.category))
                        if (store.distanceKm > 0) append(" • ${String.format("%.1f", store.distanceKm)} km")
                        if (store.addressLine.isNotBlank()) append(" • ${store.addressLine}")
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = EveryBazaarColors.TextSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )

                Spacer(modifier = Modifier.height(6.dp))

                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Surface(
                        color = EveryBazaarColors.WarningBg,
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Default.Star,
                                contentDescription = "Rating",
                                tint = EveryBazaarColors.AccentGoldHover,
                                modifier = Modifier.size(12.dp)
                            )
                            Spacer(modifier = Modifier.width(3.dp))
                            Text(
                                text = String.format("%.1f", store.rating),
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
                            text = if (store.isOpen) "Open" else "Closed",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (store.isOpen) EveryBazaarColors.WholesaleForest else EveryBazaarColors.Error,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }

                    if (store.isPickupAvailable) {
                        Surface(
                            color = EveryBazaarColors.InfoBg,
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text(
                                text = "Pickup",
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = EveryBazaarColors.DeliveryBlue,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun OrderStatusChip(status: String, modifier: Modifier = Modifier) {
    val (bg, fg) = when (status.uppercase()) {
        "DELIVERED", "COLLECTED" -> EveryBazaarColors.SuccessBg to EveryBazaarColors.WholesaleForest
        "OUT_FOR_DELIVERY", "READY_FOR_PICKUP" -> EveryBazaarColors.InfoBg to EveryBazaarColors.DeliveryBlue
        "PREPARING", "ACCEPTED", "PLACED" -> EveryBazaarColors.WarningBg to Color(0xFFB45309)
        "REJECTED", "CANCELLED" -> EveryBazaarColors.ErrorBg to EveryBazaarColors.Error
        else -> EveryBazaarColors.SurfaceSubtle to EveryBazaarColors.TextSecondary
    }
    Surface(
        modifier = modifier,
        color = bg,
        shape = RoundedCornerShape(8.dp)
    ) {
        Text(
            text = status.replace('_', ' '),
            color = fg,
            fontSize = 11.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
        )
    }
}

@Composable
fun OrderEventTimeline(
    events: List<OrderEvent>,
    currentStatus: String,
    modifier: Modifier = Modifier
) {
    val displayEvents = if (events.isNotEmpty()) {
        events
    } else {
        listOf(OrderEvent(id = "current", status = currentStatus, note = CustomerLogic.statusDescription(currentStatus, null)))
    }
    Column(modifier = modifier, verticalArrangement = Arrangement.spacedBy(0.dp)) {
        displayEvents.forEachIndexed { index, event ->
            val isLast = index == displayEvents.lastIndex
            Row(modifier = Modifier.fillMaxWidth()) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.width(24.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(12.dp)
                            .clip(CircleShape)
                            .background(
                                if (isLast) EveryBazaarColors.SuccessGreen
                                else EveryBazaarColors.Navy
                            )
                    )
                    if (!isLast) {
                        Box(
                            modifier = Modifier
                                .width(2.dp)
                                .height(36.dp)
                                .background(EveryBazaarColors.BorderDefault)
                        )
                    }
                }
                Spacer(modifier = Modifier.width(10.dp))
                Column(modifier = Modifier.padding(bottom = if (isLast) 0.dp else 16.dp)) {
                    Text(
                        text = event.status.replace('_', ' '),
                        style = MaterialTheme.typography.titleSmall,
                        color = EveryBazaarColors.Navy
                    )
                    if (!event.note.isNullOrBlank()) {
                        Text(
                            text = event.note ?: "",
                            style = MaterialTheme.typography.bodySmall,
                            color = EveryBazaarColors.TextSecondary
                        )
                    }
                    if (event.createdAt.isNotBlank()) {
                        Text(
                            text = event.createdAt.take(19).replace('T', ' '),
                            style = MaterialTheme.typography.labelSmall,
                            color = EveryBazaarColors.TextMuted
                        )
                    }
                }
            }
        }
    }
}

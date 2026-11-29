package com.ayushp0021.everythinglocal.wholesaler.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.models.WholesaleWarehouseDto
import com.ayushp0021.everythinglocal.wholesaler.R
import com.ayushp0021.everythinglocal.wholesaler.theme.*
import java.text.NumberFormat
import java.util.Locale

fun formatInr(paise: Int): String {
    val rupees = paise / 100.0
    val format = NumberFormat.getCurrencyInstance(Locale("en", "IN"))
    format.maximumFractionDigits = 0
    return format.format(rupees)
}

fun formatInrRupees(rupees: Int): String {
    val format = NumberFormat.getCurrencyInstance(Locale("en", "IN"))
    format.maximumFractionDigits = 0
    return format.format(rupees)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun B2BTopAppBar(
    businessName: String,
    isVerified: Boolean,
    warehouses: List<WholesaleWarehouseDto>,
    selectedWarehouse: WholesaleWarehouseDto?,
    onSelectWarehouse: (WholesaleWarehouseDto) -> Unit,
    onRefresh: () -> Unit,
    onLogout: () -> Unit,
    isLoading: Boolean
) {
    var warehouseMenuExpanded by remember { mutableStateOf(false) }

    Surface(
        color = WholesalerNavyPrimary,
        shadowElevation = 4.dp
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                // Brand Logo & Business Info
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    Box(
                        modifier = Modifier
                            .size(42.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color.White.copy(alpha = 0.12f))
                            .padding(4.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.eb_wholesaler_brand),
                            contentDescription = "EveryBazaar Wholesale",
                            modifier = Modifier.fillMaxSize()
                        )
                    }

                    Spacer(Modifier.width(12.dp))

                    Column {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = businessName.ifBlank { "EveryBazaar Wholesale" },
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            if (isVerified) {
                                Spacer(Modifier.width(6.dp))
                                Icon(
                                    imageVector = Icons.Filled.CheckCircle,
                                    contentDescription = "Verified Wholesaler",
                                    tint = WholesalerSuccessGreen,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }

                        // Warehouse Switcher Chip
                        Box {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier
                                    .clip(RoundedCornerShape(6.dp))
                                    .clickable { warehouseMenuExpanded = true }
                                    .padding(vertical = 2.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Filled.Warehouse,
                                    contentDescription = null,
                                    tint = WholesalerOrangeAccent,
                                    modifier = Modifier.size(13.dp)
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = selectedWarehouse?.name ?: if (warehouses.isNotEmpty()) warehouses[0].name else "Central Godown #1",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color.White.copy(alpha = 0.85f),
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Icon(
                                    imageVector = Icons.Filled.ArrowDropDown,
                                    contentDescription = null,
                                    tint = Color.White.copy(alpha = 0.7f),
                                    modifier = Modifier.size(16.dp)
                                )
                            }

                            DropdownMenu(
                                expanded = warehouseMenuExpanded,
                                onDismissRequest = { warehouseMenuExpanded = false }
                            ) {
                                if (warehouses.isEmpty()) {
                                    DropdownMenuItem(
                                        text = { Text("Central Godown #1 (Default)") },
                                        onClick = { warehouseMenuExpanded = false }
                                    )
                                } else {
                                    warehouses.forEach { wh ->
                                        DropdownMenuItem(
                                            text = {
                                                Column {
                                                    Text(wh.name, fontWeight = FontWeight.SemiBold)
                                                    Text(wh.city, style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
                                                }
                                            },
                                            onClick = {
                                                onSelectWarehouse(wh)
                                                warehouseMenuExpanded = false
                                            },
                                            leadingIcon = {
                                                Icon(Icons.Filled.Warehouse, contentDescription = null, tint = WholesalerOrangeAccent)
                                            }
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // Actions: Refresh & Logout
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = onRefresh,
                        enabled = !isLoading
                    ) {
                        if (isLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(18.dp),
                                color = WholesalerOrangeAccent,
                                strokeWidth = 2.dp
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Filled.Refresh,
                                contentDescription = "Refresh Console",
                                tint = Color.White
                            )
                        }
                    }

                    IconButton(onClick = onLogout) {
                        Icon(
                            imageVector = Icons.Filled.Logout,
                            contentDescription = "Sign Out",
                            tint = Color.White.copy(alpha = 0.85f)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun WholesalerBottomNav(
    selectedTab: Int,
    onTabSelected: (Int) -> Unit,
    pendingOrdersCount: Int = 0,
    pendingRfqsCount: Int = 0
) {
    data class NavItem(
        val title: String,
        val selectedIcon: ImageVector,
        val unselectedIcon: ImageVector,
        val badgeCount: Int = 0
    )

    val items = listOf(
        NavItem("Overview", Icons.Filled.Dashboard, Icons.Outlined.Dashboard),
        NavItem("Products", Icons.Filled.Inventory2, Icons.Outlined.Inventory2),
        NavItem("Orders", Icons.Filled.ReceiptLong, Icons.Outlined.ReceiptLong, pendingOrdersCount),
        NavItem("RFQs", Icons.Filled.RequestQuote, Icons.Outlined.RequestQuote, pendingRfqsCount),
        NavItem("Profile", Icons.Filled.Storefront, Icons.Outlined.Storefront)
    )

    NavigationBar(
        containerColor = Color.White,
        tonalElevation = 8.dp,
        modifier = Modifier.navigationBarsPadding()
    ) {
        items.forEachIndexed { index, item ->
            val isSelected = selectedTab == index
            NavigationBarItem(
                selected = isSelected,
                onClick = { onTabSelected(index) },
                icon = {
                    BadgedBox(
                        badge = {
                            if (item.badgeCount > 0) {
                                Badge(
                                    containerColor = WholesalerOrangeDark,
                                    contentColor = Color.White
                                ) {
                                    Text(item.badgeCount.toString())
                                }
                            }
                        }
                    ) {
                        Icon(
                            imageVector = if (isSelected) item.selectedIcon else item.unselectedIcon,
                            contentDescription = item.title,
                            tint = if (isSelected) WholesalerNavyPrimary else WholesalerTextSecondary,
                            modifier = Modifier.size(24.dp)
                        )
                    }
                },
                label = {
                    Text(
                        text = item.title,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                        fontSize = 11.sp,
                        color = if (isSelected) WholesalerNavyPrimary else WholesalerTextSecondary,
                        maxLines = 1
                    )
                },
                colors = NavigationBarItemDefaults.colors(
                    indicatorColor = WholesalerOrangeAccent.copy(alpha = 0.22f),
                    selectedIconColor = WholesalerNavyPrimary,
                    selectedTextColor = WholesalerNavyPrimary,
                    unselectedIconColor = WholesalerTextSecondary,
                    unselectedTextColor = WholesalerTextSecondary
                )
            )
        }
    }
}

@Composable
fun MetricCard(
    title: String,
    value: String,
    subtitle: String? = null,
    icon: ImageVector,
    iconBgColor: Color = WholesalerNavyPrimary.copy(alpha = 0.1f),
    iconTintColor: Color = WholesalerNavyPrimary,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null
) {
    Card(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, WholesalerBorderLight),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.bodySmall,
                    color = WholesalerTextSecondary,
                    fontWeight = FontWeight.Medium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )

                Box(
                    modifier = Modifier
                        .size(32.dp)
                        .clip(CircleShape)
                        .background(iconBgColor),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = iconTintColor,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            Spacer(Modifier.height(8.dp))

            Text(
                text = value,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
                color = WholesalerTextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            if (subtitle != null) {
                Spacer(Modifier.height(4.dp))
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.labelSmall,
                    color = WholesalerTextSecondary,
                    maxLines = 1
                )
            }
        }
    }
}

@Composable
fun StatusChip(status: String) {
    val (bgColor, textColor, label) = when (status.uppercase()) {
        "APPROVED", "VERIFIED", "PAID", "DELIVERED", "ACCEPTED", "CONVERTED", "CONVERTED_TO_ORDER" ->
            Triple(WholesalerSuccessBg, WholesalerSuccessGreen, status.replace("_", " "))
        "PENDING", "PENDING_PAYMENT", "OPEN" ->
            Triple(WholesalerWarningBg, WholesalerWarningAmber, status.replace("_", " "))
        "CONFIRMED", "PROCESSING", "READY_TO_DISPATCH", "QUOTATION_SENT" ->
            Triple(WholesalerInfoBg, WholesalerInfoBlue, status.replace("_", " "))
        "DISPATCHED", "IN_TRANSIT" ->
            Triple(WholesalerPurpleBg, WholesalerPurple, status.replace("_", " "))
        "CANCELLED", "REJECTED", "REFUNDED" ->
            Triple(WholesalerErrorBg, WholesalerErrorRed, status.replace("_", " "))
        else ->
            Triple(WholesalerSurfaceVariantLight, WholesalerTextSecondary, status.replace("_", " "))
    }

    Surface(
        color = bgColor,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, textColor.copy(alpha = 0.3f))
    ) {
        Text(
            text = label,
            color = textColor,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            fontSize = 11.sp
        )
    }
}

@Composable
fun DateFilterRow(
    selectedRange: String,
    onSelectRange: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val filters = listOf("Today", "7 Days", "30 Days", "All Time")

    Row(
        modifier = modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        filters.forEach { range ->
            val isSelected = selectedRange == range
            Surface(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(8.dp))
                    .clickable { onSelectRange(range) },
                color = if (isSelected) WholesalerNavyPrimary else Color.White,
                border = BorderStroke(1.dp, if (isSelected) WholesalerNavyPrimary else WholesalerBorderLight),
                shape = RoundedCornerShape(8.dp)
            ) {
                Box(
                    modifier = Modifier.padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = range,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                        color = if (isSelected) Color.White else WholesalerTextSecondary
                    )
                }
            }
        }
    }
}

@Composable
fun EmptyState(
    title: String,
    message: String,
    icon: ImageVector = Icons.Outlined.Inbox,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 40.dp, horizontal = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Box(
            modifier = Modifier
                .size(64.dp)
                .clip(CircleShape)
                .background(WholesalerNavyPrimary.copy(alpha = 0.08f)),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = WholesalerNavyPrimary,
                modifier = Modifier.size(32.dp)
            )
        }

        Spacer(Modifier.height(16.dp))

        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = WholesalerTextPrimary
        )

        Spacer(Modifier.height(6.dp))

        Text(
            text = message,
            style = MaterialTheme.typography.bodySmall,
            color = WholesalerTextSecondary,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )

        if (actionLabel != null && onAction != null) {
            Spacer(Modifier.height(20.dp))
            Button(
                onClick = onAction,
                colors = ButtonDefaults.buttonColors(containerColor = WholesalerOrangeDark),
                shape = RoundedCornerShape(10.dp)
            ) {
                Text(actionLabel, color = Color.White, fontWeight = FontWeight.Bold)
            }
        }
    }
}

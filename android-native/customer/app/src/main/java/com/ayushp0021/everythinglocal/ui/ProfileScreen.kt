package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.HelpOutline
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.AboutEveryBazaarDialog
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarAppRole
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes

@Composable
fun ProfileScreen(
    viewModel: CustomerViewModel,
    onOpenAuth: () -> Unit,
    onOpenAddresses: () -> Unit,
    onOpenWishlist: () -> Unit,
    onOpenNotifications: () -> Unit,
    onOpenWholesale: () -> Unit,
    onOpenSupport: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var showAboutDialog by remember { mutableStateOf(false) }

    if (showAboutDialog) {
        AboutEveryBazaarDialog(
            onDismiss = { showAboutDialog = false }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
            .padding(bottom = 96.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("Account", style = MaterialTheme.typography.headlineSmall, color = EveryBazaarColors.Navy)

        // Profile Card
        Card(
            shape = EveryBazaarShapes.large,
            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.Navy),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Surface(
                        color = EveryBazaarColors.AccentGold,
                        shape = CircleShape,
                        modifier = Modifier.size(56.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = state.user?.name?.take(1)?.uppercase() ?: "G",
                                fontWeight = FontWeight.Black,
                                fontSize = 24.sp,
                                color = EveryBazaarColors.Navy
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = state.user?.name ?: "Guest Shopper",
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.ExtraBold),
                            color = EveryBazaarColors.White
                        )
                        Text(
                            text = state.user?.email?.takeIf { it.isNotBlank() }
                                ?: "Sign in to place orders & sync addresses",
                            style = MaterialTheme.typography.bodySmall,
                            color = EveryBazaarColors.TextMuted
                        )
                    }
                }

                if (!state.isLoggedIn) {
                    Button(
                        onClick = onOpenAuth,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("profile_sign_in_button"),
                        shape = EveryBazaarShapes.medium,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = EveryBazaarColors.AccentGold,
                            contentColor = EveryBazaarColors.Navy
                        )
                    ) {
                        Text("Sign In / Create Account", fontWeight = FontWeight.ExtraBold)
                    }
                }
            }
        }

        // Menu Items
        Card(
            shape = EveryBazaarShapes.large,
            colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White),
            border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault)
        ) {
            Column {
                AccountMenuRow(
                    icon = Icons.Default.LocationOn,
                    title = "Saved Addresses",
                    subtitle = "${state.savedAddresses.size} saved",
                    onClick = onOpenAddresses,
                    testTag = "menu_addresses"
                )
                HorizontalDivider(color = EveryBazaarColors.BorderLight)
                AccountMenuRow(
                    icon = Icons.Default.Favorite,
                    title = "Wishlist & Recently Viewed",
                    subtitle = "${state.wishlist.size} saved • ${state.recentlyViewed.size} recent",
                    onClick = onOpenWishlist,
                    testTag = "menu_wishlist"
                )
                HorizontalDivider(color = EveryBazaarColors.BorderLight)
                AccountMenuRow(
                    icon = Icons.Default.Notifications,
                    title = "Notifications",
                    subtitle = "${state.notifications.size} order update(s)",
                    onClick = onOpenNotifications,
                    testTag = "menu_notifications"
                )
                HorizontalDivider(color = EveryBazaarColors.BorderLight)
                AccountMenuRow(
                    icon = Icons.Default.Storefront,
                    title = "Wholesale Marketplace",
                    subtitle = "Browse bulk B2B catalog",
                    onClick = onOpenWholesale,
                    testTag = "menu_wholesale"
                )
                HorizontalDivider(color = EveryBazaarColors.BorderLight)
                AccountMenuRow(
                    icon = Icons.AutoMirrored.Filled.HelpOutline,
                    title = "Support & Settings",
                    subtitle = "FAQs, device data, environment info",
                    onClick = onOpenSupport,
                    testTag = "menu_support"
                )
                HorizontalDivider(color = EveryBazaarColors.BorderLight)
                AccountMenuRow(
                    icon = Icons.Default.Info,
                    title = "About EveryBazaar",
                    subtitle = "v2.0.0",
                    onClick = { showAboutDialog = true },
                    testTag = "menu_about"
                )
            }
        }

        if (state.isLoggedIn) {
            OutlinedButton(
                onClick = { viewModel.logout() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("profile_logout_button"),
                shape = EveryBazaarShapes.medium,
                border = BorderStroke(1.dp, EveryBazaarColors.Error)
            ) {
                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = null, tint = EveryBazaarColors.Error)
                Spacer(modifier = Modifier.width(8.dp))
                Text("Sign Out", color = EveryBazaarColors.Error, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun AccountMenuRow(
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    testTag: String
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .clickable(onClick = onClick)
            .padding(horizontal = 16.dp, vertical = 12.dp)
            .testTag(testTag),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, contentDescription = null, tint = EveryBazaarColors.Navy, modifier = Modifier.size(22.dp))
        Spacer(modifier = Modifier.width(14.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
        }
        Icon(Icons.Default.ChevronRight, contentDescription = "Open $title", tint = EveryBazaarColors.TextMuted)
    }
}

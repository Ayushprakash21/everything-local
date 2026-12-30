package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes

private val supportFaqs = listOf(
    "How is the delivery fee calculated?" to "Delivery fees are calculated dynamically by the EveryBazaar backend based on distance, store count, weight, and selected delivery speed tier (Express, Priority, Standard, or Scheduled).",
    "Can I order from multiple stores at once?" to "Yes. Your hyperlocal cart groups items by store and supports consolidated multi-store checkout with one order confirmation.",
    "Why is my wishlist stored only on my device?" to "The current backend does not expose wishlist or viewing-history endpoints. Both are saved locally via DataStore and can be cleared anytime below.",
    "How do I pay for my order?" to "Orders currently use server-confirmed Cash on Delivery or Pay at Store depending on your chosen fulfillment option."
)

@Composable
fun SupportSettingsScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    var expandedIndex by remember { mutableIntStateOf(-1) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack, modifier = Modifier.testTag("support_back_button")) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                }
                Text("Support & Settings", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
            }
        }

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // FAQ Accordion
            item {
                Text("Help & FAQs", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
            }
            supportFaqs.forEachIndexed { idx, (question, answer) ->
                item {
                    val isExpanded = expandedIndex == idx
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { expandedIndex = if (isExpanded) -1 else idx },
                        shape = EveryBazaarShapes.medium,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(modifier = Modifier.padding(14.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = question,
                                    fontWeight = FontWeight.SemiBold,
                                    color = EveryBazaarColors.Navy,
                                    modifier = Modifier.weight(1f).padding(end = 8.dp)
                                )
                                Icon(
                                    imageVector = if (isExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                                    contentDescription = if (isExpanded) "Collapse" else "Expand",
                                    tint = EveryBazaarColors.TextSecondary
                                )
                            }
                            if (isExpanded) {
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(answer, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
                            }
                        }
                    }
                }
            }

            // Local Storage Controls
            item {
                Text("Device Data", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
                Spacer(modifier = Modifier.height(6.dp))
                Card(
                    shape = EveryBazaarShapes.large,
                    colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { viewModel.clearWishlist() },
                            modifier = Modifier.fillMaxWidth().testTag("settings_clear_wishlist")
                        ) {
                            Text("Clear Saved Wishlist (${state.wishlist.size})")
                        }
                        OutlinedButton(
                            onClick = { viewModel.clearRecentlyViewed() },
                            modifier = Modifier.fillMaxWidth().testTag("settings_clear_recent")
                        ) {
                            Text("Clear Recently Viewed (${state.recentlyViewed.size})")
                        }
                    }
                }
            }

            // Environment & App Info
            item {
                Text("App Information", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
                Spacer(modifier = Modifier.height(6.dp))
                Card(
                    shape = EveryBazaarShapes.large,
                    colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        InfoRow("App Version", "2.0.0 (Build 200)")
                        InfoRow("Environment", viewModel.environment.name)
                        InfoRow("API Endpoint", viewModel.apiBaseUrl)
                        InfoRow("Terms & Privacy", "Standard EveryBazaar terms apply")
                    }
                }
            }
        }
    }
}

@Composable
private fun InfoRow(label: String, value: String) {
    Column(modifier = Modifier.fillMaxWidth()) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = EveryBazaarColors.TextSecondary)
        Text(value, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.Navy, fontWeight = FontWeight.Medium)
    }
}

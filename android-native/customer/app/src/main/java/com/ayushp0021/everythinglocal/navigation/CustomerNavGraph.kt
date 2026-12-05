package com.ayushp0021.everythinglocal.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.compose.*
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.ui.*

@Composable
fun CustomerApp(viewModel: CustomerViewModel) {
    val navController = rememberNavController()
    val state by viewModel.uiState.collectAsState()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    Scaffold(
        bottomBar = {
            Column {
                // Floating Cart Bar when cart has items and not on cart screen
                if (state.cart.items.isNotEmpty() && currentRoute != "cart") {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 16.dp, vertical = 6.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(ForestGreen)
                            .clickable { navController.navigate("cart") }
                            .padding(horizontal = 16.dp, vertical = 10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.ShoppingCart, contentDescription = null, tint = Color.White)
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    "${state.cart.items.size} items • ${Formatters.formatPaise(state.cart.subtotalPaise)}",
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text("View Cart", color = AmberLight, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                Icon(Icons.Default.ArrowForward, contentDescription = null, tint = AmberLight, modifier = Modifier.size(16.dp))
                            }
                        }
                    }
                }

                // Bottom Navigation Bar (6 destinations, single-line labels, consistent icon sizes, inset-aware)
                Surface(
                    color = Color.White,
                    tonalElevation = 0.dp,
                    shadowElevation = 8.dp,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .height(64.dp)
                            .padding(horizontal = 4.dp),
                        horizontalArrangement = Arrangement.SpaceEvenly,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val navItems = listOf(
                            Triple("home", "Home", Icons.Default.Home),
                            Triple("search", "Search", Icons.Default.Search),
                            Triple("food", "Food", Icons.Default.Restaurant),
                            Triple("wholesale", "Wholesale", Icons.Default.Storefront),
                            Triple("orders", "Orders", Icons.Default.ReceiptLong),
                            Triple("profile", "Account", Icons.Default.Person)
                        )
                        navItems.forEach { (route, label, icon) ->
                            val selected = currentRoute == route
                            Column(
                                modifier = Modifier
                                    .weight(1f)
                                    .fillMaxHeight()
                                    .clip(RoundedCornerShape(10.dp))
                                    .clickable {
                                        if (currentRoute != route) {
                                            navController.navigate(route) {
                                                launchSingleTop = true
                                            }
                                        }
                                    }
                                    .padding(vertical = 6.dp, horizontal = 2.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(if (selected) ForestGreenLight else Color.Transparent)
                                        .padding(horizontal = 10.dp, vertical = 3.dp),
                                    contentAlignment = Alignment.Center
                                ) {
                                    Icon(
                                        imageVector = icon,
                                        contentDescription = label,
                                        tint = if (selected) ForestGreen else TextMuted,
                                        modifier = Modifier.size(21.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.height(2.dp))
                                Text(
                                    text = label,
                                    fontSize = 10.sp,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    color = if (selected) ForestGreen else TextMuted,
                                    maxLines = 1,
                                    softWrap = false,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "home",
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("home") {
                HomeScreen(
                    viewModel = viewModel,
                    onNavigateToSearch = { navController.navigate("search") },
                    onNavigateToCart = { navController.navigate("cart") },
                    onNavigateToSmartList = { navController.navigate("smart-list") },
                    onNavigateToHealthcare = { navController.navigate("healthcare") }
                )
            }
            composable("healthcare") {
                HealthcareScreen(onBack = { navController.popBackStack() })
            }
            composable("smart-list") {
                SmartGroceryScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onNavigateToCart = { navController.navigate("cart") }
                )
            }
            composable("food") {
                FoodScreen(onBack = { navController.popBackStack() })
            }
            composable("search") {
                SearchScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() }
                )
            }
            composable("cart") {
                CartScreen(
                    viewModel = viewModel,
                    onCheckoutSuccess = {
                        navController.navigate("orders") {
                            popUpTo("home")
                        }
                    },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("orders") {
                OrdersScreen(viewModel = viewModel)
            }
            composable("wholesale") {
                val ctx = androidx.compose.ui.platform.LocalContext.current
                val sessionMgr = remember { com.ayushp0021.everythinglocal.core.authentication.SessionManager(ctx) }
                WholesaleBuyerScreen(
                    tokenProvider = { kotlinx.coroutines.runBlocking { sessionMgr.getToken() } },
                    apiBaseUrl = com.ayushp0021.everythinglocal.BuildConfig.API_BASE_URL
                )
            }
            composable("profile") {
                ProfileScreen(viewModel = viewModel)
            }
        }
    }
}

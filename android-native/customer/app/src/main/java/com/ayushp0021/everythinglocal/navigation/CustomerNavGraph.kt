package com.ayushp0021.everythinglocal.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarAppRole
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarSplashScreen
import com.ayushp0021.everythinglocal.core.designsystem.components.EnvironmentBanner
import com.ayushp0021.everythinglocal.ui.*

private val bottomBarRoutes = setOf("home", "search", "cart", "orders", "profile")

@Composable
fun CustomerApp(viewModel: CustomerViewModel) {
    val state by viewModel.uiState.collectAsState()

    // Splash -> First-launch Onboarding -> Main NavHost
    if (state.isSplashVisible) {
        EveryBazaarSplashScreen(
            appRole = EveryBazaarAppRole.CUSTOMER,
            durationMs = 1100L,
            onFinished = { viewModel.dismissSplash() }
        )
        return
    }

    if (state.isHydrated && !state.hasCompletedOnboarding) {
        OnboardingScreen(onFinish = { viewModel.completeOnboarding() })
        return
    }

    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route
    val showBottomBar = currentRoute in bottomBarRoutes
    var showLocationSheet by remember { mutableStateOf(false) }
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.snackbarMessage) {
        val msg = state.snackbarMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.consumeSnackbar()
        }
    }

    if (showLocationSheet) {
        LocationPickerSheet(
            viewModel = viewModel,
            onDismiss = { showLocationSheet = false },
            onOpenAddresses = {
                showLocationSheet = false
                navController.navigate("addresses")
            }
        )
    }

    fun navigateToTab(route: String) {
        navController.navigate(route) {
            popUpTo("home") { saveState = true }
            launchSingleTop = true
            restoreState = true
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            EnvironmentBanner(
                environment = viewModel.environment,
                modifier = Modifier.statusBarsPadding()
            )
        },
        bottomBar = {
            if (showBottomBar) {
                Column {
                    if (state.cart.items.isNotEmpty() && currentRoute != "cart") {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 6.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .background(EveryBazaarColors.WholesaleForest)
                                .clickable { navigateToTab("cart") }
                                .padding(horizontal = 16.dp, vertical = 12.dp)
                                .testTag("floating_cart_bar")
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.ShoppingCart, contentDescription = null, tint = EveryBazaarColors.White)
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        "${state.totalCartItems} items • ${Formatters.formatPaise(state.cartSnapshot.subtotalPaise)}",
                                        color = EveryBazaarColors.White,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp
                                    )
                                }
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text("View Cart", color = EveryBazaarColors.AccentGold, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Icon(
                                        Icons.AutoMirrored.Filled.ArrowForward,
                                        contentDescription = null,
                                        tint = EveryBazaarColors.AccentGold,
                                        modifier = Modifier.size(16.dp)
                                    )
                                }
                            }
                        }
                    }

                    NavigationBar(containerColor = EveryBazaarColors.White, tonalElevation = 8.dp) {
                        val navColors = NavigationBarItemDefaults.colors(
                            selectedIconColor = EveryBazaarColors.Navy,
                            selectedTextColor = EveryBazaarColors.Navy,
                            indicatorColor = EveryBazaarColors.AccentGold.copy(alpha = 0.25f),
                            unselectedIconColor = EveryBazaarColors.TextSecondary,
                            unselectedTextColor = EveryBazaarColors.TextSecondary
                        )
                        NavigationBarItem(
                            icon = { Icon(Icons.Default.Home, contentDescription = "Home") },
                            label = { Text("Home") },
                            selected = currentRoute == "home",
                            onClick = { navigateToTab("home") },
                            colors = navColors,
                            modifier = Modifier.testTag("nav_home")
                        )
                        NavigationBarItem(
                            icon = { Icon(Icons.Default.Search, contentDescription = "Search") },
                            label = { Text("Search") },
                            selected = currentRoute == "search",
                            onClick = { navigateToTab("search") },
                            colors = navColors,
                            modifier = Modifier.testTag("nav_search")
                        )
                        NavigationBarItem(
                            icon = {
                                BadgedBox(badge = {
                                    if (state.totalCartItems > 0) {
                                        Badge(containerColor = EveryBazaarColors.WholesaleForest) {
                                            Text(state.totalCartItems.toString(), color = EveryBazaarColors.White, fontSize = 10.sp)
                                        }
                                    }
                                }) {
                                    Icon(Icons.Default.ShoppingCart, contentDescription = "Cart")
                                }
                            },
                            label = { Text("Cart") },
                            selected = currentRoute == "cart",
                            onClick = { navigateToTab("cart") },
                            colors = navColors,
                            modifier = Modifier.testTag("nav_cart")
                        )
                        NavigationBarItem(
                            icon = { Icon(Icons.AutoMirrored.Filled.ReceiptLong, contentDescription = "Orders") },
                            label = { Text("Orders") },
                            selected = currentRoute == "orders",
                            onClick = { navigateToTab("orders") },
                            colors = navColors,
                            modifier = Modifier.testTag("nav_orders")
                        )
                        NavigationBarItem(
                            icon = { Icon(Icons.Default.Person, contentDescription = "Account") },
                            label = { Text("Account") },
                            selected = currentRoute == "profile",
                            onClick = { navigateToTab("profile") },
                            colors = navColors,
                            modifier = Modifier.testTag("nav_profile")
                        )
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
                    onNavigateToSearch = { navigateToTab("search") },
                    onNavigateToCart = { navigateToTab("cart") },
                    onNavigateToStore = { storeId -> navController.navigate("store/$storeId") },
                    onNavigateToProduct = { product ->
                        viewModel.openProductDetail(product)
                        navController.navigate("product_detail")
                    },
                    onNavigateToNotifications = { navController.navigate("notifications") },
                    onNavigateToWishlist = { navController.navigate("wishlist") },
                    onRequireAuth = { navController.navigate("auth") },
                    onOpenLocationPicker = { showLocationSheet = true }
                )
            }
            composable("search") {
                SearchScreen(
                    viewModel = viewModel,
                    onBack = { navigateToTab("home") },
                    onProductClick = { product ->
                        viewModel.openProductDetail(product)
                        navController.navigate("product_detail")
                    },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable(
                route = "store/{storeId}",
                arguments = listOf(navArgument("storeId") { type = NavType.StringType })
            ) { entry ->
                val storeId = entry.arguments?.getString("storeId") ?: return@composable
                StoreDetailScreen(
                    storeId = storeId,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onProductClick = { product ->
                        viewModel.openProductDetail(product)
                        navController.navigate("product_detail")
                    },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable("product_detail") {
                ProductDetailScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onOpenStore = { storeId -> navController.navigate("store/$storeId") },
                    onOpenCart = { navigateToTab("cart") },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable("wishlist") {
                WishlistAndRecentScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onProductClick = { product ->
                        viewModel.openProductDetail(product)
                        navController.navigate("product_detail")
                    },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable("cart") {
                CartScreen(
                    viewModel = viewModel,
                    onCheckoutSuccess = {
                        navController.navigate("order_confirmation") {
                            popUpTo("home")
                        }
                    },
                    onBack = { navigateToTab("home") },
                    onRequireAuth = { navController.navigate("auth") },
                    onOpenLocationPicker = { showLocationSheet = true }
                )
            }
            composable("order_confirmation") {
                OrderConfirmationScreen(
                    viewModel = viewModel,
                    onTrackOrders = {
                        navController.navigate("orders") {
                            popUpTo("home")
                        }
                    },
                    onContinueShopping = {
                        navController.navigate("home") {
                            popUpTo("home") { inclusive = true }
                        }
                    }
                )
            }
            composable("orders") {
                OrdersScreen(
                    viewModel = viewModel,
                    onOrderClick = { orderId -> navController.navigate("order/$orderId") },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable(
                route = "order/{orderId}",
                arguments = listOf(navArgument("orderId") { type = NavType.StringType })
            ) { entry ->
                val orderId = entry.arguments?.getString("orderId") ?: return@composable
                OrderDetailScreen(
                    orderId = orderId,
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() }
                )
            }
            composable("addresses") {
                AddressesScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onRequireAuth = { navController.navigate("auth") }
                )
            }
            composable("notifications") {
                NotificationsScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() },
                    onOpenOrder = { orderId -> navController.navigate("order/$orderId") }
                )
            }
            composable("wholesale") {
                WholesaleBuyerScreen(api = viewModel.wholesaleApi)
            }
            composable("support") {
                SupportSettingsScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() }
                )
            }
            composable("auth") {
                AuthScreen(
                    viewModel = viewModel,
                    onAuthenticated = { navController.popBackStack() },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("profile") {
                ProfileScreen(
                    viewModel = viewModel,
                    onOpenAuth = { navController.navigate("auth") },
                    onOpenAddresses = { navController.navigate("addresses") },
                    onOpenWishlist = { navController.navigate("wishlist") },
                    onOpenNotifications = { navController.navigate("notifications") },
                    onOpenWholesale = { navController.navigate("wholesale") },
                    onOpenSupport = { navController.navigate("support") }
                )
            }
        }
    }
}

package com.ayushp0021.everythinglocal.merchant.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.navigation.NavType
import androidx.navigation.compose.*
import androidx.navigation.navArgument
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.merchant.ui.*

@Composable
fun MerchantApp(viewModel: MerchantViewModel) {
    val navController = rememberNavController()
    val navBackStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStackEntry?.destination?.route

    val showBottomBar = currentRoute in listOf("dashboard", "orders", "inventory", "analytics", "settings")

    Scaffold(
        topBar = {
            com.ayushp0021.everythinglocal.core.designsystem.components.EnvironmentBanner(
                environment = viewModel.environment,
                modifier = Modifier.statusBarsPadding()
            )
        },
        bottomBar = {
            if (showBottomBar) {
                NavigationBar(containerColor = Color.White, tonalElevation = 8.dp) {
                    NavigationBarItem(
                        icon = { Icon(Icons.Default.Dashboard, contentDescription = "Dashboard") },
                        label = { Text("Overview") },
                        selected = currentRoute == "dashboard",
                        onClick = {
                            navController.navigate("dashboard") {
                                popUpTo("dashboard") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ForestGreen,
                            selectedTextColor = ForestGreen,
                            indicatorColor = ForestGreenLight
                        )
                    )
                    NavigationBarItem(
                        icon = { Icon(Icons.Default.ReceiptLong, contentDescription = "Orders") },
                        label = { Text("Orders") },
                        selected = currentRoute == "orders",
                        onClick = {
                            navController.navigate("orders") {
                                popUpTo("dashboard") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ForestGreen,
                            selectedTextColor = ForestGreen,
                            indicatorColor = ForestGreenLight
                        )
                    )
                    NavigationBarItem(
                        icon = { Icon(Icons.Default.Inventory2, contentDescription = "Inventory") },
                        label = { Text("Inventory") },
                        selected = currentRoute == "inventory",
                        onClick = {
                            navController.navigate("inventory") {
                                popUpTo("dashboard") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ForestGreen,
                            selectedTextColor = ForestGreen,
                            indicatorColor = ForestGreenLight
                        )
                    )
                    NavigationBarItem(
                        icon = { Icon(Icons.Default.BarChart, contentDescription = "Analytics") },
                        label = { Text("Analytics") },
                        selected = currentRoute == "analytics",
                        onClick = {
                            navController.navigate("analytics") {
                                popUpTo("dashboard") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ForestGreen,
                            selectedTextColor = ForestGreen,
                            indicatorColor = ForestGreenLight
                        )
                    )
                    NavigationBarItem(
                        icon = { Icon(Icons.Default.Settings, contentDescription = "Settings") },
                        label = { Text("Settings") },
                        selected = currentRoute == "settings",
                        onClick = {
                            navController.navigate("settings") {
                                popUpTo("dashboard") { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ForestGreen,
                            selectedTextColor = ForestGreen,
                            indicatorColor = ForestGreenLight
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        NavHost(
            navController = navController,
            startDestination = "dashboard",
            modifier = Modifier.padding(innerPadding)
        ) {
            composable("dashboard") {
                MerchantDashboardScreen(
                    viewModel = viewModel,
                    onNavigateToAddProduct = { navController.navigate("add_product") },
                    onNavigateToInventory = { navController.navigate("inventory") },
                    onNavigateToOrders = { navController.navigate("orders") },
                    onNavigateToSettings = { navController.navigate("settings") },
                    onNavigateToAnalytics = { navController.navigate("analytics") },
                    onNavigateToLogin = { navController.navigate("login") },
                    onNavigateToOnboarding = { navController.navigate("onboarding") },
                    onNavigateToTracking = { navController.navigate("tracking") }
                )
            }
            composable("orders") {
                OrdersManagementScreen(
                    viewModel = viewModel
                )
            }
            composable("inventory") {
                MerchantCatalogueScreen(
                    viewModel = viewModel,
                    onNavigateToAddProduct = { navController.navigate("add_product") }
                )
            }
            composable("analytics") {
                SalesAnalyticsScreen(
                    viewModel = viewModel,
                    onBack = { navController.popBackStack() }
                )
            }
            composable("settings") {
                StoreSettingsScreen(
                    viewModel = viewModel,
                    onNavigateToLogin = {
                        navController.navigate("login") {
                            popUpTo("dashboard") { inclusive = true }
                        }
                    },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("add_product") {
                AddProductScreen(
                    viewModel = viewModel,
                    onOpenScanner = { navController.navigate("barcode_scanner") },
                    onSuccess = {
                        navController.navigate("inventory") {
                            popUpTo("dashboard")
                        }
                    },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("barcode_scanner") {
                BarcodeScannerScreen(
                    onBarcodeDetected = { code ->
                        viewModel.onBarcodeScanned(code)
                        navController.popBackStack()
                    },
                    onBack = { navController.popBackStack() }
                )
            }
            composable("login") {
                MerchantLoginScreen(
                    viewModel = viewModel,
                    onLoginSuccess = {
                        navController.navigate("dashboard") {
                            popUpTo("dashboard") { inclusive = true }
                        }
                    },
                    onNavigateToOnboarding = { navController.navigate("onboarding") },
                    onNavigateToTracking = { navController.navigate("tracking") }
                )
            }
            composable("onboarding") {
                MerchantOnboardingScreen(
                    repository = viewModel.repository,
                    onBack = { navController.popBackStack() },
                    onOnboardingComplete = {
                        navController.navigate("dashboard") {
                            popUpTo("dashboard") { inclusive = true }
                        }
                    },
                    onNavigateToTracking = { ref ->
                        navController.navigate("tracking/$ref")
                    }
                )
            }
            composable("tracking") {
                MerchantApplicationTrackingScreen(
                    repository = viewModel.repository,
                    onBack = { navController.popBackStack() },
                    onApproved = {
                        navController.navigate("login") {
                            popUpTo("dashboard") { inclusive = true }
                        }
                    }
                )
            }
            composable(
                route = "tracking/{ref}",
                arguments = listOf(navArgument("ref") { type = NavType.StringType })
            ) { backStackEntry ->
                val ref = backStackEntry.arguments?.getString("ref") ?: ""
                MerchantApplicationTrackingScreen(
                    repository = viewModel.repository,
                    initialReference = ref,
                    onBack = { navController.popBackStack() },
                    onApproved = {
                        navController.navigate("login") {
                            popUpTo("dashboard") { inclusive = true }
                        }
                    }
                )
            }
        }
    }
}

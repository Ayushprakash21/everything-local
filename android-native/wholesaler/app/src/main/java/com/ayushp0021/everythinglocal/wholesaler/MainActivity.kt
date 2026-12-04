package com.ayushp0021.everythinglocal.wholesaler

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Business
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ayushp0021.everythinglocal.core.models.WholesaleProductDto
import com.ayushp0021.everythinglocal.core.models.WholesaleRfqDto
import com.ayushp0021.everythinglocal.core.models.WholesaleOrderDto
import com.ayushp0021.everythinglocal.wholesaler.components.*
import com.ayushp0021.everythinglocal.wholesaler.screens.*
import com.ayushp0021.everythinglocal.wholesaler.theme.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            WholesalerTheme {
                WholesalerAppRoot()
            }
        }
    }
}

@Composable
fun WholesalerAppRoot(vm: WholesalerViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()

    if (!state.isLoggedIn) {
        WholesalerLoginScreen(
            isLoading = state.isLoading,
            error = state.error,
            onLogin = { email, pwd -> vm.login(email, pwd) }
        )
    } else if (state.needsOnboarding) {
        WholesalerOnboardingScreen(
            isLoading = state.isLoading,
            error = state.error,
            onSubmit = { b, l, g, a, c, pin, ph ->
                vm.registerWholesaler(b, l, g, a, c, pin, ph)
            },
            onLogout = { vm.logout() }
        )
    } else {
        WholesalerDashboardScaffold(state = state, vm = vm)
    }
}

@Composable
fun WholesalerLoginScreen(
    isLoading: Boolean,
    error: String?,
    onLogin: (String, String) -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerNavyPrimary)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(24.dp),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // Official Brand Logo
        Box(
            modifier = Modifier
                .size(90.dp)
                .clip(RoundedCornerShape(20.dp))
                .background(Color.White.copy(alpha = 0.12f))
                .padding(8.dp),
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(id = R.drawable.eb_wholesaler_brand),
                contentDescription = "EveryBazaar Wholesale",
                modifier = Modifier.fillMaxSize()
            )
        }

        Spacer(Modifier.height(18.dp))

        Text(
            text = "EveryBazaar Wholesale",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
            color = Color.White
        )
        Text(
            text = "B2B Merchant & Bulk Distribution Platform",
            style = MaterialTheme.typography.bodySmall,
            color = WholesalerOrangeAccent,
            fontWeight = FontWeight.Medium
        )

        Spacer(Modifier.height(28.dp))

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(18.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            elevation = CardDefaults.cardElevation(defaultElevation = 6.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp)
            ) {
                Text(
                    text = "Sign in to Wholesaler Console",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = WholesalerNavyPrimary
                )
                Text(
                    text = "Manage inventory, orders, RFQs and bulk dispatches",
                    style = MaterialTheme.typography.bodySmall,
                    color = WholesalerTextSecondary
                )

                Spacer(Modifier.height(20.dp))

                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text("Email or Phone") },
                    leadingIcon = { Icon(Icons.Filled.Person, contentDescription = null, tint = WholesalerNavyPrimary) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    singleLine = true
                )

                Spacer(Modifier.height(12.dp))

                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text("Password") },
                    leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null, tint = WholesalerNavyPrimary) },
                    visualTransformation = PasswordVisualTransformation(),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    singleLine = true
                )

                if (error != null) {
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = error,
                        color = WholesalerErrorRed,
                        style = MaterialTheme.typography.bodySmall
                    )
                }

                Spacer(Modifier.height(24.dp))

                Button(
                    onClick = { onLogin(email.trim(), password.trim()) },
                    enabled = !isLoading,
                    colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                ) {
                    if (isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.size(20.dp), strokeWidth = 2.dp)
                    } else {
                        Text("Sign In to Wholesaler Console", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun WholesalerOnboardingScreen(
    isLoading: Boolean,
    error: String?,
    onSubmit: (String, String, String, String, String, String, String) -> Unit,
    onLogout: () -> Unit
) {
    var businessName by remember { mutableStateOf("") }
    var legalName by remember { mutableStateOf("") }
    var gstin by remember { mutableStateOf("") }
    var address by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("Indore") }
    var pincode by remember { mutableStateOf("452007") }
    var phone by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerBgLight)
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text("Wholesaler Business Onboarding", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("Register your business entity to begin B2B commerce", style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(value = businessName, onValueChange = { businessName = it }, label = { Text("Trade Name (e.g. Malwa Agro & FMCG)") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = legalName, onValueChange = { legalName = it }, label = { Text("Legal Entity Name (Pvt Ltd / LLP / Prop)") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = gstin, onValueChange = { gstin = it }, label = { Text("GSTIN") }, modifier = Modifier.fillMaxWidth())
            OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Mandi / Operating Godown Address") }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("City") }, modifier = Modifier.weight(1f))
                OutlinedTextField(value = pincode, onValueChange = { pincode = it }, label = { Text("Pincode") }, modifier = Modifier.weight(1f))
            }
            OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Contact Phone") }, modifier = Modifier.fillMaxWidth())

            if (error != null) {
                Spacer(Modifier.height(8.dp))
                Text(error, color = WholesalerErrorRed)
            }

            Spacer(Modifier.height(16.dp))

            Button(
                onClick = { onSubmit(businessName, legalName, gstin, address, city, pincode, phone) },
                enabled = !isLoading,
                colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Submit Wholesale Application")
            }

            TextButton(onClick = onLogout, modifier = Modifier.fillMaxWidth()) {
                Text("Sign Out", color = WholesalerTextSecondary)
            }
        }
    }
}

@Composable
fun WholesalerDashboardScaffold(
    state: WholesalerUiState,
    vm: WholesalerViewModel
) {
    var selectedTab by remember { mutableIntStateOf(0) }

    // Dialog States
    var productToAdjustStock by remember { mutableStateOf<WholesaleProductDto?>(null) }
    var orderToDispatch by remember { mutableStateOf<WholesaleOrderDto?>(null) }
    var rfqToQuote by remember { mutableStateOf<WholesaleRfqDto?>(null) }
    var showAddProductDialog by remember { mutableStateOf(false) }

    val pendingOrdersCount = state.orders.count { it.status in listOf("PENDING_PAYMENT", "PAID", "CONFIRMED", "PROCESSING", "READY_TO_DISPATCH") }
    val pendingRfqsCount = state.rfqs.count { it.status == "OPEN" }

    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(state.statusMessage) {
        state.statusMessage?.let {
            snackbarHostState.showSnackbar(it)
            vm.clearMessages()
        }
    }

    LaunchedEffect(state.error) {
        state.error?.let {
            snackbarHostState.showSnackbar("Error: $it")
            vm.clearMessages()
        }
    }

    Scaffold(
        topBar = {
            Column {
                B2BTopAppBar(
                    businessName = state.profile?.businessName ?: "EveryBazaar Wholesale",
                    isVerified = state.profile?.isVerified ?: false,
                    warehouses = state.profile?.warehouses ?: emptyList(),
                    selectedWarehouse = state.selectedWarehouse,
                    onSelectWarehouse = { wh -> vm.selectWarehouse(wh) },
                    onRefresh = { vm.loadConsole() },
                    onLogout = { vm.logout() },
                    isLoading = state.isLoading
                )
                if (state.isDemoMode) {
                    Surface(
                        color = Color(0xFFFEF3C7),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = "DEMO MODE • Synthetic Staging Sandbox — Isolated from LIVE",
                            color = Color(0xFF78350F),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                        )
                    }
                }
            }
        },
        bottomBar = {
            WholesalerBottomNav(
                selectedTab = selectedTab,
                onTabSelected = { selectedTab = it },
                pendingOrdersCount = pendingOrdersCount,
                pendingRfqsCount = pendingRfqsCount
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) }
    ) { padding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            if (state.error != null && state.profile == null && !state.isLoading) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = state.error ?: "Unable to load wholesaler console",
                        color = WholesalerErrorRed,
                        textAlign = TextAlign.Center,
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(
                        onClick = { vm.loadConsole() },
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary)
                    ) {
                        Text("Retry")
                    }
                }
            } else when (selectedTab) {
                0 -> OverviewScreen(
                    state = state,
                    onNavigateTab = { tabIndex -> selectedTab = tabIndex },
                    onOpenAddProduct = { showAddProductDialog = true },
                    onOpenAdjustStock = { product -> productToAdjustStock = product },
                    onOpenQuoteDialog = { rfq -> rfqToQuote = rfq }
                )
                1 -> ProductsScreen(
                    state = state,
                    onOpenAddProduct = { showAddProductDialog = true },
                    onOpenAdjustStock = { product -> productToAdjustStock = product }
                )
                2 -> OrdersScreen(
                    state = state,
                    onUpdateOrderStatus = { orderId, status -> vm.updateOrderStatus(orderId, status) },
                    onOpenDispatchDialog = { order -> orderToDispatch = order }
                )
                3 -> RfqsScreen(
                    state = state,
                    onOpenQuoteDialog = { rfq -> rfqToQuote = rfq },
                    onRejectRfq = { rfq -> vm.rejectRfq(rfq.id) },
                    onNavigateToOrders = { selectedTab = 2 }
                )
                4 -> ProfileScreen(
                    state = state,
                    onAddWarehouse = { name, address, city, pin, phone ->
                        vm.addWarehouse(name, address, city, pin, phone)
                    },
                    onLogout = { vm.logout() }
                )
            }
        }
    }

    // Modal Dialogs
    productToAdjustStock?.let { product ->
        AdjustStockDialog(
            product = product,
            onDismiss = { productToAdjustStock = null },
            onConfirm = { newStock, threshold ->
                vm.updateInventory(product.id, newStock, threshold)
            }
        )
    }

    orderToDispatch?.let { order ->
        DispatchOrderDialog(
            order = order,
            onDismiss = { orderToDispatch = null },
            onConfirm = { carrier, lr, vehicle ->
                vm.dispatchOrder(order.id, carrier, lr, vehicle)
            }
        )
    }

    rfqToQuote?.let { rfq ->
        SubmitQuoteDialog(
            rfq = rfq,
            onDismiss = { rfqToQuote = null },
            onSubmit = { pricePaise, qty, freightPaise, validDays, terms ->
                vm.submitQuote(rfq.id, pricePaise, qty, freightPaise, validDays, terms)
            }
        )
    }

    if (showAddProductDialog) {
        AddProductDialog(
            categories = state.categories,
            onDismiss = { showAddProductDialog = false },
            onSubmit = { categoryId, title, brand, sku, unit, moq, basePrice, stock, desc, tiers ->
                vm.createProduct(
                    categoryId = categoryId,
                    title = title,
                    brand = brand,
                    sku = sku,
                    unit = unit,
                    moq = moq,
                    basePricePaise = basePrice,
                    initialStock = stock,
                    description = desc,
                    tiers = tiers
                )
            }
        )
    }
}

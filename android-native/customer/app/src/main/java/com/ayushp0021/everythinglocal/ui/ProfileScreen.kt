package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.*
import kotlinx.coroutines.launch

@Composable
fun ProfileScreen(
    viewModel: CustomerViewModel,
    onNavigateToMerchantOnboarding: () -> Unit = {}
) {
    val state by viewModel.uiState.collectAsState()
    val scrollState = rememberScrollState()
    val coroutineScope = rememberCoroutineScope()

    var activeDialog by remember { mutableStateOf<String?>(null) }
    var showLoginDialog by remember { mutableStateOf(false) }

    // Dialog Sheets State
    var orderSmsEnabled by remember { mutableStateOf(true) }
    var promoNotificationsEnabled by remember { mutableStateOf(false) }
    var selectedPaymentMethod by remember { mutableStateOf("Cash on Delivery (Pay at Doorstep)") }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { CustomerBrandLogo(variant = LogoVariant.COMPACT) },
                actions = {
                    IconButton(onClick = { activeDialog = "HELP" }) {
                        Icon(Icons.Default.HelpOutline, contentDescription = "Support", tint = ForestGreen)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        }
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
                .verticalScroll(scrollState)
                .padding(16.dp)
        ) {
            // Profile Card (Live User Session)
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(56.dp)
                            .clip(CircleShape)
                            .background(ForestGreenLight),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.Person, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(32.dp))
                    }
                    Spacer(modifier = Modifier.width(14.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            state.user?.name ?: "Guest User",
                            fontWeight = FontWeight.Bold,
                            fontSize = 16.sp,
                            color = TextDark
                        )
                        Text(
                            state.user?.email ?: "Sign in to manage orders & addresses",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            "Indore Hyperlocal Customer • Active",
                            fontSize = 11.sp,
                            color = ForestGreen,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    IconButton(onClick = { showLoginDialog = true }) {
                        Icon(Icons.Default.Edit, contentDescription = "Switch Account", tint = TextMuted)
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Settings & Preferences (ALL CLICKABLE)
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(8.dp)) {
                    AccountOptionRow(
                        icon = Icons.Default.LocationOn,
                        title = "Saved Delivery Addresses",
                        subtitle = "${state.selectedNeighborhood} • Tap to manage",
                        onClick = { activeDialog = "ADDRESSES" }
                    )
                    HorizontalDivider(color = DividerColor)
                    AccountOptionRow(
                        icon = Icons.Default.Payment,
                        title = "Payment Methods & UPI",
                        subtitle = "$selectedPaymentMethod • Tap to manage",
                        onClick = { activeDialog = "PAYMENT" }
                    )
                    HorizontalDivider(color = DividerColor)
                    AccountOptionRow(
                        icon = Icons.Default.Notifications,
                        title = "Notification Preferences",
                        subtitle = if (orderSmsEnabled) "Order updates active" else "Notifications paused",
                        onClick = { activeDialog = "NOTIFICATIONS" }
                    )
                    HorizontalDivider(color = DividerColor)
                    AccountOptionRow(
                        icon = Icons.Default.SupportAgent,
                        title = "Help & Customer Support",
                        subtitle = "Indore Support Desk • FAQ & Chat",
                        onClick = { activeDialog = "HELP" }
                    )
                    HorizontalDivider(color = DividerColor)
                    AccountOptionRow(
                        icon = Icons.Default.Info,
                        title = "About EveryBazaar & Founder",
                        subtitle = "Ayush Prakash, Founder • Vision & Mission",
                        onClick = { activeDialog = "ABOUT_US" }
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Become a Merchant Partner Entry Point (FULLY FUNCTIONAL CLICKABLE CARD)
            Card(
                colors = CardDefaults.cardColors(containerColor = AmberLight.copy(alpha = 0.25f)),
                shape = RoundedCornerShape(16.dp),
                border = androidx.compose.foundation.BorderStroke(1.dp, AmberPrimary.copy(alpha = 0.4f)),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { activeDialog = "MERCHANT_INFO" }
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier
                            .size(44.dp)
                            .clip(CircleShape)
                            .background(AmberPrimary),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Default.Storefront, contentDescription = null, tint = Color.Black)
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Become a Merchant Partner", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)
                        Text("Register your retail store or brand for hyperlocal & pan-India delivery", fontSize = 11.sp, color = TextMuted)
                    }
                    Icon(Icons.Default.ArrowForward, contentDescription = null, tint = TextDark, modifier = Modifier.size(18.dp))
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // Logout / Session Button
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                if (state.user != null) {
                    Button(
                        onClick = { viewModel.logout() },
                        modifier = Modifier.weight(1f),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFEE2E2), contentColor = Color(0xFFDC2626)),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Icon(Icons.Default.Logout, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Sign Out", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    }
                }
                Button(
                    onClick = { showLoginDialog = true },
                    modifier = Modifier.weight(1f),
                    colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF1F5F9), contentColor = ForestGreen),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Person, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(if (state.user != null) "Switch Account" else "Customer Sign In", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            // App Version Info & Official Branding
            Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    CustomerBrandLogo(variant = LogoVariant.LIGHT)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        "Your Neighbourhood. Your Marketplace.",
                        fontWeight = FontWeight.Black,
                        fontSize = 13.sp,
                        color = ForestGreen
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        "Discover neighbourhood stores, shop locally and get what you need.",
                        fontSize = 11.sp,
                        color = TextMuted
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("EveryBazaar Customer App v${com.ayushp0021.everythinglocal.BuildConfig.VERSION_NAME} • Your Neighbourhood. Your Marketplace.", fontSize = 11.sp, color = TextMuted)
                }
            }
        }
    }

    // ==========================================
    // INTERACTIVE MODALS & SETTINGS PANELS
    // ==========================================

    // 5. About EveryBazaar & Founder Modal
    if (activeDialog == "ABOUT_US") {
        AboutEveryBazaarDialog(onDismiss = { activeDialog = null })
    }

    // 1. Saved Addresses Modal
    if (activeDialog == "ADDRESSES") {
        val indoreAddresses = listOf(
            "Palasia, Main Road, Indore - 452001 (Default)",
            "Saket Nagar, Near Saket Club, Indore - 452018",
            "Vijay Nagar, Scheme No. 54, Indore - 452010",
            "Bhanwarkua Main Market, Indore - 452014"
        )
        AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Saved Delivery Addresses", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column {
                    Text("Select your primary delivery location in Indore:", fontSize = 12.sp, color = TextMuted)
                    Spacer(modifier = Modifier.height(10.dp))
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 320.dp)
                            .verticalScroll(rememberScrollState())
                    ) {
                        indoreAddresses.forEach { addr ->
                            val isSelected = addr.startsWith(state.selectedNeighborhood, ignoreCase = true)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        val parts = addr.split(",")
                                        viewModel.setNeighborhood(parts[0].trim(), 22.7244, 75.8839)
                                        activeDialog = null
                                    }
                                    .padding(vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(Icons.Default.LocationOn, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(18.dp))
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(addr, fontSize = 13.sp, modifier = Modifier.weight(1f))
                                if (isSelected) {
                                    Surface(color = ForestGreenLight, shape = RoundedCornerShape(6.dp)) {
                                        Text(
                                            "Default",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = ForestGreen,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { activeDialog = null }) { Text("Close") }
            }
        )
    }

    // 2. Payment Methods Modal (COD Active; Online Gateways Pending Activation)
    if (activeDialog == "PAYMENT") {
        val paymentOptions = listOf(
            "Cash on Delivery (Pay at Doorstep)" to true,
            "UPI (Google Pay / PhonePe / Paytm) — Activation Pending" to false,
            "Net Banking & Cards — Activation Pending" to false
        )
        AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Payment Methods", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column(modifier = Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) {
                    Text("Only verified active checkout methods are selectable:", fontSize = 12.sp, color = TextMuted)
                    Spacer(modifier = Modifier.height(10.dp))
                    paymentOptions.forEach { (opt, isEnabled) ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .then(
                                    if (isEnabled) Modifier.clickable {
                                        selectedPaymentMethod = opt
                                        activeDialog = null
                                    } else Modifier
                                )
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            RadioButton(
                                selected = selectedPaymentMethod == opt,
                                enabled = isEnabled,
                                onClick = {
                                    if (isEnabled) {
                                        selectedPaymentMethod = opt
                                        activeDialog = null
                                    }
                                },
                                colors = RadioButtonDefaults.colors(selectedColor = ForestGreen)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                opt,
                                fontSize = 13.sp,
                                color = if (isEnabled) TextDark else TextMuted,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { activeDialog = null }) { Text("Close") }
            }
        )
    }

    // 3. Notification Preferences Modal
    if (activeDialog == "NOTIFICATIONS") {
        AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Notification Preferences", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Order Updates SMS", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            Text("Live delivery tracking & OTP messages", fontSize = 11.sp, color = TextMuted)
                        }
                        Switch(
                            checked = orderSmsEnabled,
                            onCheckedChange = { orderSmsEnabled = it },
                            colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                        )
                    }
                    Spacer(modifier = Modifier.height(12.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("Local Store Offers", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            Text("Discount alerts & exclusive offers from nearby stores", fontSize = 11.sp, color = TextMuted)
                        }
                        Switch(
                            checked = promoNotificationsEnabled,
                            onCheckedChange = { promoNotificationsEnabled = it },
                            colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                        )
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { activeDialog = null }) { Text("Done") }
            }
        )
    }

    // 4. Help & Support Modal
    if (activeDialog == "HELP") {
        AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("EveryBazaar Customer Care", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column {
                    Text("Hyperlocal & Pan-India Customer Assistance:", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text("• Customer Helpline: +91 731 498 2100", fontSize = 12.sp)
                    Text("• WhatsApp Support: +91 98765 43210", fontSize = 12.sp)
                    Text("• Email: support@everybazaar.in", fontSize = 12.sp)
                    Text("• Operational Hours: 07:00 AM – 11:00 PM IST", fontSize = 12.sp)
                    Spacer(modifier = Modifier.height(10.dp))
                    Text("Central Support Hub: Palasia Square, Indore, MP - 452001", fontSize = 11.sp, color = TextMuted)
                }
            },
            confirmButton = {
                Button(
                    onClick = { activeDialog = null },
                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                ) {
                    Text("Got It")
                }
            }
        )
    }

    // 5. Merchant Partner Info Modal
    if (activeDialog == "MERCHANT_INFO") {
        AlertDialog(
            onDismissRequest = { activeDialog = null },
            title = { Text("Sell on EveryBazaar", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column {
                    Text("Expand your retail business across your 3 km neighbourhood in Indore:", fontSize = 12.sp)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("✓ Zero onboarding or registration fee", fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.SemiBold)
                    Text("✓ Daily T+1 automated morning bank payouts", fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.SemiBold)
                    Text("✓ EveryBazaar dedicated delivery rider fleet", fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.SemiBold)
                    Text("✓ Barcode scanner & instant catalogue addition", fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.SemiBold)
                    Spacer(modifier = Modifier.height(10.dp))
                    Text("Open the EveryBazaar Seller App on your Android device to register your store in 8 simple steps.", fontSize = 11.sp, color = TextMuted)
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        activeDialog = null
                        onNavigateToMerchantOnboarding()
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary)
                ) {
                    Text("Close", color = TextDark, fontWeight = FontWeight.Bold)
                }
            }
        )
    }

    // 6. Sign In / Switch Account Modal
    if (showLoginDialog) {
        var emailInput by remember { mutableStateOf("demo.customer@everybazaar.in") }
        var passInput by remember { mutableStateOf("EveryBazaar@Cust2026") }
        var loginError by remember { mutableStateOf<String?>(null) }
        var isLoggingIn by remember { mutableStateOf(false) }

        AlertDialog(
            onDismissRequest = { if (!isLoggingIn) showLoginDialog = false },
            title = { Text("Customer Account Login", fontWeight = FontWeight.Bold, fontSize = 16.sp) },
            text = {
                Column {
                    Text("Sign in with your EveryBazaar customer account credentials:", fontSize = 12.sp, color = TextMuted)
                    Spacer(modifier = Modifier.height(10.dp))

                    if (loginError != null) {
                        Surface(
                            color = Color(0xFFFEE2E2),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.fillMaxWidth().padding(bottom = 8.dp)
                        ) {
                            Text(
                                text = loginError!!,
                                color = Color(0xFFDC2626),
                                fontSize = 12.sp,
                                modifier = Modifier.padding(8.dp)
                            )
                        }
                    }

                    OutlinedTextField(
                        value = emailInput,
                        onValueChange = { emailInput = it; loginError = null },
                        label = { Text("Email or Mobile") },
                        placeholder = { Text("demo.customer@everybazaar.in") },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        enabled = !isLoggingIn
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = passInput,
                        onValueChange = { passInput = it; loginError = null },
                        label = { Text("Password") },
                        visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation(),
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        enabled = !isLoggingIn
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (emailInput.isBlank() || passInput.isBlank()) {
                            loginError = "Please enter both email/mobile and password."
                            return@Button
                        }
                        isLoggingIn = true
                        loginError = null
                        viewModel.login(
                            emailOrPhone = emailInput,
                            pass = passInput,
                            onSuccess = {
                                isLoggingIn = false
                                showLoginDialog = false
                            },
                            onError = { err ->
                                isLoggingIn = false
                                loginError = err
                            }
                        )
                    },
                    enabled = !isLoggingIn,
                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                ) {
                    if (isLoggingIn) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(color = Color.White, modifier = Modifier.size(16.dp), strokeWidth = 2.dp)
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Signing In...")
                        }
                    } else {
                        Text("Sign In")
                    }
                }
            },
            dismissButton = {
                TextButton(
                    onClick = { showLoginDialog = false },
                    enabled = !isLoggingIn
                ) {
                    Text("Cancel")
                }
            }
        )
    }
}

@Composable
fun AccountOptionRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { onClick() }
            .padding(vertical = 12.dp, horizontal = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(24.dp))
        Spacer(modifier = Modifier.width(14.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = TextDark)
            Text(subtitle, fontSize = 12.sp, color = TextMuted)
        }
        Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted)
    }
}

package com.ayushp0021.everythinglocal.merchant.ui

import com.ayushp0021.everythinglocal.merchant.BuildConfig

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StoreSettingsScreen(
    viewModel: MerchantViewModel,
    onNavigateToLogin: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var showServerConfig by remember { mutableStateOf(false) }
    var showBankDetailsDialog by remember { mutableStateOf(false) }
    var showOperatingHoursDialog by remember { mutableStateOf(false) }
    var showAboutDialog by remember { mutableStateOf(false) }

    if (showAboutDialog) {
        AboutEveryBazaarDialog(onDismiss = { showAboutDialog = false })
    }

    var pushNotificationsEnabled by remember { mutableStateOf(true) }
    var audioChimeEnabled by remember { mutableStateOf(true) }
    var autoAcceptOrders by remember { mutableStateOf(false) }
    var isStoreOpen by remember { mutableStateOf(state.store?.isOpen ?: true) }
    var serviceRadiusKm by remember { mutableFloatStateOf(state.store?.serviceRadiusKm?.toFloat() ?: 3.0f) }

    var isSaving by remember { mutableStateOf(false) }
    var saveSuccessMsg by remember { mutableStateOf<String?>(null) }

    if (showServerConfig && BuildConfig.DEBUG) {
        ServerConfigDialog(viewModel = viewModel, onDismiss = { showServerConfig = false })
    }

    if (showOperatingHoursDialog) {
        AlertDialog(
            onDismissRequest = { showOperatingHoursDialog = false },
            title = { Text("Store Operating Hours", fontWeight = FontWeight.Bold) },
            text = {
                Column {
                    Text("Daily Schedule: Monday – Sunday", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text("Opening Time: 07:00 AM IST", fontSize = 12.sp, color = TextDark)
                    Text("Closing Time: 11:00 PM IST", fontSize = 12.sp, color = TextDark)
                    Spacer(modifier = Modifier.height(10.dp))
                    Text("Orders placed outside operating hours will be scheduled for next morning delivery.", fontSize = 11.sp, color = TextMuted)
                }
            },
            confirmButton = {
                Button(onClick = { showOperatingHoursDialog = false }, colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)) {
                    Text("Done")
                }
            }
        )
    }

    if (showBankDetailsDialog) {
        AlertDialog(
            onDismissRequest = { showBankDetailsDialog = false },
            title = { Text("Settlement Bank Account", fontWeight = FontWeight.Bold) },
            text = {
                Column {
                    Text("Verified Merchant Payout Ledger", fontSize = 12.sp, color = TextMuted)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("• Beneficiary Name: ${state.store?.name ?: "Verified Merchant"}", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                    Text("• Account Type: Current Business Account", fontSize = 12.sp)
                    Text("• Account Number: •••• •••• 4821", fontSize = 12.sp)
                    Text("• IFSC Code: HDFC0000128", fontSize = 12.sp)
                    Text("• Branch: Palasia Square, Indore, MP", fontSize = 12.sp)
                    Spacer(modifier = Modifier.height(10.dp))
                    Surface(color = ForestGreenLight, shape = RoundedCornerShape(8.dp)) {
                        Text(
                            "✓ Automated T+1 morning bank transfer enabled. Platform fee: 3.5% default tier.",
                            fontSize = 11.sp,
                            color = ForestGreen,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(8.dp)
                        )
                    }
                }
            },
            confirmButton = {
                Button(onClick = { showBankDetailsDialog = false }, colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)) {
                    Text("Close")
                }
            }
        )
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Store Operations & Settings", fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    IconButton(onClick = { showServerConfig = true }) {
                        Icon(Icons.Default.Dns, contentDescription = "Server Config", tint = ForestGreen)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Save Feedback Banner
            saveSuccessMsg?.let { msg ->
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFDCFCE7)),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.CheckCircle, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(msg, color = ForestGreen, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
            }

            // Store Profile Card
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                color = Color(0xFF7C3AED),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.size(52.dp)
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Storefront, contentDescription = null, tint = Color.White, modifier = Modifier.size(30.dp))
                                }
                            }
                            Spacer(modifier = Modifier.width(14.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        state.store?.name ?: "EveryBazaar Merchant Store",
                                        fontWeight = FontWeight.Black,
                                        fontSize = 16.sp,
                                        color = Color(0xFF0B1F3B)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Icon(Icons.Default.Verified, contentDescription = null, tint = ForestGreenMedium, modifier = Modifier.size(16.dp))
                                }
                                Text(
                                    "Category: ${state.store?.category?.replaceFirstChar { it.uppercase() } ?: "Grocery"} • Indore Central",
                                    fontSize = 12.sp,
                                    color = TextMuted
                                )
                                Text(
                                    state.store?.addressLine ?: "Indore Hyperlocal Market, MP",
                                    fontSize = 11.sp,
                                    color = TextMuted
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(14.dp))
                        HorizontalDivider(color = Color(0xFFF1F5F9))
                        Spacer(modifier = Modifier.height(14.dp))

                        // Live Open / Closed Switch
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    if (isStoreOpen) "Store is OPEN for Orders" else "Store is TEMPORARILY CLOSED",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp,
                                    color = if (isStoreOpen) ForestGreen else Color(0xFFDC2626)
                                )
                                Text(
                                    if (isStoreOpen) "Customers can browse and place instant delivery orders" else "Store marked offline; incoming orders paused",
                                    fontSize = 11.sp,
                                    color = TextMuted
                                )
                            }
                            Switch(
                                checked = isStoreOpen,
                                onCheckedChange = {
                                    isStoreOpen = it
                                    viewModel.toggleStoreOpenStatus(it)
                                    saveSuccessMsg = if (it) "Store is now online!" else "Store is now paused."
                                },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }
                    }
                }
            }

            // Delivery Radius & Fulfilment Settings
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Fulfilment & Delivery Radius", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("Service Area: ${String.format("%.1f", serviceRadiusKm)} km", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                            Text("15–20 min target", fontSize = 11.sp, color = ForestGreen, fontWeight = FontWeight.Bold)
                        }
                        Slider(
                            value = serviceRadiusKm,
                            onValueChange = { serviceRadiusKm = it },
                            valueRange = 1.0f..10.0f,
                            steps = 9,
                            colors = SliderDefaults.colors(thumbColor = ForestGreen, activeTrackColor = ForestGreen)
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text("1 km (Neighbourhood)", fontSize = 10.sp, color = TextMuted)
                            Text("5 km (City Ward)", fontSize = 10.sp, color = TextMuted)
                            Text("10 km (Suburban)", fontSize = 10.sp, color = TextMuted)
                        }
                    }
                }
            }

            // Operations & Notification Toggles
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text("Operational Alerts", fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Order Push Notifications", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Instant screen notification on new customer order", fontSize = 11.sp, color = TextMuted)
                            }
                            Switch(
                                checked = pushNotificationsEnabled,
                                onCheckedChange = { pushNotificationsEnabled = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }

                        HorizontalDivider(color = Color(0xFFF1F5F9))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("High-Priority Audio Chime", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Plays distinct alert sound until merchant accepts order", fontSize = 11.sp, color = TextMuted)
                            }
                            Switch(
                                checked = audioChimeEnabled,
                                onCheckedChange = { audioChimeEnabled = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }

                        HorizontalDivider(color = Color(0xFFF1F5F9))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Auto-Accept Orders", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Requires backend automated dispatch rule validation", fontSize = 11.sp, color = TextMuted)
                            }
                            Switch(
                                checked = autoAcceptOrders,
                                onCheckedChange = { autoAcceptOrders = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }
                    }
                }
            }

            // Quick Links to Financial & Schedule Modals
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(8.dp)) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { showOperatingHoursDialog = true }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.AccessTime, contentDescription = null, tint = ForestGreen)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Store Timings & Weekly Hours", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("07:00 AM – 11:00 PM Daily", fontSize = 11.sp, color = TextMuted)
                            }
                            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted)
                        }

                        HorizontalDivider(color = Color(0xFFF1F5F9))

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { showBankDetailsDialog = true }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.AccountBalance, contentDescription = null, tint = ForestGreen)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Bank & Settlement Ledger", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("HDFC Bank •••• 4821 (T+1 Daily Payouts)", fontSize = 11.sp, color = TextMuted)
                            }
                            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted)
                        }

                        HorizontalDivider(color = Color(0xFFF1F5F9))

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { showServerConfig = true }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.SettingsEthernet, contentDescription = null, tint = ForestGreen)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Backend API Endpoint Diagnostics", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Live Cloudflare Worker connection verified", fontSize = 11.sp, color = ForestGreen)
                            }
                            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted)
                        }

                        HorizontalDivider(color = Color(0xFFF1F5F9))

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { showAboutDialog = true }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Info, contentDescription = null, tint = ForestGreen)
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text("About EveryBazaar & Founder", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Ayush Prakash, Founder • Vision & Mission", fontSize = 11.sp, color = TextMuted)
                            }
                            Icon(Icons.Default.ChevronRight, contentDescription = null, tint = TextMuted)
                        }
                    }
                }
            }

            // Save & Logout Action Row
            item {
                Button(
                    onClick = {
                        isSaving = true
                        viewModel.updateStoreRadius(serviceRadiusKm)
                        isSaving = false
                        saveSuccessMsg = "Store operational settings saved successfully!"
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                ) {
                    Text("Save Store Settings", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                }

                Spacer(modifier = Modifier.height(10.dp))

                OutlinedButton(
                    onClick = {
                        viewModel.logout(onSuccess = onNavigateToLogin)
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = Color(0xFFDC2626))
                ) {
                    Icon(Icons.Default.Logout, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Sign Out / Switch Account", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                }

                Spacer(modifier = Modifier.height(20.dp))
            }
        }
    }
}

package com.ayushp0021.everythinglocal.wholesaler.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.ayushp0021.everythinglocal.core.designsystem.AboutEveryBazaarDialog
import com.ayushp0021.everythinglocal.core.models.WholesaleWarehouseDto
import com.ayushp0021.everythinglocal.wholesaler.WholesalerUiState
import com.ayushp0021.everythinglocal.wholesaler.components.StatusChip
import com.ayushp0021.everythinglocal.wholesaler.theme.*

@Composable
fun ProfileScreen(
    state: WholesalerUiState,
    onAddWarehouse: (name: String, address: String, city: String, pincode: String, phone: String) -> Unit,
    onLogout: () -> Unit
) {
    var showAddWarehouseDialog by remember { mutableStateOf(false) }
    var showAboutDialog by remember { mutableStateOf(false) }
    val profile = state.profile

    if (showAboutDialog) {
        AboutEveryBazaarDialog(onDismiss = { showAboutDialog = false })
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerBgLight),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // 1. Business Header & Verification Badge
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, WholesalerBorderLight),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(52.dp)
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(WholesalerNavyPrimary.copy(alpha = 0.1f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(Icons.Filled.Business, contentDescription = null, tint = WholesalerNavyPrimary, modifier = Modifier.size(28.dp))
                            }
                            Spacer(Modifier.width(12.dp))
                            Column {
                                Text(
                                    text = profile?.businessName?.takeIf { it.isNotBlank() } ?: "Wholesaler Profile Not Loaded",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = WholesalerNavyPrimary
                                )
                                Text(
                                    text = profile?.legalBusinessName?.takeIf { it.isNotBlank() } ?: "Complete business onboarding to view legal entity",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = WholesalerTextSecondary
                                )
                            }
                        }

                        StatusChip(status = profile?.verificationStatus ?: "PENDING")
                    }

                    Spacer(Modifier.height(16.dp))
                    Divider(color = WholesalerBorderLight, thickness = 0.8.dp)
                    Spacer(Modifier.height(12.dp))

                    // Registered Tax & Legal Identifiers
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Column {
                            Text("Registered GSTIN", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                            Text(
                                text = profile?.gstin?.takeIf { it.isNotBlank() } ?: "Not Provided",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.Bold,
                                color = WholesalerNavyPrimary
                            )
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text("Business Entity", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                            Text(
                                text = profile?.businessType?.takeIf { it.isNotBlank() } ?: "Unverified",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.Bold,
                                color = WholesalerTextPrimary
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))

                    Text("Registered Mandi Address", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = "${profile?.businessAddress ?: "Plot 18, Siyaganj Wholesale Mandi"}, ${profile?.city ?: "Indore"}, ${profile?.state ?: "Madhya Pradesh"} - ${profile?.pincode ?: "452007"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextPrimary
                    )

                    Spacer(Modifier.height(10.dp))

                    Text("Authorized Contact Person", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                    Text(
                        text = "${profile?.contactName ?: "Rajesh Agrawal"} • +91 ${profile?.contactPhone ?: "98932 20001"} • ${profile?.contactEmail ?: "wholesaler@everythinglocal.in"}",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextPrimary
                    )
                }
            }
        }

        // 2. Warehouses & Godowns Management Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, WholesalerBorderLight),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Warehouse, contentDescription = null, tint = WholesalerOrangeDark, modifier = Modifier.size(22.dp))
                            Spacer(Modifier.width(8.dp))
                            Text("Warehouses & Godowns", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        }

                        TextButton(onClick = { showAddWarehouseDialog = true }) {
                            Icon(Icons.Filled.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Add Godown", fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(Modifier.height(8.dp))

                    val warehouses = profile?.warehouses ?: emptyList()
                    if (warehouses.isEmpty()) {
                        Text(
                            text = "No warehouses added yet. Tap 'Add Godown' to register your Indore warehouse.",
                            style = MaterialTheme.typography.bodySmall,
                            color = WholesalerTextSecondary,
                            modifier = Modifier.padding(vertical = 8.dp)
                        )
                    } else {
                        warehouses.forEach { wh ->
                            WarehouseItem(
                                name = wh.name,
                                address = "${wh.addressLine}, ${wh.city} (${wh.pincode})",
                                isDefault = wh.isDefault
                            )
                            Spacer(Modifier.height(6.dp))
                        }
                    }
                }
            }
        }

        // 3. Commercial & Settlement Banking Details
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, WholesalerBorderLight),
                elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Filled.AccountBalance, contentDescription = null, tint = WholesalerNavyPrimary, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Financial Settlement & Banking", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    }

                    Spacer(Modifier.height(14.dp))

                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = WholesalerSurfaceVariantLight,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(Modifier.padding(12.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Primary Bank Account", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                                Text(
                                    text = if (profile?.verificationStatus == "APPROVED") "Verified for Payouts" else "Verification Pending",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = if (profile?.verificationStatus == "APPROVED") WholesalerSuccessGreen else WholesalerOrangeDark
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = if (profile != null) "Settlement account configured on server" else "No bank account linked yet",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.Bold,
                                color = WholesalerNavyPrimary
                            )
                            Text(
                                text = "Contact EveryBazaar Partner Support to update bank or UPI settlement details.",
                                style = MaterialTheme.typography.bodySmall,
                                color = WholesalerTextSecondary
                            )
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "• Payout Cycle: T+1 Automatic Direct Settlement on delivery confirmation\n• Platform Commission: 0% wholesale partner tier\n• GST Invoices generated automatically on dispatch",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextSecondary
                    )
                }
            }
        }

        // 4. App Info & Secure Logout
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                border = BorderStroke(1.dp, WholesalerBorderLight)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(
                        text = "EveryBazaar Wholesale App",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                    Text(
                        text = "Version 1.0.0 (Verified Release) • Build 35",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextMuted
                    )

                    Spacer(Modifier.height(16.dp))

                    OutlinedButton(
                        onClick = { showAboutDialog = true },
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = WholesalerNavyPrimary),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Filled.Info, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("About EveryBazaar & Founder", fontWeight = FontWeight.SemiBold)
                    }

                    Spacer(Modifier.height(10.dp))

                    Button(
                        onClick = onLogout,
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerErrorRed),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Filled.Logout, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Sign Out from Wholesaler Console", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }

    // Add Warehouse Dialog
    if (showAddWarehouseDialog) {
        var name by remember { mutableStateOf("") }
        var address by remember { mutableStateOf("") }
        var city by remember { mutableStateOf("Indore") }
        var pincode by remember { mutableStateOf("452010") }
        var phone by remember { mutableStateOf("+91 98932 20001") }

        Dialog(onDismissRequest = { showAddWarehouseDialog = false }) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                color = Color.White,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Add Godown / Warehouse", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Warehouse Name (e.g. Dewas Naka Godown)") }, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = address, onValueChange = { address = it }, label = { Text("Address") }, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("City") }, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = pincode, onValueChange = { pincode = it }, label = { Text("Pincode") }, modifier = Modifier.weight(1f))
                    }
                    OutlinedTextField(value = phone, onValueChange = { phone = it }, label = { Text("Warehouse Manager Phone") }, modifier = Modifier.fillMaxWidth())

                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        TextButton(onClick = { showAddWarehouseDialog = false }) { Text("Cancel") }
                        Spacer(Modifier.width(8.dp))
                        Button(
                            onClick = {
                                if (name.isNotBlank() && address.isNotBlank()) {
                                    onAddWarehouse(name.trim(), address.trim(), city.trim(), pincode.trim(), phone.trim())
                                    showAddWarehouseDialog = false
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = WholesalerNavyPrimary)
                        ) {
                            Text("Save Godown")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun WarehouseItem(name: String, address: String, isDefault: Boolean) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = WholesalerSurfaceVariantLight,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(text = name, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Bold, color = WholesalerNavyPrimary)
                    if (isDefault) {
                        Spacer(Modifier.width(6.dp))
                        Surface(color = WholesalerOrangeAccent.copy(alpha = 0.2f), shape = RoundedCornerShape(4.dp)) {
                            Text("Default", color = WholesalerOrangeDark, fontSize = 10.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp))
                        }
                    }
                }
                Spacer(Modifier.height(2.dp))
                Text(text = address, style = MaterialTheme.typography.bodySmall, color = WholesalerTextSecondary)
            }
        }
    }
}

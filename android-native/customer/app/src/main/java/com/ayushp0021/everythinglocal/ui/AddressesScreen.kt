package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.outlined.LocationOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes
import com.ayushp0021.everythinglocal.core.designsystem.components.EmptyStateView

@Composable
fun AddressesScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onRequireAuth: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    var showAddForm by remember { mutableStateOf(false) }

    var label by remember { mutableStateOf("Home") }
    var addressLine by remember { mutableStateOf("") }
    var landmark by remember { mutableStateOf("") }
    var city by remember { mutableStateOf(state.selectedLocation.city.ifBlank { "Indore" }) }
    var pincode by remember { mutableStateOf(state.selectedLocation.pincode) }
    var isDefault by remember { mutableStateOf(false) }

    LaunchedEffect(state.isLoggedIn) {
        if (state.isLoggedIn) viewModel.loadAddresses()
    }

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
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onBack, modifier = Modifier.testTag("addresses_back_button")) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back", tint = EveryBazaarColors.Navy)
                    }
                    Text("Saved Addresses", style = MaterialTheme.typography.titleMedium, color = EveryBazaarColors.Navy)
                }
                if (state.isLoggedIn) {
                    IconButton(
                        onClick = { showAddForm = !showAddForm },
                        modifier = Modifier.testTag("addresses_add_toggle")
                    ) {
                        Icon(Icons.Default.Add, contentDescription = "Add address", tint = EveryBazaarColors.Navy)
                    }
                }
            }
        }

        if (!state.isLoggedIn) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                EmptyStateView(
                    icon = Icons.Outlined.LocationOff,
                    title = "Sign in to manage addresses",
                    description = "Save your home and work addresses for faster checkout.",
                    actionLabel = "Sign In / Register",
                    onAction = onRequireAuth
                )
            }
            return@Column
        }

        LazyColumn(
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (!state.addressError.isNullOrBlank()) {
                item {
                    Surface(
                        color = EveryBazaarColors.ErrorBg,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = state.addressError ?: "",
                            color = EveryBazaarColors.Error,
                            style = MaterialTheme.typography.bodySmall,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }

            if (showAddForm) {
                item {
                    Card(
                        shape = EveryBazaarShapes.large,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                    ) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Text("New Delivery Address", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("Home", "Work", "Other").forEach { tag ->
                                    FilterChip(
                                        selected = label == tag,
                                        onClick = { label = tag },
                                        label = { Text(tag) }
                                    )
                                }
                            }
                            OutlinedTextField(
                                value = addressLine,
                                onValueChange = { addressLine = it },
                                label = { Text("House / Flat / Street") },
                                modifier = Modifier.fillMaxWidth().testTag("address_line_input")
                            )
                            OutlinedTextField(
                                value = landmark,
                                onValueChange = { landmark = it },
                                label = { Text("Landmark (optional)") },
                                modifier = Modifier.fillMaxWidth()
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = city,
                                    onValueChange = { city = it },
                                    label = { Text("City") },
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = pincode,
                                    onValueChange = { pincode = it.filter(Char::isDigit).take(6) },
                                    label = { Text("PIN Code") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.weight(1f).testTag("address_pincode_input")
                                )
                            }
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(checked = isDefault, onCheckedChange = { isDefault = it })
                                Text("Set as default address", style = MaterialTheme.typography.bodySmall)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedButton(
                                    onClick = { showAddForm = false },
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Text("Cancel")
                                }
                                Button(
                                    onClick = {
                                        viewModel.addAddress(
                                            label = label,
                                            addressLine = addressLine,
                                            landmark = landmark,
                                            city = city,
                                            pincode = pincode,
                                            isDefault = isDefault
                                        ) {
                                            addressLine = ""
                                            landmark = ""
                                            showAddForm = false
                                        }
                                    },
                                    modifier = Modifier.weight(1f).testTag("address_save_button"),
                                    colors = ButtonDefaults.buttonColors(containerColor = EveryBazaarColors.Navy)
                                ) {
                                    Text("Save")
                                }
                            }
                        }
                    }
                }
            }

            if (state.isAddressLoading && state.savedAddresses.isEmpty()) {
                item {
                    Box(modifier = Modifier.fillMaxWidth().padding(32.dp), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = EveryBazaarColors.Navy)
                    }
                }
            } else if (state.savedAddresses.isEmpty() && !showAddForm) {
                item {
                    EmptyStateView(
                        icon = Icons.Outlined.LocationOff,
                        title = "No saved addresses",
                        description = "Add an address to make checkout effortless.",
                        actionLabel = "Add Address",
                        onAction = { showAddForm = true }
                    )
                }
            } else {
                items(state.savedAddresses, key = { it.id }) { addr ->
                    Card(
                        shape = EveryBazaarShapes.large,
                        colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White),
                        border = BorderStroke(
                            width = if (addr.isDefault) 1.5.dp else 1.dp,
                            color = if (addr.isDefault) EveryBazaarColors.WholesaleForest else EveryBazaarColors.BorderDefault
                        )
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Default.LocationOn, contentDescription = null, tint = EveryBazaarColors.WholesaleForest)
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(addr.label, fontWeight = FontWeight.Bold, color = EveryBazaarColors.Navy)
                                    if (addr.isDefault) {
                                        Spacer(modifier = Modifier.width(6.dp))
                                        Surface(color = EveryBazaarColors.SuccessBg, shape = RoundedCornerShape(6.dp)) {
                                            Text(
                                                "DEFAULT",
                                                fontSize = 9.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                color = EveryBazaarColors.WholesaleForest,
                                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                            )
                                        }
                                    }
                                }
                                IconButton(onClick = { viewModel.deleteAddress(addr.id) }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete address", tint = EveryBazaarColors.Error)
                                }
                            }
                            Text(
                                text = listOfNotNull(addr.addressLine, addr.landmark, "${addr.city} - ${addr.pincode}").joinToString(", "),
                                style = MaterialTheme.typography.bodySmall,
                                color = EveryBazaarColors.TextSecondary
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                TextButton(onClick = {
                                    viewModel.selectSavedAddress(addr)
                                    onBack()
                                }) {
                                    Text("Use Here", fontWeight = FontWeight.Bold)
                                }
                                if (!addr.isDefault) {
                                    TextButton(onClick = { viewModel.setDefaultAddress(addr.id) }) {
                                        Text("Set Default")
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

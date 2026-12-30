package com.ayushp0021.everythinglocal.ui

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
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
import com.ayushp0021.everythinglocal.core.models.GeocodedLocation

@Composable
fun LocationPickerSheet(
    viewModel: CustomerViewModel,
    onDismiss: () -> Unit,
    onOpenAddresses: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()
    var pincodeInput by remember { mutableStateOf("") }

    val permissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions()
    ) { result ->
        val granted = result[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            result[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            viewModel.detectGpsLocation { loc ->
                if (loc != null) onDismiss()
            }
        } else {
            viewModel.detectGpsLocation() // surfaces clean permission-denied error
        }
    }

    ModalBottomSheet(
        onDismissRequest = onDismiss,
        containerColor = EveryBazaarColors.White,
        shape = RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Select Delivery Location",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy
                )
                IconButton(onClick = onDismiss) {
                    Icon(Icons.Default.Close, contentDescription = "Close")
                }
            }

            // GPS Button
            Button(
                onClick = {
                    permissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                },
                enabled = !state.isGpsDetecting,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp)
                    .testTag("detect_gps_button"),
                shape = EveryBazaarShapes.medium,
                colors = ButtonDefaults.buttonColors(
                    containerColor = EveryBazaarColors.Navy,
                    contentColor = EveryBazaarColors.White
                )
            ) {
                if (state.isGpsDetecting) {
                    CircularProgressIndicator(
                        color = EveryBazaarColors.AccentGold,
                        strokeWidth = 2.dp,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Detecting GPS location...")
                } else {
                    Icon(Icons.Default.MyLocation, contentDescription = null, tint = EveryBazaarColors.AccentGold)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Use Current GPS Location", fontWeight = FontWeight.Bold)
                }
            }

            if (!state.gpsError.isNullOrBlank()) {
                Surface(
                    color = EveryBazaarColors.ErrorBg,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(
                        text = state.gpsError ?: "",
                        color = EveryBazaarColors.Error,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            // PIN code checker
            Text(
                text = "Check PIN code serviceability",
                style = MaterialTheme.typography.titleSmall,
                color = EveryBazaarColors.Navy
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = pincodeInput,
                    onValueChange = { pincodeInput = it.filter(Char::isDigit).take(6) },
                    placeholder = { Text("Enter 6-digit PIN") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("pincode_input")
                )
                Button(
                    onClick = { viewModel.checkPincode(pincodeInput) },
                    enabled = !state.isPincodeChecking && pincodeInput.length == 6,
                    modifier = Modifier
                        .height(52.dp)
                        .testTag("check_pincode_button"),
                    shape = EveryBazaarShapes.medium,
                    colors = ButtonDefaults.buttonColors(containerColor = EveryBazaarColors.WholesaleForest)
                ) {
                    if (state.isPincodeChecking) {
                        CircularProgressIndicator(
                            color = EveryBazaarColors.White,
                            strokeWidth = 2.dp,
                            modifier = Modifier.size(16.dp)
                        )
                    } else {
                        Text("Check")
                    }
                }
            }

            state.pincodeCheckResult?.let { pin ->
                Surface(
                    color = if (pin.isServiceable) EveryBazaarColors.SuccessBg else EveryBazaarColors.WarningBg,
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = if (pin.isServiceable) "PIN ${pin.pincode} is serviceable" else "PIN ${pin.pincode} not currently serviceable",
                            fontWeight = FontWeight.Bold,
                            color = EveryBazaarColors.Navy,
                            fontSize = 13.sp
                        )
                        val info = listOfNotNull(
                            pin.hub.takeIf { it.isNotBlank() },
                            pin.state.takeIf { it.isNotBlank() },
                            pin.estimatedDeliveryText.takeIf { it.isNotBlank() }
                        ).joinToString(" • ")
                        if (info.isNotBlank()) {
                            Text(text = info, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
                        }
                        if (pin.isServiceable) {
                            Spacer(modifier = Modifier.height(6.dp))
                            TextButton(
                                onClick = {
                                    viewModel.selectLocation(
                                        GeocodedLocation(
                                            id = "pin-${pin.pincode}",
                                            name = pin.hub.ifBlank { "PIN ${pin.pincode}" },
                                            locality = pin.hub.replace(" Hub", "").ifBlank { pin.pincode },
                                            city = pin.hub.replace(" Hub", "").ifBlank { "Indore" },
                                            state = pin.state.ifBlank { "Madhya Pradesh" },
                                            pincode = pin.pincode,
                                            latitude = state.selectedLocation.latitude,
                                            longitude = state.selectedLocation.longitude,
                                            formattedAddress = "${pin.hub}, ${pin.state} - ${pin.pincode}",
                                            isServiceable = true,
                                            deliveryEta = pin.estimatedDeliveryText
                                        )
                                    )
                                    onDismiss()
                                }
                            ) {
                                Text("Use this PIN area", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }

            // Saved addresses
            if (state.isLoggedIn) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Saved Addresses", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                    TextButton(onClick = {
                        onDismiss()
                        onOpenAddresses()
                    }) {
                        Text("Manage")
                    }
                }
                if (state.savedAddresses.isEmpty()) {
                    Text(
                        text = "No saved addresses yet. Add one from Manage Addresses.",
                        style = MaterialTheme.typography.bodySmall,
                        color = EveryBazaarColors.TextSecondary
                    )
                } else {
                    state.savedAddresses.forEach { addr ->
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    viewModel.selectSavedAddress(addr)
                                    onDismiss()
                                },
                            shape = EveryBazaarShapes.medium,
                            border = BorderStroke(1.dp, EveryBazaarColors.BorderDefault),
                            color = EveryBazaarColors.SurfaceSubtle
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Icon(
                                    Icons.Default.LocationOn,
                                    contentDescription = null,
                                    tint = if (addr.isDefault) EveryBazaarColors.WholesaleForest else EveryBazaarColors.Navy
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = if (addr.isDefault) "${addr.label} • Default" else addr.label,
                                        fontWeight = FontWeight.Bold,
                                        color = EveryBazaarColors.Navy,
                                        fontSize = 13.sp
                                    )
                                    Text(
                                        text = "${addr.addressLine}, ${addr.city} - ${addr.pincode}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.TextSecondary
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Recent Locations
            if (state.recentLocations.isNotEmpty()) {
                Text("Recent Locations", style = MaterialTheme.typography.titleSmall, color = EveryBazaarColors.Navy)
                state.recentLocations.forEach { loc ->
                    Surface(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                viewModel.selectLocation(loc)
                                onDismiss()
                            },
                        shape = EveryBazaarShapes.medium,
                        color = EveryBazaarColors.SurfaceSubtle
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.History, contentDescription = null, tint = EveryBazaarColors.TextSecondary)
                            Spacer(modifier = Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(loc.name.ifBlank { loc.locality }, fontWeight = FontWeight.SemiBold, color = EveryBazaarColors.Navy, fontSize = 13.sp)
                                Text(loc.formattedAddress.ifBlank { loc.city }, style = MaterialTheme.typography.bodySmall, color = EveryBazaarColors.TextSecondary)
                            }
                        }
                    }
                }
            }
        }
    }
}

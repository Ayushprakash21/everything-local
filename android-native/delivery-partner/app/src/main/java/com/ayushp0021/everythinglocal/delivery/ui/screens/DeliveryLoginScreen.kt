package com.ayushp0021.everythinglocal.delivery.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Security
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.delivery.R
import com.ayushp0021.everythinglocal.delivery.theme.*
import com.ayushp0021.everythinglocal.delivery.viewmodel.DeliveryViewModel

@Composable
fun DeliveryLoginScreen(
    viewModel: DeliveryViewModel,
    onLoginSuccess: () -> Unit,
    onNavigateToOnboarding: () -> Unit
) {
    var phone by remember { mutableStateOf("") }
    var otp by remember { mutableStateOf("") }
    var otpSent by remember { mutableStateOf(false) }

    val state by viewModel.uiState.collectAsState()
    val focusManager = LocalFocusManager.current

    val isPhoneValid = phone.replace(Regex("[^0-9]"), "").length == 10
    val isOtpValid = otp.trim().length == 6

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(DeliveryBackground)
            .padding(20.dp),
        contentAlignment = Alignment.Center
    ) {
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 440.dp),
            shape = RoundedCornerShape(24.dp),
            colors = CardDefaults.cardColors(containerColor = DeliverySurface),
            elevation = CardDefaults.cardElevation(defaultElevation = 6.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(28.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                // Official EveryBazaar Delivery Partner Brand Identity
                Box(
                    modifier = Modifier
                        .size(80.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .border(1.5.dp, DeliveryBorder, RoundedCornerShape(20.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.eb_delivery_brand),
                        contentDescription = "EveryBazaar Delivery Partner",
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(RoundedCornerShape(20.dp))
                    )
                }

                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = "EveryBazaar",
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Bold,
                        color = DeliveryNavyPrimary,
                        letterSpacing = (-0.5).sp
                    )

                    Surface(
                        shape = RoundedCornerShape(50),
                        color = DeliveryGreenBg,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DeliveryGreenLight)
                    ) {
                        Text(
                            text = "DELIVERY PARTNER",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.ExtraBold,
                            color = DeliveryGreenDark,
                            letterSpacing = 0.5.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp)
                        )
                    }
                }

                Text(
                    text = if (!otpSent)
                        "Enter your 10-digit mobile number to access your delivery console or register"
                    else
                        "Enter the 6-digit verification code sent to +91 $phone",
                    fontSize = 13.sp,
                    color = DeliveryTextSecondary,
                    textAlign = TextAlign.Center,
                    lineHeight = 18.sp,
                    modifier = Modifier.padding(horizontal = 8.dp)
                )

                // Error alert with guaranteed dismiss option
                if (!state.errorMessage.isNullOrBlank()) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = DeliveryErrorBg,
                        border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFFFCA5A5)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.ErrorOutline,
                                contentDescription = "Error",
                                tint = DeliveryErrorRed,
                                modifier = Modifier.size(20.dp)
                            )
                            Text(
                                text = state.errorMessage ?: "",
                                color = Color(0xFF991B1B),
                                fontSize = 12.sp,
                                lineHeight = 16.sp,
                                modifier = Modifier.weight(1f)
                            )
                            IconButton(
                                onClick = { viewModel.clearMessages() },
                                modifier = Modifier.size(24.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Close,
                                    contentDescription = "Dismiss",
                                    tint = Color(0xFF991B1B),
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                        }
                    }
                }

                // Success alert (e.g. OTP sent notification)
                if (!state.successMessage.isNullOrBlank() && state.errorMessage == null) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = DeliveryGreenBg,
                        border = androidx.compose.foundation.BorderStroke(1.dp, DeliveryGreenLight),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = state.successMessage ?: "",
                            color = DeliveryGreenDark,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }

                // Phone Input Screen
                if (!otpSent) {
                    OutlinedTextField(
                        value = phone,
                        onValueChange = { input ->
                            val digitsOnly = input.filter { it.isDigit() }
                            if (digitsOnly.length <= 10) {
                                phone = digitsOnly
                                if (state.errorMessage != null) viewModel.clearMessages()
                            }
                        },
                        label = { Text("Mobile Number", fontSize = 13.sp) },
                        placeholder = { Text("10-digit mobile number", fontSize = 13.sp) },
                        prefix = {
                            Text(
                                "+91 ",
                                fontWeight = FontWeight.Bold,
                                color = DeliveryNavyPrimary,
                                fontSize = 14.sp
                            )
                        },
                        leadingIcon = {
                            Icon(
                                Icons.Default.Phone,
                                contentDescription = null,
                                tint = DeliveryGreenDark
                            )
                        },
                        singleLine = true,
                        enabled = !state.isLoading,
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Number,
                            imeAction = ImeAction.Done
                        ),
                        keyboardActions = KeyboardActions(onDone = {
                            focusManager.clearFocus()
                            if (isPhoneValid && !state.isLoading) {
                                viewModel.sendOtp(phone) { otpSent = true }
                            }
                        }),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = DeliveryGreenDark,
                            unfocusedBorderColor = DeliveryBorder,
                            focusedLabelColor = DeliveryGreenDark
                        ),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )
                } else {
                    // OTP Input Screen
                    OutlinedTextField(
                        value = otp,
                        onValueChange = { input ->
                            val digitsOnly = input.filter { it.isDigit() }
                            if (digitsOnly.length <= 6) {
                                otp = digitsOnly
                                if (state.errorMessage != null) viewModel.clearMessages()
                            }
                        },
                        label = { Text("6-Digit OTP Code", fontSize = 13.sp) },
                        placeholder = { Text("e.g. 123456", fontSize = 13.sp) },
                        leadingIcon = {
                            Icon(
                                Icons.Default.Lock,
                                contentDescription = null,
                                tint = DeliveryGreenDark
                            )
                        },
                        singleLine = true,
                        enabled = !state.isLoading,
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Number,
                            imeAction = ImeAction.Done
                        ),
                        keyboardActions = KeyboardActions(onDone = {
                            focusManager.clearFocus()
                            if (isOtpValid && !state.isLoading) {
                                viewModel.verifyOtp(phone, otp) {
                                    if (state.profile == null || state.profile?.approvalStatus == "DRAFT") {
                                        onNavigateToOnboarding()
                                    } else {
                                        onLoginSuccess()
                                    }
                                }
                            }
                        }),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = DeliveryGreenDark,
                            unfocusedBorderColor = DeliveryBorder,
                            focusedLabelColor = DeliveryGreenDark
                        ),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )
                }

                // Primary Action Button
                Button(
                    onClick = {
                        focusManager.clearFocus()
                        if (!otpSent) {
                            viewModel.sendOtp(phone) { otpSent = true }
                        } else {
                            viewModel.verifyOtp(phone, otp) {
                                if (state.profile == null || state.profile?.approvalStatus == "DRAFT") {
                                    onNavigateToOnboarding()
                                } else {
                                    onLoginSuccess()
                                }
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = DeliveryNavyPrimary,
                        disabledContainerColor = Color(0xFFCBD5E1)
                    ),
                    enabled = !state.isLoading && (if (!otpSent) isPhoneValid else isOtpValid)
                ) {
                    if (state.isLoading) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CircularProgressIndicator(
                                color = Color.White,
                                modifier = Modifier.size(20.dp),
                                strokeWidth = 2.5.dp
                            )
                            Text(
                                text = if (!otpSent) "Requesting OTP..." else "Verifying...",
                                color = Color.White,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    } else {
                        Text(
                            text = if (!otpSent) "Continue with OTP" else "Verify & Enter Console",
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }

                // Secondary controls when OTP is sent
                if (otpSent) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        TextButton(
                            onClick = {
                                otpSent = false
                                otp = ""
                                viewModel.clearMessages()
                            },
                            enabled = !state.isLoading
                        ) {
                            Icon(
                                Icons.Default.ArrowBack,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                                tint = DeliveryNavyPrimary
                            )
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("Change Number", color = DeliveryNavyPrimary, fontSize = 12.sp)
                        }

                        TextButton(
                            onClick = {
                                viewModel.sendOtp(phone) {
                                    // Resent successfully
                                }
                            },
                            enabled = !state.isLoading && state.resendCooldownSeconds == 0
                        ) {
                            Text(
                                text = if (state.resendCooldownSeconds > 0)
                                    "Resend in ${state.resendCooldownSeconds}s"
                                else
                                    "Resend Code",
                                color = if (state.resendCooldownSeconds > 0) DeliveryTextMuted else DeliveryGreenDark,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }

                // Statutory Platform Security Notice
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 8.dp),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.Security,
                        contentDescription = "Secured",
                        tint = DeliveryTextMuted,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "Official EveryBazaar Delivery Partner Platform",
                        fontSize = 11.sp,
                        color = DeliveryTextMuted,
                        fontWeight = FontWeight.Medium
                    )
                }
            }
        }
    }
}

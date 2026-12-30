package com.ayushp0021.everythinglocal.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.core.designsystem.CustomerBrandLogo
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarColors
import com.ayushp0021.everythinglocal.core.designsystem.EveryBazaarShapes

@Composable
fun AuthScreen(
    viewModel: CustomerViewModel,
    onAuthenticated: () -> Unit,
    onBack: () -> Unit
) {
    BackHandler { onBack() }

    val state by viewModel.uiState.collectAsState()
    var isRegisterMode by remember { mutableStateOf(false) }

    var emailOrPhone by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(EveryBazaarColors.SurfaceBackground)
    ) {
        Surface(color = EveryBazaarColors.White, shadowElevation = 1.dp) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = onBack,
                    modifier = Modifier.testTag("auth_back_button")
                ) {
                    Icon(
                        Icons.AutoMirrored.Filled.ArrowBack,
                        contentDescription = "Back",
                        tint = EveryBazaarColors.Navy
                    )
                }
                Text(
                    text = if (isRegisterMode) "Create Account" else "Sign In",
                    style = MaterialTheme.typography.titleMedium,
                    color = EveryBazaarColors.Navy
                )
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 460.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Spacer(modifier = Modifier.height(12.dp))
                CustomerBrandLogo()
                Spacer(modifier = Modifier.height(20.dp))

                // Mode Tabs
                Surface(
                    shape = EveryBazaarShapes.medium,
                    color = EveryBazaarColors.SurfaceMuted,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(modifier = Modifier.padding(4.dp)) {
                        listOf(false to "Sign In", true to "Register").forEach { (reg, label) ->
                            val selected = isRegisterMode == reg
                            Surface(
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                                    .testTag(if (reg) "auth_tab_register" else "auth_tab_login"),
                                shape = EveryBazaarShapes.small,
                                color = if (selected) EveryBazaarColors.White else androidx.compose.ui.graphics.Color.Transparent,
                                shadowElevation = if (selected) 1.dp else 0.dp,
                                onClick = {
                                    isRegisterMode = reg
                                    viewModel.clearAuthError()
                                }
                            ) {
                                Box(contentAlignment = Alignment.Center) {
                                    Text(
                                        text = label,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (selected) EveryBazaarColors.Navy else EveryBazaarColors.TextSecondary,
                                        fontSize = 14.sp
                                    )
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(20.dp))

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = EveryBazaarShapes.large,
                    colors = CardDefaults.cardColors(containerColor = EveryBazaarColors.White)
                ) {
                    Column(
                        modifier = Modifier.padding(18.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        if (!state.sessionExpiredBanner.isNullOrBlank()) {
                            Surface(
                                color = EveryBazaarColors.WarningBg,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        Icons.Default.Info,
                                        contentDescription = null,
                                        tint = EveryBazaarColors.Warning
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = state.sessionExpiredBanner ?: "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.Navy
                                    )
                                }
                            }
                        }

                        if (!state.authError.isNullOrBlank()) {
                            Surface(
                                color = EveryBazaarColors.ErrorBg,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_error_banner")
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        Icons.Default.ErrorOutline,
                                        contentDescription = "Error",
                                        tint = EveryBazaarColors.Error
                                    )
                                    Spacer(modifier = Modifier.width(8.dp))
                                    Text(
                                        text = state.authError ?: "",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EveryBazaarColors.Error
                                    )
                                }
                            }
                        }

                        if (isRegisterMode) {
                            OutlinedTextField(
                                value = name,
                                onValueChange = { name = it },
                                label = { Text("Full Name") },
                                leadingIcon = { Icon(Icons.Default.Person, contentDescription = null) },
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_name_input")
                            )
                            OutlinedTextField(
                                value = email,
                                onValueChange = { email = it },
                                label = { Text("Email Address") },
                                leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_email_input")
                            )
                            OutlinedTextField(
                                value = phone,
                                onValueChange = { phone = it.filter(Char::isDigit).take(10) },
                                label = { Text("Mobile Number (optional)") },
                                leadingIcon = { Icon(Icons.Default.Phone, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_phone_input")
                            )
                        } else {
                            OutlinedTextField(
                                value = emailOrPhone,
                                onValueChange = { emailOrPhone = it },
                                label = { Text("Email or Phone Number") },
                                leadingIcon = { Icon(Icons.Default.AccountCircle, contentDescription = null) },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                                singleLine = true,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("auth_identifier_input")
                            )
                        }

                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Password") },
                            leadingIcon = { Icon(Icons.Default.Lock, contentDescription = null) },
                            trailingIcon = {
                                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                    Icon(
                                        imageVector = if (passwordVisible) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                        contentDescription = if (passwordVisible) "Hide password" else "Show password"
                                    )
                                }
                            },
                            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                            singleLine = true,
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("auth_password_input")
                        )

                        Spacer(modifier = Modifier.height(4.dp))

                        Button(
                            onClick = {
                                if (isRegisterMode) {
                                    viewModel.register(name, email, phone, password, onSuccess = onAuthenticated)
                                } else {
                                    viewModel.login(emailOrPhone, password, onSuccess = onAuthenticated)
                                }
                            },
                            enabled = !state.isAuthLoading,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(50.dp)
                                .testTag("auth_submit_button"),
                            shape = EveryBazaarShapes.medium,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = EveryBazaarColors.Navy,
                                contentColor = EveryBazaarColors.White
                            )
                        ) {
                            if (state.isAuthLoading) {
                                CircularProgressIndicator(
                                    color = EveryBazaarColors.AccentGold,
                                    strokeWidth = 2.dp,
                                    modifier = Modifier.size(20.dp)
                                )
                            } else {
                                Text(
                                    text = if (isRegisterMode) "Create Customer Account" else "Sign In",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))
                Text(
                    text = "Connecting to EveryBazaar staging API over encrypted HTTPS.",
                    style = MaterialTheme.typography.bodySmall,
                    color = EveryBazaarColors.TextSecondary
                )
            }
        }
    }
}

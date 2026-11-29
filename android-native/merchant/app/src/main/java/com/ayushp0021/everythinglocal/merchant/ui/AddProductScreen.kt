package com.ayushp0021.everythinglocal.merchant.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddProductScreen(
    viewModel: MerchantViewModel,
    onOpenScanner: () -> Unit,
    onSuccess: () -> Unit,
    onBack: () -> Unit
) {
    val state by viewModel.uiState.collectAsState()

    // Section 1: Barcode
    var manualBarcode by remember { mutableStateOf("") }
    var selectedBarcodeType by remember { mutableStateOf("EAN-13") }

    // Section 2: Image
    var localImageUri by remember { mutableStateOf<Uri?>(null) }

    // Section 3: Product Details
    var name by remember { mutableStateOf("") }
    var brand by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Grocery & Staples") }
    var subcategory by remember { mutableStateOf("Atta, Flours & Grains") }
    var packageSize by remember { mutableStateOf("") }
    var unitOfMeasurement by remember { mutableStateOf("kg") }
    var description by remember { mutableStateOf("") }
    var sku by remember { mutableStateOf("") }

    // Section 4: Pricing
    var mrpText by remember { mutableStateOf("") }
    var priceText by remember { mutableStateOf("") }
    var taxClassification by remember { mutableStateOf("GST 5%") }

    // Section 5: Inventory
    var stockText by remember { mutableStateOf("25") }
    var lowStockThreshold by remember { mutableStateOf("5") }
    var allowOutOfStockOrder by remember { mutableStateOf(false) }

    // Section 6: Fulfilment
    var isInstantDeliveryEligible by remember { mutableStateOf(true) }
    var prepTimeMinutes by remember { mutableStateOf("10") }

    // Section 7: Publishing & Submission
    var isPublishLive by remember { mutableStateOf(true) }
    var validationError by remember { mutableStateOf<String?>(null) }
    var isSubmitting by remember { mutableStateOf(false) }

    // Auto-fill from barcode lookup match
    LaunchedEffect(state.lookupMatch) {
        state.lookupMatch?.let { match ->
            name = match.name
            brand = match.brand ?: ""
            packageSize = match.packageSize ?: ""
            category = match.category
            if (match.mrpPaise > 0) mrpText = (match.mrpPaise / 100.0).toString()
            if (match.pricePaise > 0) priceText = (match.pricePaise / 100.0).toString()
        }
    }

    LaunchedEffect(state.scannedBarcode) {
        state.scannedBarcode?.let {
            manualBarcode = it
        }
    }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            localImageUri = uri
            viewModel.uploadProductImage(uri)
        }
    }

    // Discount percentage calculation
    val discountPercent = remember(mrpText, priceText) {
        val m = mrpText.toDoubleOrNull() ?: 0.0
        val p = priceText.toDoubleOrNull() ?: 0.0
        if (m > p && m > 0.0) {
            Math.round(((m - p) / m) * 100)
        } else {
            0
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Add Store Product", fontWeight = FontWeight.Bold, fontSize = 17.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        bottomBar = {
            // STICKY BOTTOM ACTION AREA (Never obscured by keyboard)
            Surface(
                color = Color.White,
                shadowElevation = 12.dp,
                modifier = Modifier
                    .fillMaxWidth()
                    .imePadding()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    validationError?.let { err ->
                        Text(
                            err,
                            color = Color(0xFFDC2626),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(bottom = 8.dp)
                        )
                    }

                    Button(
                        onClick = {
                            val mrp = (mrpText.toDoubleOrNull() ?: 0.0)
                            val price = (priceText.toDoubleOrNull() ?: 0.0)
                            val stock = stockText.toIntOrNull() ?: 0

                            if (name.isBlank()) {
                                validationError = "Please enter a valid product name."
                                return@Button
                            }
                            if (price <= 0.0) {
                                validationError = "Please enter a valid selling price greater than ₹0."
                                return@Button
                            }
                            if (mrp > 0.0 && price > mrp) {
                                validationError = "Selling price (₹$price) cannot be higher than MRP (₹$mrp)."
                                return@Button
                            }

                            validationError = null
                            isSubmitting = true

                            val mrpPaise = ((if (mrp > 0.0) mrp else price) * 100).toInt()
                            val pricePaise = (price * 100).toInt()

                            viewModel.saveProduct(
                                name = name.trim(),
                                category = category.trim(),
                                mrpPaise = mrpPaise,
                                pricePaise = pricePaise,
                                stock = if (isPublishLive) stock else 0,
                                brand = brand.ifBlank { null },
                                packageSize = packageSize.ifBlank { null },
                                barcode = manualBarcode.ifBlank { null },
                                sku = sku.ifBlank { null },
                                description = description.ifBlank { null },
                                onSuccess = {
                                    isSubmitting = false
                                    onSuccess()
                                }
                            )
                        },
                        enabled = !isSubmitting,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(50.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = ForestGreen)
                    ) {
                        if (isSubmitting) {
                            CircularProgressIndicator(color = Color.White, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Publishing Product...", fontWeight = FontWeight.Bold)
                        } else {
                            Icon(Icons.Default.Publish, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                if (isPublishLive) "Publish Product to Catalogue ➔" else "Save as Draft ➔",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp
                            )
                        }
                    }
                }
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(SurfaceOffWhite)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            // Section 1: Barcode Identification
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.QrCode, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("1. Barcode & GTIN Lookup", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                        Spacer(modifier = Modifier.height(10.dp))

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("EAN-13", "EAN-8", "UPC").forEach { type ->
                                FilterChip(
                                    selected = selectedBarcodeType == type,
                                    onClick = { selectedBarcodeType = type },
                                    label = { Text(type, fontSize = 11.sp) }
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = manualBarcode,
                                onValueChange = { manualBarcode = it },
                                placeholder = { Text("Scan or enter barcode...") },
                                modifier = Modifier.weight(1f),
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                            )
                            Button(
                                onClick = {
                                    if (manualBarcode.isNotBlank()) {
                                        viewModel.onBarcodeScanned(manualBarcode.trim())
                                    }
                                },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary)
                            ) {
                                Text("Lookup", color = TextDark, fontWeight = FontWeight.Bold)
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        OutlinedButton(
                            onClick = onOpenScanner,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp)
                        ) {
                            Icon(Icons.Default.QrCodeScanner, contentDescription = null, tint = ForestGreen)
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("Open Live Camera Scanner", color = ForestGreen, fontWeight = FontWeight.SemiBold)
                        }

                        state.statusMessage?.let {
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(it, fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.Medium)
                        }
                    }
                }
            }

            // Section 2: Product Image
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.AddPhotoAlternate, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("2. Product Image", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                        Spacer(modifier = Modifier.height(10.dp))

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(80.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(Color(0xFFF1F5F9))
                                    .clickable { photoPickerLauncher.launch("image/*") },
                                contentAlignment = Alignment.Center
                            ) {
                                val displayUrl = state.uploadedImageUrl ?: localImageUri?.toString()
                                if (!displayUrl.isNullOrBlank()) {
                                    AsyncImage(
                                        model = displayUrl,
                                        contentDescription = "Uploaded",
                                        modifier = Modifier.fillMaxSize(),
                                        contentScale = ContentScale.Crop
                                    )
                                } else {
                                    Icon(Icons.Default.AddPhotoAlternate, contentDescription = null, tint = TextMuted)
                                }
                            }

                            Spacer(modifier = Modifier.width(14.dp))

                            Column {
                                Button(
                                    onClick = { photoPickerLauncher.launch("image/*") },
                                    shape = RoundedCornerShape(8.dp),
                                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreenLight, contentColor = ForestGreen),
                                    modifier = Modifier.border(1.dp, ForestGreenMedium, RoundedCornerShape(8.dp))
                                ) {
                                    Text("Pick from Gallery / Camera", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                                }
                                Text("Uploaded to cloud storage with automatic compression", fontSize = 11.sp, color = TextMuted)
                            }
                        }
                    }
                }
            }

            // Section 3: Product Details
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.EditNote, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("3. Product Details", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }

                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it },
                            label = { Text("Product Name *") },
                            placeholder = { Text("e.g. Aashirvaad Shudh Chakki Atta") },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true
                        )

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = brand,
                                onValueChange = { brand = it },
                                label = { Text("Brand") },
                                placeholder = { Text("e.g. ITC") },
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                            OutlinedTextField(
                                value = packageSize,
                                onValueChange = { packageSize = it },
                                label = { Text("Pack Size") },
                                placeholder = { Text("e.g. 5 kg") },
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                        }

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = category,
                                onValueChange = { category = it },
                                label = { Text("Category *") },
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                            OutlinedTextField(
                                value = unitOfMeasurement,
                                onValueChange = { unitOfMeasurement = it },
                                label = { Text("Unit") },
                                placeholder = { Text("kg / pcs") },
                                modifier = Modifier.weight(0.6f),
                                singleLine = true
                            )
                        }

                        OutlinedTextField(
                            value = description,
                            onValueChange = { description = it },
                            label = { Text("Short Description") },
                            placeholder = { Text("Freshly ground 100% whole wheat flour...") },
                            modifier = Modifier.fillMaxWidth(),
                            maxLines = 3
                        )
                    }
                }
            }

            // Section 4: Pricing & Taxes
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.CurrencyRupee, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("4. Pricing & Applicable Taxes", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = mrpText,
                                onValueChange = { mrpText = it },
                                label = { Text("MRP (₹)") },
                                placeholder = { Text("260.00") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                            OutlinedTextField(
                                value = priceText,
                                onValueChange = { priceText = it },
                                label = { Text("Selling Price (₹) *") },
                                placeholder = { Text("235.00") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                        }

                        if (discountPercent > 0) {
                            Surface(color = ForestGreenLight, shape = RoundedCornerShape(8.dp)) {
                                Text(
                                    "✓ Customer saves $discountPercent% off MRP (Attractive deal tag displayed on EveryBazaar)",
                                    fontSize = 11.sp,
                                    color = ForestGreen,
                                    fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(8.dp)
                                )
                            }
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            listOf("GST 0%", "GST 5%", "GST 12%", "GST 18%").forEach { tax ->
                                FilterChip(
                                    selected = taxClassification == tax,
                                    onClick = { taxClassification = tax },
                                    label = { Text(tax, fontSize = 11.sp) }
                                )
                            }
                        }
                    }
                }
            }

            // Section 5: Inventory & Thresholds
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Inventory, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("5. Stock Units & Low-Stock Alerts", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }

                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = stockText,
                                onValueChange = { stockText = it },
                                label = { Text("Initial Stock *") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                            OutlinedTextField(
                                value = lowStockThreshold,
                                onValueChange = { lowStockThreshold = it },
                                label = { Text("Alert Threshold") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("Allow Pre-Order when Out of Stock", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Accept orders and restock before dispatch", fontSize = 11.sp, color = TextMuted)
                            }
                            Switch(
                                checked = allowOutOfStockOrder,
                                onCheckedChange = { allowOutOfStockOrder = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }
                    }
                }
            }

            // Section 6: Fulfilment Settings
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Speed, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("6. Fulfilment & Delivery Speed", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("15-20 Min Instant Delivery Eligible", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                Text("Available for immediate customer checkout", fontSize = 11.sp, color = TextMuted)
                            }
                            Switch(
                                checked = isInstantDeliveryEligible,
                                onCheckedChange = { isInstantDeliveryEligible = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Prep Time: ", fontSize = 12.sp, color = TextMuted)
                            listOf("5m", "10m", "15m", "30m").forEach { t ->
                                FilterChip(
                                    selected = prepTimeMinutes == t,
                                    onClick = { prepTimeMinutes = t },
                                    label = { Text(t, fontSize = 11.sp) },
                                    modifier = Modifier.padding(horizontal = 4.dp)
                                )
                            }
                        }
                    }
                }
            }

            // Section 7: Publishing Mode
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Default.Visibility, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(20.dp))
                            Spacer(modifier = Modifier.width(8.dp))
                            Text("7. Publishing Status", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        }
                        Spacer(modifier = Modifier.height(10.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    if (isPublishLive) "Publish Live Immediately" else "Save as Private Draft",
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 13.sp,
                                    color = if (isPublishLive) ForestGreen else TextDark
                                )
                                Text(
                                    if (isPublishLive) "Product will be visible to nearby customers right away" else "Saved in catalogue for later activation",
                                    fontSize = 11.sp,
                                    color = TextMuted
                                )
                            }
                            Switch(
                                checked = isPublishLive,
                                onCheckedChange = { isPublishLive = it },
                                colors = SwitchDefaults.colors(checkedThumbColor = ForestGreen, checkedTrackColor = ForestGreenLight)
                            )
                        }
                    }
                }
                Spacer(modifier = Modifier.height(30.dp))
            }
        }
    }
}

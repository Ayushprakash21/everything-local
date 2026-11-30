package com.ayushp0021.everythinglocal.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ayushp0021.everythinglocal.BuildConfig
import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.*
import com.ayushp0021.everythinglocal.core.network.NetworkClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.UUID

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SmartGroceryScreen(
    viewModel: CustomerViewModel,
    onBack: () -> Unit,
    onNavigateToCart: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val sessionManager = remember { SessionManager(context) }
    val api = remember {
        NetworkClient(
            tokenProvider = { kotlinx.coroutines.runBlocking { sessionManager.getToken() } },
            baseUrlProvider = { BuildConfig.API_BASE_URL },
            isDebug = BuildConfig.DEBUG
        ).api
    }

    var lists by remember { mutableStateOf<List<SmartListSummaryDto>>(emptyList()) }
    var budgetGuardian by remember { mutableStateOf(SmartListBudgetGuardianDto()) }
    var activeListId by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<SmartListItemDto>>(emptyList()) }
    var matches by remember { mutableStateOf<List<SmartListMatchEntryDto>>(emptyList()) }
    var optimisation by remember { mutableStateOf<SmartListOptimiseResponse?>(null) }
    var selectedStrategy by remember { mutableStateOf("LOWEST_COST") }

    var rawText by remember { mutableStateOf("") }
    var selectedFileName by remember { mutableStateOf<String?>(null) }
    var selectedFileBytes by remember { mutableStateOf<ByteArray?>(null) }
    var selectedFileMime by remember { mutableStateOf<String>("image/jpeg") }

    var isLoading by remember { mutableStateOf(false) }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val galleryLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            scope.launch(Dispatchers.IO) {
                val mime = context.contentResolver.getType(uri) ?: "image/jpeg"
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                withContext(Dispatchers.Main) {
                    if (bytes != null) {
                        selectedFileBytes = bytes
                        selectedFileMime = mime
                        selectedFileName = uri.lastPathSegment ?: "grocery_list"
                        errorMessage = null
                    }
                }
            }
        }
    }

    val pdfLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            scope.launch(Dispatchers.IO) {
                val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                withContext(Dispatchers.Main) {
                    if (bytes != null) {
                        selectedFileBytes = bytes
                        selectedFileMime = "application/pdf"
                        selectedFileName = uri.lastPathSegment ?: "grocery_list.pdf"
                        errorMessage = null
                    }
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        try {
            val res = withContext(Dispatchers.IO) { api.getSmartLists() }
            lists = res.lists
            budgetGuardian = res.budgetGuardian
            if (res.lists.isNotEmpty() && activeListId == null) {
                val firstId = res.lists.first().id
                activeListId = firstId
                val detail = withContext(Dispatchers.IO) { api.getSmartListDetail(firstId) }
                items = detail.items
                if (detail.items.isNotEmpty()) {
                    matches = withContext(Dispatchers.IO) {
                        api.matchSmartListProducts(firstId, mapOf("lat" to 22.7196, "lng" to 75.8577)).matches
                    }
                    optimisation = withContext(Dispatchers.IO) {
                        api.optimiseSmartList(firstId, mapOf("strategy" to selectedStrategy))
                    }
                }
            }
        } catch (e: Exception) {
            errorMessage = "Sign in to load your saved grocery lists."
        }
    }

    fun runExtractAndCompare() {
        if (selectedFileBytes == null && rawText.isBlank()) {
            errorMessage = "Choose a grocery list photo/PDF or type your items first."
            return
        }
        scope.launch {
            isLoading = true
            errorMessage = null
            statusMessage = null
            try {
                val listId = activeListId ?: withContext(Dispatchers.IO) {
                    api.createSmartList(SmartListCreateRequest(title = "Monthly Grocery List")).list.id
                }.also { activeListId = it }

                var uploadId: String? = null
                val fileBytes = selectedFileBytes
                if (fileBytes != null) {
                    uploadId = withContext(Dispatchers.IO) {
                        val client = OkHttpClient()
                        val token = sessionManager.getToken() ?: ""
                        val reqBody = MultipartBody.Builder()
                            .setType(MultipartBody.FORM)
                            .addFormDataPart(
                                "file",
                                selectedFileName ?: "list.jpg",
                                fileBytes.toRequestBody(selectedFileMime.toMediaTypeOrNull())
                            )
                            .build()
                        val req = Request.Builder()
                            .url("${BuildConfig.API_BASE_URL}v1/smart-lists/$listId/uploads")
                            .addHeader("Authorization", "Bearer $token")
                            .post(reqBody)
                            .build()
                        client.newCall(req).execute().use { resp ->
                            if (!resp.isSuccessful) throw RuntimeException("Upload failed (${resp.code})")
                            val bodyStr = resp.body?.string() ?: ""
                            Regex("\"id\"\\s*:\\s*\"([^\"]+)\"").find(bodyStr)?.groupValues?.getOrNull(1)
                        }
                    }
                }

                val proc = withContext(Dispatchers.IO) {
                    api.processSmartList(
                        listId,
                        SmartListProcessRequest(
                            rawText = rawText.takeIf { it.isNotBlank() },
                            uploadId = uploadId
                        )
                    )
                }
                items = proc.items
                matches = withContext(Dispatchers.IO) {
                    api.matchSmartListProducts(listId, mapOf("lat" to 22.7196, "lng" to 75.8577)).matches
                }
                optimisation = withContext(Dispatchers.IO) {
                    api.optimiseSmartList(listId, mapOf("strategy" to selectedStrategy))
                }
                statusMessage = "Extracted ${items.size} items and compared live Indore prices."
            } catch (e: Exception) {
                errorMessage = e.message ?: "Failed to process grocery list"
            } finally {
                isLoading = false
            }
        }
    }

    fun runAddApprovedToCart() {
        val listId = activeListId ?: return
        val opt = optimisation ?: return
        scope.launch {
            isLoading = true
            errorMessage = null
            try {
                withContext(Dispatchers.IO) { api.approveSmartList(listId) }
                val lines = opt.recommended.allocations.flatMap { st ->
                    st.items.map { SmartListCartLineRequest(it.productId, it.requestedQty) }
                }
                val res = withContext(Dispatchers.IO) {
                    api.addSmartListToCart(
                        listId,
                        SmartListAddToCartRequest(
                            idempotencyKey = "android-${UUID.randomUUID()}",
                            items = lines
                        )
                    )
                }
                viewModel.loadCart()
                statusMessage = "Added ${res.addedCount} items to your multi-store cart!"
                onNavigateToCart()
            } catch (e: Exception) {
                errorMessage = e.message ?: "Could not add items to cart"
            } finally {
                isLoading = false
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("AI Smart Grocery List", fontWeight = FontWeight.Black, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        containerColor = Color(0xFFF8FAFC)
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (errorMessage != null) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(
                            errorMessage!!,
                            color = Color(0xFF991B1B),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }

            if (statusMessage != null) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = ForestGreenLight),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(
                            statusMessage!!,
                            color = ForestGreen,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.padding(12.dp)
                        )
                    }
                }
            }

            // Upload / Type Card
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Upload or Type Grocery List", fontWeight = FontWeight.Black, fontSize = 15.sp, color = TextDark)
                        Text(
                            "Upload a photo or PDF, or paste your English/Hindi list below.",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            OutlinedButton(
                                onClick = { galleryLauncher.launch("image/*") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Icon(Icons.Default.Image, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Gallery", fontSize = 12.sp)
                            }
                            OutlinedButton(
                                onClick = { pdfLauncher.launch("application/pdf") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Icon(Icons.Default.PictureAsPdf, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Upload PDF", fontSize = 12.sp)
                            }
                        }
                        if (selectedFileName != null) {
                            Text("Selected: $selectedFileName", fontSize = 11.sp, color = ForestGreen, fontWeight = FontWeight.Bold)
                        }
                        OutlinedTextField(
                            value = rawText,
                            onValueChange = { rawText = it },
                            label = { Text("Paste/Type list (e.g. Aashirvaad Atta 5kg)") },
                            modifier = Modifier.fillMaxWidth(),
                            minLines = 3
                        )
                        Button(
                            onClick = { runExtractAndCompare() },
                            enabled = !isLoading,
                            colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (isLoading) "Processing..." else "Extract & Compare Local Prices", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }

            // Monthly Budget Guardian
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Monthly Budget Guardian", fontWeight = FontWeight.Black, fontSize = 14.sp, color = TextDark)
                        Text(
                            "This month spent: ${Formatters.formatPaise(budgetGuardian.currentMonthSpendPaise)} • Last month: ${Formatters.formatPaise(budgetGuardian.previousMonthSpendPaise)}",
                            fontSize = 12.sp,
                            color = TextMuted
                        )
                    }
                }
            }

            // Extracted Checklist
            if (items.isNotEmpty()) {
                item {
                    Text(
                        "Extracted Items (${items.size})",
                        fontWeight = FontWeight.Black,
                        fontSize = 15.sp,
                        color = TextDark
                    )
                }
                items(items) { item ->
                    val match = matches.find { it.item.id == item.id }
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(item.productName, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)
                                Text("${item.quantity} ${item.unit}", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = ForestGreen)
                            }
                            if (match?.bestMatch != null) {
                                val bm = match.bestMatch!!
                                Text(
                                    "${bm.productName} • ${Formatters.formatPaise(bm.pricePaise)} at ${bm.storeName}",
                                    fontSize = 12.sp,
                                    color = TextMuted
                                )
                            } else {
                                Text("Needs manual review / alternative", fontSize = 11.sp, color = AmberDark)
                            }
                        }
                    }
                }
            }

            // Optimisation & Add to Cart
            if (optimisation != null) {
                val opt = optimisation!!
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color(0xFF064E3B)),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("Optimised Basket", fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                listOf(
                                    "LOWEST_COST" to "Lowest Cost",
                                    "FEWER_STORES" to "Fewer Stores",
                                    "PREFERRED_BRANDS" to "Preferred"
                                ).forEach { (key, label) ->
                                    FilterChip(
                                        selected = selectedStrategy == key,
                                        onClick = {
                                            selectedStrategy = key
                                            val lid = activeListId ?: return@FilterChip
                                            scope.launch {
                                                optimisation = withContext(Dispatchers.IO) {
                                                    api.optimiseSmartList(lid, mapOf("strategy" to key))
                                                }
                                            }
                                        },
                                        label = { Text(label, fontSize = 11.sp) }
                                    )
                                }
                            }
                            Text(
                                "Total: ${Formatters.formatPaise(opt.recommended.totalPayablePaise)} (${opt.recommended.merchantCount} stores, Delivery ${Formatters.formatPaise(opt.recommended.deliveryFeesPaise)})",
                                color = AmberLight,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp
                            )
                            Button(
                                onClick = { runAddApprovedToCart() },
                                enabled = !isLoading && opt.recommended.allocations.isNotEmpty(),
                                colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary, contentColor = TextDark),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Icon(Icons.Default.ShoppingCart, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Add Approved Products to Cart", fontWeight = FontWeight.Black)
                            }
                        }
                    }
                }
            }
        }
    }
}

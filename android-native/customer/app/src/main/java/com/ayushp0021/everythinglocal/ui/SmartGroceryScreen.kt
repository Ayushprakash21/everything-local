package com.ayushp0021.everythinglocal.ui

import android.graphics.Bitmap
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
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
import java.io.ByteArrayOutputStream
import java.util.UUID

private data class StagedAndroidUpload(
    val id: String = UUID.randomUUID().toString(),
    val name: String,
    val mime: String,
    val bytes: ByteArray
)

private val ANDROID_PROCESSING_STEPS = listOf(
    "Uploading document",
    "Reading text",
    "Identifying products",
    "Understanding quantities",
    "Matching catalogue"
)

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

    var activeTab by remember { mutableStateOf("workspace") } // workspace | saved | success
    var lists by remember { mutableStateOf<List<SmartListSummaryDto>>(emptyList()) }
    var budgetGuardian by remember { mutableStateOf(SmartListBudgetGuardianDto()) }
    var activeListId by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<SmartListItemDto>>(emptyList()) }
    var matches by remember { mutableStateOf<List<SmartListMatchEntryDto>>(emptyList()) }
    var optimisation by remember { mutableStateOf<SmartListOptimiseResponse?>(null) }
    var selectedStrategy by remember { mutableStateOf("LOWEST_COST") }

    var rawText by remember { mutableStateOf("") }
    var stagedFiles by remember { mutableStateOf<List<StagedAndroidUpload>>(emptyList()) }
    var processingStep by remember { mutableStateOf<Int?>(null) }
    var addedCountSuccess by remember { mutableStateOf(0) }
    var isLoading by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val cameraLauncher = rememberLauncherForActivityResult(ActivityResultContracts.TakePicturePreview()) { bmp: Bitmap? ->
        if (bmp != null) {
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 85, out)
            stagedFiles = stagedFiles + StagedAndroidUpload(
                name = "camera_list_${System.currentTimeMillis()}.jpg",
                mime = "image/jpeg",
                bytes = out.toByteArray()
            )
            errorMessage = null
        }
    }

    val galleryLauncher = rememberLauncherForActivityResult(ActivityResultContracts.GetMultipleContents()) { uris: List<Uri> ->
        if (uris.isNotEmpty()) {
            scope.launch(Dispatchers.IO) {
                val added = uris.mapNotNull { uri ->
                    val mime = context.contentResolver.getType(uri) ?: "image/jpeg"
                    val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
                    bytes?.let { StagedAndroidUpload(name = uri.lastPathSegment ?: "image.jpg", mime = mime, bytes = it) }
                }
                withContext(Dispatchers.Main) {
                    stagedFiles = stagedFiles + added
                    errorMessage = null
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
                        stagedFiles = stagedFiles + StagedAndroidUpload(
                            name = uri.lastPathSegment ?: "grocery_list.pdf",
                            mime = "application/pdf",
                            bytes = bytes
                        )
                        errorMessage = null
                    }
                }
            }
        }
    }

    val voiceLauncher = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val spoken = result.data?.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (!spoken.isNullOrBlank()) {
            rawText = if (rawText.isBlank()) spoken else "$rawText\n$spoken"
        }
    }

    fun loadList(id: String) {
        scope.launch {
            isLoading = true
            try {
                val detail = withContext(Dispatchers.IO) { api.getSmartListDetail(id) }
                items = detail.items
                if (detail.items.isNotEmpty()) {
                    matches = withContext(Dispatchers.IO) {
                        api.matchSmartListProducts(id, mapOf("lat" to 22.7196, "lng" to 75.8577)).matches
                    }
                    optimisation = withContext(Dispatchers.IO) {
                        api.optimiseSmartList(id, mapOf("strategy" to selectedStrategy))
                    }
                } else {
                    matches = emptyList()
                    optimisation = null
                }
            } catch (e: Exception) {
                errorMessage = e.message
            } finally {
                isLoading = false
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
                loadList(firstId)
            }
        } catch (e: Exception) {
            errorMessage = "Sign in to load your saved grocery lists."
        }
    }

    fun runExtractAndCompare() {
        if (stagedFiles.isEmpty() && rawText.isBlank()) {
            errorMessage = "Capture or upload a grocery list or type your items first."
            return
        }
        scope.launch {
            errorMessage = null
            processingStep = 0
            try {
                val listId = activeListId ?: withContext(Dispatchers.IO) {
                    api.createSmartList(SmartListCreateRequest(title = "Monthly Grocery List")).list.id
                }.also { activeListId = it }

                var lastUploadId: String? = null
                for (sf in stagedFiles) {
                    lastUploadId = withContext(Dispatchers.IO) {
                        val client = OkHttpClient()
                        val token = sessionManager.getToken() ?: ""
                        val reqBody = MultipartBody.Builder()
                            .setType(MultipartBody.FORM)
                            .addFormDataPart("file", sf.name, sf.bytes.toRequestBody(sf.mime.toMediaTypeOrNull()))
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

                processingStep = 1
                val proc = withContext(Dispatchers.IO) {
                    api.processSmartList(
                        listId,
                        SmartListProcessRequest(rawText = rawText.takeIf { it.isNotBlank() }, uploadId = lastUploadId)
                    )
                }
                processingStep = 2
                items = proc.items
                processingStep = 3
                processingStep = 4
                matches = withContext(Dispatchers.IO) {
                    api.matchSmartListProducts(listId, mapOf("lat" to 22.7196, "lng" to 75.8577)).matches
                }
                optimisation = withContext(Dispatchers.IO) {
                    api.optimiseSmartList(listId, mapOf("strategy" to selectedStrategy))
                }
                lists = withContext(Dispatchers.IO) { api.getSmartLists().lists }
            } catch (e: Exception) {
                errorMessage = e.message ?: "Failed to process grocery list"
            } finally {
                processingStep = null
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
                addedCountSuccess = res.addedCount
                activeTab = "success"
            } catch (e: Exception) {
                errorMessage = e.message ?: "Could not add items to basket"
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
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    TextButton(onClick = { activeTab = if (activeTab == "saved") "workspace" else "saved" }) {
                        Text(
                            if (activeTab == "saved") "Current" else "Saved (${lists.size})",
                            color = ForestGreen,
                            fontWeight = FontWeight.Bold
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
            )
        },
        containerColor = Color(0xFFF8FAFC)
    ) { padding ->
        if (activeTab == "success") {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding)
                    .padding(24.dp),
                verticalArrangement = Arrangement.Center,
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Icon(Icons.Default.CheckCircle, contentDescription = null, tint = ForestGreen, modifier = Modifier.size(64.dp))
                Spacer(Modifier.height(16.dp))
                Text(
                    "Your grocery list has been added to your basket.",
                    fontWeight = FontWeight.Black,
                    fontSize = 18.sp,
                    color = TextDark
                )
                Spacer(Modifier.height(8.dp))
                Text("$addedCountSuccess items merged into your multi-store basket.", fontSize = 13.sp, color = TextMuted)
                Spacer(Modifier.height(20.dp))
                Button(
                    onClick = onNavigateToCart,
                    colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("View Basket", fontWeight = FontWeight.Black)
                }
                Spacer(Modifier.height(8.dp))
                OutlinedButton(
                    onClick = onBack,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Continue Shopping", fontWeight = FontWeight.Bold)
                }
            }
            return@Scaffold
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (errorMessage != null) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)), shape = RoundedCornerShape(12.dp)) {
                        Text(errorMessage!!, color = Color(0xFF991B1B), fontSize = 12.sp, modifier = Modifier.padding(12.dp))
                    }
                }
            }

            if (activeTab == "saved") {
                items(lists) { saved ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(saved.title, fontWeight = FontWeight.Black, fontSize = 14.sp, color = TextDark)
                            Text(
                                "${saved.itemCount} products • ${saved.status} • ${Formatters.formatPaise(saved.totalEstimatedPaise)}",
                                fontSize = 12.sp,
                                color = TextMuted
                            )
                            Button(
                                onClick = {
                                    activeListId = saved.id
                                    activeTab = "workspace"
                                    loadList(saved.id)
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Text("Reuse List", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
                return@LazyColumn
            }

            // Upload / Scan Card
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("1. Upload or Scan Grocery List", fontWeight = FontWeight.Black, fontSize = 15.sp, color = TextDark)
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                            OutlinedButton(
                                onClick = { cameraLauncher.launch(null) },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("Camera", fontSize = 11.sp)
                            }
                            OutlinedButton(
                                onClick = { galleryLauncher.launch("image/*") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("Gallery", fontSize = 11.sp)
                            }
                            OutlinedButton(
                                onClick = { pdfLauncher.launch("application/pdf") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("PDF", fontSize = 11.sp)
                            }
                            OutlinedButton(
                                onClick = {
                                    val intent = android.content.Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                        putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                        putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "en-IN")
                                        putExtra(android.speech.RecognizerIntent.EXTRA_PROMPT, "Speak grocery items & quantities")
                                    }
                                    try { voiceLauncher.launch(intent) } catch (_: Exception) {
                                        errorMessage = "Voice recognition unavailable on this device."
                                    }
                                },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text("Voice", fontSize = 11.sp)
                            }
                        }
                        stagedFiles.forEach { sf ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(sf.name, fontSize = 11.sp, color = ForestGreen, fontWeight = FontWeight.Bold)
                                TextButton(onClick = { stagedFiles = stagedFiles.filterNot { it.id == sf.id } }) {
                                    Text("Remove", fontSize = 11.sp, color = Color(0xFFDC2626))
                                }
                            }
                        }
                        OutlinedTextField(
                            value = rawText,
                            onValueChange = { rawText = it },
                            label = { Text("Paste/Type list (English or Hindi)") },
                            modifier = Modifier.fillMaxWidth(),
                            minLines = 3
                        )
                        if (processingStep != null) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                ANDROID_PROCESSING_STEPS.forEachIndexed { idx, label ->
                                    Text(
                                        "${if (idx < processingStep!!) "✓" else if (idx == processingStep) "⋯" else "○"} $label",
                                        fontSize = 12.sp,
                                        fontWeight = if (idx <= processingStep!!) FontWeight.Bold else FontWeight.Normal,
                                        color = if (idx <= processingStep!!) ForestGreen else TextMuted
                                    )
                                }
                            }
                        } else {
                            Button(
                                onClick = { runExtractAndCompare() },
                                enabled = !isLoading,
                                colors = ButtonDefaults.buttonColors(containerColor = ForestGreen),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Extract & Compare Local Prices", fontWeight = FontWeight.Bold)
                            }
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

            // Extracted Items & Merchant Comparison
            if (items.isNotEmpty()) {
                item {
                    Text("2. Review & Compare (${items.size} items)", fontWeight = FontWeight.Black, fontSize = 15.sp, color = TextDark)
                }
                items(items) { item ->
                    val match = matches.find { it.item.id == item.id }
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(item.productName, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = TextDark)
                                Text("${item.quantity} ${item.unit}", fontWeight = FontWeight.Bold, fontSize = 12.sp, color = ForestGreen)
                            }
                            match?.merchantQuotes?.take(2)?.forEach { q ->
                                Text(
                                    "${q.storeName}: ${Formatters.formatPaise(q.pricePaise)} (${q.stock} left • ~${q.etaMinutes}m)",
                                    fontSize = 11.sp,
                                    color = TextMuted
                                )
                            }
                        }
                    }
                }
            }

            // Optimisation & Approval
            if (optimisation != null) {
                val opt = optimisation!!
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF064E3B)), shape = RoundedCornerShape(16.dp)) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text("3. Optimise & Approve Basket", fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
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
                                "Total: ${Formatters.formatPaise(opt.recommended.totalPayablePaise)} (${opt.recommended.merchantCount} stores • Delivery ${Formatters.formatPaise(opt.recommended.deliveryFeesPaise)})",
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
                                Text("Approve & Add to Basket", fontWeight = FontWeight.Black)
                            }
                        }
                    }
                }
            }
        }
    }
}

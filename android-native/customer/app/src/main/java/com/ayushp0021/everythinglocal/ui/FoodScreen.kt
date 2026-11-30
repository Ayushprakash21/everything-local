package com.ayushp0021.everythinglocal.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.BuildConfig
import com.ayushp0021.everythinglocal.core.authentication.SessionManager
import com.ayushp0021.everythinglocal.core.common.Formatters
import com.ayushp0021.everythinglocal.core.designsystem.*
import com.ayushp0021.everythinglocal.core.models.FoodCategoryDto
import com.ayushp0021.everythinglocal.core.models.FoodDishItemDto
import com.ayushp0021.everythinglocal.core.network.NetworkClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FoodScreen(
    onBack: () -> Unit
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

    var categories by remember { mutableStateOf<List<FoodCategoryDto>>(emptyList()) }
    var selectedCategory by remember { mutableStateOf<FoodCategoryDto?>(null) }
    var categoryDishes by remember { mutableStateOf<List<FoodDishItemDto>>(emptyList()) }
    var searchQuery by remember { mutableStateOf("") }
    var vegMode by remember { mutableStateOf(false) }
    var isCategoryOverlayOpen by remember { mutableStateOf(true) }
    var isLoadingDishes by remember { mutableStateOf(false) }

    LaunchedEffect(vegMode) {
        try {
            val res = withContext(Dispatchers.IO) {
                api.getFoodCategories(vegOnly = vegMode.takeIf { it })
            }
            categories = res.categories
        } catch (_: Exception) {
        }
    }

    val filteredCategories = remember(categories, searchQuery) {
        val q = searchQuery.trim().lowercase()
        if (q.isEmpty()) categories
        else categories.filter {
            it.name.lowercase().contains(q) || it.keywords.lowercase().contains(q)
        }
    }

    fun openCategory(cat: FoodCategoryDto) {
        selectedCategory = cat
        isCategoryOverlayOpen = false
        scope.launch {
            isLoadingDishes = true
            try {
                val res = withContext(Dispatchers.IO) {
                    api.getFoodCategoryItems(
                        slug = cat.slug,
                        vegOnly = vegMode.takeIf { it }
                    )
                }
                categoryDishes = res.items
            } catch (_: Exception) {
                categoryDishes = emptyList()
            } finally {
                isLoadingDishes = false
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(Color(0xFFF8FAFC))) {
        // Underlying Food Home Screen (visible behind overlay)
        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Text("Food & Dining • Indore", fontWeight = FontWeight.Black, fontSize = 18.sp) },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                        }
                    },
                    actions = {
                        FilterChip(
                            selected = vegMode,
                            onClick = { vegMode = !vegMode },
                            label = { Text("VEG", fontSize = 11.sp, fontWeight = FontWeight.Black) }
                        )
                        Spacer(Modifier.width(8.dp))
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.White)
                )
            },
            containerColor = Color(0xFFF8FAFC)
        ) { padding ->
            LazyColumn(
                modifier = Modifier.fillMaxSize().padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                item {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                        placeholder = { Text("Search 48 cuisines & dishes...") },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                item {
                    Button(
                        onClick = { isCategoryOverlayOpen = true },
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF161618)),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.GridView, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Browse Cuisines and Dishes (${filteredCategories.size})", color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }

                if (selectedCategory != null) {
                    val cat = selectedCategory!!
                    item {
                        Text("${cat.name} in Indore", fontWeight = FontWeight.Black, fontSize = 16.sp, color = TextDark)
                    }
                    if (isLoadingDishes) {
                        item {
                            Box(Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                                CircularProgressIndicator(color = ForestGreen)
                            }
                        }
                    } else if (categoryDishes.isEmpty()) {
                        item {
                            Card(
                                colors = CardDefaults.cardColors(containerColor = Color.White),
                                shape = RoundedCornerShape(16.dp),
                                border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                            ) {
                                Column(
                                    modifier = Modifier.fillMaxWidth().padding(24.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally
                                ) {
                                    Text("No restaurants currently serve ${cat.name}", fontWeight = FontWeight.Bold, color = TextDark)
                                    Spacer(Modifier.height(4.dp))
                                    Text("Tap Browse Cuisines and Dishes to try another dish.", fontSize = 12.sp, color = TextMuted)
                                }
                            }
                        }
                    } else {
                        items(categoryDishes) { dish ->
                            Card(
                                colors = CardDefaults.cardColors(containerColor = Color.White),
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(dish.name, fontWeight = FontWeight.Black, fontSize = 14.sp, color = TextDark)
                                        Text(
                                            "${dish.storeName} • ${dish.prepMinutes} min • ★ ${dish.rating}",
                                            fontSize = 11.sp,
                                            color = TextMuted
                                        )
                                        Text(Formatters.formatPaise(dish.pricePaise), fontWeight = FontWeight.Bold, fontSize = 13.sp, color = ForestGreen)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Dimmed backdrop + Dark Charcoal "Cuisines and dishes" Overlay Panel
        AnimatedVisibility(
            visible = isCategoryOverlayOpen,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.65f))
                    .clickable { isCategoryOverlayOpen = false }
            )
        }

        AnimatedVisibility(
            visible = isCategoryOverlayOpen,
            enter = slideInVertically(initialOffsetY = { it }),
            exit = slideOutVertically(targetOffsetY = { it }),
            modifier = Modifier.align(Alignment.BottomCenter)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.fillMaxWidth()
            ) {
                // Circular Close (X) Button positioned above the dark panel
                Surface(
                    shape = CircleShape,
                    color = Color(0xFF27272A),
                    border = BorderStroke(1.dp, Color(0xFF52525B)),
                    modifier = Modifier
                        .padding(bottom = 12.dp)
                        .size(44.dp)
                        .clickable { isCategoryOverlayOpen = false }
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                // Dark Charcoal Panel with Rounded Upper Corners & 4-Column Grid
                Surface(
                    color = Color(0xFF161618),
                    shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .fillMaxHeight(0.76f)
                        .clickable(enabled = false) {}
                ) {
                    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp)) {
                        Text(
                            "Cuisines and dishes",
                            color = Color.White,
                            fontWeight = FontWeight.Black,
                            fontSize = 19.sp,
                            modifier = Modifier.padding(bottom = 14.dp)
                        )

                        LazyVerticalGrid(
                            columns = GridCells.Fixed(4),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            verticalArrangement = Arrangement.spacedBy(16.dp),
                            modifier = Modifier.fillMaxSize()
                        ) {
                            items(filteredCategories, key = { it.id }) { cat ->
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    modifier = Modifier.clickable { openCategory(cat) }
                                ) {
                                    AsyncImage(
                                        model = cat.imageUrl,
                                        contentDescription = cat.name,
                                        contentScale = ContentScale.Crop,
                                        modifier = Modifier
                                            .size(66.dp)
                                            .clip(CircleShape)
                                            .background(Color(0xFF27272A))
                                    )
                                    Spacer(Modifier.height(6.dp))
                                    Text(
                                        text = cat.name,
                                        color = Color(0xFFF4F4F5),
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Medium,
                                        textAlign = TextAlign.Center,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                        lineHeight = 13.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

package com.ayushp0021.everythinglocal.core.designsystem

import androidx.compose.animation.core.*
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

enum class EveryBazaarAppRole(
    val title: String,
    val subtitle: String,
    val accentColor: Color,
    val badgeBg: Color
) {
    CUSTOMER(
        title = "Customer Marketplace",
        subtitle = "Hyperlocal Quick Commerce",
        accentColor = Color(0xFFF5B82E),
        badgeBg = Color(0xFF1E3A8A)
    ),
    SELLER(
        title = "Seller Console",
        subtitle = "Store Operations & Fulfilment",
        accentColor = Color(0xFFA78BFA),
        badgeBg = Color(0xFF4C1D95)
    ),
    DELIVERY(
        title = "Delivery Fleet",
        subtitle = "Dispatch & Turn-by-Turn Routing",
        accentColor = Color(0xFF34D399),
        badgeBg = Color(0xFF064E3B)
    ),
    WHOLESALER(
        title = "Wholesale B2B",
        subtitle = "Bulk Trade & Commercial Orders",
        accentColor = Color(0xFFF59E0B),
        badgeBg = Color(0xFF78350F)
    )
}

/**
 * Official EveryBazaar Splash Screen with smooth animated entrance,
 * glowing halo pulse, role identification badge, and brand tagline.
 */
@Composable
fun EveryBazaarSplashScreen(
    appRole: EveryBazaarAppRole = EveryBazaarAppRole.CUSTOMER,
    durationMs: Long = 1800L,
    onFinished: () -> Unit = {}
) {
    var startAnimation by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        startAnimation = true
        delay(durationMs)
        onFinished()
    }

    val alphaAnim by animateFloatAsState(
        targetValue = if (startAnimation) 1f else 0f,
        animationSpec = tween(durationMillis = 800, easing = FastOutSlowInEasing),
        label = "splashAlpha"
    )

    val scaleAnim by animateFloatAsState(
        targetValue = if (startAnimation) 1f else 0.85f,
        animationSpec = tween(durationMillis = 800, easing = FastOutSlowInEasing),
        label = "splashScale"
    )

    val infiniteTransition = rememberInfiniteTransition(label = "pulseTransition")
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 0.95f,
        targetValue = 1.05f,
        animationSpec = infiniteRepeatable(
            animation = tween(1200, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "pulseScale"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF071224),
                        Color(0xFF0B1F3B),
                        Color(0xFF0D284F)
                    )
                )
            ),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier
                .alpha(alphaAnim)
                .scale(scaleAnim)
                .padding(32.dp)
        ) {
            // Glowing Halo Logo Container
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier.size(120.dp)
            ) {
                // Outer Pulse Aura
                Box(
                    modifier = Modifier
                        .size(116.dp * pulseScale)
                        .background(
                            appRole.accentColor.copy(alpha = 0.15f),
                            shape = CircleShape
                        )
                )

                // Emblem Surface
                Surface(
                    shape = RoundedCornerShape(26.dp),
                    color = Color(0xFF0B1F3B),
                    shadowElevation = 16.dp,
                    modifier = Modifier.size(96.dp)
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier.fillMaxSize()
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                "E",
                                color = Color.White,
                                fontWeight = FontWeight.Black,
                                fontSize = 46.sp,
                                letterSpacing = (-2).sp
                            )
                            Text(
                                "B",
                                color = Color(0xFFF59E0B),
                                fontWeight = FontWeight.Black,
                                fontSize = 46.sp,
                                letterSpacing = (-2).sp
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            // Main Wordmark
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "Every",
                    fontWeight = FontWeight.Black,
                    fontSize = 32.sp,
                    color = Color.White,
                    letterSpacing = (-1).sp
                )
                Text(
                    "Bazaar",
                    fontWeight = FontWeight.Black,
                    fontSize = 32.sp,
                    color = Color(0xFFF5B82E),
                    letterSpacing = (-1).sp
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Tagline
            Text(
                "Your Neighbourhood. Your Marketplace.",
                color = Color(0xFF94A3B8),
                fontSize = 13.sp,
                fontWeight = FontWeight.Medium,
                letterSpacing = 0.2.sp
            )

            Spacer(modifier = Modifier.height(20.dp))

            // Role Badge
            Surface(
                color = appRole.badgeBg,
                shape = RoundedCornerShape(12.dp),
                shadowElevation = 4.dp
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    when (appRole) {
                        EveryBazaarAppRole.CUSTOMER -> Icon(
                            Icons.Default.ShoppingBag,
                            contentDescription = null,
                            tint = appRole.accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                        EveryBazaarAppRole.SELLER -> Icon(
                            Icons.Default.Storefront,
                            contentDescription = null,
                            tint = appRole.accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                        EveryBazaarAppRole.DELIVERY -> Icon(
                            Icons.Default.LocalShipping,
                            contentDescription = null,
                            tint = appRole.accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                        EveryBazaarAppRole.WHOLESALER -> Icon(
                            Icons.Default.ShoppingBag,
                            contentDescription = null,
                            tint = appRole.accentColor,
                            modifier = Modifier.size(16.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        appRole.title.uppercase(),
                        color = appRole.accentColor,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 1.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(36.dp))

            // Spinner Indicator
            CircularProgressIndicator(
                color = appRole.accentColor,
                strokeWidth = 2.5.dp,
                modifier = Modifier.size(24.dp)
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                "v2.0.0",
                color = Color(0xFF64748B),
                fontSize = 11.sp,
                fontWeight = FontWeight.SemiBold
            )
        }
    }
}

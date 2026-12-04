package com.ayushp0021.everythinglocal.wholesaler.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.ayushp0021.everythinglocal.core.models.WholesaleRfqDto
import com.ayushp0021.everythinglocal.wholesaler.WholesalerUiState
import com.ayushp0021.everythinglocal.wholesaler.components.*
import com.ayushp0021.everythinglocal.wholesaler.theme.*

@Composable
fun RfqsScreen(
    state: WholesalerUiState,
    onOpenQuoteDialog: (WholesaleRfqDto) -> Unit,
    onRejectRfq: (WholesaleRfqDto) -> Unit = {},
    onNavigateToOrders: () -> Unit
) {
    var rfqToReject by remember { mutableStateOf<WholesaleRfqDto?>(null) }

    rfqToReject?.let { rfq ->
        AlertDialog(
            onDismissRequest = { rfqToReject = null },
            title = { Text("Decline Buyer Inquiry?") },
            text = { Text("Decline RFQ #${rfq.rfqNumber} from ${rfq.buyer?.name ?: "buyer"}? This action cannot be undone.") },
            confirmButton = {
                Button(
                    onClick = {
                        onRejectRfq(rfq)
                        rfqToReject = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = WholesalerErrorRed)
                ) {
                    Text("Decline RFQ")
                }
            },
            dismissButton = {
                TextButton(onClick = { rfqToReject = null }) { Text("Cancel") }
            }
        )
    }
    var selectedFilter by remember { mutableStateOf("ALL") }

    val statusFilters = listOf(
        "ALL" to "All (${state.rfqs.size})",
        "OPEN" to "Action Required (${state.rfqs.count { it.status == "OPEN" }})",
        "QUOTATION_SENT" to "Quotes Sent",
        "CONVERTED_TO_ORDER" to "Converted to Order"
    )

    val filteredRfqs = state.rfqs.filter { rfq ->
        when (selectedFilter) {
            "ALL" -> true
            "OPEN" -> rfq.status == "OPEN"
            "QUOTATION_SENT" -> rfq.status == "QUOTATION_SENT"
            "CONVERTED_TO_ORDER" -> rfq.status in listOf("CONVERTED_TO_ORDER", "ACCEPTED")
            else -> true
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(WholesalerBgLight),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Filter Tabs
        item {
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                items(statusFilters) { (filterKey, label) ->
                    val isSelected = selectedFilter == filterKey
                    FilterChip(
                        selected = isSelected,
                        onClick = { selectedFilter = filterKey },
                        label = { Text(label) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = WholesalerNavyPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
        }

        if (filteredRfqs.isEmpty()) {
            item {
                EmptyState(
                    title = "No RFQ Inquiries",
                    message = "No buyer quotation requests match this filter category.",
                    icon = Icons.Outlined.RequestQuote
                )
            }
        } else {
            items(filteredRfqs, key = { it.id }) { rfq ->
                WholesaleRfqCard(
                    rfq = rfq,
                    onOpenQuoteDialog = { onOpenQuoteDialog(rfq) },
                    onRejectRfq = { rfqToReject = rfq },
                    onNavigateToOrders = onNavigateToOrders
                )
            }
        }
    }
}

@Composable
fun WholesaleRfqCard(
    rfq: WholesaleRfqDto,
    onOpenQuoteDialog: () -> Unit,
    onRejectRfq: () -> Unit = {},
    onNavigateToOrders: () -> Unit
) {
    val isOpen = rfq.status == "OPEN"
    val isConverted = rfq.status in listOf("CONVERTED_TO_ORDER", "ACCEPTED")
    val product = rfq.product

    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, if (isOpen) WholesalerWarningAmber.copy(alpha = 0.5f) else WholesalerBorderLight),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(modifier = Modifier.padding(14.dp)) {
            // Header: RFQ Reference & Status
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = rfq.rfqNumber,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerNavyPrimary
                    )
                    Text(
                        text = "Destination: ${rfq.deliveryCity} (${rfq.deliveryPincode})",
                        style = MaterialTheme.typography.bodySmall,
                        color = WholesalerTextSecondary
                    )
                }
                StatusChip(status = rfq.status)
            }

            Spacer(Modifier.height(10.dp))

            // Product & Requested Qty Info
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(60.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(WholesalerSurfaceVariantLight),
                    contentAlignment = Alignment.Center
                ) {
                    val imageUrl = product?.mainImageUrl?.let {
                        if (it.startsWith("http")) it else "https://everything-local.ayushprakash21.workers.dev$it"
                    }
                    if (imageUrl != null) {
                        AsyncImage(
                            model = imageUrl,
                            contentDescription = product.title,
                            modifier = Modifier.fillMaxSize(),
                            contentScale = ContentScale.Crop
                        )
                    } else {
                        Icon(Icons.Filled.Inventory2, contentDescription = null, tint = WholesalerNavyPrimary)
                    }
                }

                Spacer(Modifier.width(12.dp))

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = product?.title ?: "MP Sharbati Chakki Atta — 25kg Bulk",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Bold,
                        color = WholesalerTextPrimary,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = "Requested Quantity: ${rfq.requestedQty} ${product?.unitOfMeasurement ?: "units"}",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = WholesalerOrangeDark
                    )
                }
            }

            // Buyer Requirements Note
            if (!rfq.requirements.isNullOrBlank()) {
                Spacer(Modifier.height(10.dp))
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = WholesalerBgLight,
                    border = BorderStroke(0.8.dp, WholesalerBorderLight),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(Modifier.padding(10.dp)) {
                        Text(
                            text = "Buyer Requirements & Notes:",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = WholesalerTextSecondary
                        )
                        Spacer(Modifier.height(2.dp))
                        Text(
                            text = rfq.requirements!!,
                            style = MaterialTheme.typography.bodySmall,
                            color = WholesalerTextPrimary
                        )
                    }
                }
            }

            // Submitted Quotations if available
            if (rfq.quotations.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                val quote = rfq.quotations.first()
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = WholesalerInfoBg,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Your Submitted Quotation", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, color = WholesalerInfoBlue)
                            Text("Quoted Rate: ${formatInr(quote.quotedUnitPricePaise)} / unit", style = MaterialTheme.typography.bodySmall, color = WholesalerTextPrimary)
                            Text("Freight: ${formatInr(quote.deliveryChargePaise)}", style = MaterialTheme.typography.labelSmall, color = WholesalerTextSecondary)
                        }
                        Text(
                            text = "Total: ${formatInr(quote.totalPaise)}",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = WholesalerNavyPrimary
                        )
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Contextual Action Buttons
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                if (isOpen) {
                    OutlinedButton(
                        onClick = onRejectRfq,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, WholesalerErrorRed.copy(alpha = 0.5f))
                    ) {
                        Text("Decline", color = WholesalerErrorRed, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                    Spacer(Modifier.width(8.dp))
                    Button(
                        onClick = onOpenQuoteDialog,
                        colors = ButtonDefaults.buttonColors(containerColor = WholesalerOrangeDark),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Icon(Icons.Filled.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Prepare & Send Quotation", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                } else if (isConverted) {
                    OutlinedButton(
                        onClick = onNavigateToOrders,
                        shape = RoundedCornerShape(8.dp),
                        border = BorderStroke(1.dp, WholesalerPurple)
                    ) {
                        Icon(Icons.Filled.ArrowForward, contentDescription = null, tint = WholesalerPurple, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Converted to Order — View Orders", color = WholesalerPurple, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                } else {
                    Surface(
                        color = WholesalerSurfaceVariantLight,
                        shape = RoundedCornerShape(6.dp)
                    ) {
                        Text(
                            text = "Quotation Sent • Awaiting Buyer Response",
                            style = MaterialTheme.typography.labelSmall,
                            color = WholesalerTextSecondary,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
                        )
                    }
                }
            }
        }
    }
}

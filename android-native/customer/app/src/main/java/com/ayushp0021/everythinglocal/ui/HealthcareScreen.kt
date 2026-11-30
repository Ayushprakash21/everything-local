package com.ayushp0021.everythinglocal.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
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
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HealthcareScreen(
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

    var activeTab by remember { mutableStateOf("discover") } // discover | appointments
    var specialities by remember { mutableStateOf<List<MedicalSpecialityDto>>(emptyList()) }
    var doctors by remember { mutableStateOf<List<DoctorProfileDto>>(emptyList()) }
    var appointments by remember { mutableStateOf<List<DoctorAppointmentDto>>(emptyList()) }
    var selectedSpec by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }

    var bookingDoc by remember { mutableStateOf<DoctorProfileDto?>(null) }
    var slots by remember { mutableStateOf<List<DoctorSlotDto>>(emptyList()) }
    var selectedSlot by remember { mutableStateOf<String?>(null) }
    var consentAccepted by remember { mutableStateOf(false) }
    var statusMsg by remember { mutableStateOf<String?>(null) }
    val today = remember { LocalDate.now().toString() }

    LaunchedEffect(selectedSpec, searchQuery) {
        try {
            if (specialities.isEmpty()) {
                specialities = withContext(Dispatchers.IO) { api.getMedicalSpecialities().specialities }
            }
            doctors = withContext(Dispatchers.IO) {
                api.getVerifiedDoctors(
                    q = searchQuery.takeIf { it.isNotBlank() },
                    speciality = selectedSpec
                ).doctors
            }
        } catch (_: Exception) {
        }
    }

    LaunchedEffect(activeTab) {
        if (activeTab == "appointments") {
            try {
                appointments = withContext(Dispatchers.IO) { api.getMyDoctorAppointments().appointments }
            } catch (_: Exception) {
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Healthcare • Indore", fontWeight = FontWeight.Black, fontSize = 18.sp) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    TextButton(onClick = { activeTab = if (activeTab == "appointments") "discover" else "appointments" }) {
                        Text(
                            if (activeTab == "appointments") "Doctors" else "My Visits",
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
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Card(colors = CardDefaults.cardColors(containerColor = Color(0xFFFEF2F2)), shape = RoundedCornerShape(12.dp)) {
                    Text(
                        "Emergency? Appointment booking is not an emergency service. Call 108 / 112 immediately.",
                        color = Color(0xFF991B1B),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(12.dp)
                    )
                }
            }

            if (statusMsg != null) {
                item {
                    Card(colors = CardDefaults.cardColors(containerColor = ForestGreenLight), shape = RoundedCornerShape(12.dp)) {
                        Text(statusMsg!!, color = ForestGreen, fontSize = 12.sp, fontWeight = FontWeight.Bold, modifier = Modifier.padding(12.dp))
                    }
                }
            }

            if (activeTab == "appointments") {
                if (appointments.isEmpty()) {
                    item {
                        Text("No appointments booked yet.", fontSize = 13.sp, color = TextMuted)
                    }
                } else {
                    items(appointments) { appt ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color.White),
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("${appt.doctorName} (${appt.specialityName})", fontWeight = FontWeight.Black, fontSize = 14.sp)
                                Text("${appt.clinicName}, ${appt.locality}", fontSize = 12.sp, color = TextMuted)
                                Text("${appt.appointmentDate} at ${appt.slotTime} • ${appt.status} • ${Formatters.formatPaise(appt.totalPaise)}", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ForestGreen)
                            }
                        }
                    }
                }
                return@LazyColumn
            }

            item {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search doctor, speciality, clinic...") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            item {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(specialities) { spec ->
                        FilterChip(
                            selected = selectedSpec == spec.slug,
                            onClick = { selectedSpec = if (selectedSpec == spec.slug) null else spec.slug },
                            label = { Text(spec.name, fontSize = 11.sp) }
                        )
                    }
                }
            }

            if (doctors.isEmpty()) {
                item {
                    Text("No verified doctors match your filters in Indore.", fontSize = 13.sp, color = TextMuted)
                }
            } else {
                items(doctors) { doc ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = Color.White),
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.dp, Color(0xFFE2E8F0))
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(doc.fullName, fontWeight = FontWeight.Black, fontSize = 15.sp, color = TextDark)
                            Text("${doc.specialityName} • ${doc.qualifications}", fontSize = 12.sp, color = ForestGreen, fontWeight = FontWeight.Bold)
                            Text("${doc.clinicName}, ${doc.locality} • ${Formatters.formatPaise(doc.consultationFeePaise)}", fontSize = 12.sp, color = TextMuted)
                            Button(
                                onClick = {
                                    bookingDoc = doc
                                    consentAccepted = false
                                    selectedSlot = null
                                    scope.launch {
                                        slots = withContext(Dispatchers.IO) { api.getDoctorSlots(doc.id, today).slots }
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF0B1F3B)),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Text("Book Appointment", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }
    }

    if (bookingDoc != null) {
        val doc = bookingDoc!!
        AlertDialog(
            onDismissRequest = { bookingDoc = null },
            title = { Text("Book with ${doc.fullName}", fontWeight = FontWeight.Black, fontSize = 16.sp) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Date: $today", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(slots.filter { it.available }) { s ->
                            FilterChip(
                                selected = selectedSlot == s.time,
                                onClick = { selectedSlot = s.time },
                                label = { Text(s.time, fontSize = 11.sp) }
                            )
                        }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.clickable { consentAccepted = !consentAccepted }) {
                        Checkbox(checked = consentAccepted, onCheckedChange = { consentAccepted = it })
                        Text("I consent to clinic booking privacy policy", fontSize = 11.sp)
                    }
                }
            },
            confirmButton = {
                Button(
                    enabled = selectedSlot != null && consentAccepted,
                    onClick = {
                        val slot = selectedSlot ?: return@Button
                        scope.launch {
                            try {
                                val res = withContext(Dispatchers.IO) {
                                    api.bookDoctorAppointment(
                                        DoctorBookRequest(doctorId = doc.id, appointmentDate = today, slotTime = slot, consentAccepted = true)
                                    )
                                }
                                statusMsg = "Booked #${res.appointment.appointmentNumber} for $today at $slot"
                                bookingDoc = null
                            } catch (e: Exception) {
                                statusMsg = e.message ?: "Could not confirm slot"
                                bookingDoc = null
                            }
                        }
                    }
                ) {
                    Text("Confirm")
                }
            },
            dismissButton = {
                TextButton(onClick = { bookingDoc = null }) { Text("Cancel") }
            }
        )
    }
}

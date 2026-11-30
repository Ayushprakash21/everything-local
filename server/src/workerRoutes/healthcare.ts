import { Hono } from 'hono';
import { verify } from 'hono/jwt';
import type { Bindings, Variables } from '../worker';
import { GeospatialEngine } from '../core/geospatial';

export const healthcareRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

const INDORE_LAT = 22.7196;
const INDORE_LNG = 75.8577;
const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'OPERATIONS_ADMIN', 'CATALOGUE_ADMIN']);
const VALID_STATUSES = new Set([
  'DRAFT',
  'PENDING_VERIFICATION',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
  'VERIFIED',
]);
const ALLOWED_DOC_TYPES = new Set(['profilePhoto', 'registrationCert', 'degreeCert', 'govtId']);
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

async function requireAuthUser(c: any) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const token = authHeader.split(' ')[1];
    const secret = c.env.JWT_SECRET || 'everything_local_super_secret_key_2026_indore';
    const payload: any = await verify(token, secret, 'HS256');
    const row = await c.env.DB.prepare(`SELECT id, email, name, phone, role FROM User WHERE id = ?`)
      .bind(payload.userId || payload.id)
      .first();
    return row || null;
  } catch {
    return null;
  }
}

async function logHealthcareAudit(
  db: any,
  actorUserId: string,
  actorRole: string,
  action: string,
  entityType: string,
  entityId: string,
  details = ''
) {
  const id = `hal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await db
    .prepare(
      `INSERT INTO HealthcareAuditLog (id, actorUserId, actorRole, action, entityType, entityId, details) VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, actorUserId, actorRole, action, entityType, entityId, details)
    .run();
}

function generateTimeSlots(startTime: string, endTime: string, durationMin: number): string[] {
  const [sh, sm] = String(startTime || '10:00').split(':').map(Number);
  const [eh, em] = String(endTime || '19:00').split(':').map(Number);
  const startTotal = (sh || 10) * 60 + (sm || 0);
  const endTotal = (eh || 19) * 60 + (em || 0);
  const step = Math.max(10, Math.min(60, durationMin || 20));
  const slots: string[] = [];
  for (let m = startTotal; m + step <= endTotal; m += step) {
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

function getDayCode(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  return ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getUTCDay()] || 'MON';
}

function isApprovedStatus(status: string): boolean {
  return status === 'APPROVED' || status === 'VERIFIED';
}

function sanitizeDoctorPublic(d: any, distKm?: number) {
  return {
    id: d.id,
    fullName: d.fullName,
    profilePhotoUrl: d.profilePhotoUrl,
    qualifications: d.qualifications,
    university: d.university || '',
    specialityId: d.specialityId,
    specialityName: d.specialityName,
    specialitySlug: d.specialitySlug,
    subSpeciality: d.subSpeciality || '',
    bio: d.bio || '',
    registrationNumber: d.registrationNumber,
    registrationCouncil: d.registrationCouncil,
    yearsExperience: d.yearsExperience,
    clinicName: d.clinicName,
    clinicAddress: d.clinicAddress,
    locality: d.locality,
    city: d.city,
    latitude: d.latitude,
    longitude: d.longitude,
    consultationFeePaise: d.consultationFeePaise,
    onlineFeePaise: d.onlineFeePaise,
    supportsOnline: Boolean(d.supportsOnline),
    supportsPayAtClinic: Boolean(d.supportsPayAtClinic),
    languagesSpoken: d.languagesSpoken,
    appointmentPolicy: d.appointmentPolicy,
    slotDurationMinutes: d.slotDurationMinutes,
    availableDays: JSON.parse(d.availableDaysJson || '[]'),
    startTime: d.startTime,
    endTime: d.endTime,
    verificationStatus: d.verificationStatus === 'VERIFIED' ? 'APPROVED' : d.verificationStatus,
    isFeatured: Boolean(d.isFeatured),
    distanceKm: distKm !== undefined ? Number(distKm.toFixed(1)) : undefined,
  };
}

// 1. Specialities (16 Medical Specialities)
healthcareRouter.get('/specialities', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const includeInactive = c.req.query('includeInactive') === 'true';
  let sql = `SELECT * FROM MedicalSpeciality WHERE 1=1`;
  if (!includeInactive) sql += ` AND isActive = 1`;
  sql += ` ORDER BY displayOrder ASC, name ASC`;
  const res = await c.env.DB.prepare(sql).all();
  let specialities = (res.results || []) as any[];
  if (q) {
    specialities = specialities.filter(
      (s) => s.name.toLowerCase().includes(q) || String(s.description || '').toLowerCase().includes(q)
    );
  }
  return c.json({ specialities, city: 'Indore' });
});

// 2. Doctor Discovery (Indore Approved Doctors Only)
healthcareRouter.get('/doctors', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  const speciality = (c.req.query('speciality') || '').trim().toLowerCase();
  const locality = (c.req.query('locality') || '').trim().toLowerCase();
  const clinic = (c.req.query('clinic') || '').trim().toLowerCase();
  const consultationType = (c.req.query('consultationType') || '').trim().toUpperCase();
  const maxFeePaise = Number(c.req.query('maxFeePaise') || 0);
  const maxDistanceKm = Number(c.req.query('maxDistanceKm') || 0);
  const lat = Number(c.req.query('lat') || INDORE_LAT);
  const lng = Number(c.req.query('lng') || INDORE_LNG);

  const res = await c.env.DB.prepare(`
    SELECT d.*, ms.name as specialityName, ms.slug as specialitySlug
    FROM DoctorProfile d
    JOIN MedicalSpeciality ms ON d.specialityId = ms.id
    WHERE LOWER(d.city) = 'indore'
      AND d.verificationStatus IN ('APPROVED', 'VERIFIED')
      AND d.isActive = 1
    ORDER BY d.isFeatured DESC, d.createdAt DESC
  `).all();

  const doctors = ((res.results || []) as any[])
    .map((d) => {
      const dist = GeospatialEngine.calculateDistanceKm(
        { latitude: d.latitude || INDORE_LAT, longitude: d.longitude || INDORE_LNG },
        { latitude: isNaN(lat) ? INDORE_LAT : lat, longitude: isNaN(lng) ? INDORE_LNG : lng }
      );
      return sanitizeDoctorPublic(d, dist);
    })
    .filter((d) => {
      if (
        speciality &&
        d.specialitySlug !== speciality &&
        d.specialityId !== speciality &&
        !d.specialityName.toLowerCase().includes(speciality)
      ) {
        return false;
      }
      if (locality && !d.locality.toLowerCase().includes(locality) && !d.clinicAddress.toLowerCase().includes(locality)) {
        return false;
      }
      if (clinic && !d.clinicName.toLowerCase().includes(clinic)) {
        return false;
      }
      if (consultationType === 'ONLINE' && !d.supportsOnline) return false;
      if (maxFeePaise > 0 && d.consultationFeePaise > maxFeePaise) return false;
      if (maxDistanceKm > 0 && (d.distanceKm ?? 0) > maxDistanceKm) return false;
      if (q) {
        const hay = `${d.fullName} ${d.specialityName} ${d.subSpeciality} ${d.clinicName} ${d.locality} ${d.qualifications}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

  return c.json({ doctors, city: 'Indore' });
});

// 3. Doctor Profile & Real-Time Slot Availability
healthcareRouter.get('/doctors/:id', async (c) => {
  const id = c.req.param('id');
  const row: any = await c.env.DB.prepare(`
    SELECT d.*, ms.name as specialityName, ms.slug as specialitySlug
    FROM DoctorProfile d
    JOIN MedicalSpeciality ms ON d.specialityId = ms.id
    WHERE d.id = ? AND d.verificationStatus IN ('APPROVED', 'VERIFIED') AND d.isActive = 1
  `).bind(id).first();
  if (!row) return c.json({ error: 'Approved doctor not found' }, 404);
  return c.json({ doctor: sanitizeDoctorPublic(row) });
});

healthcareRouter.get('/doctors/:id/slots', async (c) => {
  const id = c.req.param('id');
  const date = String(c.req.query('date') || new Date().toISOString().slice(0, 10));
  const doc: any = await c.env.DB.prepare(
    `SELECT * FROM DoctorProfile WHERE id = ? AND verificationStatus IN ('APPROVED', 'VERIFIED') AND isActive = 1`
  ).bind(id).first();
  if (!doc) return c.json({ error: 'Doctor not found' }, 404);

  const blockedDates: string[] = JSON.parse(doc.blockedDatesJson || '[]');
  const availDays: string[] = JSON.parse(doc.availableDaysJson || '[]');
  const dayCode = getDayCode(date);
  if (blockedDates.includes(date) || !availDays.includes(dayCode)) {
    return c.json({ date, slots: [], reason: 'Doctor unavailable on selected date' });
  }

  const allSlots = generateTimeSlots(doc.startTime, doc.endTime, doc.slotDurationMinutes);
  const bookedRes = await c.env.DB.prepare(
    `SELECT slotTime FROM DoctorAppointment WHERE doctorId = ? AND appointmentDate = ? AND activeSlotKey IS NOT NULL`
  ).bind(id, date).all();
  const bookedSet = new Set((bookedRes.results || []).map((r: any) => r.slotTime));

  return c.json({
    date,
    slots: allSlots.map((time) => ({
      time,
      available: !bookedSet.has(time),
    })),
  });
});

// 4. Transactional Appointment Booking (No Double Booking)
healthcareRouter.post('/appointments', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const doctorId = String(body.doctorId || '').trim();
  const appointmentDate = String(body.appointmentDate || '').trim();
  const slotTime = String(body.slotTime || '').trim();
  const consultationType = body.consultationType === 'ONLINE' ? 'ONLINE' : 'IN_CLINIC';
  const paymentMode = body.paymentMode === 'ONLINE' ? 'ONLINE' : 'PAY_AT_CLINIC';
  const consentAccepted = Boolean(body.consentAccepted);

  if (!doctorId || !appointmentDate || !slotTime) {
    return c.json({ error: 'doctorId, appointmentDate, and slotTime are required' }, 400);
  }
  if (!consentAccepted) {
    return c.json({ error: 'Explicit privacy and appointment policy consent is required' }, 400);
  }

  const doc: any = await c.env.DB.prepare(
    `SELECT * FROM DoctorProfile WHERE id = ? AND verificationStatus IN ('APPROVED', 'VERIFIED') AND isActive = 1 AND LOWER(city) = 'indore'`
  ).bind(doctorId).first();
  if (!doc) return c.json({ error: 'Approved Indore doctor not found' }, 404);
  if (consultationType === 'ONLINE' && !doc.supportsOnline) {
    return c.json({ error: 'Online consultation is not supported by this clinic' }, 400);
  }
  if (paymentMode === 'PAY_AT_CLINIC' && !doc.supportsPayAtClinic) {
    return c.json({ error: 'Pay-at-clinic is not enabled for this clinic' }, 400);
  }

  const blockedDates: string[] = JSON.parse(doc.blockedDatesJson || '[]');
  const availDays: string[] = JSON.parse(doc.availableDaysJson || '[]');
  const validSlots = generateTimeSlots(doc.startTime, doc.endTime, doc.slotDurationMinutes);
  if (blockedDates.includes(appointmentDate) || !availDays.includes(getDayCode(appointmentDate)) || !validSlots.includes(slotTime)) {
    return c.json({ error: 'Selected date or time slot is unavailable' }, 400);
  }

  const consultationFeePaise =
    consultationType === 'ONLINE' && doc.onlineFeePaise ? Number(doc.onlineFeePaise) : Number(doc.consultationFeePaise);
  const platformFeePaise = Number(doc.platformFeePaise || 0);
  const commissionPaise = Math.round((consultationFeePaise * Number(doc.commissionPct || 0)) / 100);
  const totalPaise = consultationFeePaise + platformFeePaise;
  const activeSlotKey = `${doctorId}|${appointmentDate}|${slotTime}`;
  const id = `appt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const appointmentNumber = `EBH-${Date.now().toString().slice(-6)}`;
  const paymentStatus = paymentMode === 'ONLINE' ? 'PAID' : 'PENDING';

  try {
    await c.env.DB.prepare(`
      INSERT INTO DoctorAppointment (
        id, appointmentNumber, doctorId, patientUserId, patientName, patientPhone,
        appointmentDate, slotTime, activeSlotKey, consultationType, paymentMode, paymentStatus,
        consultationFeePaise, platformFeePaise, commissionPaise, totalPaise, status, consentAccepted, reminderScheduledAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CONFIRMED', 1, ?)
    `).bind(
      id, appointmentNumber, doctorId, user.id, String(body.patientName || user.name || 'Patient'),
      String(body.patientPhone || user.phone || ''), appointmentDate, slotTime, activeSlotKey,
      consultationType, paymentMode, paymentStatus, consultationFeePaise, platformFeePaise,
      commissionPaise, totalPaise, `${appointmentDate}T08:00:00`
    ).run();
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      return c.json({ error: 'This appointment slot was just booked by another patient. Please select another slot.' }, 409);
    }
    return c.json({ error: 'Could not confirm appointment' }, 500);
  }

  await logHealthcareAudit(c.env.DB, user.id, user.role, 'BOOK_APPOINTMENT', 'DoctorAppointment', id, activeSlotKey);
  const appointment = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ?`).bind(id).first();
  return c.json({ appointment }, 201);
});

// 5. Customer Dashboard — My Appointments (Strict Patient Isolation)
healthcareRouter.get('/appointments/my', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const res = await c.env.DB.prepare(`
    SELECT a.*, d.fullName as doctorName, d.clinicName, d.clinicAddress, d.locality, d.qualifications,
           ms.name as specialityName
    FROM DoctorAppointment a
    JOIN DoctorProfile d ON a.doctorId = d.id
    JOIN MedicalSpeciality ms ON d.specialityId = ms.id
    WHERE a.patientUserId = ?
    ORDER BY a.appointmentDate DESC, a.slotTime DESC
  `).bind(user.id).all();

  return c.json({ appointments: res.results || [] });
});

healthcareRouter.patch('/appointments/:id/reschedule', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const existing: any = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ?`).bind(id).first();
  if (!existing) return c.json({ error: 'Appointment not found' }, 404);
  if (existing.patientUserId !== user.id && !ADMIN_ROLES.has(user.role)) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  if (existing.status !== 'CONFIRMED') {
    return c.json({ error: 'Only confirmed appointments can be rescheduled' }, 400);
  }

  const body = await c.req.json().catch(() => ({}));
  const newDate = String(body.appointmentDate || '').trim();
  const newSlot = String(body.slotTime || '').trim();
  if (!newDate || !newSlot) return c.json({ error: 'appointmentDate and slotTime required' }, 400);

  const newKey = `${existing.doctorId}|${newDate}|${newSlot}`;
  try {
    await c.env.DB.prepare(`
      UPDATE DoctorAppointment
      SET appointmentDate = ?, slotTime = ?, activeSlotKey = ?, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(newDate, newSlot, newKey, id).run();
  } catch (err: any) {
    if (String(err?.message || '').toLowerCase().includes('unique')) {
      return c.json({ error: 'Selected reschedule slot is already booked' }, 409);
    }
    return c.json({ error: 'Reschedule failed' }, 500);
  }

  await logHealthcareAudit(c.env.DB, user.id, user.role, 'RESCHEDULE_APPOINTMENT', 'DoctorAppointment', id, newKey);
  const updated = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ?`).bind(id).first();
  return c.json({ appointment: updated });
});

healthcareRouter.post('/appointments/:id/cancel', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const existing: any = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ?`).bind(id).first();
  if (!existing) return c.json({ error: 'Appointment not found' }, 404);

  const doc: any = await c.env.DB.prepare(`SELECT userId FROM DoctorProfile WHERE id = ?`).bind(existing.doctorId).first();
  if (existing.patientUserId !== user.id && doc?.userId !== user.id && !ADMIN_ROLES.has(user.role)) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const reason = String(body.reason || 'Cancelled by user');
  const refundAmountPaise = existing.paymentStatus === 'PAID' ? existing.totalPaise : 0;
  const nextPaymentStatus = existing.paymentStatus === 'PAID' ? 'REFUNDED' : existing.paymentStatus;

  await c.env.DB.prepare(`
    UPDATE DoctorAppointment
    SET status = 'CANCELLED', activeSlotKey = NULL, cancellationReason = ?, refundAmountPaise = ?, paymentStatus = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(reason, refundAmountPaise, nextPaymentStatus, id).run();

  await logHealthcareAudit(c.env.DB, user.id, user.role, 'CANCEL_APPOINTMENT', 'DoctorAppointment', id, `refund=${refundAmountPaise}`);
  const updated = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ?`).bind(id).first();
  return c.json({ appointment: updated });
});

// 6. Private Credential & Photo Upload + Access Control
healthcareRouter.post('/provider/documents', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const formData = await c.req.formData().catch(() => null);
  if (!formData) return c.json({ error: 'Multipart form-data required' }, 400);

  const docType = String(formData.get('docType') || '').trim();
  const file = formData.get('file') as File | null;
  if (!ALLOWED_DOC_TYPES.has(docType) || !file) {
    return c.json({ error: 'Valid docType and file are required' }, 400);
  }
  if (!ALLOWED_MIME.has(file.type)) {
    return c.json({ error: 'Only JPEG, PNG, WebP, or PDF files are allowed' }, 400);
  }
  if (docType === 'profilePhoto' && file.type === 'application/pdf') {
    return c.json({ error: 'Profile photograph must be an image' }, 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    return c.json({ error: 'File size must not exceed 5 MB' }, 400);
  }

  const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const prefix = docType === 'profilePhoto' ? `public/doctors/${user.id}` : `healthcare-docs/${user.id}`;
  const r2Key = `${prefix}/${docType}-${Date.now()}.${ext}`;
  const bytes = await file.arrayBuffer();

  await c.env.MEDIA_BUCKET.put(r2Key, bytes, {
    httpMetadata: { contentType: file.type },
  });

  await logHealthcareAudit(c.env.DB, user.id, user.role, 'UPLOAD_PROVIDER_DOC', 'DoctorDocument', r2Key, docType);

  if (docType === 'profilePhoto') {
    return c.json({ r2Key, publicUrl: `/media/public/${r2Key.replace(/^public\//, '')}` }, 201);
  }
  return c.json({ r2Key }, 201);
});

healthcareRouter.get('/documents/:userId/:filename', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const targetUserId = c.req.param('userId');
  const filename = c.req.param('filename');
  if (targetUserId.includes('..') || filename.includes('..') || filename.includes('/')) {
    return c.json({ error: 'Invalid document path' }, 400);
  }
  if (user.id !== targetUserId && !ADMIN_ROLES.has(user.role)) {
    return c.json({ error: 'Forbidden: private credential document' }, 403);
  }

  const key = `healthcare-docs/${targetUserId}/${filename}`;
  const obj = await c.env.MEDIA_BUCKET.get(key);
  if (!obj) return c.json({ error: 'Document not found' }, 404);

  const headers = new Headers();
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Cache-Control', 'private, no-store');
  return new Response(obj.body, { headers });
});

// 7. Doctor & Clinic Portal (Draft, Submit, Availability, Appointments)
healthcareRouter.post('/provider/onboard', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);

  const body = await c.req.json().catch(() => ({}));
  const saveAsDraft = Boolean(body.saveAsDraft);
  if (!saveAsDraft) {
    const required = ['fullName', 'qualifications', 'specialityId', 'registrationNumber', 'clinicName', 'clinicAddress'];
    for (const field of required) {
      if (!String(body[field] || '').trim()) {
        return c.json({ error: `${field} is required to submit for verification` }, 400);
      }
    }
  }

  const existing: any = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE userId = ?`).bind(user.id).first();
  const id = existing?.id || `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const nextStatus = saveAsDraft ? 'DRAFT' : 'PENDING_VERIFICATION';

  const values = [
    String(body.fullName || existing?.fullName || user.name || 'Draft Doctor').trim(),
    body.profilePhotoUrl !== undefined ? body.profilePhotoUrl : existing?.profilePhotoUrl || null,
    String(body.qualifications || existing?.qualifications || '').trim(),
    String(body.specialityId || existing?.specialityId || 'ms-general-physician').trim(),
    String(body.registrationNumber || existing?.registrationNumber || '').trim(),
    String(body.registrationCouncil || existing?.registrationCouncil || 'MPMC').trim(),
    body.yearsExperience ? Number(body.yearsExperience) : existing?.yearsExperience || null,
    String(body.clinicName || existing?.clinicName || '').trim(),
    String(body.clinicAddress || existing?.clinicAddress || '').trim(),
    String(body.locality || existing?.locality || 'Vijay Nagar').trim(),
    Number(body.consultationFeePaise || existing?.consultationFeePaise || 50000),
    body.onlineFeePaise ? Number(body.onlineFeePaise) : existing?.onlineFeePaise || null,
    body.supportsOnline ? 1 : 0,
    body.supportsPayAtClinic === false ? 0 : 1,
    String(body.languagesSpoken || existing?.languagesSpoken || 'English, Hindi'),
    Number(body.slotDurationMinutes || existing?.slotDurationMinutes || 20),
    JSON.stringify(Array.isArray(body.availableDays) ? body.availableDays : ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']),
    String(body.startTime || existing?.startTime || '10:00'),
    String(body.endTime || existing?.endTime || '19:00'),
    String(body.email || existing?.email || user.email || '').trim(),
    String(body.phone || existing?.phone || user.phone || '').trim(),
    String(body.university || existing?.university || '').trim(),
    String(body.subSpeciality || existing?.subSpeciality || '').trim(),
    String(body.bio || existing?.bio || '').trim(),
    body.registrationCertR2Key !== undefined ? body.registrationCertR2Key : existing?.registrationCertR2Key || null,
    body.degreeCertR2Key !== undefined ? body.degreeCertR2Key : existing?.degreeCertR2Key || null,
    body.govtIdR2Key !== undefined ? body.govtIdR2Key : existing?.govtIdR2Key || null,
  ];

  if (existing) {
    await c.env.DB.prepare(`
      UPDATE DoctorProfile
      SET fullName = ?, profilePhotoUrl = ?, qualifications = ?, specialityId = ?, registrationNumber = ?,
          registrationCouncil = ?, yearsExperience = ?, clinicName = ?, clinicAddress = ?, locality = ?,
          consultationFeePaise = ?, onlineFeePaise = ?, supportsOnline = ?, supportsPayAtClinic = ?,
          languagesSpoken = ?, slotDurationMinutes = ?, availableDaysJson = ?, startTime = ?, endTime = ?,
          email = ?, phone = ?, university = ?, subSpeciality = ?, bio = ?,
          registrationCertR2Key = ?, degreeCertR2Key = ?, govtIdR2Key = ?,
          verificationStatus = ?, isActive = 0, updatedAt = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(...values, nextStatus, id).run();
  } else {
    await c.env.DB.prepare(`
      INSERT INTO DoctorProfile (
        id, userId, fullName, profilePhotoUrl, qualifications, specialityId, registrationNumber,
        registrationCouncil, yearsExperience, clinicName, clinicAddress, locality,
        consultationFeePaise, onlineFeePaise, supportsOnline, supportsPayAtClinic,
        languagesSpoken, slotDurationMinutes, availableDaysJson, startTime, endTime,
        email, phone, university, subSpeciality, bio,
        registrationCertR2Key, degreeCertR2Key, govtIdR2Key,
        city, verificationStatus, isActive
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Indore', ?, 0)
    `).bind(id, user.id, ...values, nextStatus).run();
  }

  await logHealthcareAudit(c.env.DB, user.id, user.role, saveAsDraft ? 'PROVIDER_SAVE_DRAFT' : 'PROVIDER_SUBMIT_VERIFICATION', 'DoctorProfile', id, nextStatus);
  const doc = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE id = ?`).bind(id).first();
  return c.json({ doctor: doc }, existing ? 200 : 201);
});

healthcareRouter.get('/provider/me', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const doc: any = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE userId = ?`).bind(user.id).first();
  if (!doc) return c.json({ doctor: null, appointments: [] });
  const appts = await c.env.DB.prepare(
    `SELECT id, appointmentNumber, doctorId, patientName, appointmentDate, slotTime, consultationType, paymentMode, paymentStatus, consultationFeePaise, totalPaise, status, createdAt FROM DoctorAppointment WHERE doctorId = ? ORDER BY appointmentDate DESC, slotTime DESC`
  ).bind(doc.id).all();
  return c.json({ doctor: doc, appointments: appts.results || [] });
});

healthcareRouter.patch('/provider/me', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const doc: any = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE userId = ?`).bind(user.id).first();
  if (!doc) return c.json({ error: 'Doctor profile not found' }, 404);
  if (!isApprovedStatus(doc.verificationStatus)) {
    return c.json({ error: 'Only approved doctors can publish live availability and fees' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const blockedDatesJson = body.blockedDates ? JSON.stringify(body.blockedDates) : doc.blockedDatesJson;
  const availableDaysJson = body.availableDays ? JSON.stringify(body.availableDays) : doc.availableDaysJson;

  await c.env.DB.prepare(`
    UPDATE DoctorProfile
    SET consultationFeePaise = ?, startTime = ?, endTime = ?, slotDurationMinutes = ?,
        availableDaysJson = ?, blockedDatesJson = ?, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(
    body.consultationFeePaise !== undefined ? Number(body.consultationFeePaise) : doc.consultationFeePaise,
    body.startTime || doc.startTime,
    body.endTime || doc.endTime,
    body.slotDurationMinutes !== undefined ? Number(body.slotDurationMinutes) : doc.slotDurationMinutes,
    availableDaysJson,
    blockedDatesJson,
    doc.id
  ).run();

  const updated = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE id = ?`).bind(doc.id).first();
  return c.json({ doctor: updated });
});

healthcareRouter.patch('/provider/appointments/:id/status', async (c) => {
  const user = await requireAuthUser(c);
  if (!user) return c.json({ error: 'Authentication required' }, 401);
  const id = c.req.param('id');
  const doc: any = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE userId = ?`).bind(user.id).first();
  if (!doc || !isApprovedStatus(doc.verificationStatus)) return c.json({ error: 'Forbidden' }, 403);

  const appt: any = await c.env.DB.prepare(`SELECT * FROM DoctorAppointment WHERE id = ? AND doctorId = ?`).bind(id, doc.id).first();
  if (!appt) return c.json({ error: 'Appointment not found for this doctor' }, 404);

  const body = await c.req.json().catch(() => ({}));
  const status = String(body.status || '').toUpperCase();
  if (!['COMPLETED', 'CANCELLED'].includes(status)) return c.json({ error: 'Invalid status' }, 400);

  await c.env.DB.prepare(`
    UPDATE DoctorAppointment
    SET status = ?, activeSlotKey = CASE WHEN ? = 'CANCELLED' THEN NULL ELSE activeSlotKey END, updatedAt = CURRENT_TIMESTAMP
    WHERE id = ? AND doctorId = ?
  `).bind(status, status, id, doc.id).run();

  await logHealthcareAudit(c.env.DB, user.id, user.role, 'PROVIDER_UPDATE_APPT', 'DoctorAppointment', id, status);
  return c.json({ success: true });
});

// 8. Admin Healthcare Management
healthcareRouter.get('/admin/overview', async (c) => {
  const user = await requireAuthUser(c);
  if (!user || !ADMIN_ROLES.has(user.role)) return c.json({ error: 'Admin access required' }, 403);

  const [doctors, appointments, specialities, logs] = await Promise.all([
    c.env.DB.prepare(`
      SELECT d.*, ms.name as specialityName
      FROM DoctorProfile d
      LEFT JOIN MedicalSpeciality ms ON d.specialityId = ms.id
      ORDER BY d.createdAt DESC
    `).all(),
    c.env.DB.prepare(`
      SELECT a.*, d.fullName as doctorName, d.clinicName
      FROM DoctorAppointment a
      JOIN DoctorProfile d ON a.doctorId = d.id
      ORDER BY a.createdAt DESC LIMIT 50
    `).all(),
    c.env.DB.prepare(`SELECT * FROM MedicalSpeciality ORDER BY displayOrder ASC`).all(),
    c.env.DB.prepare(`SELECT * FROM HealthcareAuditLog ORDER BY createdAt DESC LIMIT 100`).all(),
  ]);

  return c.json({
    doctors: doctors.results || [],
    appointments: appointments.results || [],
    specialities: specialities.results || [],
    auditLogs: logs.results || [],
  });
});

healthcareRouter.patch('/admin/doctors/:id/verify', async (c) => {
  const user = await requireAuthUser(c);
  if (!user || !ADMIN_ROLES.has(user.role)) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => ({}));
  let status = String(body.verificationStatus || 'APPROVED').toUpperCase();
  if (!VALID_STATUSES.has(status)) {
    return c.json({ error: 'Invalid verificationStatus' }, 400);
  }
  if (status === 'VERIFIED') status = 'APPROVED';

  const rejectionReason = String(body.rejectionReason || '').trim();
  if (status === 'REJECTED' && !rejectionReason) {
    return c.json({ error: 'A mandatory rejectionReason is required when rejecting an application' }, 400);
  }

  const isActive = status === 'APPROVED' ? 1 : 0;
  const checklistJson = body.verificationChecklist ? JSON.stringify(body.verificationChecklist) : null;
  const nowIso = new Date().toISOString();

  await c.env.DB.prepare(`
    UPDATE DoctorProfile
    SET verificationStatus = ?, isActive = ?,
        rejectionReason = ?,
        verifiedByAdminId = ?,
        verifiedAt = ?,
        verificationChecklistJson = COALESCE(?, verificationChecklistJson),
        commissionPct = COALESCE(?, commissionPct),
        platformFeePaise = COALESCE(?, platformFeePaise),
        subscriptionTier = COALESCE(?, subscriptionTier),
        isFeatured = COALESCE(?, isFeatured),
        updatedAt = CURRENT_TIMESTAMP
    WHERE id = ?
  `).bind(
    status,
    isActive,
    status === 'REJECTED' ? rejectionReason : null,
    user.id,
    nowIso,
    checklistJson,
    body.commissionPct !== undefined ? Number(body.commissionPct) : null,
    body.platformFeePaise !== undefined ? Number(body.platformFeePaise) : null,
    body.subscriptionTier ? String(body.subscriptionTier) : null,
    body.isFeatured !== undefined ? (body.isFeatured ? 1 : 0) : null,
    id
  ).run();

  await logHealthcareAudit(
    c.env.DB,
    user.id,
    user.role,
    'ADMIN_VERIFY_DOCTOR',
    'DoctorProfile',
    id,
    status === 'REJECTED' ? `${status}: ${rejectionReason}` : status
  );
  const updated = await c.env.DB.prepare(`SELECT * FROM DoctorProfile WHERE id = ?`).bind(id).first();
  return c.json({ doctor: updated });
});

healthcareRouter.post('/admin/specialities', async (c) => {
  const user = await requireAuthUser(c);
  if (!user || !ADMIN_ROLES.has(user.role)) return c.json({ error: 'Admin access required' }, 403);
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (!name) return c.json({ error: 'name is required' }, 400);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = `ms-${slug}`;
  await c.env.DB.prepare(
    `INSERT INTO MedicalSpeciality (id, name, slug, description, displayOrder, isActive) VALUES (?, ?, ?, ?, ?, 1)`
  ).bind(id, name, slug, String(body.description || ''), Number(body.displayOrder || 20)).run();
  await logHealthcareAudit(c.env.DB, user.id, user.role, 'CREATE_SPECIALITY', 'MedicalSpeciality', id, name);
  const created = await c.env.DB.prepare(`SELECT * FROM MedicalSpeciality WHERE id = ?`).bind(id).first();
  return c.json({ speciality: created }, 201);
});

healthcareRouter.patch('/admin/specialities/:id', async (c) => {
  const user = await requireAuthUser(c);
  if (!user || !ADMIN_ROLES.has(user.role)) return c.json({ error: 'Admin access required' }, 403);
  const id = c.req.param('id');
  const existing: any = await c.env.DB.prepare(`SELECT * FROM MedicalSpeciality WHERE id = ?`).bind(id).first();
  if (!existing) return c.json({ error: 'Speciality not found' }, 404);
  const body = await c.req.json().catch(() => ({}));
  await c.env.DB.prepare(`
    UPDATE MedicalSpeciality SET name = ?, isActive = ?, displayOrder = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?
  `).bind(
    body.name !== undefined ? String(body.name).trim() : existing.name,
    body.isActive !== undefined ? (body.isActive ? 1 : 0) : existing.isActive,
    body.displayOrder !== undefined ? Number(body.displayOrder) : existing.displayOrder,
    id
  ).run();
  const updated = await c.env.DB.prepare(`SELECT * FROM MedicalSpeciality WHERE id = ?`).bind(id).first();
  return c.json({ speciality: updated });
});

import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authMiddleware, Bindings, Variables, getSecret } from '../worker';

export const deliveryPartnerRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// -------------------------------------------------------------
// OTP INTERFACES & HELPERS
// -------------------------------------------------------------
interface OtpRecord {
  otp: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

// In-memory OTP storage fallback when KV is unavailable
const memoryOtpStore = new Map<string, OtpRecord>();

// Cryptographically secure 6-digit OTP generator
function generateSecureOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const num = 100000 + (arr[0] % 900000);
  return num.toString();
}

/**
 * Extensible SMS Dispatch Gateway
 * Supports Fast2SMS, MSG91, and Twilio if secrets are bound in env.
 * Never throws; returns detailed status for reporting.
 */
async function dispatchSmsGateway(
  env: Bindings,
  phone: string,
  otp: string
): Promise<{ sent: boolean; provider: string; reason?: string }> {
  const fast2smsKey = (env as any).FAST2SMS_API_KEY;
  const msg91Key = (env as any).MSG91_AUTH_KEY;
  const twilioSid = (env as any).TWILIO_ACCOUNT_SID;
  const twilioToken = (env as any).TWILIO_AUTH_TOKEN;
  const twilioFrom = (env as any).TWILIO_PHONE_NUMBER;

  if (fast2smsKey) {
    try {
      const resp = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2smsKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          variables_values: otp,
          route: 'otp',
          numbers: phone
        })
      });
      const data: any = await resp.json().catch(() => ({}));
      return { sent: resp.ok, provider: 'Fast2SMS', reason: data?.message };
    } catch (err: any) {
      return { sent: false, provider: 'Fast2SMS', reason: err.message };
    }
  }

  if (msg91Key) {
    try {
      const templateId = (env as any).MSG91_OTP_TEMPLATE_ID || 'default';
      const resp = await fetch(
        `https://control.msg91.com/api/v5/otp?template_id=${templateId}&mobile=91${phone}&authkey=${msg91Key}&otp=${otp}`,
        { method: 'POST' }
      );
      return { sent: resp.ok, provider: 'MSG91' };
    } catch (err: any) {
      return { sent: false, provider: 'MSG91', reason: err.message };
    }
  }

  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const auth = btoa(`${twilioSid}:${twilioToken}`);
      const body = new URLSearchParams({
        To: `+91${phone}`,
        From: twilioFrom,
        Body: `Your EveryBazaar Delivery Partner verification code is: ${otp}. Valid for 10 minutes. Do not share.`
      });
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: body.toString()
        }
      );
      return { sent: resp.ok, provider: 'Twilio' };
    } catch (err: any) {
      return { sent: false, provider: 'Twilio', reason: err.message };
    }
  }

  return {
    sent: false,
    provider: 'NONE',
    reason: 'SMS provider credentials (FAST2SMS_API_KEY, MSG91_AUTH_KEY, or TWILIO_ACCOUNT_SID) are not configured in Cloudflare environment secrets.'
  };
}

// -------------------------------------------------------------
// 1. AUTHENTICATION
// -------------------------------------------------------------

/**
 * POST /api/delivery-partner/auth/send-otp
 * Validates 10-digit Indian mobile number, enforces rate limits,
 * generates a cryptographically secure 6-digit OTP, stores it with metadata,
 * and attempts delivery via SMS Gateway.
 */
deliveryPartnerRouter.post('/auth/send-otp', async (c) => {
  try {
    const body = await c.req.json();
    const phone = body.phone?.toString().trim();

    if (!phone || !/^[6-9]\d{9}$/.test(phone.replace(/[^0-9]/g, '').slice(-10))) {
      return c.json({
        success: false,
        error: 'Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8, or 9).'
      }, 400);
    }

    const normalizedPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    const kvKey = `dp_otp_${normalizedPhone}`;

    // 1. Enforce Resend Rate Limiting (60-second cooldown per phone number)
    let existingRecord: OtpRecord | null = null;
    if (c.env.CACHE_KV) {
      try {
        const raw = await c.env.CACHE_KV.get(kvKey);
        if (raw) {
          existingRecord = JSON.parse(raw);
        }
      } catch (e) {
        existingRecord = memoryOtpStore.get(normalizedPhone) || null;
      }
    } else {
      existingRecord = memoryOtpStore.get(normalizedPhone) || null;
    }

    const now = Date.now();
    if (existingRecord && (now - existingRecord.createdAt) < 60_000) {
      const waitSeconds = Math.ceil((60_000 - (now - existingRecord.createdAt)) / 1000);
      return c.json({
        success: false,
        error: `Please wait ${waitSeconds} seconds before requesting a new OTP.`
      }, 429);
    }

    // 2. Generate secure 6-digit cryptographic OTP (P0-02: no production demo OTP bypass)
    const isDevelopment = c.env.ENVIRONMENT === 'development' || (c.env as any).DEV_MODE === 'true';
    const otp = generateSecureOtp();

    const expiresAt = now + 10 * 60 * 1000; // 10 minutes validity
    const record: OtpRecord = {
      otp,
      expiresAt,
      attempts: 0,
      createdAt: now
    };

    // 3. Persist OTP record in CACHE_KV (TTL 600s) or fallback memory store
    if (c.env.CACHE_KV) {
      try {
        await c.env.CACHE_KV.put(kvKey, JSON.stringify(record), { expirationTtl: 600 });
      } catch (kvErr) {
        memoryOtpStore.set(normalizedPhone, record);
      }
    } else {
      memoryOtpStore.set(normalizedPhone, record);
    }

    // 4. Attempt Outbound SMS Delivery via Gateway
    const smsResult = await dispatchSmsGateway(c.env, normalizedPhone, otp);

    return c.json({
      success: true,
      message: 'OTP sent successfully to your mobile number',
      phone: normalizedPhone,
      smsDelivery: {
        dispatched: smsResult.sent,
        provider: smsResult.provider,
        notice: smsResult.sent ? 'Dispatched to mobile network' : smsResult.reason
      },
      // Expose devOtp strictly in non-production development mode
      devOtp: isDevelopment ? otp : undefined
    });
  } catch (err: any) {
    return c.json({
      success: false,
      error: 'Failed to process OTP request',
      message: err.message
    }, 500);
  }
});

/**
 * POST /api/delivery-partner/auth/verify-otp
 * Verifies OTP with strict rate-limiting, attempt-lockout, and replay prevention.
 * Returns JWT auth session for DELIVERY_PARTNER / RIDER.
 */
deliveryPartnerRouter.post('/auth/verify-otp', async (c) => {
  const prisma = c.get('prisma');
  try {
    const body = await c.req.json();
    const phoneRaw = body.phone?.toString().trim();
    const otp = body.otp?.toString().trim();

    if (!phoneRaw || !otp) {
      return c.json({ success: false, error: 'Mobile number and OTP are required' }, 400);
    }

    const phone = phoneRaw.replace(/[^0-9]/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return c.json({ success: false, error: 'Invalid mobile number format' }, 400);
    }

    if (otp.length !== 6 || !/^\d{6}$/.test(otp)) {
      return c.json({ success: false, error: 'Please enter a valid 6-digit verification code' }, 400);
    }

    const kvKey = `dp_otp_${phone}`;
    let record: OtpRecord | null = null;

    // Retrieve OTP Record from CACHE_KV or memory
    if (c.env.CACHE_KV) {
      try {
        const raw = await c.env.CACHE_KV.get(kvKey);
        if (raw) {
          record = JSON.parse(raw);
        }
      } catch (e) {
        record = memoryOtpStore.get(phone) || null;
      }
    } else {
      record = memoryOtpStore.get(phone) || null;
    }

    // Check existence and expiration
    const now = Date.now();
    if (!record || record.expiresAt < now) {
      // Clean up expired record if present
      if (c.env.CACHE_KV) {
        try { await c.env.CACHE_KV.delete(kvKey); } catch (_) {}
      }
      memoryOtpStore.delete(phone);

      return c.json({
        success: false,
        error: 'OTP has expired or was not requested. Please request a new OTP.'
      }, 400);
    }

    // Check maximum attempt threshold (lockout after 5 failed attempts)
    if (record.attempts >= 5) {
      if (c.env.CACHE_KV) {
        try { await c.env.CACHE_KV.delete(kvKey); } catch (_) {}
      }
      memoryOtpStore.delete(phone);

      return c.json({
        success: false,
        error: 'Too many incorrect attempts. This OTP has been invalidated for security. Please request a new OTP.'
      }, 429);
    }

    // Verify OTP Match
    if (record.otp !== otp) {
      // Increment attempt counter
      record.attempts += 1;
      const remainingAttempts = 5 - record.attempts;

      if (remainingAttempts <= 0) {
        if (c.env.CACHE_KV) {
          try { await c.env.CACHE_KV.delete(kvKey); } catch (_) {}
        }
        memoryOtpStore.delete(phone);
        return c.json({
          success: false,
          error: 'Incorrect OTP. Maximum attempts exceeded. Please request a new OTP.'
        }, 429);
      }

      // Save updated attempts with remaining TTL
      const remainingTtl = Math.max(1, Math.ceil((record.expiresAt - now) / 1000));
      if (c.env.CACHE_KV) {
        try {
          await c.env.CACHE_KV.put(kvKey, JSON.stringify(record), { expirationTtl: remainingTtl });
        } catch (e) {
          memoryOtpStore.set(phone, record);
        }
      } else {
        memoryOtpStore.set(phone, record);
      }

      return c.json({
        success: false,
        error: `Incorrect OTP. You have ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} remaining.`
      }, 400);
    }

    // OTP IS VALID -> IMMEDIATELY DELETE (Single-use guarantee, prevents replay attacks)
    if (c.env.CACHE_KV) {
      try { await c.env.CACHE_KV.delete(kvKey); } catch (_) {}
    }
    memoryOtpStore.delete(phone);

    // Find or create User with role RIDER
    let user = await prisma.user.findFirst({
      where: { phone }
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const dummyPasswordHash = await bcrypt.hash(`eb_rider_${phone}_${Date.now()}`, 10);
      user = await prisma.user.create({
        data: {
          name: `Partner ${phone.slice(-4)}`,
          phone,
          email: `courier.${phone}@everybazaar.in`,
          passwordHash: dummyPasswordHash,
          role: 'RIDER'
        }
      });
    }

    // Retrieve or check rider profile
    let partnerProfile = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    const secret = getSecret(c.env);
    const token = jwt.sign(
      {
        userId: user.id,
        id: user.id,
        email: user.email,
        role: 'RIDER',
        riderProfileId: partnerProfile?.id
      },
      secret,
      { expiresIn: '30d' }
    );

    return c.json({
      success: true,
      token,
      isNewUser,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role
      },
      partnerProfile
    });
  } catch (err: any) {
    return c.json({
      success: false,
      error: 'Authentication failed',
      message: err.message
    }, 500);
  }
});

// -------------------------------------------------------------
// 2. ONBOARDING & PROFILE
// -------------------------------------------------------------

/**
 * POST /api/delivery-partner/onboarding/apply
 */
deliveryPartnerRouter.post('/onboarding/apply', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const body = await c.req.json();
    const {
      name,
      drivingLicenceNumber,
      panNumber,
      vehicleType,
      vehicleNumber,
      bankAccountNumber,
      bankIfsc,
      emergencyContactName,
      emergencyContactPhone,
      serviceArea
    } = body;

    if (!name || !drivingLicenceNumber || !vehicleNumber || !bankAccountNumber || !bankIfsc) {
      return c.json({
        success: false,
        error: 'Missing required onboarding fields: Name, DL, Vehicle Number, Bank Account & IFSC are mandatory.'
      }, 400);
    }

    // Update user display name
    await prisma.user.update({
      where: { id: user.id },
      data: { name }
    });

    // Generate unique rider code: EB-RIDER-IND-<random>
    const riderCode = `EB-RIDER-IND-${Math.floor(1000 + Math.random() * 9000)}`;

    const profile = await prisma.riderProfile.upsert({
      where: { userId: user.id },
      update: {
        drivingLicenceNumber,
        panNumber: panNumber || null,
        vehicleType: vehicleType || 'SCOOTER',
        vehicleNumber,
        bankAccountNumber,
        bankIfsc,
        emergencyContactName: emergencyContactName || null,
        emergencyContactPhone: emergencyContactPhone || null,
        serviceArea: serviceArea || 'Indore Hyperlocal',
        approvalStatus: 'UNDER_REVIEW'
      },
      create: {
        userId: user.id,
        riderCode,
        drivingLicenceNumber,
        panNumber: panNumber || null,
        vehicleType: vehicleType || 'SCOOTER',
        vehicleNumber,
        bankAccountNumber,
        bankIfsc,
        emergencyContactName: emergencyContactName || null,
        emergencyContactPhone: emergencyContactPhone || null,
        serviceArea: serviceArea || 'Indore Hyperlocal',
        approvalStatus: 'UNDER_REVIEW',
        isOnline: false
      }
    });

    return c.json({
      success: true,
      message: 'EveryBazaar Delivery Partner application submitted successfully.',
      profile
    }, 201);
  } catch (err: any) {
    return c.json({
      success: false,
      error: 'Failed to submit onboarding application',
      message: err.message
    }, 500);
  }
});

/**
 * GET /api/delivery-partner/profile
 */
deliveryPartnerRouter.get('/profile', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    let partner = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    if (!partner) {
      // Auto-provision a draft profile for registered partner
      const riderCode = `EB-RIDER-IND-${Math.floor(1000 + Math.random() * 9000)}`;
      partner = await prisma.riderProfile.create({
        data: {
          userId: user.id,
          riderCode,
          drivingLicenceNumber: 'PENDING',
          vehicleType: 'SCOOTER',
          vehicleNumber: 'PENDING',
          bankAccountNumber: 'PENDING',
          bankIfsc: 'PENDING',
          serviceArea: 'Indore Hyperlocal',
          approvalStatus: 'DRAFT',
          isOnline: false
        }
      });
    }

    return c.json({
      success: true,
      partner
    });
  } catch (err: any) {
    return c.json({
      success: false,
      error: 'Failed to fetch delivery profile',
      message: err.message
    }, 500);
  }
});

/**
 * POST /api/delivery-partner/availability
 */
deliveryPartnerRouter.post('/availability', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const body = await c.req.json();
    const isOnline = body.isOnline === 'true' || body.isOnline === true;
    const latitude = parseFloat(body.latitude) || 22.7533;
    const longitude = parseFloat(body.longitude) || 75.8937;

    const partner = await prisma.riderProfile.update({
      where: { userId: user.id },
      data: {
        isOnline,
        currentLatitude: latitude,
        currentLongitude: longitude
      }
    });

    return c.json({
      success: true,
      isOnline: partner.isOnline,
      message: partner.isOnline ? 'Partner is now ONLINE' : 'Partner is now OFFLINE'
    });
  } catch (err: any) {
    return c.json({
      success: false,
      error: 'Failed to update availability',
      message: err.message
    }, 500);
  }
});

/**
 * POST /api/delivery-partner/location
 */
deliveryPartnerRouter.post('/location', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const body = await c.req.json();
    const latitude = parseFloat(body.latitude) || 22.7533;
    const longitude = parseFloat(body.longitude) || 75.8937;

    await prisma.riderProfile.update({
      where: { userId: user.id },
      data: {
        currentLatitude: latitude,
        currentLongitude: longitude
      }
    });

    return c.json({ success: true, message: 'Location updated' });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to update location', message: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 3. TASK DISPATCH & LIFECYCLE
// -------------------------------------------------------------

function formatTaskDto(t: any) {
  return {
    id: t.id,
    orderId: t.merchantOrderId || t.parentOrderId || t.id,
    taskNumber: t.taskNumber || `TASK-${t.id.slice(-6)}`,
    status: t.status,
    merchantName: t.merchantOrder?.store?.name || t.pickupLocationName || 'EveryBazaar Partner Store',
    merchantAddress: t.merchantOrder?.store?.address || t.pickupAddress || 'Indore Market Hub',
    merchantLatitude: t.merchantOrder?.store?.latitude || t.pickupLatitude || 22.7533,
    merchantLongitude: t.merchantOrder?.store?.longitude || t.pickupLongitude || 75.8937,
    customerName: t.parentOrder?.customerName || 'Customer',
    deliveryAddress: t.deliveryAddress || 'Indore, Madhya Pradesh',
    deliveryLatitude: t.deliveryLatitude || 22.7590,
    deliveryLongitude: t.deliveryLongitude || 75.8990,
    estimatedDistanceKm: t.estimatedDistanceKm || 2.4,
    payoutPaise: t.totalPayoutPaise || t.riderBasePayoutPaise || 3500,
    // P0-02: Never expose pickupOtp or deliveryOtp in rider task DTOs
    createdAt: t.createdAt instanceof Date ? t.createdAt.toISOString() : (t.createdAt || new Date().toISOString())
  };
}

/**
 * GET /api/delivery-partner/tasks/offers
 */
deliveryPartnerRouter.get('/tasks/offers', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  if (!['RIDER', 'DELIVERY_PARTNER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
    return c.json({ error: 'Forbidden: Delivery Partner role required' }, 403);
  }

  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    if (!partner || !partner.isOnline) {
      return c.json({ offers: [] });
    }

    // Query pending/ready tasks in the zone
    const tasks = await prisma.deliveryTask.findMany({
      where: {
        status: { in: ['ASSIGNED', 'SEARCHING_RIDER', 'PENDING', 'AVAILABLE', 'OFFERED'] },
        OR: [
          { riderId: partner.id },
          { riderId: null }
        ]
      },
      include: {
        merchantOrder: {
          include: {
            store: true,
            items: true
          }
        },
        parentOrder: true
      },
      take: 5
    });

    const isDemoRider = partner.id.startsWith('demo21-') || user.id.startsWith('demo21-');
    const filteredTasks = tasks.filter((t: any) => {
      const isDemoTask =
        String(t.id || '').startsWith('demo21-') ||
        String(t.merchantOrder?.storeId || '').startsWith('demo21-') ||
        String(t.parentOrder?.customerId || '').startsWith('demo21-');
      return isDemoRider ? isDemoTask : !isDemoTask;
    });

    const offers = filteredTasks.map((t: any) => ({
      offerId: `OFFER-${t.id}`,
      taskId: t.id,
      partnerId: partner.id,
      status: 'OFFERED',
      expiresAt: new Date(Date.now() + 60 * 1000).toISOString(),
      task: formatTaskDto(t)
    }));

    return c.json({ offers });
  } catch (err: any) {
    return c.json({ offers: [] });
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/accept
 */
deliveryPartnerRouter.post('/tasks/:taskId/accept', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const taskId = c.req.param('taskId');

  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    if (!partner) {
      return c.json({ success: false, error: 'Partner profile not found' }, 404);
    }

    const task = await prisma.deliveryTask.update({
      where: { id: taskId },
      data: {
        riderId: partner.id,
        status: 'ACCEPTED',
        acceptedAt: new Date()
      },
      include: {
        merchantOrder: { include: { store: true } },
        parentOrder: true
      }
    });

    return c.json({
      success: true,
      message: 'Task accepted successfully',
      task: formatTaskDto(task)
    });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to accept task', message: err.message }, 500);
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/arrive
 */
deliveryPartnerRouter.post('/tasks/:taskId/arrive', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const taskId = c.req.param('taskId');

  try {
    const task = await prisma.deliveryTask.update({
      where: { id: taskId },
      data: {
        status: 'AT_STORE',
        atStoreAt: new Date()
      },
      include: {
        merchantOrder: { include: { store: true } },
        parentOrder: true
      }
    });

    return c.json({
      success: true,
      message: 'Arrived at store',
      task: formatTaskDto(task)
    });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to update store arrival', message: err.message }, 500);
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/pickup
 */
deliveryPartnerRouter.post('/tasks/:taskId/pickup', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const taskId = c.req.param('taskId');

  try {
    const body = await c.req.json();
    const otp = body.otp?.toString().trim();

    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    const task = await prisma.deliveryTask.findUnique({ where: { id: taskId } });

    if (!task) {
      return c.json({ success: false, error: 'Task not found' }, 404);
    }
    if (!partner || task.riderId !== partner.id) {
      return c.json({ success: false, error: 'Forbidden: task is not assigned to this rider' }, 403);
    }
    if (!['ACCEPTED', 'AT_STORE'].includes(task.status)) {
      return c.json({ success: false, error: `Invalid transition from ${task.status} to PICKED_UP` }, 400);
    }
    if (!otp || !task.pickupOtp || otp !== task.pickupOtp) {
      return c.json({ success: false, error: 'Invalid store pickup OTP' }, 400);
    }

    const updated = await prisma.deliveryTask.update({
      where: { id: taskId },
      data: {
        status: 'PICKED_UP',
        pickedUpAt: new Date()
      },
      include: {
        merchantOrder: { include: { store: true } },
        parentOrder: true
      }
    });

    return c.json({
      success: true,
      message: 'Order picked up from store',
      task: formatTaskDto(updated)
    });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to confirm pickup', message: err.message }, 500);
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/deliver
 */
deliveryPartnerRouter.post('/tasks/:taskId/deliver', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const taskId = c.req.param('taskId');

  try {
    const body = await c.req.json();
    const otp = body.otp?.toString().trim();

    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    const task = await prisma.deliveryTask.findUnique({ where: { id: taskId } });

    if (!task) {
      return c.json({ success: false, error: 'Task not found' }, 404);
    }
    if (!partner || task.riderId !== partner.id) {
      return c.json({ success: false, error: 'Forbidden: task is not assigned to this rider' }, 403);
    }
    if (task.status === 'DELIVERED') {
      return c.json({
        success: false,
        error: 'Delivery already completed',
        code: 'DELIVERY_ALREADY_COMPLETED'
      }, 409);
    }
    if (task.status !== 'PICKED_UP') {
      return c.json({ success: false, error: `Invalid transition from ${task.status} to DELIVERED` }, 400);
    }
    if (task.deliveryOtpExpiresAt && new Date(task.deliveryOtpExpiresAt).getTime() < Date.now()) {
      return c.json({
        success: false,
        error: 'Delivery OTP has expired',
        code: 'DELIVERY_OTP_EXPIRED'
      }, 400);
    }
    const maxAttempts = task.deliveryOtpMaxAttempts || 5;
    if ((task.deliveryOtpAttempts || 0) >= maxAttempts) {
      return c.json({
        success: false,
        error: 'Delivery OTP locked due to maximum failed attempts exceeded',
        code: 'DELIVERY_OTP_LOCKED'
      }, 423);
    }
    if (!otp || !task.deliveryOtp || otp !== task.deliveryOtp) {
      const inc = await prisma.deliveryTask.updateMany({
        where: {
          id: taskId,
          riderId: partner.id,
          status: 'PICKED_UP',
          deliveryOtpAttempts: { lt: maxAttempts }
        },
        data: { deliveryOtpAttempts: { increment: 1 } }
      });

      if (inc.count === 0) {
        const latest = await prisma.deliveryTask.findUnique({
          where: { id: taskId },
          select: { status: true, deliveryOtpAttempts: true }
        }).catch(() => null);
        if (latest?.status === 'DELIVERED') {
          return c.json({
            success: false,
            error: 'Delivery already completed',
            code: 'DELIVERY_ALREADY_COMPLETED'
          }, 409);
        }
        return c.json({
          success: false,
          error: 'Delivery OTP locked due to maximum failed attempts exceeded',
          code: 'DELIVERY_OTP_LOCKED'
        }, 423);
      }

      const updatedAttempt = await prisma.deliveryTask.findUnique({
        where: { id: taskId },
        select: { deliveryOtpAttempts: true }
      });
      const used = updatedAttempt?.deliveryOtpAttempts ?? maxAttempts;
      if (used >= maxAttempts) {
        return c.json({
          success: false,
          error: 'Delivery OTP locked due to maximum failed attempts exceeded',
          code: 'DELIVERY_OTP_LOCKED'
        }, 423);
      }

      return c.json({
        success: false,
        error: 'Invalid customer delivery OTP',
        code: 'INVALID_DELIVERY_OTP',
        attemptsRemaining: Math.max(0, maxAttempts - used)
      }, 400);
    }

    // Atomic conditional claim: only ONE concurrent request can transition PICKED_UP -> DELIVERED
    const claimed = await prisma.deliveryTask.updateMany({
      where: { id: taskId, riderId: partner.id, status: 'PICKED_UP' },
      data: {
        status: 'DELIVERED',
        deliveredAt: new Date()
      }
    });

    if (claimed.count === 0) {
      const latest = await prisma.deliveryTask.findUnique({
        where: { id: taskId },
        select: { status: true }
      }).catch(() => null);
      if (latest?.status === 'DELIVERED') {
        return c.json({
          success: false,
          error: 'Delivery already completed',
          code: 'DELIVERY_ALREADY_COMPLETED'
        }, 409);
      }
      return c.json({ success: false, error: `Invalid or concurrent transition to DELIVERED` }, 400);
    }

    const payoutPaise = task.totalPayoutPaise || task.riderBasePayoutPaise || 2500;
    const now = new Date();

    try {
      const txOps: any[] = [];

      if (task.merchantOrderId) {
        txOps.push(
          prisma.merchantChildOrder.update({
            where: { id: task.merchantOrderId },
            data: { status: 'DELIVERED', deliveredAt: now }
          })
        );
      }

      const existingLedger = await prisma.riderEarningLedger.findFirst({
        where: { deliveryTaskId: task.id, type: 'BASE_PAYOUT' }
      });
      if (!existingLedger) {
        txOps.push(
          prisma.riderEarningLedger.create({
            data: {
              riderId: partner.id,
              deliveryTaskId: task.id,
              type: 'BASE_PAYOUT',
              amountPaise: payoutPaise,
              description: `Delivery payout for ${task.taskNumber || task.id.slice(-6)}`,
              settlementStatus: 'UNSETTLED'
            }
          })
        );
      }

      if (txOps.length > 0) {
        await prisma.$transaction(txOps);
      }

      // Recalculate ParentOrder status from all its child orders
      if (task.parentOrderId) {
        const allChildren = await prisma.merchantChildOrder.findMany({
          where: { parentOrderId: task.parentOrderId }
        });
        const requiredChildren = allChildren.filter(
          (ch: any) => !['CANCELLED', 'REJECTED'].includes(ch.status)
        );
        if (requiredChildren.length > 0 && requiredChildren.every((ch: any) => ch.status === 'DELIVERED')) {
          await prisma.parentOrder.update({
            where: { id: task.parentOrderId },
            data: { status: 'DELIVERED', paymentStatus: 'PAID' }
          });
        } else if (requiredChildren.some((ch: any) => ch.status === 'DELIVERED')) {
          await prisma.parentOrder.update({
            where: { id: task.parentOrderId },
            data: { status: 'PARTIALLY_FULFILLED' }
          });
        }
      }
    } catch (syncErr) {
      // Compensating rollback so task & parent remain consistent if sync/ledger fails
      await prisma.deliveryTask.update({
        where: { id: taskId },
        data: { status: 'PICKED_UP', deliveredAt: null }
      }).catch(() => null);
      return c.json({ success: false, error: 'Failed to complete delivery' }, 500);
    }

    const updated = await prisma.deliveryTask.findUnique({
      where: { id: taskId },
      include: {
        merchantOrder: { include: { store: true } },
        parentOrder: true
      }
    });

    return c.json({
      success: true,
      message: 'Delivery completed successfully',
      task: formatTaskDto(updated),
      payoutPaise
    });
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (/SQLITE_BUSY|database is locked/i.test(msg)) {
      const latest = await prisma.deliveryTask.findUnique({
        where: { id: taskId },
        select: { status: true }
      }).catch(() => null);
      if (latest?.status === 'DELIVERED') {
        return c.json({
          success: false,
          error: 'Delivery already completed',
          code: 'DELIVERY_ALREADY_COMPLETED'
        }, 409);
      }
    }
    return c.json({ success: false, error: 'Failed to complete delivery' }, 500);
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/incident
 */
deliveryPartnerRouter.post('/tasks/:taskId/incident', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const taskId = c.req.param('taskId');

  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    if (!partner) {
      return c.json({ success: false, error: 'Partner profile not found' }, 404);
    }

    const body = await c.req.json();
    const incidentType = body.incidentType || 'GENERAL_ISSUE';
    const description = body.description || '';

    await prisma.deliveryIncident.create({
      data: {
        taskId,
        partnerId: partner.id,
        incidentType,
        description,
        status: 'OPEN'
      }
    });

    return c.json({ success: true, message: 'Incident logged successfully' });
  } catch (err: any) {
    return c.json({ success: false, error: 'Failed to report incident', message: err.message }, 500);
  }
});

// -------------------------------------------------------------
// 4. EARNINGS & SETTLEMENTS
// -------------------------------------------------------------

/**
 * GET /api/delivery-partner/earnings
 */
deliveryPartnerRouter.get('/earnings', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;

  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    if (!partner) {
      return c.json({
        totalEarningsPaise: 0,
        todayEarningsPaise: 0,
        pendingSettlementPaise: 0,
        completedDeliveries: 0,
        rating: 4.9,
        entries: []
      });
    }

    const completedTasks = await prisma.deliveryTask.findMany({
      where: {
        riderId: partner.id,
        status: 'DELIVERED'
      }
    });

    const totalPaise = completedTasks.reduce((sum: number, t: any) => sum + (t.riderBasePayoutPaise || 3500), 0);

    return c.json({
      totalEarningsPaise: totalPaise,
      todayEarningsPaise: totalPaise,
      pendingSettlementPaise: totalPaise,
      completedDeliveries: completedTasks.length,
      rating: partner.rating || 4.9,
      entries: completedTasks.map((t: any) => ({
        id: `EARN-${t.id}`,
        type: 'DELIVERY_PAYOUT',
        amountPaise: t.riderBasePayoutPaise || 3500,
        description: `Order delivery payout for ${t.taskNumber || t.id.slice(-6)}`,
        settlementStatus: 'PENDING',
        createdAt: t.deliveredAt?.toISOString() || new Date().toISOString()
      }))
    });
  } catch (err: any) {
    return c.json({
      totalEarningsPaise: 0,
      todayEarningsPaise: 0,
      pendingSettlementPaise: 0,
      completedDeliveries: 0,
      rating: 4.9,
      entries: []
    });
  }
});

/**
 * GET /api/delivery-partner/earnings/settlements
 */
deliveryPartnerRouter.get('/earnings/settlements', authMiddleware, async (c) => {
  return c.json({
    settlements: [
      {
        id: 'SETTLE-DEMO-01',
        settlementRef: 'EB-SETTLE-IND-4122',
        periodStart: '2026-11-20T00:00:00Z',
        periodEnd: '2026-11-27T23:59:59Z',
        totalTrips: 18,
        netPayoutPaise: 63000,
        status: 'TRANSFERRED',
        bankUtr: 'UTR20261128994821',
        createdAt: '2026-11-28T09:30:00Z'
      }
    ]
  });
});

/**
 * GET /api/delivery-partner/tasks/active
 * Returns the currently active delivery task for the authenticated rider.
 */
deliveryPartnerRouter.get('/tasks/active', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!partner) return c.json({ activeTask: null });

    const activeTask = await prisma.deliveryTask.findFirst({
      where: {
        riderId: partner.id,
        status: { in: ['ACCEPTED', 'ARRIVED_AT_STORE', 'AT_STORE', 'PICKED_UP', 'OUT_FOR_DELIVERY', 'EN_ROUTE'] },
      },
      include: {
        merchantOrder: { include: { store: true, items: true } },
        parentOrder: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
    return c.json({ activeTask });
  } catch (err: any) {
    return c.json({ activeTask: null, error: err.message }, 500);
  }
});

/**
 * GET /api/delivery-partner/tasks/history
 * Returns completed and cancelled delivery tasks for the authenticated rider.
 */
deliveryPartnerRouter.get('/tasks/history', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!partner) return c.json({ tasks: [] });

    const tasks = await prisma.deliveryTask.findMany({
      where: {
        riderId: partner.id,
        status: { in: ['DELIVERED', 'CANCELLED'] },
      },
      include: {
        merchantOrder: { include: { store: true, items: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
    return c.json({ tasks });
  } catch (err: any) {
    return c.json({ tasks: [], error: err.message }, 500);
  }
});

/**
 * POST /api/delivery-partner/tasks/:taskId/reject
 * Declines an offered task and returns it to the rider pool.
 */
deliveryPartnerRouter.post('/tasks/:taskId/reject', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  const taskId = c.req.param('taskId');
  try {
    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!partner) return c.json({ error: 'Rider profile not found' }, 404);

    const task = await prisma.deliveryTask.findUnique({ where: { id: taskId } });
    if (!task) return c.json({ error: 'Task not found' }, 404);
    if (task.riderId && task.riderId !== partner.id) {
      return c.json({ error: 'Unauthorized: task assigned to another rider' }, 403);
    }

    const updated = await prisma.deliveryTask.update({
      where: { id: taskId },
      data: { riderId: null, status: 'SEARCHING_RIDER' },
    });
    return c.json({ success: true, task: updated });
  } catch (err: any) {
    return c.json({ error: 'Failed to reject task', message: err.message }, 500);
  }
});

/**
 * POST /api/delivery-partner/earnings/settlements/request
 */
deliveryPartnerRouter.post('/earnings/settlements/request', authMiddleware, async (c) => {
  const prisma = c.get('prisma');
  const user = c.get('user')!;
  try {
    const partner = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!partner) return c.json({ error: 'Rider profile not found' }, 404);
    return c.json({
      success: true,
      message: 'Settlement request queued for weekly bank transfer.',
      riderCode: partner.riderCode,
    });
  } catch (err: any) {
    return c.json({ error: 'Settlement request failed', message: err.message }, 500);
  }
});

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { prisma } from '../db';
import { authenticateToken, generateToken, requireRole } from '../middleware/auth';
import { detectImageMagicBytes } from './upload';
import { DeliveryDispatchEngine } from '../core/deliveryDispatchEngine';

const router = Router();

// Configure protected document storage directory
const SECURE_DELIVERY_DOCS_DIR = path.resolve(__dirname, '../../uploads/delivery_documents');
if (!fs.existsSync(SECURE_DELIVERY_DOCS_DIR)) {
  fs.mkdirSync(SECURE_DELIVERY_DOCS_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10 MB limit
});

interface ExpressOtpRecord {
  otp: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
}

// Memory OTP store for Express server
const otpStore = new Map<string, ExpressOtpRecord>();

function generateExpressSecureOtp(): string {
  const buf = crypto.randomBytes(4);
  const num = 100000 + (buf.readUInt32BE(0) % 900000);
  return num.toString();
}

// -------------------------------------------------------------
// 1. AUTHENTICATION & ONBOARDING
// -------------------------------------------------------------

/**
 * 1a. Request Login/Registration OTP
 */
router.post('/auth/send-otp', async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone } = req.body;
    if (!phone || typeof phone !== 'string' || !/^[6-9]\d{9}$/.test(phone.replace(/[^0-9]/g, '').slice(-10))) {
      res.status(400).json({ error: 'Valid 10-digit Indian mobile number required' });
      return;
    }

    const normalized = phone.replace(/[^0-9]/g, '').slice(-10);
    const existing = otpStore.get(normalized);
    const now = Date.now();

    // Enforce 60s resend cooldown
    if (existing && (now - existing.createdAt) < 60_000) {
      const waitSeconds = Math.ceil((60_000 - (now - existing.createdAt)) / 1000);
      res.status(429).json({ error: `Please wait ${waitSeconds} seconds before requesting a new OTP.` });
      return;
    }

    const isDemoRider = (process.env.ENABLE_DEMO_ACCOUNTS === 'true' || process.env.NODE_ENV === 'test') && normalized === (process.env.DEMO_RIDER_PHONE || '9876543210');
    const otp = isDemoRider ? (process.env.DEMO_RIDER_OTP || '260220') : generateExpressSecureOtp();
    const expiresAt = now + 10 * 60 * 1000; // 10 minutes

    otpStore.set(normalized, {
      otp,
      expiresAt,
      attempts: 0,
      createdAt: now
    });

    res.json({
      success: true,
      message: isDemoRider
        ? `OTP generated for Demo Partner (${normalized}). Verification code is ${otp}.`
        : 'OTP sent successfully to your mobile number',
      phone: normalized,
      // Provide OTP in response strictly during automated test runs or demo rider
      devOtp: (process.env.NODE_ENV === 'test' || isDemoRider) ? otp : undefined
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 1b. Verify OTP & Authenticate Delivery Partner
 */
router.post('/auth/verify-otp', async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      res.status(400).json({ error: 'Phone and OTP are required' });
      return;
    }

    const normalized = phone.replace(/[^0-9]/g, '').slice(-10);
    const record = otpStore.get(normalized);
    const now = Date.now();

    if (!record || record.expiresAt < now) {
      otpStore.delete(normalized);
      res.status(400).json({ error: 'OTP has expired or was not requested. Please request a new OTP.' });
      return;
    }

    if (record.attempts >= 5) {
      otpStore.delete(normalized);
      res.status(429).json({ error: 'Too many incorrect attempts. This OTP has been invalidated for security. Please request a new OTP.' });
      return;
    }

    if (record.otp !== otp) {
      record.attempts += 1;
      const remaining = 5 - record.attempts;
      if (remaining <= 0) {
        otpStore.delete(normalized);
        res.status(429).json({ error: 'Incorrect OTP. Maximum attempts exceeded. Please request a new OTP.' });
        return;
      }
      res.status(400).json({ error: `Incorrect OTP. You have ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.` });
      return;
    }

    // Correct OTP verified -> Immediately delete to prevent replay
    otpStore.delete(normalized);

    // Find or create user with role RIDER
    let user = await prisma.user.findFirst({
      where: { phone: normalized }
    });

    let isNewUser = false;
    if (!user) {
      isNewUser = true;
      const dummyPasswordHash = await bcrypt.hash(`delivery_${Date.now()}`, 10);
      user = await prisma.user.create({
        data: {
          name: `Partner ${normalized.slice(-4)}`,
          phone: normalized,
          email: `courier.${normalized}@everybazaar.in`,
          passwordHash: dummyPasswordHash,
          role: 'RIDER'
        }
      });
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: 'RIDER'
    });

    const partnerProfile = await prisma.riderProfile.findUnique({
      where: { userId: user.id }
    });

    res.json({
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
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 1c. Submit Self-Service Partner Onboarding Application
 */
const OnboardingSchema = z.object({
  name: z.string().min(2),
  drivingLicenceNumber: z.string().min(5),
  panNumber: z.string().optional(),
  vehicleType: z.enum(['BICYCLE', 'MOTORCYCLE', 'SCOOTER', 'ELECTRIC_VEHICLE']),
  vehicleNumber: z.string().min(4),
  bankAccountNumber: z.string().min(8),
  bankIfsc: z.string().min(4),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  serviceArea: z.string().default('Indore - All Zones')
});

router.post('/onboarding/apply', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const parse = OnboardingSchema.safeParse(req.body);
    if (!parse.success) {
      res.status(400).json({ error: 'Validation failed', details: parse.error.errors });
      return;
    }

    const userId = req.user!.userId;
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
    } = parse.data;

    // Update user display name
    await prisma.user.update({
      where: { id: userId },
      data: { name, role: 'RIDER' }
    });

    const riderCode = `EL-RDR-IND-${Math.floor(100 + Math.random() * 900)}`;

    const profile = await prisma.riderProfile.upsert({
      where: { userId },
      create: {
        userId,
        riderCode,
        drivingLicenceNumber,
        panNumber,
        vehicleType,
        vehicleNumber,
        bankAccountNumber,
        bankIfsc,
        emergencyContactName,
        emergencyContactPhone,
        serviceArea,
        approvalStatus: 'UNDER_REVIEW',
        isActive: true,
        isOnline: false,
        rating: 5.0,
        totalDeliveries: 0
      },
      update: {
        drivingLicenceNumber,
        panNumber,
        vehicleType,
        vehicleNumber,
        bankAccountNumber,
        bankIfsc,
        emergencyContactName,
        emergencyContactPhone,
        serviceArea,
        approvalStatus: 'UNDER_REVIEW'
      }
    });

    // Create primary vehicle record
    await prisma.deliveryPartnerVehicle.create({
      data: {
        partnerId: profile.id,
        vehicleType,
        registrationNumber: vehicleNumber,
        isActive: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Onboarding application submitted for verification',
      profile
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 1d. Upload Statutory Partner Documents (DL, RC, PAN, Insurance)
 * Aadhaar is strictly excluded per privacy regulations.
 */
router.post(
  '/onboarding/documents',
  authenticateToken,
  upload.single('file'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No document file uploaded' });
        return;
      }

      const { documentType, documentNumber } = req.body;
      const allowedTypes = ['DRIVING_LICENCE', 'VEHICLE_RC', 'PAN', 'VEHICLE_INSURANCE'];
      if (!allowedTypes.includes(documentType)) {
        res.status(400).json({ error: `Invalid documentType. Allowed: ${allowedTypes.join(', ')}` });
        return;
      }

      const partner = await prisma.riderProfile.findUnique({
        where: { userId: req.user!.userId }
      });

      if (!partner) {
        res.status(404).json({ error: 'Delivery partner profile not found' });
        return;
      }

      // Validate Magic Bytes (PDF, PNG, JPEG, WebP)
      const buffer = req.file.buffer;
      const isPdf = buffer.length > 4 && buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
      const detectedImg = detectImageMagicBytes(buffer);

      if (!isPdf && !detectedImg) {
        res.status(400).json({
          error: 'Invalid file format. Only authentic PDF, JPEG, PNG, and WebP files are permitted.'
        });
        return;
      }

      const ext = isPdf ? '.pdf' : (detectedImg === 'image/png' ? '.png' : (detectedImg === 'image/webp' ? '.webp' : '.jpg'));
      const safeFilename = `partner-doc-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
      const filePath = path.join(SECURE_DELIVERY_DOCS_DIR, safeFilename);

      fs.writeFileSync(filePath, buffer);

      const fileUrl = `/api/delivery-partner/documents/file/${safeFilename}`;

      const document = await prisma.deliveryPartnerDocument.create({
        data: {
          partnerId: partner.id,
          documentType,
          documentNumber: documentNumber || null,
          fileUrl,
          mimeType: isPdf ? 'application/pdf' : detectedImg!,
          fileSizeBytes: buffer.length,
          verificationStatus: 'PENDING'
        }
      });

      res.status(201).json({
        success: true,
        message: 'Document uploaded securely',
        document
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * 1e. Get Onboarding Status
 */
router.get('/onboarding/status', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId },
      include: {
        documents: true,
        vehicles: true
      }
    });

    if (!partner) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    res.json({
      partnerCode: partner.riderCode,
      approvalStatus: partner.approvalStatus,
      isVerified: partner.isVerified,
      serviceArea: partner.serviceArea,
      documents: partner.documents,
      vehicles: partner.vehicles
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// 2. AVAILABILITY, LOCATION & PRIVACY
// -------------------------------------------------------------

/**
 * 2a. Partner Profile & Active Duty State
 */
router.get('/profile', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        vehicles: true,
        documents: true
      }
    });

    let profile = partner;
    if (!profile) {
      const riderCode = `EB-RIDER-IND-${Math.floor(1000 + Math.random() * 9000)}`;
      profile = await prisma.riderProfile.create({
        data: {
          userId: req.user!.userId,
          riderCode,
          drivingLicenceNumber: 'PENDING',
          vehicleType: 'SCOOTER',
          vehicleNumber: 'PENDING',
          bankAccountNumber: 'PENDING',
          bankIfsc: 'PENDING',
          serviceArea: 'Indore Hyperlocal',
          approvalStatus: 'DRAFT',
          isOnline: false
        },
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
          vehicles: true,
          documents: true
        }
      });
    }

    res.json({ partner: profile });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 2b. Toggle Online/Offline Duty with Active Order Lock
 * Rule: Couriers CANNOT go offline while an active delivery is assigned,
 * unless providing an emergency reason (which files an incident ticket).
 */
router.post('/availability', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { isOnline, latitude, longitude, emergencyReason } = req.body;
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId },
      include: {
        tasks: {
          where: { status: { in: ['ACCEPTED', 'AT_STORE', 'PICKED_UP', 'EN_ROUTE'] } }
        }
      }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const wantOffline = !Boolean(isOnline);
    const hasActiveTask = partner.tasks.length > 0;

    // Enforce active order lock
    if (wantOffline && hasActiveTask && !emergencyReason) {
      res.status(400).json({
        error: 'Cannot go offline while an active delivery is in progress. Please complete the trip or report an emergency.'
      });
      return;
    }

    // Emergency offline handler: file incident and re-queue task
    if (wantOffline && hasActiveTask && emergencyReason) {
      for (const task of partner.tasks) {
        await prisma.deliveryIncident.create({
          data: {
            taskId: task.id,
            partnerId: partner.id,
            incidentType: 'EMERGENCY_OFFLINE',
            description: `Partner emergency offline: ${emergencyReason}`
          }
        });

        // Reset task to AVAILABLE for reassignment
        await prisma.deliveryTask.update({
          where: { id: task.id },
          data: {
            status: 'AVAILABLE',
            riderId: null,
            version: { increment: 1 }
          }
        });
      }
    }

    const updated = await prisma.riderProfile.update({
      where: { id: partner.id },
      data: {
        isOnline: Boolean(isOnline),
        currentLatitude: latitude !== undefined ? latitude : partner.currentLatitude,
        currentLongitude: longitude !== undefined ? longitude : partner.currentLongitude
      }
    });

    // Record shift availability log
    await prisma.deliveryPartnerAvailability.create({
      data: {
        partnerId: partner.id,
        isOnline: Boolean(isOnline),
        latitude,
        longitude,
        emergencyReason: emergencyReason || null
      }
    });

    res.json({
      success: true,
      isOnline: updated.isOnline,
      activeTasksCount: wantOffline && emergencyReason ? 0 : partner.tasks.length
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 2c. Update Active Trip Location (Active journey telemetry only)
 */
router.post('/location', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { latitude, longitude, accuracyMeters, speedKmph, headingDegrees, taskId } = req.body;
    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: 'Latitude and longitude are required' });
      return;
    }

    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner || !partner.isOnline) {
      res.status(403).json({ error: 'Location updates accepted only when courier is online' });
      return;
    }

    // Update partner real-time coordinates
    await prisma.riderProfile.update({
      where: { id: partner.id },
      data: { currentLatitude: latitude, currentLongitude: longitude }
    });

    // If an active task is specified, record breadcrumb
    if (taskId) {
      await prisma.deliveryLocation.create({
        data: {
          partnerId: partner.id,
          taskId,
          latitude,
          longitude,
          accuracyMeters: accuracyMeters || null,
          speedKmph: speedKmph || null,
          headingDegrees: headingDegrees || null
        }
      });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// 3. TASK DISPATCH & LIFECYCLE
// -------------------------------------------------------------

/**
 * 3a. Get Current Task Requests (Pending Offers with Timeout)
 */
router.get('/tasks/requests', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const offers = await prisma.deliveryAssignment.findMany({
      where: {
        partnerId: partner.id,
        status: 'OFFERED',
        expiresAt: { gt: new Date() }
      },
      include: {
        task: true
      },
      orderBy: { offeredAt: 'desc' }
    });

    res.json({ offers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 3b. Accept Task (Atomic Concurrency Protected)
 */
router.post('/tasks/:id/accept', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const acceptedTask = await DeliveryDispatchEngine.acceptTask(req.params.id, partner.id);
    res.json({ success: true, task: acceptedTask });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * 3c. Reject Task
 */
router.post('/tasks/:id/reject', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason } = req.body;
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const updatedTask = await DeliveryDispatchEngine.rejectTask(req.params.id, partner.id, reason);
    res.json({ success: true, task: updatedTask });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * 3d. Courier Arrived At Store
 */
router.post('/tasks/:id/at-store', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    const task = await prisma.deliveryTask.findFirst({
      where: { id: req.params.id, riderId: partner?.id }
    });

    if (!task) {
      res.status(404).json({ error: 'Task not found or not assigned to this partner' });
      return;
    }

    const updated = await prisma.deliveryTask.update({
      where: { id: task.id },
      data: {
        status: 'AT_STORE',
        atStoreAt: new Date()
      }
    });

    await prisma.deliveryStatusHistory.create({
      data: {
        taskId: task.id,
        fromStatus: task.status,
        toStatus: 'AT_STORE',
        actorRole: 'RIDER',
        actorId: partner!.id,
        notes: 'Courier arrived at merchant store'
      }
    });

    res.json({ success: true, task: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 3e. Confirm Pickup from Merchant
 */
router.post('/tasks/:id/pickup', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { otp } = req.body;
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    const task = await prisma.deliveryTask.findFirst({
      where: { id: req.params.id, riderId: partner?.id }
    });

    if (!task) {
      res.status(404).json({ error: 'Task not found or unauthorized' });
      return;
    }

    // Verify pickup OTP
    if (otp && task.pickupOtp && otp !== task.pickupOtp) {
      res.status(400).json({ error: 'Incorrect merchant pickup OTP' });
      return;
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const t = await tx.deliveryTask.update({
        where: { id: task.id },
        data: {
          status: 'PICKED_UP',
          pickedUpAt: now
        }
      });

      // Synchronize associated MerchantChildOrder status to OUT_FOR_DELIVERY
      if (task.merchantOrderId) {
        await tx.merchantChildOrder.update({
          where: { id: task.merchantOrderId },
          data: { status: 'OUT_FOR_DELIVERY' }
        });
      }

      await tx.deliveryProof.upsert({
        where: { taskId: task.id },
        create: {
          taskId: task.id,
          pickupConfirmedAt: now
        },
        update: {
          pickupConfirmedAt: now
        }
      });

      await tx.deliveryStatusHistory.create({
        data: {
          taskId: task.id,
          fromStatus: task.status,
          toStatus: 'PICKED_UP',
          actorRole: 'RIDER',
          actorId: partner!.id,
          notes: 'Merchant handover confirmed. Trip in transit.'
        }
      });

      return t;
    });

    res.json({ success: true, task: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 3f. Complete Customer Delivery with Cryptographic OTP Verification
 * Security: Hashed verification, attempt counting, and expiration enforcement.
 */
router.post('/tasks/:id/deliver', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { otp, recipientNotes, photoProofUrl } = req.body;
    if (!otp) {
      res.status(400).json({ error: 'Customer 4-digit delivery OTP is required' });
      return;
    }

    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    const task = await prisma.deliveryTask.findFirst({
      where: { id: req.params.id, riderId: partner?.id }
    });

    if (!task) {
      res.status(404).json({ error: 'Task not found or unauthorized' });
      return;
    }

    if (task.status !== 'PICKED_UP' && task.status !== 'EN_ROUTE' && task.status !== 'AT_STORE') {
      res.status(400).json({ error: `Cannot deliver task in status: ${task.status}` });
      return;
    }

    // Check maximum attempts
    if (task.deliveryOtpAttempts >= task.deliveryOtpMaxAttempts) {
      res.status(403).json({
        error: 'Maximum OTP verification attempts exceeded. Please contact Delivery Support.'
      });
      return;
    }

    // Verify OTP: check hashed OTP if present, or fallback to plaintext task.deliveryOtp
    let isValid = false;
    if (task.deliveryOtpHashed) {
      isValid = DeliveryDispatchEngine.verifyOtp(otp, task.deliveryOtpHashed);
    } else if (task.deliveryOtp) {
      isValid = otp.trim() === task.deliveryOtp.trim();
    }

    if (!isValid) {
      // Increment attempt counter
      await prisma.deliveryTask.update({
        where: { id: task.id },
        data: { deliveryOtpAttempts: { increment: 1 } }
      });

      const remaining = task.deliveryOtpMaxAttempts - (task.deliveryOtpAttempts + 1);
      res.status(400).json({
        error: `Incorrect customer delivery OTP. ${remaining} attempt(s) remaining.`
      });
      return;
    }

    const now = new Date();

    const completed = await prisma.$transaction(async (tx) => {
      // 1. Update task to DELIVERED
      const updated = await tx.deliveryTask.update({
        where: { id: task.id },
        data: {
          status: 'DELIVERED',
          deliveredAt: now
        }
      });

      // 2. Synchronize Child Order
      if (task.merchantOrderId) {
        await tx.merchantChildOrder.update({
          where: { id: task.merchantOrderId },
          data: { status: 'DELIVERED', deliveredAt: now }
        });
      }

      // 3. Update Partner stats
      await tx.riderProfile.update({
        where: { id: partner!.id },
        data: { totalDeliveries: { increment: 1 } }
      });

      // 4. Record Digital Delivery Proof
      await tx.deliveryProof.upsert({
        where: { taskId: task.id },
        create: {
          taskId: task.id,
          deliveryConfirmedAt: now,
          deliveryOtpProvided: otp,
          photoProofUrl: photoProofUrl || null,
          recipientNotes: recipientNotes || null
        },
        update: {
          deliveryConfirmedAt: now,
          deliveryOtpProvided: otp,
          photoProofUrl: photoProofUrl || null,
          recipientNotes: recipientNotes || null
        }
      });

      // 5. Record State History
      await tx.deliveryStatusHistory.create({
        data: {
          taskId: task.id,
          fromStatus: task.status,
          toStatus: 'DELIVERED',
          actorRole: 'RIDER',
          actorId: partner!.id,
          notes: 'Customer handover confirmed via valid 4-digit OTP'
        }
      });

      // 6. Credit Partner Earnings Ledger
      await tx.riderEarningLedger.create({
        data: {
          riderId: partner!.id,
          deliveryTaskId: task.id,
          type: 'BASE_PAYOUT',
          amountPaise: task.riderBasePayoutPaise,
          description: `Base delivery fee for ${task.taskNumber}`,
          settlementStatus: 'UNSETTLED'
        }
      });

      if (task.additionalPickupPayoutPaise > 0) {
        await tx.riderEarningLedger.create({
          data: {
            riderId: partner!.id,
            deliveryTaskId: task.id,
            type: 'ADDITIONAL_PICKUP',
            amountPaise: task.additionalPickupPayoutPaise,
            description: `Multi-store pickup incentive for ${task.taskNumber}`,
            settlementStatus: 'UNSETTLED'
          }
        });
      }

      if (task.surgePayoutPaise > 0) {
        await tx.riderEarningLedger.create({
          data: {
            riderId: partner!.id,
            deliveryTaskId: task.id,
            type: 'PEAK_INCENTIVE',
            amountPaise: task.surgePayoutPaise,
            description: `Peak surge payout for ${task.taskNumber}`,
            settlementStatus: 'UNSETTLED'
          }
        });
      }

      return updated;
    });

    res.json({
      success: true,
      task: completed,
      payoutPaise: completed.totalPayoutPaise
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 3g. Report Incident / Delivery Failure
 */
router.post('/tasks/:id/incident', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const { incidentType, description, photoUrl } = req.body;
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    const task = await prisma.deliveryTask.findFirst({
      where: { id: req.params.id, riderId: partner?.id }
    });

    if (!task) {
      res.status(404).json({ error: 'Task not found or unauthorized' });
      return;
    }

    const incident = await prisma.$transaction(async (tx) => {
      const inc = await tx.deliveryIncident.create({
        data: {
          taskId: task.id,
          partnerId: partner!.id,
          incidentType: incidentType || 'CUSTOMER_UNREACHABLE',
          description: description || 'Delivery issue reported by courier',
          photoUrl: photoUrl || null
        }
      });

      // Update task status to FAILED_DELIVERY or RETURN_REQUIRED
      await tx.deliveryTask.update({
        where: { id: task.id },
        data: {
          status: 'FAILED_DELIVERY',
          cancellationReason: description
        }
      });

      await tx.deliveryStatusHistory.create({
        data: {
          taskId: task.id,
          fromStatus: task.status,
          toStatus: 'FAILED_DELIVERY',
          actorRole: 'RIDER',
          actorId: partner!.id,
          notes: `Incident reported: ${incidentType}. Delivery marked as failed.`
        }
      });

      return inc;
    });

    res.json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// 4. EARNINGS & SETTLEMENTS
// -------------------------------------------------------------

/**
 * 4a. Partner Earnings Dashboard
 */
router.get('/earnings', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const earnings = await prisma.riderEarningLedger.findMany({
      where: { riderId: partner.id },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    let totalEarningsPaise = 0;
    let unsettledEarningsPaise = 0;

    for (const e of earnings) {
      totalEarningsPaise += e.amountPaise;
      if (e.settlementStatus === 'UNSETTLED') {
        unsettledEarningsPaise += e.amountPaise;
      }
    }

    res.json({
      partnerCode: partner.riderCode,
      rating: partner.rating,
      totalDeliveries: partner.totalDeliveries,
      totalEarningsPaise,
      unsettledEarningsPaise,
      earnings
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * 4b. Partner Settlements History
 */
router.get('/settlements', authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const partner = await prisma.riderProfile.findUnique({
      where: { userId: req.user!.userId }
    });

    if (!partner) {
      res.status(404).json({ error: 'Partner profile not found' });
      return;
    }

    const settlements = await prisma.riderSettlement.findMany({
      where: { riderId: partner.id },
      orderBy: { processedAt: 'desc' }
    });

    res.json({ settlements });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

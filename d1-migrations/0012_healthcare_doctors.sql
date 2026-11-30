-- EveryBazaar Healthcare Vertical: Doctor Appointment Booking (Indore)

CREATE TABLE IF NOT EXISTS MedicalSpeciality (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  displayOrder INTEGER NOT NULL DEFAULT 0,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS DoctorProfile (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  fullName TEXT NOT NULL,
  profilePhotoUrl TEXT,
  qualifications TEXT NOT NULL,
  specialityId TEXT NOT NULL,
  registrationNumber TEXT NOT NULL,
  registrationCouncil TEXT NOT NULL DEFAULT 'MPMC',
  yearsExperience INTEGER,
  clinicName TEXT NOT NULL,
  clinicAddress TEXT NOT NULL,
  locality TEXT NOT NULL DEFAULT 'Vijay Nagar',
  city TEXT NOT NULL DEFAULT 'Indore',
  latitude REAL NOT NULL DEFAULT 22.7196,
  longitude REAL NOT NULL DEFAULT 75.8577,
  consultationFeePaise INTEGER NOT NULL DEFAULT 50000,
  onlineFeePaise INTEGER,
  supportsOnline INTEGER NOT NULL DEFAULT 0,
  supportsPayAtClinic INTEGER NOT NULL DEFAULT 1,
  languagesSpoken TEXT NOT NULL DEFAULT 'English, Hindi',
  appointmentPolicy TEXT NOT NULL DEFAULT 'Free cancellation or reschedule up to 2 hours before slot.',
  slotDurationMinutes INTEGER NOT NULL DEFAULT 20,
  availableDaysJson TEXT NOT NULL DEFAULT '["MON","TUE","WED","THU","FRI","SAT"]',
  startTime TEXT NOT NULL DEFAULT '10:00',
  endTime TEXT NOT NULL DEFAULT '19:00',
  blockedDatesJson TEXT NOT NULL DEFAULT '[]',
  documentR2Key TEXT,
  verificationStatus TEXT NOT NULL DEFAULT 'PENDING',
  isActive INTEGER NOT NULL DEFAULT 0,
  commissionPct REAL NOT NULL DEFAULT 0,
  platformFeePaise INTEGER NOT NULL DEFAULT 0,
  subscriptionTier TEXT NOT NULL DEFAULT 'FREE',
  isFeatured INTEGER NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctor_city_active ON DoctorProfile(city, isActive, verificationStatus);
CREATE INDEX IF NOT EXISTS idx_doctor_speciality ON DoctorProfile(specialityId);

CREATE TABLE IF NOT EXISTS DoctorAppointment (
  id TEXT PRIMARY KEY,
  appointmentNumber TEXT NOT NULL UNIQUE,
  doctorId TEXT NOT NULL,
  patientUserId TEXT NOT NULL,
  patientName TEXT NOT NULL,
  patientPhone TEXT NOT NULL DEFAULT '',
  appointmentDate TEXT NOT NULL,
  slotTime TEXT NOT NULL,
  activeSlotKey TEXT UNIQUE,
  consultationType TEXT NOT NULL DEFAULT 'IN_CLINIC',
  paymentMode TEXT NOT NULL DEFAULT 'PAY_AT_CLINIC',
  paymentStatus TEXT NOT NULL DEFAULT 'PENDING',
  consultationFeePaise INTEGER NOT NULL,
  platformFeePaise INTEGER NOT NULL DEFAULT 0,
  commissionPaise INTEGER NOT NULL DEFAULT 0,
  totalPaise INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  consentAccepted INTEGER NOT NULL DEFAULT 1,
  cancellationReason TEXT,
  refundAmountPaise INTEGER NOT NULL DEFAULT 0,
  reminderScheduledAt TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appt_patient ON DoctorAppointment(patientUserId, appointmentDate);
CREATE INDEX IF NOT EXISTS idx_appt_doctor ON DoctorAppointment(doctorId, appointmentDate);

CREATE TABLE IF NOT EXISTS HealthcareAuditLog (
  id TEXT PRIMARY KEY,
  actorUserId TEXT NOT NULL,
  actorRole TEXT NOT NULL,
  action TEXT NOT NULL,
  entityType TEXT NOT NULL,
  entityId TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO MedicalSpeciality (id, name, slug, description, displayOrder, isActive) VALUES
  ('ms-general-physician', 'General Physician', 'general-physician', 'Primary care, fever, infections, and routine health checkups', 1, 1),
  ('ms-dentist', 'Dentist', 'dentist', 'Dental care, root canal, scaling, and orthodontics', 2, 1),
  ('ms-pediatrician', 'Pediatrician', 'pediatrician', 'Child health, vaccinations, and newborn care', 3, 1),
  ('ms-dermatologist', 'Dermatologist', 'dermatologist', 'Skin, hair, and nail consultations', 4, 1),
  ('ms-cardiologist', 'Cardiologist', 'cardiologist', 'Heart health, ECG, and blood pressure care', 5, 1),
  ('ms-orthopedic', 'Orthopedic', 'orthopedic', 'Bone, joint, spine, and sports injury care', 6, 1),
  ('ms-gynecologist', 'Gynecologist', 'gynecologist', 'Women health, maternity, and prenatal care', 7, 1),
  ('ms-ophthalmologist', 'Ophthalmologist', 'ophthalmologist', 'Eye checkups, vision care, and cataract consultations', 8, 1),
  ('ms-ent', 'ENT Specialist', 'ent-specialist', 'Ear, nose, and throat consultations', 9, 1),
  ('ms-neurologist', 'Neurologist', 'neurologist', 'Brain, nerve, migraine, and spine consultations', 10, 1),
  ('ms-psychiatrist', 'Psychiatrist', 'psychiatrist', 'Mental health and behavioural care', 11, 1),
  ('ms-gastroenterologist', 'Gastroenterologist', 'gastroenterologist', 'Digestive, liver, and stomach consultations', 12, 1),
  ('ms-physiotherapist', 'Physiotherapist', 'physiotherapist', 'Rehabilitation, posture, and mobility therapy', 13, 1),
  ('ms-nutritionist', 'Nutritionist', 'nutritionist', 'Diet planning and clinical nutrition', 14, 1),
  ('ms-urologist', 'Urologist', 'urologist', 'Kidney and urinary tract consultations', 15, 1),
  ('ms-pulmonologist', 'Pulmonologist', 'pulmonologist', 'Respiratory, asthma, and lung care', 16, 1);

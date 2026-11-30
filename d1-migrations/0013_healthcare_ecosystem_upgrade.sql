-- EveryBazaar Healthcare Ecosystem Upgrade: Doctor Onboarding Drafts, Private Documents & Verification Workflow

ALTER TABLE DoctorProfile ADD COLUMN email TEXT NOT NULL DEFAULT '';
ALTER TABLE DoctorProfile ADD COLUMN phone TEXT NOT NULL DEFAULT '';
ALTER TABLE DoctorProfile ADD COLUMN university TEXT NOT NULL DEFAULT '';
ALTER TABLE DoctorProfile ADD COLUMN subSpeciality TEXT NOT NULL DEFAULT '';
ALTER TABLE DoctorProfile ADD COLUMN bio TEXT NOT NULL DEFAULT '';
ALTER TABLE DoctorProfile ADD COLUMN registrationCertR2Key TEXT;
ALTER TABLE DoctorProfile ADD COLUMN degreeCertR2Key TEXT;
ALTER TABLE DoctorProfile ADD COLUMN govtIdR2Key TEXT;
ALTER TABLE DoctorProfile ADD COLUMN rejectionReason TEXT;
ALTER TABLE DoctorProfile ADD COLUMN verifiedByAdminId TEXT;
ALTER TABLE DoctorProfile ADD COLUMN verifiedAt TEXT;
ALTER TABLE DoctorProfile ADD COLUMN verificationChecklistJson TEXT NOT NULL DEFAULT '{}';

UPDATE DoctorProfile SET verificationStatus = 'PENDING_VERIFICATION' WHERE verificationStatus = 'PENDING';
UPDATE DoctorProfile SET verificationStatus = 'APPROVED' WHERE verificationStatus = 'VERIFIED';

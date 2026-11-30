// Healthcare End-to-End Playwright Tests
import { test, expect } from '@playwright/test';

const apiBase = 'https://everything-local-api.everything-local.workers.dev/api/v1/healthcare';

test.describe('Healthcare API & Security', () => {
  test('GET /specialities returns all 16 specialities for Indore', async ({ request }) => {
    const response = await request.get(`${apiBase}/specialities`);
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data.specialities)).toBe(true);
    expect(data.specialities.length).toBe(16);
    expect(data.city).toBe('Indore');

    const names = data.specialities.map((s: any) => s.name);
    for (const expected of [
      'General Physician', 'Dentist', 'Pediatrician', 'Dermatologist',
      'Cardiologist', 'Orthopedic', 'Gynecologist', 'Ophthalmologist',
      'ENT Specialist', 'Neurologist', 'Psychiatrist', 'Gastroenterologist',
      'Physiotherapist', 'Nutritionist', 'Urologist', 'Pulmonologist',
    ]) {
      expect(names).toContain(expected);
    }
  });

  test('GET /doctors returns only approved Indore doctors and never exposes private docs', async ({ request }) => {
    const response = await request.get(`${apiBase}/doctors`);
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data.doctors)).toBe(true);
    expect(data.city).toBe('Indore');
    for (const doc of data.doctors) {
      expect(doc.registrationCertR2Key).toBeUndefined();
      expect(doc.degreeCertR2Key).toBeUndefined();
      expect(doc.govtIdR2Key).toBeUndefined();
      expect(doc.verificationStatus).toBe('APPROVED');
    }
  });

  test('Provider onboard requires authentication', async ({ request }) => {
    const response = await request.post(`${apiBase}/provider/onboard`, {
      data: {
        fullName: 'Dr Fake', qualifications: 'MBBS', specialityId: 'ms-general-physician',
        registrationNumber: 'TEST-123', clinicName: 'Test Clinic',
        clinicAddress: 'Vijay Nagar, Indore',
      },
    });
    expect(response.status()).toBe(401);
  });

  test('Private document upload and retrieval require authentication', async ({ request }) => {
    const uploadResp = await request.post(`${apiBase}/provider/documents`);
    expect(uploadResp.status()).toBe(401);

    const docResp = await request.get(`${apiBase}/documents/some-user/reg.pdf`);
    expect(docResp.status()).toBe(401);
  });

  test('Appointment booking requires authentication', async ({ request }) => {
    const response = await request.post(`${apiBase}/appointments`, {
      data: {
        doctorId: 'fake-id', appointmentDate: '2026-12-15', slotTime: '10:00',
        consultationType: 'IN_CLINIC', paymentMode: 'PAY_AT_CLINIC', consentAccepted: true,
      },
    });
    expect(response.status()).toBe(401);
  });

  test('My appointments requires authentication', async ({ request }) => {
    const response = await request.get(`${apiBase}/appointments/my`);
    expect(response.status()).toBe(401);
  });

  test('Admin overview and verification require admin role', async ({ request }) => {
    const overviewResp = await request.get(`${apiBase}/admin/overview`);
    expect(overviewResp.status()).toBe(403);

    const verifyResp = await request.patch(`${apiBase}/admin/doctors/fake-id/verify`, {
      data: { verificationStatus: 'APPROVED' },
    });
    expect(verifyResp.status()).toBe(403);
  });

  test('Slots and profile endpoints return 404 for non-existent or unapproved doctor', async ({ request }) => {
    const slotsResp = await request.get(`${apiBase}/doctors/nonexistent-doc/slots?date=2026-12-15`);
    expect(slotsResp.status()).toBe(404);

    const profileResp = await request.get(`${apiBase}/doctors/nonexistent-doc`);
    expect(profileResp.status()).toBe(404);
  });
});

test.describe('Healthcare UI Navigation & Discovery', () => {
  test('Website loads Healthcare section with Healthcare nav button', async ({ page }) => {
    await page.goto('https://everybazar.everything-local.workers.dev');
    const healthcareBtn = page.getByRole('button', { name: 'Healthcare', exact: true });
    await expect(healthcareBtn).toBeVisible({ timeout: 10000 });
    await healthcareBtn.click();

    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/108/).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/112/).first()).toBeVisible({ timeout: 10000 });
  });

  test('Customer home displays Healthcare discovery card and navigates to Healthcare', async ({ page }) => {
    await page.goto('https://everybazar.everything-local.workers.dev');
    const healthcareCard = page.getByText(/Book Verified Doctors & Clinics in Indore/i);
    await expect(healthcareCard).toBeVisible({ timeout: 10000 });

    const findDocsBtn = page.getByRole('button', { name: /Find Doctors/i }).first();
    await expect(findDocsBtn).toBeVisible({ timeout: 10000 });
    await findDocsBtn.click();

    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
  });

  test('Mobile viewport shows Healthcare in hamburger menu', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('https://everybazar.everything-local.workers.dev');

    const menuBtn = page.getByLabel('Open navigation menu');
    await expect(menuBtn).toBeVisible({ timeout: 10000 });
    await menuBtn.click();

    const healthcareMenuItem = page.getByRole('button', { name: 'Healthcare', exact: true }).last();
    await expect(healthcareMenuItem).toBeVisible({ timeout: 10000 });
    await healthcareMenuItem.click();

    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
  });
});

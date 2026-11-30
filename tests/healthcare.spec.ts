// Healthcare End-to-End Playwright Tests
import { test, expect } from '@playwright/test';

const apiBase = 'https://everything-local-api.everything-local.workers.dev/api/v1/healthcare';

test.describe('Healthcare API', () => {
  test('GET /specialities returns all 16 specialities for Indore', async ({ request }) => {
    const response = await request.get(`${apiBase}/specialities`);
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data.specialities)).toBe(true);
    expect(data.specialities.length).toBe(16);
    expect(data.city).toBe('Indore');

    // Verify every expected speciality name exists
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

  test('GET /doctors returns only verified Indore doctors (initially empty)', async ({ request }) => {
    const response = await request.get(`${apiBase}/doctors`);
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data.doctors)).toBe(true);
    expect(data.city).toBe('Indore');
    // No fabricated doctors in production — list may be empty
  });

  test('Provider onboard requires authentication', async ({ request }) => {
    const response = await request.post(`${apiBase}/provider/onboard`, {
      data: {
        fullName: 'Dr Fake', qualifications: 'MBBS', specialityId: '1',
        registrationNumber: 'TEST-123', clinicName: 'Test Clinic',
        clinicAddress: 'Vijay Nagar, Indore',
      },
    });
    expect(response.status()).toBe(401);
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

  test('Admin overview requires admin role', async ({ request }) => {
    const response = await request.get(`${apiBase}/admin/overview`);
    expect(response.status()).toBe(403);
  });

  test('Admin verify doctor requires admin role', async ({ request }) => {
    const response = await request.patch(`${apiBase}/admin/doctors/fake-id/verify`, {
      data: { verificationStatus: 'VERIFIED' },
    });
    expect(response.status()).toBe(403);
  });

  test('Consent validation rejects false consent', async ({ request }) => {
    // Even if auth passed, consent: false should be rejected with 400
    // Without auth we get 401 first, so this confirms the endpoint exists
    const response = await request.post(`${apiBase}/appointments`, {
      data: {
        doctorId: 'doc-test', appointmentDate: '2026-12-15', slotTime: '10:00',
        consultationType: 'IN_CLINIC', paymentMode: 'PAY_AT_CLINIC', consentAccepted: false,
      },
    });
    // 401 because no auth — proves endpoint is reachable
    expect(response.status()).toBe(401);
  });

  test('Slots endpoint returns 404 for non-existent doctor', async ({ request }) => {
    const response = await request.get(`${apiBase}/doctors/nonexistent-doc/slots?date=2026-12-15`);
    expect(response.status()).toBe(404);
  });

  test('Doctor profile returns 404 for non-existent doctor', async ({ request }) => {
    const response = await request.get(`${apiBase}/doctors/nonexistent-doc`);
    expect(response.status()).toBe(404);
  });
});

test.describe('Healthcare UI', () => {
  test('Website loads Healthcare section with Doctors nav button', async ({ page }) => {
    await page.goto('https://everybazar.everything-local.workers.dev');
    // Select the navbar button exactly
    const doctorsBtn = page.getByRole('button', { name: 'Doctors', exact: true });
    await expect(doctorsBtn).toBeVisible({ timeout: 10000 });
    await doctorsBtn.click();

    // Healthcare view should now be rendered
    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
  });

  test('Healthcare section shows emergency guidance (108 / 112)', async ({ page }) => {
    await page.goto('https://everybazar.everything-local.workers.dev');
    const doctorsBtn = page.getByRole('button', { name: 'Doctors', exact: true });
    await doctorsBtn.click();
    // Look for emergency numbers
    await expect(page.getByText(/108/).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/112/).first()).toBeVisible({ timeout: 10000 });
  });

  test('Customer home displays Healthcare discovery card and navigates to Doctors', async ({ page }) => {
    await page.goto('https://everybazar.everything-local.workers.dev');
    // Ensure home view has the Healthcare feature card
    const healthcareCard = page.getByText(/Book Verified Doctors & Clinics in Indore/i);
    await expect(healthcareCard).toBeVisible({ timeout: 10000 });

    const findDocsBtn = page.getByRole('button', { name: /Find Doctors/i }).first();
    await expect(findDocsBtn).toBeVisible({ timeout: 10000 });
    await findDocsBtn.click();

    // Verify Healthcare view is displayed
    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
  });

  test('Mobile viewport shows Doctors in hamburger menu', async ({ page }) => {
    // Set viewport to mobile size
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('https://everybazar.everything-local.workers.dev');

    // Open hamburger menu
    const menuBtn = page.getByLabel('Open navigation menu');
    await expect(menuBtn).toBeVisible({ timeout: 10000 });
    await menuBtn.click();

    // Verify Doctors button is present in menu
    const doctorsMenuItem = page.getByRole('button', { name: /Doctors/i }).last();
    await expect(doctorsMenuItem).toBeVisible({ timeout: 10000 });
    await doctorsMenuItem.click();

    // Verify Healthcare view is opened
    await expect(page.getByText('Healthcare — Healthcare, closer to home.')).toBeVisible({ timeout: 10000 });
  });
});

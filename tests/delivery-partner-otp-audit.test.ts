import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import app from '../server/src/index';

describe('EveryBazaar Delivery Partner — OTP Authentication & Security Audit', () => {
  const validMobile = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
  let generatedOtp: string;
  let riderAuthToken: string;

  it('1. Rejects invalid mobile numbers with HTTP 400', async () => {
    // 9 digits
    const res1 = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: '987654321' });
    expect(res1.status).toBe(400);
    expect(res1.body.error).toBeDefined();

    // Invalid start digit (starts with 3)
    const res2 = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: '3987654321' });
    expect(res2.status).toBe(400);

    // Non-numeric characters only
    const res3 = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: 'abcdefghij' });
    expect(res3.status).toBe(400);
  });

  it('2. Successfully requests OTP for a valid 10-digit Indian mobile number', async () => {
    const res = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: validMobile });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.phone).toBe(validMobile);
    expect(res.body.devOtp).toBeDefined();
    expect(res.body.devOtp).toMatch(/^\d{6}$/);

    generatedOtp = res.body.devOtp;
  });

  it('3. Enforces 60-second rate limiting cooldown on repeated OTP requests (HTTP 429)', async () => {
    const res = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: validMobile });

    expect(res.status).toBe(429);
    expect(res.body.error).toContain('Please wait');
  });

  it('4. Rejects incorrect OTP codes and decrements remaining attempts (HTTP 400)', async () => {
    const wrongMobile = `99${Math.floor(10000000 + Math.random() * 90000000)}`;
    const sendRes = await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: wrongMobile });
    expect(sendRes.status).toBe(200);

    const wrongOtpRes = await request(app)
      .post('/api/delivery-partner/auth/verify-otp')
      .send({ phone: wrongMobile, otp: '000000' });

    expect(wrongOtpRes.status).toBe(400);
    expect(wrongOtpRes.body.error).toContain('Incorrect OTP');
    expect(wrongOtpRes.body.error).toContain('4 attempt');
  });

  it('5. Enforces lockout after 5 failed attempts (HTTP 429)', async () => {
    const bruteMobile = `96${Math.floor(10000000 + Math.random() * 90000000)}`;
    await request(app)
      .post('/api/delivery-partner/auth/send-otp')
      .send({ phone: bruteMobile });

    // Attempts 1, 2, 3, 4
    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post('/api/delivery-partner/auth/verify-otp')
        .send({ phone: bruteMobile, otp: '111111' });
      expect(res.status).toBe(400);
    }

    // 5th failed attempt should trigger lockout
    const lockoutRes = await request(app)
      .post('/api/delivery-partner/auth/verify-otp')
      .send({ phone: bruteMobile, otp: '111111' });

    expect(lockoutRes.status).toBe(429);
    expect(lockoutRes.body.error).toContain('Maximum attempts exceeded');
  });

  it('6. Successfully verifies correct OTP and returns valid JWT token with role RIDER', async () => {
    const res = await request(app)
      .post('/api/delivery-partner/auth/verify-otp')
      .send({ phone: validMobile, otp: generatedOtp });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.role).toBe('RIDER');
    expect(res.body.user.phone).toBe(validMobile);

    riderAuthToken = res.body.token;
  });

  it('7. Replay attack prevention: Re-using the verified OTP is immediately rejected (HTTP 400)', async () => {
    const replayRes = await request(app)
      .post('/api/delivery-partner/auth/verify-otp')
      .send({ phone: validMobile, otp: generatedOtp });

    expect(replayRes.status).toBe(400);
    expect(replayRes.body.error).toContain('OTP has expired or was not requested');
  });

  it('8. Authenticated delivery partner can access profile with returned JWT token', async () => {
    const profileRes = await request(app)
      .get('/api/delivery-partner/profile')
      .set('Authorization', `Bearer ${riderAuthToken}`);

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.partner).toBeDefined();
    expect(profileRes.body.partner.user?.phone || profileRes.body.partner.phone).toBe(validMobile);
  });

  it('9. Rejects unauthenticated requests or invalid tokens on protected endpoints', async () => {
    const unauthRes = await request(app)
      .get('/api/delivery-partner/profile');
    expect(unauthRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/delivery-partner/profile')
      .set('Authorization', 'Bearer invalid_garbage_token_here');
    expect(badTokenRes.status).toBe(403);
  });
});

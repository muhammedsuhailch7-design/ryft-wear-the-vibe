import { beforeEach, describe, expect, it } from "vitest";

import {
  __unsafeTestHelpers,
  MAX_SENDS_PER_HOUR_EMAIL,
  MAX_SENDS_PER_HOUR_IP,
  MAX_VERIFY_ATTEMPTS,
  OTP_TTL_MS,
  requestEmailOtp,
  SEND_COOLDOWN_MS,
  verifyEmailOtp,
} from "../server/otp.server";

describe("Hardened Email OTP Service", () => {
  const { getStoredRecord, resetAll } = __unsafeTestHelpers();

  beforeEach(() => {
    resetAll();
  });

  it("stores salted HMAC hash instead of plain OTP and never returns OTP in response", async () => {
    let sentOtp = "";
    const res = await requestEmailOtp("User@Example.com", "1.2.3.4", {
      secret: "test-secret",
      mailer: async ({ otp }) => {
        sentOtp = otp;
      },
    });

    expect(res.ok).toBe(true);
    expect(res.expiresInSeconds).toBe(300);
    expect(JSON.stringify(res)).not.toContain(sentOtp);
    expect(/^\d{6}$/.test(sentOtp)).toBe(true);

    const record = getStoredRecord("user@example.com");
    expect(record).toBeDefined();
    expect(record?.hash).toBeTruthy();
    expect(record?.salt).toBeTruthy();
    expect(record?.hash).not.toBe(sentOtp);
    expect(JSON.stringify(record)).not.toContain(sentOtp);
  });

  it("enforces single-use OTPs", async () => {
    let sentOtp = "";
    await requestEmailOtp("shopper@example.com", "1.2.3.4", {
      secret: "test-secret",
      mailer: async ({ otp }) => {
        sentOtp = otp;
      },
    });

    const first = await verifyEmailOtp("shopper@example.com", sentOtp, { secret: "test-secret" });
    expect(first.ok).toBe(true);

    const replay = await verifyEmailOtp("shopper@example.com", sentOtp, { secret: "test-secret" });
    expect(replay.ok).toBe(false);
  });

  it("expires OTP after 5 minutes", async () => {
    let currentTime = 1_000_000;
    let sentOtp = "";

    await requestEmailOtp("expire@example.com", "1.2.3.4", {
      now: () => currentTime,
      secret: "test-secret",
      mailer: async ({ otp }) => {
        sentOtp = otp;
      },
    });

    currentTime += OTP_TTL_MS + 1;
    const res = await verifyEmailOtp("expire@example.com", sentOtp, {
      now: () => currentTime,
      secret: "test-secret",
    });
    expect(res.ok).toBe(false);
    expect(res.invalidated).toBe(true);
    expect(getStoredRecord("expire@example.com")).toBeUndefined();
  });

  it("invalidates OTP after MAX_VERIFY_ATTEMPTS failed attempts", async () => {
    let sentOtp = "";
    await requestEmailOtp("lockout@example.com", "1.2.3.4", {
      secret: "test-secret",
      mailer: async ({ otp }) => {
        sentOtp = otp;
      },
    });

    const wrongOtp = sentOtp === "000000" ? "111111" : "000000";
    for (let i = 1; i < MAX_VERIFY_ATTEMPTS; i++) {
      const attempt = await verifyEmailOtp("lockout@example.com", wrongOtp, { secret: "test-secret" });
      expect(attempt.ok).toBe(false);
      expect(attempt.invalidated).toBeUndefined();
      expect(attempt.remainingAttempts).toBe(MAX_VERIFY_ATTEMPTS - i);
    }

    const finalAttempt = await verifyEmailOtp("lockout@example.com", wrongOtp, { secret: "test-secret" });
    expect(finalAttempt.ok).toBe(false);
    expect(finalAttempt.invalidated).toBe(true);
    expect(finalAttempt.remainingAttempts).toBe(0);
    expect(getStoredRecord("lockout@example.com")).toBeUndefined();
  });

  it("rate-limits 1 OTP per 60s and hourly per-email / per-IP quotas", async () => {
    let now = 10_000_000;
    const send = (email: string, ip: string) =>
      requestEmailOtp(email, ip, {
        now: () => now,
        secret: "test-secret",
        mailer: async () => {},
      });

    expect((await send("a@example.com", "9.9.9.9")).ok).toBe(true);

    // Within 60s cooldown
    now += 10_000;
    const cooldownRes = await send("a@example.com", "9.9.9.9");
    expect(cooldownRes.ok).toBe(false);
    expect(cooldownRes.retryAfterSeconds).toBe(50);

    // Exhaust remaining hourly quota for a@example.com (total MAX_SENDS_PER_HOUR_EMAIL)
    for (let i = 1; i < MAX_SENDS_PER_HOUR_EMAIL; i++) {
      now += SEND_COOLDOWN_MS + 1000;
      expect((await send("a@example.com", "9.9.9.9")).ok).toBe(true);
    }

    now += SEND_COOLDOWN_MS + 1000;
    const emailCapRes = await send("a@example.com", "9.9.9.9");
    expect(emailCapRes.ok).toBe(false);

    // Exhaust remaining hourly IP quota using distinct emails from same IP
    for (let i = MAX_SENDS_PER_HOUR_EMAIL; i < MAX_SENDS_PER_HOUR_IP; i++) {
      now += 1000;
      expect((await send(`user${i}@example.com`, "9.9.9.9")).ok).toBe(true);
    }

    now += 1000;
    const ipCapRes = await send("extra@example.com", "9.9.9.9");
    expect(ipCapRes.ok).toBe(false);
  });
});

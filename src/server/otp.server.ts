export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const MAX_VERIFY_ATTEMPTS = 5;
export const SEND_COOLDOWN_MS = 60 * 1000; // 1 OTP per 60 seconds
export const MAX_SENDS_PER_HOUR_EMAIL = 5;
export const MAX_SENDS_PER_HOUR_IP = 10;
const HOUR_MS = 60 * 60 * 1000;

type OtpRecord = {
  hash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
};

export type SendOtpResult = {
  ok: boolean;
  error?: string;
  expiresInSeconds?: number;
  retryAfterSeconds?: number;
  unconfigured?: boolean;
};

export type VerifyOtpResult = {
  ok: boolean;
  error?: string;
  remainingAttempts?: number;
  invalidated?: boolean;
};

export type OtpMailer = (params: { to: string; otp: string; expiresInMinutes: number }) => Promise<void>;

export type OtpServiceDeps = {
  now?: () => number;
  mailer?: OtpMailer;
  secret?: string;
  isConfigured?: () => boolean;
};

// Keep store across Vite HMR reloads in dev while preserving strict server-only state.
const globalState = globalThis as typeof globalThis & {
  __ryftOtpStore?: Map<string, OtpRecord>;
  __ryftOtpEmailHistory?: Map<string, number[]>;
  __ryftOtpIpHistory?: Map<string, number[]>;
  __ryftOtpSecret?: string;
};

const otpStore = (globalState.__ryftOtpStore ??= new Map<string, OtpRecord>());
const emailSendHistory = (globalState.__ryftOtpEmailHistory ??= new Map<string, number[]>());
const ipSendHistory = (globalState.__ryftOtpIpHistory ??= new Map<string, number[]>());

function getServerSecret(override?: string): string {
  if (override) return override;
  const envSecret = typeof process !== "undefined" ? process.env?.OTP_SECRET : undefined;
  if (envSecret) return envSecret;
  if (!globalState.__ryftOtpSecret) {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    globalState.__ryftOtpSecret = bytesToHex(bytes);
  }
  return globalState.__ryftOtpSecret;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Generates a cryptographically secure 6-digit OTP using Web Crypto CSPRNG
 * with rejection sampling to eliminate modulo bias.
 */
export function generateSecureOtp(): string {
  const max = 1_000_000;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    globalThis.crypto.getRandomValues(buf);
    value = buf[0]!;
  } while (value >= limit);
  return String(value % max).padStart(6, "0");
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function hashOtp(email: string, otp: string, salt: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(`${salt}:${email}:${otp}`));
  return bytesToHex(new Uint8Array(sig));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function pruneHistory(map: Map<string, number[]>, key: string, now: number): number[] {
  const recent = (map.get(key) ?? []).filter((ts) => now - ts < HOUR_MS);
  if (recent.length > 0) {
    map.set(key, recent);
  } else {
    map.delete(key);
  }
  return recent;
}

function pruneExpiredOtps(now: number) {
  for (const [key, rec] of otpStore.entries()) {
    if (now > rec.expiresAt) {
      otpStore.delete(key);
    }
  }
}

async function sendViaResend({
  to,
  otp,
  expiresInMinutes,
}: {
  to: string;
  otp: string;
  expiresInMinutes: number;
}): Promise<void> {
  const apiKey = typeof process !== "undefined" ? process.env?.RESEND_API_KEY : undefined;
  const from =
    (typeof process !== "undefined" ? process.env?.OTP_FROM_EMAIL : undefined) ||
    "RYFT <onboarding@resend.dev>";

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is missing");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Your RYFT verification code: ${otp}`,
      text: `Your RYFT verification code is ${otp}. It expires in ${expiresInMinutes} minutes. Never share this code with anyone.`,
      html: `<div style="font-family:sans-serif;max-width:420px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:8px;">
        <h2 style="margin:0 0 12px;color:#111827;">RYFT Verification Code</h2>
        <p style="margin:0 0 16px;color:#4b5563;font-size:14px;">Use the 6-digit code below to verify your email address. This code is valid for <strong>${expiresInMinutes} minutes</strong> and can only be used once.</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;padding:14px;background:#f9fafb;border-radius:6px;color:#111827;">${otp}</div>
        <p style="margin:16px 0 0;color:#6b7280;font-size:12px;">If you did not request this code, you can safely ignore this email.</p>
      </div>`,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Email delivery failed (${res.status}): ${body}`);
  }
}

export async function requestEmailOtp(
  rawEmail: string,
  clientIp: string,
  deps: OtpServiceDeps = {},
): Promise<SendOtpResult> {
  const now = (deps.now ?? Date.now)();
  const email = normalizeEmail(rawEmail);

  if (!isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const configured = deps.isConfigured
    ? deps.isConfigured()
    : Boolean(deps.mailer || (typeof process !== "undefined" && process.env?.RESEND_API_KEY));

  if (!configured) {
    return {
      ok: false,
      unconfigured: true,
      error: "Email OTP service is not configured on the server yet (missing RESEND_API_KEY).",
    };
  }

  pruneExpiredOtps(now);

  const emailHistory = pruneHistory(emailSendHistory, email, now);
  const lastEmailSentAt = emailHistory[emailHistory.length - 1];
  if (lastEmailSentAt !== undefined && now - lastEmailSentAt < SEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.max(1, Math.ceil((SEND_COOLDOWN_MS - (now - lastEmailSentAt)) / 1000));
    return {
      ok: false,
      retryAfterSeconds,
      error: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
    };
  }

  if (emailHistory.length >= MAX_SENDS_PER_HOUR_EMAIL) {
    const oldest = emailHistory[0]!;
    const retryAfterSeconds = Math.max(1, Math.ceil((HOUR_MS - (now - oldest)) / 1000));
    return {
      ok: false,
      retryAfterSeconds,
      error: "Hourly OTP limit reached for this email. Please try again later.",
    };
  }

  const ipKey = clientIp.trim() || "unknown";
  const ipHistory = pruneHistory(ipSendHistory, ipKey, now);
  if (ipHistory.length >= MAX_SENDS_PER_HOUR_IP) {
    const oldest = ipHistory[0]!;
    const retryAfterSeconds = Math.max(1, Math.ceil((HOUR_MS - (now - oldest)) / 1000));
    return {
      ok: false,
      retryAfterSeconds,
      error: "Too many OTP requests from this network. Please try again later.",
    };
  }

  // Record send timestamp before dispatch to prevent quota spam via concurrent requests.
  emailHistory.push(now);
  emailSendHistory.set(email, emailHistory);
  ipHistory.push(now);
  ipSendHistory.set(ipKey, ipHistory);

  const otp = generateSecureOtp();
  const salt = generateSalt();
  const secret = getServerSecret(deps.secret);
  const hash = await hashOtp(email, otp, salt, secret);

  otpStore.set(email, {
    hash,
    salt,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
  });

  try {
    const mailer = deps.mailer ?? sendViaResend;
    await mailer({ to: email, otp, expiresInMinutes: Math.round(OTP_TTL_MS / 60_000) });
  } catch (err) {
    otpStore.delete(email);
    console.error("[OTP] Email dispatch failed:", err);
    return {
      ok: false,
      error: "Unable to send verification email right now. Please try again shortly.",
    };
  }

  // Never include the OTP in the API response.
  return {
    ok: true,
    expiresInSeconds: Math.round(OTP_TTL_MS / 1000),
  };
}

export async function verifyEmailOtp(
  rawEmail: string,
  rawOtp: string,
  deps: Pick<OtpServiceDeps, "now" | "secret"> = {},
): Promise<VerifyOtpResult> {
  const now = (deps.now ?? Date.now)();
  const email = normalizeEmail(rawEmail);
  const otp = rawOtp.trim();

  if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
    return { ok: false, error: "Please enter a valid 6-digit OTP code." };
  }

  const record = otpStore.get(email);
  if (!record) {
    return { ok: false, error: "No active OTP found. Please request a new code." };
  }

  if (now > record.expiresAt) {
    otpStore.delete(email);
    return {
      ok: false,
      invalidated: true,
      error: "OTP has expired. Please request a new code.",
    };
  }

  const secret = getServerSecret(deps.secret);
  const candidateHash = await hashOtp(email, otp, record.salt, secret);

  if (!constantTimeEqualHex(candidateHash, record.hash)) {
    record.attempts += 1;
    if (record.attempts >= MAX_VERIFY_ATTEMPTS) {
      otpStore.delete(email);
      return {
        ok: false,
        remainingAttempts: 0,
        invalidated: true,
        error: "Too many incorrect attempts. OTP invalidated — please request a new code.",
      };
    }

    const remainingAttempts = MAX_VERIFY_ATTEMPTS - record.attempts;
    return {
      ok: false,
      remainingAttempts,
      error: `Invalid OTP code. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`,
    };
  }

  // Single-use: remove immediately upon successful verification.
  otpStore.delete(email);
  return { ok: true };
}

export function __unsafeTestHelpers() {
  return {
    getStoredRecord: (email: string) => otpStore.get(normalizeEmail(email)),
    resetAll: () => {
      otpStore.clear();
      emailSendHistory.clear();
      ipSendHistory.clear();
    },
  };
}

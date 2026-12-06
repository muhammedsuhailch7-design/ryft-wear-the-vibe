import { createServerFn } from "@tanstack/react-start";

async function extractClientIp(): Promise<string> {
  const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
  const cfIp = getRequestHeader("cf-connecting-ip");
  if (cfIp) return cfIp;
  const forwarded = getRequestHeader("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return getRequestIP({ xForwardedFor: true }) ?? "local";
}

export const sendEmailOtpFn = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string }) => ({
    email: typeof input?.email === "string" ? input.email : "",
  }))
  .handler(async ({ data }) => {
    const { requestEmailOtp } = await import("../server/otp.server");
    const ip = await extractClientIp();
    return requestEmailOtp(data.email, ip);
  });

export const verifyEmailOtpFn = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; otp: string }) => ({
    email: typeof input?.email === "string" ? input.email : "",
    otp: typeof input?.otp === "string" ? input.otp : "",
  }))
  .handler(async ({ data }) => {
    const { verifyEmailOtp } = await import("../server/otp.server");
    return verifyEmailOtp(data.email, data.otp);
  });

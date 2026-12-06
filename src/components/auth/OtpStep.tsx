import { useState } from "react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export function OtpStep({ destination, onVerify, onBack }: { destination: string; onVerify: () => void; onBack: () => void }) {
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) onVerify();
      }}
      className="space-y-5"
    >
      <p className="text-sm text-muted-foreground">
        We sent a 6-digit code to <strong className="text-foreground">{destination}</strong>.
      </p>
      <InputOTP maxLength={6} value={code} onChange={setCode} autoFocus>
        <InputOTPGroup>
          {Array.from({ length: 6 }).map((_, i) => (
            <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      <p className="text-xs text-muted-foreground">Demo mode: any 6 digits will work.</p>
      <Button type="submit" size="lg" className="w-full" disabled={code.length !== 6}>Verify & continue</Button>
      <button type="button" onClick={onBack} className="w-full text-xs text-muted-foreground underline underline-offset-2">Change {destination.includes("@") ? "email" : "number"}</button>
    </form>
  );
}

import emailjs from "@emailjs/browser";

const SERVICE_ID = "service_8odchp4";
const TEMPLATE_ID = "template_y8trqk2";
const PUBLIC_KEY = "fN-vN46E6ZDfrpgg9";

const OTP_KEY = "onyx_pending_otp";

interface PendingOtp {
  code: string;
  email: string;
  expiresAt: number;
  purpose: "signup" | "signin" | "forgot";
}

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function savePendingOtp(data: PendingOtp) {
  sessionStorage.setItem(OTP_KEY, JSON.stringify(data));
}

export function getPendingOtp(): PendingOtp | null {
  try {
    const raw = sessionStorage.getItem(OTP_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingOtp;
  } catch {
    return null;
  }
}

export function clearPendingOtp() {
  sessionStorage.removeItem(OTP_KEY);
}

export async function sendEmailOtp(
  email: string,
  purpose: PendingOtp["purpose"]
): Promise<{ ok: boolean; error?: string }> {
  const code = generateOtp();
  const expiresAt = Date.now() + 10 * 60 * 1000;

  try {
    await emailjs.send(
      SERVICE_ID,
      TEMPLATE_ID,
      {
        email,
        otp: code,
      },
      PUBLIC_KEY
    );

    savePendingOtp({ code, email, expiresAt, purpose });
    return { ok: true };
  } catch (err: any) {
    console.error("EmailJS error:", err);
    return {
      ok: false,
      error:
        err?.text ||
        err?.message ||
        "فشل إرسال الكود، تحقق من البريد الإلكتروني وحاول مرة أخرى",
    };
  }
}

export function verifyEmailOtp(
  inputCode: string
): { ok: boolean; error?: string } {
  const pending = getPendingOtp();

  if (!pending) return { ok: false, error: "لم يتم إرسال كود بعد، ابدأ من جديد" };

  if (Date.now() > pending.expiresAt) {
    clearPendingOtp();
    return { ok: false, error: "انتهت صلاحية الكود (10 دقائق)، أعد إرسال الكود" };
  }

  if (inputCode.trim() !== pending.code) {
    return { ok: false, error: "الكود غير صحيح، حاول مرة أخرى" };
  }

  clearPendingOtp();
  return { ok: true };
}

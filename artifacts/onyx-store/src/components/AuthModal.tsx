import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Mail, Lock, User, Eye, EyeOff, ArrowLeft,
  CheckCircle, KeyRound, Shield, RefreshCw,
} from "lucide-react";
import { useAuth, registerUser, loginWithCredentials, resetPassword, isEmailTaken, isUsernameTaken, ADMIN_EMAIL, ADMIN_PASSWORD } from "@/hooks/useAuth";
import { sendEmailOtp, verifyEmailOtp, getPendingOtp } from "@/lib/emailOtp";

type Mode =
  | "choose"
  | "signin"
  | "signup_info"
  | "signup_otp"
  | "signup_phone_otp"
  | "forgot"
  | "forgot_otp"
  | "forgot_reset"
  | "admin_pass";

const AUTH_STATE_KEY = "onyx_auth_modal_state";

function saveAuthState(state: {
  mode: Mode;
  email: string;
  name: string;
  password: string;
  confirmPassword: string;
  countdown: number;
}) {
  try {
    localStorage.setItem(AUTH_STATE_KEY, JSON.stringify({
      ...state,
      savedAt: Date.now(),
    }));
  } catch {}
}

function loadAuthState(): Partial<{ mode: Mode; email: string; name: string; password: string; confirmPassword: string; countdown: number }> | null {
  try {
    const raw = localStorage.getItem(AUTH_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - (parsed.savedAt || 0) > 15 * 60 * 1000) {
      localStorage.removeItem(AUTH_STATE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearAuthState() {
  localStorage.removeItem(AUTH_STATE_KEY);
}

function PasswordInput({
  label, value, onChange, placeholder, error,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; error?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <label className="block text-xs uppercase tracking-widest text-white/40 font-medium">{label}</label>
      <div className="relative">
        <Lock size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30" />
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder || "••••••••"}
          className={`w-full bg-black border ${error ? "border-red-500/50" : "border-white/15"} text-white px-4 py-3 pr-10 pl-10 focus:outline-none focus:border-white/40 transition-colors placeholder:text-white/20 text-sm`}
        />
        <button
          type="button"
          onClick={() => setShow(v => !v)}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}

function TextField({
  label, value, onChange, placeholder, error, type = "text", dir, icon,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; error?: string; type?: string; dir?: "ltr" | "rtl";
  icon?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs uppercase tracking-widest text-white/40 font-medium">{label}</label>
      <div className="relative">
        {icon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30">{icon}</div>
        )}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          dir={dir}
          className={`w-full bg-black border ${error ? "border-red-500/50" : "border-white/15"} text-white px-4 py-3 ${icon ? "pr-10" : ""} focus:outline-none focus:border-white/40 transition-colors placeholder:text-white/20 text-sm`}
        />
      </div>
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}

function OtpInput({
  value, onChange, error,
}: {
  value: string; onChange: (v: string) => void; error?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs uppercase tracking-widest text-white/40 font-medium text-center">
        أدخل كود التحقق (6 أرقام)
      </label>
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onChange={e => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder="000000"
        maxLength={6}
        className={`w-full bg-black border ${error ? "border-red-500/50" : "border-white/15"} text-white px-4 py-4 text-center tracking-[0.6em] text-2xl font-black focus:outline-none focus:border-white/40 transition-colors placeholder:text-white/10`}
        dir="ltr"
        autoFocus
      />
      {error && <p className="text-red-400 text-xs text-center">{error}</p>}
    </div>
  );
}

export function AuthModal() {
  const { showAuthModal, closeAuthModal, login } = useAuth();

  const [mode, setMode] = useState<Mode>(() => {
    const pending = getPendingOtp();
    if (pending) {
      if (pending.purpose === "signup") return "signup_otp";
      if (pending.purpose === "forgot") return "forgot_otp";
    }
    const saved = loadAuthState();
    return (saved?.mode as Mode) || "choose";
  });

  const [email, setEmail] = useState(() => {
    const pending = getPendingOtp();
    if (pending) return pending.email;
    return loadAuthState()?.email || "";
  });
  const [password, setPassword] = useState(() => loadAuthState()?.password || "");
  const [name, setName] = useState(() => loadAuthState()?.name || "");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(() => loadAuthState()?.confirmPassword || "");
  const [otp, setOtp] = useState("");
  const [phoneOtpCode, setPhoneOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNew, setConfirmNew] = useState("");
  const [adminPass, setAdminPass] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");
  const [successMsg, setSuccessMsg] = useState(() => {
    const pending = getPendingOtp();
    if (pending?.purpose === "signup" || pending?.purpose === "forgot") {
      return `✅ كود التحقق تم إرساله إلى ${pending.email} — أدخله أدناه`;
    }
    return "";
  });
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState(() => {
    const pending = getPendingOtp();
    if (pending) {
      const remaining = Math.floor((pending.expiresAt - Date.now()) / 1000);
      return Math.max(0, Math.min(60, remaining));
    }
    return 0;
  });

  useEffect(() => {
    if (!showAuthModal) {
      setTimeout(() => {
        const pending = getPendingOtp();
        if (!pending) {
          setMode("choose");
          setEmail(""); setPassword(""); setName(""); setConfirmPassword("");
          setOtp(""); setNewPassword(""); setConfirmNew(""); setAdminPass("");
          setErrors({}); setGlobalError(""); setSuccessMsg(""); setSending(false); setCountdown(0);
          clearAuthState();
        }
      }, 300);
    }
  }, [showAuthModal]);

  useEffect(() => {
    if (mode === "signup_info" || mode === "signin" || mode === "signup_otp" || mode === "forgot_otp") {
      saveAuthState({ mode, email, name, password, confirmPassword, countdown });
    }
  }, [mode, email, name, password, confirmPassword, countdown]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const clearErrors = () => { setErrors({}); setGlobalError(""); setSuccessMsg(""); };

  const slide = { initial: { opacity: 0, x: 20 }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.2 } };

  const validateEmail = (v: string) => v.includes("@") && v.includes(".");

  const handleSignIn = () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = "أدخل البريد الإلكتروني";
    else if (!validateEmail(email.trim())) errs.email = "بريد إلكتروني غير صحيح";
    if (!password) errs.password = "أدخل كلمة المرور";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    const result = loginWithCredentials(email.trim(), password);
    if (!result.ok) { setGlobalError(result.error || "خطأ في تسجيل الدخول"); return; }
    clearAuthState();
    login(result.user!);
  };

  const handleAdminClick = () => {
    setMode("admin_pass");
    clearErrors();
  };

  const handleAdminPassword = () => {
    if (adminPass !== ADMIN_PASSWORD) { setGlobalError("كلمة المرور غير صحيحة"); return; }
    clearAuthState();
    login({ name: "Admin", email: ADMIN_EMAIL, isAdmin: true });
    setTimeout(() => {
      window.location.href = window.location.origin + (import.meta.env.BASE_URL || "/") + "admin";
    }, 100);
  };

  const handleSendSignupOtp = async () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2) errs.name = "الاسم يجب أن يكون حرفين على الأقل";
    const cleanUsername = username.trim().toLowerCase().replace(/\s/g, "");
    if (!cleanUsername || cleanUsername.length < 3) errs.username = "اسم المستخدم يجب أن يكون 3 أحرف على الأقل";
    else if (!/^[a-z0-9_\u0600-\u06FF]+$/.test(cleanUsername)) errs.username = "اسم المستخدم يحتوي على حروف غير مسموح بها";
    else if (isUsernameTaken(cleanUsername)) errs.username = "اسم المستخدم مستخدم بالفعل، اختر اسماً آخر";
    const hasEmail = email.trim() && validateEmail(email.trim());
    const hasPhone = phone.trim().replace(/\s/g, "").length >= 10;
    if (!hasEmail && !hasPhone) {
      errs.email = "أدخل البريد الإلكتروني أو رقم الهاتف";
      errs.phone = "أو أدخل رقم الهاتف";
    } else if (email.trim() && !validateEmail(email.trim())) {
      errs.email = "بريد إلكتروني غير صحيح";
    }
    if (!password) errs.password = "كلمة المرور مطلوبة";
    else if (password.length < 6) errs.password = "6 أحرف على الأقل";
    if (password && confirmPassword !== password) errs.confirmPassword = "كلمتا المرور غير متطابقتين";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    if (hasEmail && isEmailTaken(email.trim())) { setErrors({ email: "البريد الإلكتروني مسجل مسبقاً" }); return; }

    if (!hasEmail && hasPhone) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      setPhoneOtpCode(code);
      setMode("signup_phone_otp");
      setOtp("");
      return;
    }

    const existing = getPendingOtp();
    if (existing && existing.email === email.trim() && existing.purpose === "signup") {
      setMode("signup_otp");
      setOtp("");
      const remaining = Math.floor((existing.expiresAt - Date.now()) / 1000);
      setCountdown(Math.max(0, Math.min(60, remaining)));
      setSuccessMsg(`✅ كود موجود بالفعل — أدخله أدناه (يبقى صالحًا ${Math.ceil(remaining / 60)} دقيقة)`);
      return;
    }

    setSending(true);
    const result = await sendEmailOtp(email.trim(), "signup");
    setSending(false);
    if (!result.ok) { setGlobalError(result.error || "فشل إرسال الكود"); return; }
    setMode("signup_otp");
    setOtp("");
    setCountdown(60);
    setSuccessMsg(`✅ تم إرسال كود التحقق إلى ${email.trim()}`);
  };

  const handleVerifySignupOtp = () => {
    clearErrors();
    if (!otp || otp.length !== 6) { setErrors({ otp: "أدخل الكود المكون من 6 أرقام" }); return; }
    const verify = verifyEmailOtp(otp);
    if (!verify.ok) { setErrors({ otp: verify.error || "كود خاطئ" }); return; }

    const res = registerUser({ name: name.trim(), username: username.trim() || undefined, email: email.trim(), phone: phone.trim() || undefined, password });
    if (!res.ok) { setGlobalError(res.error || "فشل إنشاء الحساب"); return; }

    clearAuthState();
    const loginRes = loginWithCredentials(email.trim(), password);
    if (loginRes.ok) login(loginRes.user!);
  };

  const handleVerifyPhoneOtp = () => {
    clearErrors();
    if (!otp || otp.length !== 6) { setErrors({ otp: "أدخل الكود المكون من 6 أرقام" }); return; }
    if (otp !== phoneOtpCode) { setErrors({ otp: "الكود غير صحيح، حاول مرة أخرى" }); return; }

    const cleanPhone = phone.trim().replace(/\s/g, "");
    const res = registerUser({ name: name.trim(), username: username.trim() || undefined, phone: cleanPhone, password });
    if (!res.ok) { setGlobalError(res.error || "فشل إنشاء الحساب"); return; }

    clearAuthState();
    const loginRes = loginWithCredentials(cleanPhone, password);
    if (loginRes.ok) login(loginRes.user!);
  };

  const handleSendForgotOtp = async () => {
    clearErrors();
    if (!email.trim()) { setErrors({ email: "أدخل البريد الإلكتروني" }); return; }
    if (!validateEmail(email.trim())) { setErrors({ email: "بريد إلكتروني غير صحيح" }); return; }
    if (!isEmailTaken(email.trim())) { setGlobalError("لا يوجد حساب بهذا البريد الإلكتروني"); return; }

    const existing = getPendingOtp();
    if (existing && existing.email === email.trim() && existing.purpose === "forgot") {
      setMode("forgot_otp");
      setOtp("");
      const remaining = Math.floor((existing.expiresAt - Date.now()) / 1000);
      setCountdown(Math.max(0, Math.min(60, remaining)));
      setSuccessMsg(`✅ كود موجود — أدخله أدناه`);
      return;
    }

    setSending(true);
    const result = await sendEmailOtp(email.trim(), "forgot");
    setSending(false);
    if (!result.ok) { setGlobalError(result.error || "فشل إرسال الكود"); return; }
    setMode("forgot_otp");
    setOtp("");
    setCountdown(60);
    setSuccessMsg(`✅ تم إرسال كود التحقق إلى ${email.trim()}`);
  };

  const handleVerifyForgotOtp = () => {
    clearErrors();
    if (!otp || otp.length !== 6) { setErrors({ otp: "أدخل الكود المكون من 6 أرقام" }); return; }
    const verify = verifyEmailOtp(otp);
    if (!verify.ok) { setErrors({ otp: verify.error || "كود خاطئ" }); return; }
    setMode("forgot_reset");
    setSuccessMsg("✅ تم التحقق — أدخل كلمة المرور الجديدة");
  };

  const handleResetPassword = () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!newPassword) errs.newPass = "أدخل كلمة المرور الجديدة";
    else if (newPassword.length < 6) errs.newPass = "6 أحرف على الأقل";
    if (newPassword && confirmNew !== newPassword) errs.confirmNew = "كلمتا المرور غير متطابقتين";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const res = resetPassword(email.trim(), newPassword);
    if (!res.ok) { setGlobalError(res.error || "حدث خطأ"); return; }
    clearAuthState();
    setMode("signin");
    setPassword("");
    setNewPassword(""); setConfirmNew("");
    setTimeout(() => setSuccessMsg("✅ تم تغيير كلمة المرور، سجّل دخولك الآن"), 100);
  };

  const handleResend = async (purpose: "signup" | "forgot") => {
    if (countdown > 0 || sending) return;
    setSending(true);
    clearErrors();
    const result = await sendEmailOtp(email.trim(), purpose);
    setSending(false);
    if (!result.ok) { setGlobalError(result.error || "فشل إعادة الإرسال"); return; }
    setOtp("");
    setCountdown(60);
    setSuccessMsg("✅ تم إعادة إرسال الكود");
  };

  if (!showAuthModal) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
        onClick={closeAuthModal}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.22 }}
          className="bg-zinc-950 border border-white/10 w-full max-w-md relative overflow-hidden max-h-[92vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
          dir="rtl"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/40 to-transparent" />

          <button onClick={closeAuthModal} className="absolute top-4 left-4 text-white/40 hover:text-white transition-colors z-10">
            <X size={20} />
          </button>

          <div className="p-7">
            <div className="text-center mb-6">
              <div className="text-3xl font-black tracking-widest text-white mb-1">ONYX</div>
              <div className="flex items-center justify-center gap-2 text-white/30 text-xs">
                <div className="h-px bg-white/10 flex-1" />
                <span className="uppercase tracking-widest px-2">
                  {mode === "choose" ? "تسجيل الدخول" :
                   mode === "signin" ? "تسجيل الدخول" :
                   mode === "signup_info" ? "حساب جديد" :
                   mode === "signup_otp" ? "تأكيد البريد الإلكتروني" :
                   mode === "forgot" ? "استعادة كلمة المرور" :
                   mode === "forgot_otp" ? "تأكيد الهوية" :
                   mode === "forgot_reset" ? "كلمة مرور جديدة" :
                   "Admin Access"}
                </span>
                <div className="h-px bg-white/10 flex-1" />
              </div>
            </div>

            {globalError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 mb-4 flex items-start gap-2">
                <span className="flex-shrink-0">⚠️</span>
                {globalError}
              </div>
            )}
            {successMsg && (
              <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 mb-4 flex items-center gap-2">
                <CheckCircle size={15} className="flex-shrink-0" />
                {successMsg}
              </div>
            )}

            {mode === "choose" && (
              <motion.div key="choose" {...slide} className="space-y-3">
                <button
                  onClick={() => { setMode("signin"); clearErrors(); }}
                  className="w-full flex items-center gap-4 p-4 border border-white/10 hover:border-white/30 text-white transition-all"
                >
                  <div className="w-10 h-10 bg-white/10 flex items-center justify-center flex-shrink-0">
                    <Mail size={18} />
                  </div>
                  <div className="text-right flex-1">
                    <p className="font-bold uppercase tracking-wider text-sm">تسجيل الدخول</p>
                    <p className="text-white/40 text-xs mt-0.5">بالبريد الإلكتروني وكلمة المرور</p>
                  </div>
                </button>

                <button
                  onClick={() => { setMode("signup_info"); clearErrors(); }}
                  className="w-full flex items-center gap-4 p-4 border border-white/10 hover:border-white/30 text-white transition-all"
                >
                  <div className="w-10 h-10 bg-white/10 flex items-center justify-center flex-shrink-0">
                    <User size={18} />
                  </div>
                  <div className="text-right flex-1">
                    <p className="font-bold uppercase tracking-wider text-sm">إنشاء حساب جديد</p>
                    <p className="text-white/40 text-xs mt-0.5">بإيميل أو رقم هاتف</p>
                  </div>
                </button>

                <div className="border-t border-white/10 pt-3">
                  <button
                    onClick={handleAdminClick}
                    className="w-full text-center text-white/20 hover:text-white/40 text-xs uppercase tracking-widest py-2 transition-colors"
                  >
                    دخول المسؤول
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "signin" && (
              <motion.div key="signin" {...slide} className="space-y-4">
                <button onClick={() => { setMode("choose"); clearErrors(); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>

                <TextField
                  label="البريد الإلكتروني أو رقم الهاتف"
                  value={email}
                  onChange={v => { setEmail(v); clearErrors(); }}
                  placeholder="example@gmail.com أو 01xxxxxxxxx"
                  dir="ltr"
                  icon={<Mail size={15} />}
                  error={errors.email}
                />
                <PasswordInput
                  label="كلمة المرور"
                  value={password}
                  onChange={v => { setPassword(v); clearErrors(); }}
                  error={errors.password}
                />

                <button
                  onClick={handleSignIn}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm"
                >
                  دخول
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    onClick={() => { setMode("forgot"); setEmail(""); clearErrors(); }}
                    className="text-white/40 hover:text-white transition-colors"
                  >
                    نسيت كلمة المرور؟
                  </button>
                  <button
                    onClick={() => { setMode("signup_info"); clearErrors(); }}
                    className="text-white/60 hover:text-white transition-colors font-bold"
                  >
                    حساب جديد ←
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "signup_info" && (
              <motion.div key="signup_info" {...slide} className="space-y-4">
                <button onClick={() => { setMode("choose"); clearErrors(); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>

                <TextField
                  label="الاسم الكامل *"
                  value={name}
                  onChange={v => { setName(v); clearErrors(); }}
                  placeholder="اسمك الكامل"
                  icon={<User size={15} />}
                  error={errors.name}
                />
                <div className="space-y-1.5">
                  <label className="block text-xs uppercase tracking-widest text-white/40 font-medium">اسم المستخدم * (فريد)</label>
                  <div className="relative">
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 text-sm font-bold">@</span>
                    <input
                      type="text"
                      value={username}
                      onChange={e => { setUsername(e.target.value.replace(/\s/g, "")); clearErrors(); }}
                      placeholder="username"
                      dir="ltr"
                      className={`w-full bg-black border ${errors.username ? "border-red-500/50" : "border-white/15"} text-white px-4 py-3 pr-10 focus:outline-none focus:border-white/40 transition-colors placeholder:text-white/20 text-sm`}
                    />
                  </div>
                  {errors.username && <p className="text-red-400 text-xs mt-1">{errors.username}</p>}
                  <p className="text-white/20 text-xs">يمكن تعديله مرتين كل 30 يوم</p>
                </div>
                <TextField
                  label="البريد الإلكتروني"
                  value={email}
                  onChange={v => { setEmail(v); clearErrors(); }}
                  placeholder="example@gmail.com (اختياري إذا أدخلت هاتف)"
                  type="email"
                  dir="ltr"
                  icon={<Mail size={15} />}
                  error={errors.email}
                />
                <TextField
                  label="رقم الهاتف"
                  value={phone}
                  onChange={v => { setPhone(v); clearErrors(); }}
                  placeholder="01xxxxxxxxx (اختياري إذا أدخلت إيميل)"
                  type="tel"
                  dir="ltr"
                  icon={<User size={15} />}
                  error={errors.phone}
                />
                <PasswordInput
                  label="كلمة المرور * (6 أحرف على الأقل)"
                  value={password}
                  onChange={v => { setPassword(v); clearErrors(); }}
                  error={errors.password}
                />
                <PasswordInput
                  label="تأكيد كلمة المرور *"
                  value={confirmPassword}
                  onChange={v => { setConfirmPassword(v); clearErrors(); }}
                  placeholder="أعد كتابة كلمة المرور"
                  error={errors.confirmPassword}
                />

                <button
                  onClick={handleSendSignupOtp}
                  disabled={sending}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {sending ? (
                    <><RefreshCw size={16} className="animate-spin" />جاري إرسال الكود...</>
                  ) : (
                    <><Shield size={16} />إرسال كود التحقق</>
                  )}
                </button>

                <p className="text-white/30 text-xs text-center">
                  سيتم إرسال كود التحقق إلى بريدك الإلكتروني
                </p>

                <div className="text-center">
                  <button onClick={() => { setMode("signin"); clearErrors(); }} className="text-white/40 hover:text-white transition-colors text-xs">
                    لديك حساب؟ <span className="font-bold text-white/60">سجّل الدخول</span>
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "signup_otp" && (
              <motion.div key="signup_otp" {...slide} className="space-y-5">
                <div className="text-center py-2">
                  <div className="w-16 h-16 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-4">
                    <Shield size={28} className="text-green-400" />
                  </div>
                  <p className="text-white/70 text-sm">تم إرسال كود التحقق إلى</p>
                  <p className="text-white font-black text-sm mt-1" dir="ltr">{email}</p>
                  <p className="text-white/30 text-xs mt-2">تحقق من صندوق الوارد أو مجلد الـ Spam</p>
                  <div className="mt-3 bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white/50">
                    💡 يمكنك الخروج لفتح بريدك والعودة — بياناتك محفوظة
                  </div>
                </div>

                <OtpInput
                  value={otp}
                  onChange={v => { setOtp(v); clearErrors(); }}
                  error={errors.otp}
                />

                <button
                  onClick={handleVerifySignupOtp}
                  disabled={otp.length !== 6}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm disabled:opacity-40"
                >
                  تأكيد الكود وإنشاء الحساب
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    onClick={() => { setMode("signup_info"); setOtp(""); clearErrors(); }}
                    className="text-white/40 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <ArrowLeft size={12} /> تعديل البيانات
                  </button>
                  <button
                    onClick={() => handleResend("signup")}
                    disabled={countdown > 0 || sending}
                    className="text-white/40 hover:text-white transition-colors disabled:opacity-30 flex items-center gap-1"
                  >
                    {sending ? (
                      <><RefreshCw size={11} className="animate-spin" /> جاري...</>
                    ) : countdown > 0 ? (
                      `إعادة الإرسال (${countdown}ث)`
                    ) : (
                      <><RefreshCw size={11} /> إعادة الإرسال</>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "signup_phone_otp" && (
              <motion.div key="signup_phone_otp" {...slide} className="space-y-5">
                <div className="text-center py-2">
                  <div className="w-16 h-16 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-4 rounded-2xl">
                    <Shield size={28} className="text-green-400" />
                  </div>
                  <p className="text-white/70 text-sm">كود التحقق لرقم هاتفك</p>
                  <p className="text-white font-black text-sm mt-1" dir="ltr">{phone}</p>

                  <div className="mt-4 bg-green-900/30 border-2 border-green-500/40 rounded-2xl px-6 py-4">
                    <p className="text-green-400 text-xs font-bold mb-2">📱 كود التحقق الخاص بك:</p>
                    <p className="text-white font-black text-4xl tracking-[0.3em]" dir="ltr">{phoneOtpCode}</p>
                    <p className="text-white/30 text-xs mt-2">اكتب هذا الكود في الخانة أدناه</p>
                  </div>
                </div>

                <OtpInput
                  value={otp}
                  onChange={v => { setOtp(v); clearErrors(); }}
                  error={errors.otp}
                />

                <button
                  onClick={handleVerifyPhoneOtp}
                  disabled={otp.length !== 6}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm disabled:opacity-40"
                >
                  تأكيد الكود وإنشاء الحساب
                </button>

                <button
                  onClick={() => { setMode("signup_info"); setOtp(""); clearErrors(); }}
                  className="text-white/40 hover:text-white transition-colors flex items-center gap-1 text-xs"
                >
                  <ArrowLeft size={12} /> تعديل البيانات
                </button>
              </motion.div>
            )}

            {mode === "forgot" && (
              <motion.div key="forgot" {...slide} className="space-y-4">
                <button onClick={() => { setMode("choose"); clearErrors(); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>
                <div className="text-center mb-2">
                  <KeyRound size={28} className="text-white/40 mx-auto mb-3" />
                  <p className="text-white/60 text-sm">أدخل بريدك الإلكتروني لإعادة تعيين كلمة المرور</p>
                </div>

                <TextField
                  label="البريد الإلكتروني"
                  value={email}
                  onChange={v => { setEmail(v); clearErrors(); }}
                  placeholder="example@gmail.com"
                  type="email"
                  dir="ltr"
                  icon={<Mail size={15} />}
                  error={errors.email}
                />

                <button
                  onClick={handleSendForgotOtp}
                  disabled={sending}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {sending ? (
                    <><RefreshCw size={16} className="animate-spin" />جاري الإرسال...</>
                  ) : (
                    <><Shield size={16} />إرسال كود التحقق</>
                  )}
                </button>
              </motion.div>
            )}

            {mode === "forgot_otp" && (
              <motion.div key="forgot_otp" {...slide} className="space-y-5">
                <div className="text-center py-2">
                  <div className="w-16 h-16 bg-blue-600/20 border border-blue-600/30 flex items-center justify-center mx-auto mb-4">
                    <KeyRound size={28} className="text-blue-400" />
                  </div>
                  <p className="text-white/70 text-sm">تم إرسال كود إعادة التعيين إلى</p>
                  <p className="text-white font-black text-sm mt-1" dir="ltr">{email}</p>
                  <div className="mt-3 bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white/50">
                    💡 يمكنك الخروج لفتح بريدك والعودة — بياناتك محفوظة
                  </div>
                </div>

                <OtpInput
                  value={otp}
                  onChange={v => { setOtp(v); clearErrors(); }}
                  error={errors.otp}
                />

                <button
                  onClick={handleVerifyForgotOtp}
                  disabled={otp.length !== 6}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm disabled:opacity-40"
                >
                  تأكيد الكود
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button
                    onClick={() => { setMode("forgot"); setOtp(""); clearErrors(); }}
                    className="text-white/40 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <ArrowLeft size={12} /> رجوع
                  </button>
                  <button
                    onClick={() => handleResend("forgot")}
                    disabled={countdown > 0 || sending}
                    className="text-white/40 hover:text-white transition-colors disabled:opacity-30 flex items-center gap-1"
                  >
                    {sending ? (
                      <><RefreshCw size={11} className="animate-spin" /> جاري...</>
                    ) : countdown > 0 ? (
                      `إعادة الإرسال (${countdown}ث)`
                    ) : (
                      <><RefreshCw size={11} /> إعادة الإرسال</>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "forgot_reset" && (
              <motion.div key="forgot_reset" {...slide} className="space-y-4">
                <PasswordInput
                  label="كلمة المرور الجديدة *"
                  value={newPassword}
                  onChange={v => { setNewPassword(v); clearErrors(); }}
                  error={errors.newPass}
                />
                <PasswordInput
                  label="تأكيد كلمة المرور الجديدة *"
                  value={confirmNew}
                  onChange={v => { setConfirmNew(v); clearErrors(); }}
                  placeholder="أعد كتابة كلمة المرور"
                  error={errors.confirmNew}
                />
                <button
                  onClick={handleResetPassword}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm"
                >
                  تعيين كلمة المرور الجديدة
                </button>
              </motion.div>
            )}

            {mode === "admin_pass" && (
              <motion.div key="admin_pass" {...slide} className="space-y-4">
                <button onClick={() => { setMode("choose"); clearErrors(); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>
                <div className="text-center mb-2">
                  <Shield size={28} className="text-white/20 mx-auto mb-2" />
                  <p className="text-white/40 text-xs uppercase tracking-widest">Admin Access</p>
                </div>
                <PasswordInput
                  label="كلمة مرور المسؤول"
                  value={adminPass}
                  onChange={v => { setAdminPass(v); clearErrors(); }}
                />
                <button
                  onClick={handleAdminPassword}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm"
                >
                  دخول المسؤول
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Phone, Mail, Lock, User, Eye, EyeOff, ArrowLeft, CheckCircle, KeyRound } from "lucide-react";
import { useAuth, registerUser, loginWithCredentials, resetPassword } from "@/hooks/useAuth";

type Mode = "signin" | "signup" | "forgot" | "forgot_reset";
type AdminStep = "idle" | "password";

const ADMIN_PHONE = "01214540370";
const ADMIN_PASSWORD = "015512705935mki";

function InputField({
  label, value, onChange, type = "text", placeholder, dir, error, icon, rightEl,
}: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; dir?: "ltr" | "rtl"; error?: string;
  icon?: React.ReactNode; rightEl?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs uppercase tracking-widest text-white/40 font-medium">{label}</label>
      <div className="relative">
        {icon && <div className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30">{icon}</div>}
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          dir={dir}
          className={`w-full bg-black border ${error ? "border-red-500/50" : "border-white/15"} text-white px-4 py-3 ${icon ? "pr-10" : ""} focus:outline-none focus:border-white/40 transition-colors placeholder:text-white/20 text-sm`}
        />
        {rightEl && <div className="absolute left-3 top-1/2 -translate-y-1/2">{rightEl}</div>}
      </div>
      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  );
}

function PasswordInput({ label, value, onChange, placeholder, error }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; error?: string;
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
        <button type="button" onClick={() => setShow(v => !v)} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors">
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  );
}

export function AuthModal() {
  const { showAuthModal, closeAuthModal, login } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [adminStep, setAdminStep] = useState<AdminStep>("idle");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNew, setConfirmNew] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!showAuthModal) {
      setTimeout(() => {
        setMode("signin"); setAdminStep("idle");
        setIdentifier(""); setPassword(""); setName(""); setConfirmPassword("");
        setNewPassword(""); setConfirmNew(""); setAdminPass(""); setForgotIdentifier("");
        setErrors({}); setGlobalError(""); setSuccessMsg("");
      }, 300);
    }
  }, [showAuthModal]);

  const clearErrors = () => { setErrors({}); setGlobalError(""); setSuccessMsg(""); };

  const handleSignIn = () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!identifier.trim()) errs.identifier = "أدخل رقم الهاتف أو البريد الإلكتروني";
    if (!password) errs.password = "أدخل كلمة المرور";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const cleaned = identifier.trim().replace(/\s/g, "");
    if (cleaned === ADMIN_PHONE || cleaned === ADMIN_PHONE.replace("0", "+20")) {
      setAdminStep("password");
      return;
    }

    const result = loginWithCredentials(identifier.trim(), password);
    if (!result.ok) { setGlobalError(result.error || "خطأ في تسجيل الدخول"); return; }
    login(result.user!);
  };

  const handleAdminPassword = () => {
    if (adminPass !== ADMIN_PASSWORD) { setGlobalError("كلمة المرور غير صحيحة"); return; }
    login({ name: "Admin", phone: ADMIN_PHONE, isAdmin: true });
    setTimeout(() => { window.location.href = window.location.origin + (import.meta.env.BASE_URL || "/") + "admin"; }, 100);
  };

  const handleSignUp = () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "الاسم مطلوب";
    else if (name.trim().length < 2) errs.name = "الاسم يجب أن يكون حرفين على الأقل";

    if (!identifier.trim()) errs.identifier = "أدخل رقم الهاتف أو البريد الإلكتروني";

    const isEmail = identifier.includes("@");
    if (identifier.trim() && !isEmail) {
      const cleaned = identifier.replace(/\D/g, "");
      if (cleaned.length < 10) errs.identifier = "رقم الهاتف يجب أن يكون 10 أرقام على الأقل";
    }
    if (identifier.trim() && isEmail && !identifier.includes(".")) errs.identifier = "أدخل بريد إلكتروني صحيح";

    if (!password) errs.password = "كلمة المرور مطلوبة";
    else if (password.length < 6) errs.password = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";

    if (password && confirmPassword !== password) errs.confirmPassword = "كلمتا المرور غير متطابقتين";

    if (Object.keys(errs).length) { setErrors(errs); return; }

    const result = registerUser({
      name: name.trim(),
      phone: !isEmail ? identifier.trim() : undefined,
      email: isEmail ? identifier.trim() : undefined,
      password,
    });

    if (!result.ok) { setGlobalError(result.error || "حدث خطأ، حاول مرة أخرى"); return; }

    const loginResult = loginWithCredentials(identifier.trim(), password);
    if (loginResult.ok) login(loginResult.user!);
  };

  const handleForgotCheck = () => {
    clearErrors();
    if (!forgotIdentifier.trim()) { setErrors({ forgotId: "أدخل رقم الهاتف أو البريد الإلكتروني" }); return; }
    const isEmail = forgotIdentifier.includes("@");
    const registry = JSON.parse(localStorage.getItem("onyx_users_registry_v2") || "{}");
    const phoneIdx = JSON.parse(localStorage.getItem("onyx_phone_index") || "{}");
    const emailIdx = JSON.parse(localStorage.getItem("onyx_email_index") || "{}");
    const id = isEmail ? emailIdx[forgotIdentifier.toLowerCase()] : phoneIdx[forgotIdentifier.replace(/\s/g, "")];
    if (!id || !registry[id]) { setGlobalError("لا يوجد حساب بهذا الرقم أو البريد الإلكتروني"); return; }
    setMode("forgot_reset");
    setSuccessMsg("تم التحقق من حسابك ✅ أدخل كلمة المرور الجديدة");
  };

  const handleResetPassword = () => {
    clearErrors();
    const errs: Record<string, string> = {};
    if (!newPassword) errs.newPass = "أدخل كلمة المرور الجديدة";
    else if (newPassword.length < 6) errs.newPass = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
    if (newPassword && confirmNew !== newPassword) errs.confirmNew = "كلمتا المرور غير متطابقتين";
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const result = resetPassword(forgotIdentifier.trim(), newPassword);
    if (!result.ok) { setGlobalError(result.error || "حدث خطأ"); return; }
    setSuccessMsg(""); setGlobalError("");
    setMode("signin");
    setPassword("");
    setIdentifier(forgotIdentifier);
    setTimeout(() => setSuccessMsg("✅ تم تغيير كلمة المرور، سجّل دخولك الآن"), 100);
  };

  if (!showAuthModal) return null;

  const slide = { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.2 } };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/85 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
        onClick={closeAuthModal}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.22 }}
          className="bg-zinc-950 border border-white/10 w-full max-w-md relative overflow-hidden max-h-[90vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}
          dir="rtl"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          <button onClick={closeAuthModal} className="absolute top-4 left-4 text-white/40 hover:text-white transition-colors z-10">
            <X size={20} />
          </button>

          <div className="p-7">
            <div className="text-center mb-6">
              <div className="text-3xl font-black tracking-widest text-white mb-1">ONYX</div>
              <div className="flex items-center justify-center gap-1 text-white/30 text-xs">
                <div className="h-px bg-white/10 flex-1" />
                <span className="uppercase tracking-widest px-2">
                  {mode === "signin" ? "تسجيل الدخول" :
                   mode === "signup" ? "حساب جديد" :
                   mode === "forgot" ? "استعادة كلمة المرور" :
                   "كلمة مرور جديدة"}
                </span>
                <div className="h-px bg-white/10 flex-1" />
              </div>
            </div>

            {globalError && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 mb-4 flex items-start gap-2">
                <span className="flex-shrink-0 mt-0.5">⚠️</span>
                {globalError}
              </div>
            )}
            {successMsg && (
              <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm px-4 py-3 mb-4 flex items-start gap-2">
                <CheckCircle size={16} className="flex-shrink-0 mt-0.5" />
                {successMsg}
              </div>
            )}

            {mode === "signin" && adminStep === "idle" && (
              <motion.div key="signin" {...slide} className="space-y-4">
                <InputField
                  label="رقم الهاتف أو البريد الإلكتروني"
                  value={identifier}
                  onChange={v => { setIdentifier(v); clearErrors(); }}
                  placeholder="01XXXXXXXXX أو email@example.com"
                  dir="ltr"
                  icon={identifier.includes("@") ? <Mail size={15} /> : <Phone size={15} />}
                  error={errors.identifier}
                />
                <PasswordInput
                  label="كلمة المرور"
                  value={password}
                  onChange={v => { setPassword(v); clearErrors(); }}
                  error={errors.password}
                />

                <button
                  onClick={handleSignIn}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm mt-2"
                >
                  دخول
                </button>

                <div className="flex items-center justify-between text-xs">
                  <button onClick={() => { setMode("forgot"); clearErrors(); setSuccessMsg(""); }} className="text-white/40 hover:text-white transition-colors">
                    نسيت كلمة المرور؟
                  </button>
                  <button onClick={() => { setMode("signup"); clearErrors(); }} className="text-white/60 hover:text-white transition-colors font-bold">
                    إنشاء حساب جديد ←
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "signin" && adminStep === "password" && (
              <motion.div key="admin" {...slide} className="space-y-4">
                <button onClick={() => setAdminStep("idle")} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>
                <div className="text-center py-2">
                  <div className="w-12 h-12 bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-3">
                    <Lock size={20} className="text-white" />
                  </div>
                  <p className="text-white font-bold text-sm uppercase tracking-wider">Admin Access</p>
                </div>
                <PasswordInput label="كلمة مرور الأدمن" value={adminPass} onChange={v => { setAdminPass(v); clearErrors(); }} />
                <button onClick={handleAdminPassword} className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm">
                  دخول الأدمن
                </button>
              </motion.div>
            )}

            {mode === "signup" && (
              <motion.div key="signup" {...slide} className="space-y-4">
                <InputField
                  label="الاسم الكامل *"
                  value={name}
                  onChange={v => { setName(v); clearErrors(); }}
                  placeholder="اسمك الكامل"
                  icon={<User size={15} />}
                  error={errors.name}
                />
                <InputField
                  label="رقم الهاتف أو البريد الإلكتروني *"
                  value={identifier}
                  onChange={v => { setIdentifier(v); clearErrors(); }}
                  placeholder="01XXXXXXXXX أو email@example.com"
                  dir="ltr"
                  icon={identifier.includes("@") ? <Mail size={15} /> : <Phone size={15} />}
                  error={errors.identifier}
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
                  onClick={handleSignUp}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm mt-2"
                >
                  إنشاء الحساب
                </button>

                <div className="text-center">
                  <button onClick={() => { setMode("signin"); clearErrors(); }} className="text-white/40 hover:text-white transition-colors text-xs">
                    لديك حساب؟ <span className="font-bold text-white/60">سجّل الدخول</span>
                  </button>
                </div>
              </motion.div>
            )}

            {mode === "forgot" && (
              <motion.div key="forgot" {...slide} className="space-y-4">
                <button onClick={() => { setMode("signin"); clearErrors(); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-2">
                  <ArrowLeft size={14} /> رجوع
                </button>
                <div className="text-center py-2">
                  <div className="w-12 h-12 bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-3">
                    <KeyRound size={20} className="text-white" />
                  </div>
                  <p className="text-white/60 text-sm">أدخل رقم هاتفك أو بريدك الإلكتروني المسجّل</p>
                </div>
                <InputField
                  label="رقم الهاتف أو البريد الإلكتروني"
                  value={forgotIdentifier}
                  onChange={v => { setForgotIdentifier(v); clearErrors(); }}
                  placeholder="01XXXXXXXXX أو email@example.com"
                  dir="ltr"
                  icon={forgotIdentifier.includes("@") ? <Mail size={15} /> : <Phone size={15} />}
                  error={errors.forgotId}
                />
                <button onClick={handleForgotCheck} className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm">
                  التحقق من الحساب
                </button>
              </motion.div>
            )}

            {mode === "forgot_reset" && (
              <motion.div key="forgot_reset" {...slide} className="space-y-4">
                <PasswordInput
                  label="كلمة المرور الجديدة *"
                  value={newPassword}
                  onChange={v => { setNewPassword(v); clearErrors(); }}
                  placeholder="كلمة مرور جديدة (6 أحرف على الأقل)"
                  error={errors.newPass}
                />
                <PasswordInput
                  label="تأكيد كلمة المرور الجديدة *"
                  value={confirmNew}
                  onChange={v => { setConfirmNew(v); clearErrors(); }}
                  placeholder="أعد الكتابة"
                  error={errors.confirmNew}
                />
                <button onClick={handleResetPassword} className="w-full bg-white text-black font-black uppercase tracking-widest py-3.5 hover:bg-gray-100 transition-colors text-sm">
                  حفظ كلمة المرور الجديدة
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

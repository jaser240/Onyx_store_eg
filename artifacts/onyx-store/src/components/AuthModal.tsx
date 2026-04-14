import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Phone, Mail, ArrowLeft, CheckCircle, User, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

type Step = "choose" | "phone" | "otp" | "google" | "profile";

const ADMIN_PHONE = "01214540370";
const ADMIN_PASSWORD = "015512705935mki";

export function AuthModal() {
  const { showAuthModal, closeAuthModal, login } = useAuth();
  const [step, setStep] = useState<Step>("choose");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [googleName, setGoogleName] = useState("");
  const [googleEmail, setGoogleEmail] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [error, setError] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (!showAuthModal) {
      setTimeout(() => {
        setStep("choose");
        setPhone("");
        setOtp("");
        setName("");
        setAddress("");
        setGoogleName("");
        setGoogleEmail("");
        setAdminPass("");
        setError("");
        setOtpSent(false);
        setIsAdminLogin(false);
      }, 300);
    }
  }, [showAuthModal]);

  const handleSendOtp = () => {
    const cleaned = phone.replace(/\D/g, "");
    if (cleaned.length < 10) {
      setError("أدخل رقم هاتف صحيح");
      return;
    }
    setError("");

    if (cleaned === ADMIN_PHONE || phone === ADMIN_PHONE) {
      setIsAdminLogin(true);
      setStep("otp");
      const code = Math.floor(1000 + Math.random() * 9000).toString();
      setGeneratedOtp(code);
      setOtpSent(true);
      return;
    }

    const code = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(code);
    setOtpSent(true);
    setStep("otp");
  };

  const handleVerifyOtp = () => {
    if (otp !== generatedOtp) {
      setError("كود التحقق غير صحيح");
      return;
    }
    setError("");

    if (isAdminLogin) {
      setStep("otp");
      return;
    }

    const stored = localStorage.getItem(`onyx_profile_${phone}`);
    if (stored) {
      const profile = JSON.parse(stored);
      login({ name: profile.name, phone, isAdmin: false });
    } else {
      setStep("profile");
    }
  };

  const handleAdminPassword = () => {
    if (adminPass !== ADMIN_PASSWORD) {
      setError("كلمة المرور غير صحيحة");
      return;
    }
    setError("");
    login({ name: "Admin", phone: ADMIN_PHONE, isAdmin: true });
    setTimeout(() => {
      window.location.href = window.location.origin + (import.meta.env.BASE_URL || "/") + "admin";
    }, 100);
  };

  const handleSaveProfile = () => {
    if (!name.trim()) {
      setError("الاسم مطلوب");
      return;
    }
    const profile = { name: name.trim(), address };
    localStorage.setItem(`onyx_profile_${phone || googleEmail}`, JSON.stringify(profile));
    login({ name: name.trim(), phone: phone || undefined, email: googleEmail || undefined, isAdmin: false });
  };

  const handleGoogleLogin = () => {
    setStep("google");
  };

  const handleGoogleSubmit = () => {
    if (!googleName.trim()) {
      setError("الاسم مطلوب");
      return;
    }
    if (!googleEmail.includes("@")) {
      setError("أدخل بريد إلكتروني صحيح");
      return;
    }
    setError("");
    const stored = localStorage.getItem(`onyx_profile_${googleEmail}`);
    if (stored) {
      const profile = JSON.parse(stored);
      login({ name: profile.name, email: googleEmail, isAdmin: false });
    } else {
      setStep("profile");
    }
  };

  if (!showAuthModal) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4"
        onClick={closeAuthModal}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.25 }}
          className="bg-zinc-950 border border-white/10 w-full max-w-md relative overflow-hidden"
          onClick={e => e.stopPropagation()}
          dir="rtl"
        >
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
          
          <button
            onClick={closeAuthModal}
            className="absolute top-4 left-4 text-white/40 hover:text-white transition-colors z-10"
          >
            <X size={20} />
          </button>

          <div className="p-8">
            {step === "choose" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                <div className="text-center mb-8">
                  <div className="text-4xl font-black tracking-widest text-white mb-2">ONYX</div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-widest">تسجيل الدخول</h2>
                  <p className="text-white/40 text-sm mt-2">سجّل دخولك لإتمام طلبك</p>
                </div>

                <button
                  onClick={() => setStep("phone")}
                  className="w-full flex items-center gap-4 p-4 border border-white/10 hover:border-white/30 text-white transition-all group"
                >
                  <div className="w-10 h-10 bg-green-600 flex items-center justify-center flex-shrink-0">
                    <Phone size={18} />
                  </div>
                  <div className="text-right flex-1">
                    <p className="font-bold uppercase tracking-wider text-sm">رقم الهاتف</p>
                    <p className="text-white/40 text-xs mt-0.5">استقبل كود التحقق على هاتفك</p>
                  </div>
                </button>

                <button
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center gap-4 p-4 border border-white/10 hover:border-white/30 text-white transition-all group"
                >
                  <div className="w-10 h-10 bg-white flex items-center justify-center flex-shrink-0">
                    <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  </div>
                  <div className="text-right flex-1">
                    <p className="font-bold uppercase tracking-wider text-sm">Gmail</p>
                    <p className="text-white/40 text-xs mt-0.5">سجّل بحساب Google الخاص بك</p>
                  </div>
                </button>
              </motion.div>
            )}

            {step === "phone" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <button onClick={() => { setStep("choose"); setError(""); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-4">
                  <ArrowLeft size={14} />
                  رجوع
                </button>

                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-4">
                    <Phone size={24} className="text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">رقم الهاتف</h2>
                  <p className="text-white/40 text-sm mt-1">سنرسل لك كود تحقق</p>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => { setPhone(e.target.value); setError(""); }}
                    placeholder="01XXXXXXXXX"
                    className="w-full bg-black border border-white/20 text-white px-4 py-3 text-center tracking-widest text-lg focus:outline-none focus:border-white/50 transition-colors"
                    dir="ltr"
                  />
                  {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
                </div>

                <button
                  onClick={handleSendOtp}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors"
                >
                  إرسال كود التحقق
                </button>
              </motion.div>
            )}

            {step === "otp" && !isAdminLogin && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <button onClick={() => { setStep("phone"); setError(""); setOtp(""); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-4">
                  <ArrowLeft size={14} />
                  رجوع
                </button>

                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-green-600/20 border border-green-600/30 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={24} className="text-green-400" />
                  </div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">كود التحقق</h2>
                  <p className="text-white/40 text-sm mt-1">تم إرسال الكود إلى {phone}</p>
                </div>

                {otpSent && (
                  <div className="bg-green-950/40 border border-green-800/40 p-4 text-center">
                    <p className="text-green-400 text-xs uppercase tracking-widest mb-2">كود التحقق الخاص بك</p>
                    <p className="text-green-300 text-3xl font-black tracking-[0.5em]">{generatedOtp}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">أدخل الكود</label>
                  <input
                    type="text"
                    value={otp}
                    onChange={e => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }}
                    placeholder="0000"
                    maxLength={4}
                    className="w-full bg-black border border-white/20 text-white px-4 py-3 text-center tracking-[0.5em] text-2xl font-black focus:outline-none focus:border-white/50 transition-colors"
                    dir="ltr"
                  />
                  {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
                </div>

                <button
                  onClick={handleVerifyOtp}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors"
                >
                  تحقق
                </button>
              </motion.div>
            )}

            {step === "otp" && isAdminLogin && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-4">
                    <Lock size={24} className="text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">Admin Access</h2>
                  <p className="text-white/40 text-sm mt-1">أدخل كلمة مرور المسؤول</p>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">كلمة المرور</label>
                  <input
                    type="password"
                    value={adminPass}
                    onChange={e => { setAdminPass(e.target.value); setError(""); }}
                    placeholder="••••••••••••"
                    className="w-full bg-black border border-white/20 text-white px-4 py-3 text-center tracking-widest focus:outline-none focus:border-white/50 transition-colors"
                  />
                  {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}
                </div>

                <button
                  onClick={handleAdminPassword}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors"
                >
                  دخول الأدمن
                </button>
              </motion.div>
            )}

            {step === "google" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <button onClick={() => { setStep("choose"); setError(""); }} className="flex items-center gap-2 text-white/40 hover:text-white text-sm transition-colors mb-4">
                  <ArrowLeft size={14} />
                  رجوع
                </button>

                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-white flex items-center justify-center mx-auto mb-4">
                    <svg viewBox="0 0 24 24" className="w-8 h-8" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  </div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">Gmail</h2>
                  <p className="text-white/40 text-sm mt-1">أدخل بيانات حسابك</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">الاسم الكامل</label>
                    <input
                      type="text"
                      value={googleName}
                      onChange={e => { setGoogleName(e.target.value); setError(""); }}
                      placeholder="اسمك الكامل"
                      className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">البريد الإلكتروني</label>
                    <input
                      type="email"
                      value={googleEmail}
                      onChange={e => { setGoogleEmail(e.target.value); setError(""); }}
                      placeholder="example@gmail.com"
                      className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors"
                      dir="ltr"
                    />
                  </div>
                  {error && <p className="text-red-400 text-xs text-center">{error}</p>}
                </div>

                <button
                  onClick={handleGoogleSubmit}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors"
                >
                  متابعة
                </button>
              </motion.div>
            )}

            {step === "profile" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-white/10 border border-white/20 flex items-center justify-center mx-auto mb-4">
                    <User size={24} className="text-white" />
                  </div>
                  <h2 className="text-xl font-bold text-white uppercase tracking-wider">بياناتك</h2>
                  <p className="text-white/40 text-sm mt-1">أكمل ملفك الشخصي</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">الاسم <span className="text-red-400">*</span></label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => { setName(e.target.value); setError(""); }}
                      placeholder="اسمك الكامل"
                      className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-widest text-white/40 mb-2">العنوان <span className="text-white/20">(اختياري)</span></label>
                    <input
                      type="text"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      placeholder="عنوانك (اختياري)"
                      className="w-full bg-black border border-white/20 text-white px-4 py-3 focus:outline-none focus:border-white/50 transition-colors"
                    />
                  </div>
                  {error && <p className="text-red-400 text-xs text-center">{error}</p>}
                </div>

                <button
                  onClick={handleSaveProfile}
                  className="w-full bg-white text-black font-black uppercase tracking-widest py-4 hover:bg-gray-200 transition-colors"
                >
                  حفظ والمتابعة
                </button>
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

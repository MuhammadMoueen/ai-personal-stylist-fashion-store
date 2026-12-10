import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/images/logo/logo.webp";
import signupBackground from "../../assets/images/auth/signup-background.webp";
import { apiRequest } from "../../lib/apiClient.js";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitEmail = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setStatus("");
    try {
      await apiRequest("/auth/password/forgot/", {
        method: "POST",
        body: { email },
      });
      setStep("otp");
      setStatus("If the email is registered, a six-digit code has been sent.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitOtp = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setStatus("");
    try {
      const response = await apiRequest("/auth/password/verify-otp/", {
        method: "POST",
        body: { email, otp },
      });
      setResetToken(response.reset_token);
      setStep("password");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendOtp = async () => {
    setIsSubmitting(true);
    setError("");
    try {
      const response = await apiRequest("/auth/password/resend-otp/", {
        method: "POST",
        body: { email },
      });
      setStatus(response.detail);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitPassword = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");
    setStatus("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      setIsSubmitting(false);
      return;
    }
    try {
      await apiRequest("/auth/password/reset/", {
        method: "POST",
        body: {
          email,
          reset_token: resetToken,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
      });
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-screen w-full items-center overflow-hidden bg-[#fae8d1] px-4 py-5 sm:px-7 sm:py-8 lg:px-10">
      <img src={signupBackground} alt="" aria-hidden="true" className="absolute inset-0 -z-20 h-full w-full object-cover object-left" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#fff3e5]/75" />
      <section className="mx-auto w-full max-w-[620px] rounded-[30px] border border-[#d9a353] bg-[#fffaf4]/95 px-5 py-7 shadow-[0_20px_65px_rgb(82_45_12/12%)] sm:px-8 lg:px-10">
        <Link to="/login" className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#593719] hover:bg-[#f5e5d1]">
          <ArrowLeft size={18} aria-hidden="true" /> Back to Login
        </Link>
        <Link to="/" className="mx-auto mb-4 flex w-fit items-center gap-2 text-[#27170f]" aria-label="AI Fashion home">
          <img src={logo} alt="" className="h-10 w-12 object-contain" />
          <span className="font-serif text-[30px] font-bold">AI Fashion</span>
        </Link>
        <h1 className="text-center font-serif text-[34px] font-bold text-[#28170e]">Forgot Password</h1>
        <p className="mt-2 text-center text-sm text-[#604a36]">
          {step === "email" && "Enter your registered email address."}
          {step === "otp" && "Enter the six-digit code sent to your email."}
          {step === "password" && "Create your new password."}
        </p>

        {step === "email" && (
          <form onSubmit={submitEmail} className="mt-6 grid gap-4">
            <label className="flex min-h-[58px] items-center gap-4 rounded-[17px] border border-[#dfc6ad] bg-white/70 px-5">
              <Mail size={23} className="text-[#70400f]" aria-hidden="true" />
              <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your email address" className="min-w-0 flex-1 bg-transparent py-3 outline-none" />
            </label>
            <button disabled={isSubmitting} className="min-h-[56px] rounded-full bg-gradient-to-r from-[#794409] to-[#633500] text-[17px] font-bold text-white disabled:opacity-60">
              {isSubmitting ? "Sending..." : "Send reset code"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={submitOtp} className="mt-6 grid gap-4">
            <label className="flex min-h-[58px] items-center gap-4 rounded-[17px] border border-[#dfc6ad] bg-white/70 px-5">
              <ShieldCheck size={23} className="text-[#70400f]" aria-hidden="true" />
              <input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter six-digit OTP" className="min-w-0 flex-1 bg-transparent py-3 text-center text-xl tracking-[0.35em] outline-none" />
            </label>
            <button disabled={isSubmitting} className="min-h-[56px] rounded-full bg-gradient-to-r from-[#794409] to-[#633500] text-[17px] font-bold text-white disabled:opacity-60">
              {isSubmitting ? "Verifying..." : "Verify code"}
            </button>
            <button type="button" disabled={isSubmitting} onClick={resendOtp} className="text-sm font-semibold text-[#71370d]">
              Resend code
            </button>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={submitPassword} className="mt-6 grid gap-4">
            {[["new-password", "New password", newPassword, setNewPassword], ["confirm-password", "Confirm password", confirmPassword, setConfirmPassword]].map(([id, placeholder, value, setValue]) => (
              <label key={id} className="flex min-h-[58px] items-center gap-4 rounded-[17px] border border-[#dfc6ad] bg-white/70 px-5">
                <ShieldCheck size={23} className="text-[#70400f]" aria-hidden="true" />
                <input id={id} type={passwordVisible ? "text" : "password"} minLength={8} required value={value} onChange={(event) => setValue(event.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent py-3 outline-none" />
                <button type="button" onClick={() => setPasswordVisible((visible) => !visible)} aria-label="Toggle password visibility" className="text-[#70400f]">
                  {passwordVisible ? <EyeOff size={21} /> : <Eye size={21} />}
                </button>
              </label>
            ))}
            <button disabled={isSubmitting} className="min-h-[56px] rounded-full bg-gradient-to-r from-[#794409] to-[#633500] text-[17px] font-bold text-white disabled:opacity-60">
              {isSubmitting ? "Updating..." : "Reset password"}
            </button>
          </form>
        )}

        {status && <p role="status" className="mt-4 rounded-xl bg-[#fff0d9] px-4 py-3 text-center text-sm text-[#65360d]">{status}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#f8e8df] px-4 py-3 text-center text-sm text-[#8a3d2e]">{error}</p>}
      </section>
    </main>
  );
}

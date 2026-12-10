import { useState } from "react";
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Shirt,
  Sparkles,
  Tag,
  UserRound,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/images/logo/logo.webp";
import signupBackground from "../../assets/images/auth/signup-background.webp";
import googleIcon from "../../assets/images/home/Google Oauth Icon/icon.jpg";
import { useAuth } from "../../context/useAuth.js";
import { API_BASE_URL } from "../../lib/apiClient.js";

const benefits = [
  { icon: Tag, title: "Get 10% OFF", detail: "on your first order" },
  { icon: Sparkles, title: "Personalized", detail: "AI Style Suggestions" },
  { icon: Shirt, title: "Virtual Try-On", detail: "& Size Recommendations" },
];

function AuthField({ id, label, icon: Icon, type = "text", trailing, ...props }) {
  return (
    <div className="flex min-h-[50px] items-center gap-3 rounded-[15px] border border-[#dfc6ad] bg-white/70 px-4 shadow-[inset_0_1px_2px_rgb(83_48_16/4%)] transition focus-within:border-[#a86a1d] focus-within:ring-2 focus-within:ring-[#d9a14d]/25">
      <Icon aria-hidden="true" className="shrink-0 text-[#70400f]" size={21} />
      <input
        id={id}
        type={type}
        aria-label={label}
        placeholder={label}
        className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-[#29180e] outline-none placeholder:text-[#352c26] sm:text-[16px]"
        {...props}
      />
      {trailing}
    </div>
  );
}

function SocialButton({ provider, label, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-[48px] min-w-0 items-center justify-center gap-2 whitespace-normal rounded-full border border-[#dfc6ad] bg-white/70 px-3 text-[13px] font-semibold text-[#21170f] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 sm:text-[14px]"
    >
      {provider === "Google" ? (
        <img
          src={googleIcon}
          alt=""
          aria-hidden="true"
          className="h-[21px] w-[21px] object-contain"
        />
      ) : (
        <Apple aria-hidden="true" size={21} fill="currentColor" />
      )}
      <span className="min-w-0">{label}</span>
    </button>
  );
}

function AuthPage({ mode }) {
  const isSignup = mode === "signup";
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false);
  const { signIn, signUp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const showStatus = (message) => setStatus(message);
  const startGoogleSignIn = () => {
    setStatus("");
    setIsGoogleRedirecting(true);
    const from = location.state?.from;
    const next = from?.pathname
      ? `${from.pathname}${from.search || ""}${from.hash || ""}`
      : "";
    const query = new URLSearchParams();
    if (next) query.set("next", next);
    const queryString = query.toString();
    window.location.assign(
      `${API_BASE_URL}/auth/google/start/${queryString ? `?${queryString}` : ""}`,
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (
      isSignup &&
      formData.get("password") !== formData.get("confirmPassword")
    ) {
      setStatus("Passwords do not match. Please check and try again.");
      return;
    }

    setIsSubmitting(true);
    setStatus("");
    try {
      const user = isSignup
        ? await signUp({
            full_name: String(formData.get("fullName") || ""),
            email: String(formData.get("email") || ""),
            password: String(formData.get("password") || ""),
          })
        : await signIn({
            email: String(formData.get("email") || ""),
            password: String(formData.get("password") || ""),
          });
      navigate(
        location.state?.from?.pathname ??
          (user.is_staff ? "/admin/dashboard" : "/"),
        { replace: true },
      );
    } catch (error) {
      setStatus(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClassName =
    "min-w-0 flex-1 bg-transparent py-2 text-[15px] text-[#29180e] outline-none placeholder:text-[#352c26] sm:text-[16px]";
  const background = signupBackground;

  return (
    <main className="relative isolate flex min-h-dvh w-full items-start overflow-x-hidden overflow-y-auto bg-[#fae8d1] px-3 py-3 sm:items-center sm:px-5 sm:py-4 lg:px-7">
      <img
        src={background}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-left"
        fetchPriority="high"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#f3d9b8]/5 via-[#fff2e2]/25 to-[#fff7ef]/75 max-lg:bg-[#fff3e5]/65"
      />

      <section className="mx-auto grid min-w-0 w-full max-w-[1320px] items-center gap-5 lg:grid-cols-[minmax(220px,0.72fr)_minmax(0,1.1fr)] xl:gap-8">
        <aside className="hidden pl-[8%] text-[#29180e] lg:block">
          <ul className="grid gap-8">
            {benefits.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex items-center gap-4">
                <span className="grid h-[62px] w-[62px] shrink-0 place-items-center rounded-[20px] bg-[#ffcf7e]/75 text-[#74400e]">
                  <Icon aria-hidden="true" size={30} strokeWidth={1.8} />
                </span>
                <span className="text-[17px] leading-snug xl:text-[18px]">
                  <strong className="block font-bold">{title}</strong>
                  <span>{detail}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <section
          aria-labelledby="auth-title"
          className="mx-auto min-w-0 w-full max-w-[680px] rounded-[26px] border border-[#d9a353] bg-[#fffaf4]/90 px-4 py-5 shadow-[0_20px_65px_rgb(82_45_12/12%)] backdrop-blur-sm sm:rounded-[30px] sm:px-7 sm:py-6 lg:rounded-[36px] lg:px-8 lg:py-6 xl:px-9"
        >
          <Link
            to="/"
            className="mb-2 inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-[#593719] transition hover:bg-[#f5e5d1] hover:text-[#593719] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#593719]"
          >
            <ArrowLeft aria-hidden="true" size={18} />
            Back to Home
          </Link>

          <Link
            to="/"
            className="mx-auto mb-2 flex w-fit items-center justify-center gap-2 text-[#27170f] hover:text-[#70400f] sm:mb-3"
            aria-label="AI Fashion home"
          >
            <img src={logo} alt="" className="h-9 w-11 object-contain sm:h-10 sm:w-12" />
            <span className="font-serif text-[23px] font-bold tracking-tight sm:text-[28px]">
              AI Fashion
            </span>
          </Link>

          <h1
            id="auth-title"
            className="text-center font-serif text-[31px] font-bold leading-tight tracking-tight text-[#28170e] sm:text-[38px] lg:text-[40px]"
          >
            {isSignup ? "Create Your Account" : "Welcome Back!"}
          </h1>
          <p className="mb-3 mt-1.5 text-center text-[13px] leading-relaxed text-[#29180e] sm:mb-4 sm:text-[15px]">
            {isSignup
              ? "Join AI Fashion and unlock a smarter shopping experience."
              : "Login to your account and continue your style journey."}
          </p>

          <form className="grid gap-2.5 sm:gap-3" onSubmit={handleSubmit}>
            {isSignup && (
              <AuthField
                id="full-name"
                name="fullName"
                label="Enter your full name"
                icon={UserRound}
                autoComplete="name"
                required
              />
            )}
            <AuthField
              id="email"
              name="email"
              label="Enter your email address"
              icon={Mail}
              type="email"
              autoComplete="email"
              required
            />
            <div className="flex min-h-[50px] items-center gap-3 rounded-[15px] border border-[#dfc6ad] bg-white/70 px-4 transition focus-within:border-[#a86a1d] focus-within:ring-2 focus-within:ring-[#d9a14d]/25">
              <LockKeyhole aria-hidden="true" className="shrink-0 text-[#70400f]" size={21} />
              <input
                id="password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                aria-label={isSignup ? "Create a password" : "Enter your password"}
                placeholder={isSignup ? "Create a password" : "Enter your password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={8}
                required
                className={inputClassName}
              />
              <button
                type="button"
                onClick={() => setPasswordVisible((visible) => !visible)}
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#70400f] hover:bg-[#f5e5d1]"
              >
                {passwordVisible ? <EyeOff size={21} /> : <Eye size={21} />}
              </button>
            </div>

            {isSignup ? (
              <>
                <div className="flex min-h-[50px] items-center gap-3 rounded-[15px] border border-[#dfc6ad] bg-white/70 px-4 transition focus-within:border-[#a86a1d] focus-within:ring-2 focus-within:ring-[#d9a14d]/25">
                  <LockKeyhole aria-hidden="true" className="shrink-0 text-[#70400f]" size={21} />
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={confirmPasswordVisible ? "text" : "password"}
                    aria-label="Confirm your password"
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                    aria-label={confirmPasswordVisible ? "Hide confirmation password" : "Show confirmation password"}
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#70400f] hover:bg-[#f5e5d1]"
                  >
                    {confirmPasswordVisible ? <EyeOff size={21} /> : <Eye size={21} />}
                  </button>
                </div>

                <label className="flex items-start gap-3 py-0.5 text-[12px] leading-relaxed text-[#29180e] sm:text-[13px]">
                  <input
                    type="checkbox"
                    name="terms"
                    required
                    className="mt-1 h-4 w-4 shrink-0 accent-[#75400f]"
                  />
                  <span>
                    I agree to the{" "}
                    <span className="font-semibold underline underline-offset-2">
                      Code of Conduct
                    </span>{" "}
                    and{" "}
                    <span className="font-semibold underline underline-offset-2">
                      Privacy Policy
                    </span>
                    .
                  </span>
                </label>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3 px-1 text-[13px] sm:text-[14px]">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="remember" className="h-4 w-4 accent-[#75400f]" />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="bg-transparent font-semibold text-[#71370d] hover:bg-transparent hover:text-[#9a521b]"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-[50px] items-center justify-center gap-3 rounded-full bg-gradient-to-r from-[#794409] to-[#633500] px-5 text-[15px] font-bold text-white shadow-sm hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[16px]"
            >
              {isSubmitting
                ? isSignup
                  ? "Creating account..."
                  : "Signing in..."
                : isSignup
                  ? "Register Now"
                  : "Login"}
              {!isSubmitting && <ArrowRight aria-hidden="true" size={20} />}
            </button>
          </form>

          <div className="my-3 flex items-center gap-3 text-[12px] text-[#39271c] sm:my-3.5 sm:gap-4 sm:text-[13px]">
            <span className="h-px flex-1 bg-[#dfc6ad]" />
            <span>or {isSignup ? "sign up" : "login"} with</span>
            <span className="h-px flex-1 bg-[#dfc6ad]" />
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
            <SocialButton
              provider="Google"
              label={
                isGoogleRedirecting
                  ? "Redirecting to Google..."
                  : isSignup
                    ? "Sign Up with Google"
                    : "Continue with Google"
              }
              onClick={startGoogleSignIn}
              disabled={isSubmitting || isGoogleRedirecting}
            />
            <SocialButton
              provider="Apple"
              label="Continue with Apple"
              onClick={() =>
                showStatus("Apple authentication is not connected yet. Please use the email form.")
              }
              disabled={isSubmitting || isGoogleRedirecting}
            />
          </div>

          {status && (
            <p role="status" className="mt-3 rounded-xl bg-[#fff0d9] px-4 py-2.5 text-center text-sm text-[#65360d]">
              {status}
            </p>
          )}

          <p className="mt-3.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-[13px] text-[#29180e] sm:mt-4 sm:text-[14px]">
            {isSignup ? "Already have an account?" : "Don’t have an account?"}
            <Link
              to={isSignup ? "/login" : "/signup"}
              className="rounded-full bg-[#ffebcc] px-4 py-1.5 font-bold text-[#79390f] hover:bg-[#ffdfb4] hover:text-[#79390f]"
            >
              {isSignup ? "Login Now" : "Register Now"}
            </Link>
          </p>
        </section>
      </section>
    </main>
  );
}

export default AuthPage;

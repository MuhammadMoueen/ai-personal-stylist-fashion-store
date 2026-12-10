import { useCallback, useEffect, useRef, useState } from "react";
import {
  Gift,
  Heart,
  PackageCheck,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth.js";
import popupBackground from "../../assets/images/home/popup/popup-background.webp";
import {
  continueAsGuest,
  shouldShowWelcomePopup,
} from "../../lib/welcomePopupState.js";

const benefits = [
  { icon: UserRound, label: "Create an account in seconds" },
  { icon: Heart, label: "Save your favorites & track orders" },
  { icon: PackageCheck, label: "Enjoy a faster & smarter shopping experience" },
];

function WelcomePopup() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(() =>
    !isLoading && shouldShowWelcomePopup(isAuthenticated),
  );
  const dialogRef = useRef(null);

  const dismissTemporarily = useCallback(() => {
    setIsOpen(false);
  }, []);

  const dismissForGuestSession = useCallback(() => {
    continueAsGuest();
    setIsOpen(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setIsOpen(
        !isLoading &&
          location.pathname === "/" &&
          shouldShowWelcomePopup(isAuthenticated),
      );
    });
    return () => {
      active = false;
    };
  }, [isAuthenticated, isLoading, location.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        dismissTemporarily();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusableElements = dialogRef.current.querySelectorAll(
        'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement?.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dismissTemporarily, isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1100] grid place-items-center p-6 max-[700px]:p-3 bg-[rgb(31_20_12/.58)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismissTemporarily();
      }}
    >
      <section
        ref={dialogRef}
        className="relative w-[min(900px,100%)] max-h-[min(620px,calc(100dvh-48px))] min-h-[min(500px,calc(100dvh-48px))] overflow-auto rounded-[24px] border border-[#e8c99e] bg-[#fff3e3] bg-[linear-gradient(90deg,#fff7ec_0%,rgb(255_247_236/97%)_47%,rgb(255_247_236/15%)_76%),var(--welcome-popup-background)] bg-[position:center,center] bg-cover text-[#28170c] shadow-[0_24px_70px_rgb(35_19_7/32%)] max-[700px]:w-[min(460px,100%)] max-[700px]:max-h-[calc(100dvh-24px)] max-[700px]:min-h-0 max-[700px]:rounded-[20px] max-[700px]:bg-[linear-gradient(90deg,#fff7ec_0%,rgb(255_247_236/94%)_55%,rgb(255_247_236/30%)_100%),var(--welcome-popup-background)] max-[700px]:bg-[position:center,right_top_70px] max-[700px]:bg-[size:cover,auto_42%] max-[700px]:bg-no-repeat"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-popup-title"
        aria-describedby="welcome-popup-description"
        style={{ "--welcome-popup-background": `url("${popupBackground}")` }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            dismissTemporarily();
          }
        }}
      >
        <button
          type="button"
          className="sticky top-3 z-[2] ml-auto -mb-[50px] mr-3 mt-3 grid h-[38px] w-[38px] place-items-center rounded-full border border-[#e6d3bf] bg-[#fffaf5] text-[#4a2b17] hover:bg-[#f2dfca] hover:text-[#4a2b17]"
          onClick={dismissTemporarily}
          aria-label="Close welcome popup"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="relative z-[1] w-[min(460px,56%)] pb-8 pt-[46px] pl-[54px] max-[700px]:w-full max-[700px]:px-6 max-[700px]:pb-6 max-[700px]:pt-12 max-[380px]:px-[18px]">
          <p className="m-0 font-display text-[24px] font-bold leading-[1.05] max-[700px]:text-[21px]">Welcome to</p>
          <h1 id="welcome-popup-title" className="m-0 inline-block border-b-[3px] border-[#d5a14f] pb-[5px] font-display text-[clamp(32px,4vw,42px)] font-extrabold leading-[1.08] text-[#3a2110] max-[700px]:text-[36px]">
            AI Fashion
          </h1>
          <p id="welcome-popup-description" className="mb-[14px] mt-[10px] text-[14px] font-bold max-[700px]:max-w-[300px] max-[700px]:text-[13px]">
            Shop your favorite styles with more benefits!
          </p>

          <div className="flex min-h-[82px] items-center gap-[18px] rounded-[13px] px-5 py-[10px] bg-[#59300f] text-[#fff5e5] max-[700px]:min-h-[74px] max-[700px]:max-w-[380px] max-[380px]:gap-3 max-[380px]:px-[14px]">
            <Gift className="shrink-0 text-[#f6d184]" size={38} aria-hidden="true" />
            <div className="flex flex-col leading-[1.12]">
              <span className="text-[12px]">Register Now &amp; Get</span>
              <strong className="font-display text-[30px] leading-[1.08] text-[#f4c96e] max-[380px]:text-[27px]">10% OFF</strong>
              <span className="text-[12px]">on Your First Order</span>
            </div>
          </div>

          <div className="my-[10px] flex min-h-9 items-center gap-2 rounded-full px-3 py-[6px] bg-[#ffe8b5] text-[#35210e]">
            <Tag className="shrink-0" size={20} aria-hidden="true" />
            <p className="m-0 text-[11px]">
              You can get <strong>10% off</strong> in your first shopping.
            </p>
          </div>

          <ul className="mb-3 grid gap-[7px] p-0 m-0 list-none">
            {benefits.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-[10px] text-[11px] leading-[1.35]">
                <Icon className="shrink-0" size={17} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <div className="grid gap-2">
            <Link
              to="/signup"
              className="flex min-h-[42px] items-center justify-center rounded-full border border-[#4d270e] px-4 py-2 text-[13px] font-bold text-center no-underline bg-[#4d270e] text-[#fffaf4] hover:bg-[#6b3b1b] hover:text-[#fffaf4]"
            >
              Register / Sign Up
            </Link>
            <Link
              to="/login"
              className="flex min-h-[42px] items-center justify-center rounded-full border border-[#4d270e] px-4 py-2 text-[13px] font-bold text-center no-underline bg-[rgb(255_250_245/.78)] text-[#382110] hover:bg-[#f2dfca] hover:text-[#382110]"
            >
              Login to Your Account
            </Link>
          </div>

          <div className="mx-[10px] mb-[2px] mt-[9px] flex items-center gap-[10px] text-[11px] text-[#543a27]">
            <span className="h-px flex-1 bg-[#d7c3ae]" aria-hidden="true" />
            <span>or</span>
            <span className="h-px flex-1 bg-[#d7c3ae]" aria-hidden="true" />
          </div>
          <button
            type="button"
            className="mx-auto block border-0 bg-transparent text-[12px] font-bold text-[#402414] underline underline-offset-[3px] hover:bg-transparent hover:text-[#8c4e1b]"
            onClick={dismissForGuestSession}
          >
            Continue Shopping as Guest
          </button>
        </div>
      </section>
    </div>
  );
}

export default WelcomePopup;

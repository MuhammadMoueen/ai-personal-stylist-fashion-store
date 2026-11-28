import { useEffect, useRef, useState } from "react";
import {
  Gift,
  Heart,
  PackageCheck,
  Tag,
  UserRound,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import popupBackground from "../../assets/images/home/popup/popup-background.webp";
import "./WelcomePopup.css";

const benefits = [
  { icon: UserRound, label: "Create an account in seconds" },
  { icon: Heart, label: "Save your favorites & track orders" },
  { icon: PackageCheck, label: "Enjoy a faster & smarter shopping experience" },
];

function WelcomePopup() {
  const [isOpen, setIsOpen] = useState(true);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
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
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="welcome-popup__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setIsOpen(false);
      }}
    >
      <section
        ref={dialogRef}
        className="welcome-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-popup-title"
        aria-describedby="welcome-popup-description"
        style={{ "--welcome-popup-background": `url("${popupBackground}")` }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            setIsOpen(false);
          }
        }}
      >
        <button
          type="button"
          className="welcome-popup__close"
          onClick={() => setIsOpen(false)}
          aria-label="Close welcome popup"
          autoFocus
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="welcome-popup__content">
          <p className="welcome-popup__eyebrow">Welcome to</p>
          <h1 id="welcome-popup-title" className="welcome-popup__title">
            AI Fashion
          </h1>
          <p id="welcome-popup-description" className="welcome-popup__intro">
            Shop your favorite styles with more benefits!
          </p>

          <div className="welcome-popup__offer">
            <Gift className="welcome-popup__gift-icon" size={38} aria-hidden="true" />
            <div className="welcome-popup__offer-copy">
              <span>Register Now &amp; Get</span>
              <strong>10% OFF</strong>
              <span>on Your First Order</span>
            </div>
          </div>

          <div className="welcome-popup__note">
            <Tag size={20} aria-hidden="true" />
            <p>
              You can get <strong>10% off</strong> in your first shopping.
            </p>
          </div>

          <ul className="welcome-popup__benefits">
            {benefits.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon size={17} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>

          <div className="welcome-popup__actions">
            <Link
              to="/signup"
              className="welcome-popup__button welcome-popup__button--primary"
            >
              Register / Sign Up
            </Link>
            <Link
              to="/login"
              className="welcome-popup__button welcome-popup__button--secondary"
            >
              Login to Your Account
            </Link>
          </div>

          <div className="welcome-popup__guest">
            <span aria-hidden="true" />
            <span className="welcome-popup__or">or</span>
            <span aria-hidden="true" />
          </div>
          <button
            type="button"
            className="welcome-popup__guest-link"
            onClick={() => setIsOpen(false)}
          >
            Continue Shopping as Guest
          </button>
        </div>
      </section>
    </div>
  );
}

export default WelcomePopup;

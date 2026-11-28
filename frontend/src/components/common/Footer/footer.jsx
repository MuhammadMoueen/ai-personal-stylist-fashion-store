
import { useState } from "react";
import {
  Phone,
  Mail,
  MapPin,
} from "lucide-react";
import { Link } from "react-router-dom";

import logo from "../../../assets/images/logo/logo.webp";

const shopLinks = [
  ["All Products", "/products"],
  ["Women", "/categories/women"],
  ["Men", "/categories/men"],
  ["Ethnic", "/categories/ethnic"],
  ["Casual", "/categories/casual"],
  ["Formal", "/categories/formal"],
];

const stylistLinks = [
  ["AI Outfit Recommendations", "/ai-stylist"],
  ["Virtual Try-On", "/virtual-try-on"],
  ["AI Size Recommendations", "/size-recommendations"],
];

const companyLinks = [
  ["About Us", "/about"],
  ["Contact Us", "/contact"],
  ["Privacy Policy", "/privacy"],
  ["Terms & Conditions", "/terms"],
  ["FAQ", "/faq"],
];

function FooterLink({ to, children }) {
  return (
    <Link
      to={to}
      className="w-fit text-[13px] text-[#f0e4d8] transition-colors duration-200 hover:bg-transparent hover:text-[#e7bd7d]"
    >
      {children}
    </Link>
  );
}

const socialLinkClass =
  "flex h-9 w-9 items-center justify-center rounded-md border border-[#c5a98c] bg-transparent p-0 text-[#f0e4d8] transition-colors duration-200 hover:bg-transparent hover:text-[#e7bd7d] hover:border-[#e7bd7d]";

const contactLinkClass =
  "flex items-center gap-3 text-[13px] text-[#f0e4d8] transition-colors duration-200 hover:bg-transparent hover:text-[#e7bd7d]";

function Footer() {
  const [socialStatus, setSocialStatus] = useState("");

  const handleSocialClick = () => {
    setSocialStatus("Social media links are not configured yet.");
  };

  return (
    <footer className="mt-auto w-full bg-gradient-to-br from-[#382416] via-[#2d1c11] to-[#1d120b] text-white">
      <div className="mx-auto w-full max-w-[1920px] px-6 py-8 sm:px-10 lg:px-12">

        {/* Footer Content */}
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-[1.8fr_0.8fr_1.1fr_0.9fr_1.1fr] lg:gap-10">

          {/* Brand */}
          <div>
            <Link
              to="/"
              className="mb-4 flex w-fit items-center gap-3"
            >
              <img
                src={logo}
                alt="AI Fashion Logo"
                className="h-11 w-[62px] shrink-0 object-contain"
              />

              <div className="leading-tight">
                <h2 className="whitespace-nowrap text-[22px] font-black tracking-wide">
                  AI Fashion
                </h2>

                <p className="whitespace-nowrap text-[9px] font-medium text-[#ead9c8]">
                  Personal Stylist &amp; Smart Fashion Store
                </p>
              </div>
            </Link>

            <p className="max-w-[290px] text-[13px] leading-6 text-[#e6d5c5]">
              A smart fashion platform that combines AI styling,
              virtual try-on, and size recommendations for a
              personalized shopping experience.
            </p>

            {/* Social Links */}
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleSocialClick}
                aria-label="YouTube"
                className={socialLinkClass}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleSocialClick}
                aria-label="Instagram"
                className={socialLinkClass}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle
                    cx="17.5"
                    cy="6.5"
                    r="0.75"
                    fill="currentColor"
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleSocialClick}
                aria-label="Facebook"
                className={`${socialLinkClass} text-sm font-bold`}
              >
                f
              </button>

              <button
                type="button"
                onClick={handleSocialClick}
                aria-label="TikTok"
                className={`${socialLinkClass} text-[15px] font-bold`}
              >
                ♪
              </button>

              <button
                type="button"
                onClick={handleSocialClick}
                aria-label="X"
                className={`${socialLinkClass} text-sm`}
              >
                𝕏
              </button>
            </div>
            {socialStatus && (
              <p role="status" className="mt-2 text-xs text-[#e7bd7d]">
                {socialStatus}
              </p>
            )}
          </div>

          {/* Shop */}
          <div>
            <h3 className="mb-4 text-[14px] font-bold">
              Shop
            </h3>

            <div className="flex flex-col gap-2.5">
              {shopLinks.map(([label, to]) => (
                <FooterLink key={label} to={to}>
                  {label}
                </FooterLink>
              ))}
            </div>
          </div>

          {/* AI Stylist */}
          <div>
            <h3 className="mb-4 text-[14px] font-bold">
              AI Stylist
            </h3>

            <div className="flex flex-col gap-2.5">
              {stylistLinks.map(([label, to]) => (
                <FooterLink key={label} to={to}>
                  {label}
                </FooterLink>
              ))}
            </div>
          </div>

          {/* Company */}
          <div>
            <h3 className="mb-4 text-[14px] font-bold">
              Company
            </h3>

            <div className="flex flex-col gap-2.5">
              {companyLinks.map(([label, to]) => (
                <FooterLink key={label} to={to}>
                  {label}
                </FooterLink>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-[14px] font-bold">
              Contact Us
            </h3>

            <div className="flex flex-col gap-3">
              <a
                href="tel:+923001234567"
                className={contactLinkClass}
              >
                <Phone size={16} />
                <span>+92 300 1234567</span>
              </a>

              <a
                href="mailto:support@aifashion.pk"
                className={contactLinkClass}
              >
                <Mail size={16} />
                <span>support@aifashion.pk</span>
              </a>

              <div className="flex items-center gap-3 text-[13px] text-[#f0e4d8]">
                <MapPin size={16} />
                <span>Bahawalpur, Pakistan</span>
              </div>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 border-t border-[#8b6b4d]/50 pt-5 text-center">
          <p className="text-[11px] text-[#cdb9a5]">
            © {new Date().getFullYear()} AI Fashion. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

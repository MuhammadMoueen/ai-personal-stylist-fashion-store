
import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";

import newsletterBg from "../../assets/images/home/newsletter/newsletter-bg.webp";

function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setStatus(
      "Newsletter signup is not connected yet. Your email has not been submitted."
    );
  };

  return (
    <section
      className="relative flex min-h-[210px] w-full items-center justify-center overflow-hidden px-4 py-8 sm:min-h-[220px] sm:px-6 lg:min-h-[240px]"
    >
      <img
        src={newsletterBg}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Background Overlay */}
      <div className="absolute inset-0 bg-[#6b4228]/20" aria-hidden="true" />

      {/* Newsletter Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[850px] flex-col items-center text-center">
        <h2
          className="font-display text-[30px] font-bold leading-tight text-white sm:text-[36px] lg:text-[40px]"
        >
          Stay in Style
        </h2>

        <p className="mt-2 max-w-[650px] text-[13px] leading-relaxed text-white/90 sm:text-[15px]">
          Subscribe to get the latest collections, exclusive offers
          and fashion tips.
        </p>

        {/* Email Subscription Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 flex w-full max-w-[520px] items-center overflow-hidden rounded-full border border-white/80 bg-[#fffaf5] p-1 shadow-sm"
        >
          <Mail
            size={19}
            className="ml-3 shrink-0 text-[#78502e]"
          />

          <input
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setStatus("");
            }}
            placeholder="Enter your email address"
            required
            className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[12px] text-[#3d2818] outline-none placeholder:text-[#75685d] sm:text-[14px]"
          />

          <button
            type="submit"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#4a2b12] px-4 py-2.5 text-[12px] font-semibold text-white transition-colors duration-200 hover:bg-[#6b4228] sm:px-7 sm:text-[14px]"
          >
            Subscribe

            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </button>
        </form>

        {status && (
          <p role="status" className="mt-3 text-sm text-white">
            {status}
          </p>
        )}
      </div>
    </section>
  );
}

export default NewsletterSection;

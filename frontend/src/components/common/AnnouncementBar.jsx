import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const announcements = [
  { message: "Discover your style with AI", to: "/ai-stylist" },
  { message: "Find your fit with AI size guidance", to: "/size-recommendations" },
  { message: "Explore personalized outfit ideas", to: "/ai-stylist" },
  { message: "Shop the styles you love", to: "/products" },
];

const ROTATION_INTERVAL = 6500;

function AnnouncementBar() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);

    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % announcements.length);
    }, ROTATION_INTERVAL);

    return () => window.clearInterval(intervalId);
  }, [paused, reducedMotion]);

  const announcement = announcements[activeIndex];

  return (
    <aside
      aria-label="Store announcements"
      className="relative isolate h-11 overflow-hidden bg-gradient-to-r from-[#f3e8d8] via-[#fff8ed] to-[#f3e8d8] text-[#4c321d] transition-colors duration-300 hover:from-[#efe0cc] hover:via-[#fbf0df] hover:to-[#efe0cc] motion-reduce:transition-none sm:h-9"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px origin-center animate-announcement-accent bg-gradient-to-r from-transparent via-[#b98748] to-transparent motion-reduce:animate-none"
      />
      <div className="flex h-full items-center justify-center px-10">
        <Link
          to={announcement.to}
          aria-label={`${announcement.message} — explore`}
          className="group inline-flex max-w-full items-center justify-center gap-2 rounded-sm text-center text-[11px] font-semibold tracking-[0.025em] text-[#4c321d] transition-colors duration-300 hover:text-[#8a5a25] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8a5a25] motion-reduce:transition-none sm:text-xs"
        >
          <span
            key={announcement.message}
            className="line-clamp-2 animate-announcement-message-in motion-reduce:animate-none sm:line-clamp-1"
          >
            {announcement.message}
          </span>
          <ArrowRight
            size={13}
            aria-hidden="true"
            className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
          />
        </Link>
      </div>
    </aside>
  );
}

export default AnnouncementBar;

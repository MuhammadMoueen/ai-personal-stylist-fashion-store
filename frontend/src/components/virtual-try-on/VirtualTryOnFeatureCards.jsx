import { Ruler, Shirt, Star } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  {
    title: "AI Outfit Recommendations",
    description: "Get personalized outfit suggestions for your style.",
    icon: Star,
    href: "/ai-stylist",
  },
  {
    title: "Virtual Try-On",
    description: "Explore local sample looks; AI processing is not connected yet.",
    icon: Shirt,
    href: "#try-on-workspace",
  },
  {
    title: "AI Size Recommendations",
    description: "Enter your measurements and find your best fit.",
    icon: Ruler,
    href: "/size-recommendations",
  },
];

function VirtualTryOnFeatureCards() {
  return (
    <section
      aria-label="Explore AI fashion features"
      className="mx-auto grid w-full max-w-[1400px] gap-3 px-5 py-5 sm:px-7 md:grid-cols-3 lg:px-10"
    >
      {features.map(({ title, description, icon: Icon, href }) => {
        const content = (
          <>
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-[#f0ddc7] bg-[#fff3e1] text-[#704316]">
              <Icon size={31} strokeWidth={1.7} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-extrabold text-[#21170f]">
                {title}
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-[#473527] sm:text-xs">
                {description}
              </span>
            </span>
          </>
        );
        const className =
          "flex min-h-[90px] items-center gap-3 rounded-[20px] border border-[#f1e2d4] bg-[#f9ede2] px-4 py-3 transition hover:-translate-y-0.5 hover:border-[#ddc2a5] hover:bg-[#f6e6d7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316]";

        return href.startsWith("#") ? (
          <a key={title} href={href} className={className}>
            {content}
          </a>
        ) : (
          <Link key={title} to={href} className={className}>
            {content}
          </Link>
        );
      })}
    </section>
  );
}

export default VirtualTryOnFeatureCards;

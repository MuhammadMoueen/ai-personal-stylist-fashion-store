import {
  ArrowRight,
  ChevronRight,
  Home,
  Shirt,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import heroBackground from "../../assets/Model/AI-Recommendations/hero-section/Hero Background.webp";
import heroModel from "../../assets/Model/AI-Recommendations/hero-section/Hero Section Pic.webp";

const highlights = [
  {
    icon: Shirt,
    title: "Personalized Outfits",
    description: "AI-curated looks for your style",
  },
  {
    icon: Shirt,
    title: "Occasion Based",
    description: "Outfits for work, party, travel & more",
  },
  {
    icon: Sparkles,
    title: "Complete Look",
    description: "Matching clothes, shoes & accessories",
  },
];

function RecommendationHero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#f3dfca]">
      <img
        src={heroBackground}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff8f1]/90 via-[#fff8f1]/45 to-[#f4d8bd]/35"
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-7">
        <nav
          aria-label="Breadcrumb"
          className="flex min-h-11 flex-wrap items-center gap-1.5 pt-1 text-[11px] font-medium text-[#302319] sm:text-xs"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-sm hover:text-[#a66b24] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a66b24]"
          >
            <Home size={13} aria-hidden="true" />
            Home
          </Link>
          <ChevronRight size={13} className="text-[#805b38]" aria-hidden="true" />
          <span>AI Stylist</span>
          <ChevronRight size={13} className="text-[#805b38]" aria-hidden="true" />
          <span aria-current="page">AI Outfitter Recommendations</span>
        </nav>

        <div className="grid items-center gap-4 pb-6 pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(230px,0.82fr)] sm:pb-7 lg:min-h-[252px] lg:grid-cols-[minmax(0,1.08fr)_minmax(250px,0.82fr)_minmax(280px,0.95fr)] lg:gap-5 lg:py-4">
          <div className="relative z-10 max-w-[470px] py-3 sm:py-5 lg:py-4">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#fce8ce]/95 px-3 py-1.5 text-[11px] font-bold text-[#5f3b1e] sm:text-xs">
              <Sparkles size={15} aria-hidden="true" />
              AI Outfitter Recommendations
            </p>
            <h1 className="mt-4 max-w-[510px] font-display text-[clamp(34px,5vw,50px)] font-bold leading-[0.98] tracking-[-1.4px] text-[#51371e]">
              Get AI-Powered Outfit Suggestions
            </h1>
            <p className="mt-3 max-w-[410px] text-[13px] leading-[1.55] text-[#2e241a] sm:text-sm">
              Tell us your style, occasion, and preferences, and our AI will
              create personalized outfit recommendations just for you.
            </p>
          </div>

          <div className="relative mx-auto h-[225px] w-full max-w-[340px] sm:order-none sm:h-[250px] lg:h-[265px]">
            <img
              src={heroModel}
              alt="Model wearing a caramel jacket and black turtleneck"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-contain object-bottom"
            />
          </div>

          <div className="grid gap-2.5 sm:col-span-2 sm:grid-cols-3 lg:col-span-1 lg:grid-cols-1">
            {highlights.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-white/55 bg-[#fff9f0]/85 px-4 py-3 shadow-[0_4px_14px_rgba(83,49,22,0.06)] backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none"
              >
                <Icon
                  size={28}
                  strokeWidth={1.7}
                  className="shrink-0 text-[#79501e]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block font-display text-[15px] font-bold leading-tight text-[#291d14]">
                    {title}
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-[#493727]">
                    {description}
                  </span>
                </span>
                <ArrowRight
                  size={14}
                  className="ml-auto hidden shrink-0 text-[#8d622f] lg:block"
                  aria-hidden="true"
                />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default RecommendationHero;

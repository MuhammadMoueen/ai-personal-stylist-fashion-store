
import {
  Sparkles,
  Shirt,
  Ruler,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const aiFeatures = [
  {
    icon: Sparkles,
    title: "AI Outfit",
    secondTitle: "Recommendations",
    description:
      "Get personalized outfit combinations for every occasion.",
    link: "/ai-stylist",
  },
  {
    icon: Shirt,
    title: "Virtual Try-On",
    secondTitle: "",
    description:
      "Upload your photo and see how the clothing looks on you instantly.",
    link: "/virtual-try-on",
  },
  {
    icon: Ruler,
    title: "AI Size",
    secondTitle: "Recommendations",
    description:
      "Enter your measurements and get the best size for a perfect fit.",
    link: "/size-recommendations",
  },
];

function AIExperience() {
  return (
    <section
      id="ai-experience"
      className="w-full overflow-hidden bg-[#68472d] text-white"
    >
      <div className="mx-auto grid w-full max-w-[1920px] grid-cols-1 items-center gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[minmax(0,1.05fr)_repeat(3,minmax(0,1fr))] lg:gap-5 lg:px-14 lg:py-12 xl:gap-6 xl:px-16">

        {/* Section Introduction */}
        <div className="max-w-[390px]">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[1.8px] text-[#f4d6a7] sm:text-xs">
            Smart Fashion Technology
          </p>

          <h2
            className="font-display text-[30px] font-bold leading-[1.12] tracking-[-0.8px] text-[#fff8ef] sm:text-[36px] lg:text-[32px] xl:text-[38px]"
          >
            Our AI-Powered
            <br />
            Fashion Experience
          </h2>

          <p className="mt-4 max-w-[340px] text-[13px] leading-[1.7] text-[#f2e3d4] sm:text-[15px]">
            Smarter, more personal and more confident shopping with AI.
          </p>

          <Link
            to="/ai-stylist"
            className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold text-[#f8dfb8] transition-colors hover:text-white sm:text-[13px]"
          >
            Explore AI Styling
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* AI Feature Cards */}
        {aiFeatures.map(
          ({ icon: Icon, title, secondTitle, description, link }) => (
            <Link
              key={title}
              to={link}
              className="group flex min-h-[178px] flex-col rounded-[20px] border border-[#f5dfc8]/40 bg-[#f9e8d6] p-5 text-[#2f2015] shadow-[0_4px_12px_rgba(30,15,5,0.10)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#fff0df] hover:shadow-[0_10px_24px_rgba(30,15,5,0.18)] sm:min-h-[190px] sm:p-6 lg:min-h-[210px] lg:p-5 xl:min-h-[220px] xl:p-6"
            >
              {/* Icon */}
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#f2d4a4] text-[#68451f] sm:h-11 sm:w-11">
                <Icon
                  size={23}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>

              {/* Title */}
              <h3 className="text-[17px] font-extrabold leading-[1.2] tracking-[-0.3px] text-[#21170f] sm:text-[18px]">
                {title}
                {secondTitle && (
                  <>
                    <br />
                    {secondTitle}
                  </>
                )}
              </h3>

              {/* Description */}
              <p className="mt-2 text-[12px] leading-[1.55] text-[#4b3929] sm:text-[13px]">
                {description}
              </p>

              {/* Card Link Indicator */}
              <div className="mt-auto flex justify-end pt-3">
                <ArrowRight
                  size={17}
                  className="text-[#68451f] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </div>
            </Link>
          )
        )}
      </div>
    </section>
  );
}

export default AIExperience;

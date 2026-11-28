import {
  ArrowRight,
  Ruler,
  Shirt,
  ShoppingCart,
  Sparkles,
  UserRound,
} from "lucide-react";

const steps = [
  {
    icon: UserRound,
    title: "Create Account",
    description: "Sign up and set up your style profile.",
  },
  {
    icon: Sparkles,
    title: "Get AI Suggestions",
    description: "Receive outfit ideas based on your style.",
  },
  {
    icon: Shirt,
    title: "Try Before You Buy",
    description: "Use Virtual Try-On to see the look on you.",
  },
  {
    icon: Ruler,
    title: "Find Your Size",
    description: "Get AI-based size recommendations.",
  },
  {
    icon: ShoppingCart,
    title: "Shop with Confidence",
    description: "Add to cart and place your order easily.",
  },
];

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="w-full bg-[#fff9f2] py-8 sm:py-9 lg:py-10"
    >
      <div className="mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-14 xl:px-16">
        {/* Section heading */}
        <div className="mb-5 sm:mb-6">
          <h2
            className="font-display text-[28px] font-bold leading-tight tracking-[-0.7px] text-[#21170f] sm:text-[32px] lg:text-[34px]"
          >
            How It Works?
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#302319] sm:text-[15px]">
            Get your perfect look in just a few simple steps.
          </p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-4">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <div
              key={title}
              className="relative flex min-w-0 items-center lg:block"
            >
              {/* Step card */}
              <article className="relative flex min-h-[126px] w-full flex-col items-center justify-center rounded-[18px] border border-[#efe2d6] bg-[#fffaf5]/70 px-4 pb-4 pt-8 text-center shadow-[0_1px_3px_rgba(80,45,20,0.03)] sm:min-h-[132px] lg:min-h-[116px] lg:px-3 lg:pb-3 lg:pt-8">
                {/* Icon circle */}
                <div className="absolute -top-[17px] flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#ffe7b9] text-[#65421d]">
                  <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
                </div>

                <h3 className="text-[13px] font-extrabold leading-[1.25] text-[#21170f] sm:text-[14px]">
                  {title}
                </h3>
                <p className="mt-1 max-w-[210px] text-[12px] leading-[1.4] text-[#302319] sm:text-[13px]">
                  {description}
                </p>
              </article>

              {/* Connecting arrow between cards on desktop */}
              {index < steps.length - 1 && (
                <div
                  className="pointer-events-none absolute -right-[17px] top-1/2 z-10 hidden -translate-y-1/2 text-[#8b6b4c] lg:flex"
                  aria-hidden="true"
                >
                  <ArrowRight size={21} strokeWidth={1.8} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;

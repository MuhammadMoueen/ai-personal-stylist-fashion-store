import { ArrowRight, Sparkles, Shirt, Upload } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "1. Upload Your Photo",
    description: "Use a clear, front-facing photo.",
  },
  {
    icon: Shirt,
    title: "2. Choose Outfits",
    description: "Browse and select styles you want to try.",
  },
  {
    icon: Sparkles,
    title: "3. Explore a Preview",
    description: "View local sample looks; AI processing is not connected yet.",
  },
];

function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="mx-auto w-full max-w-[1400px] px-5 pb-4 pt-7 sm:px-7 sm:pt-9 lg:px-10"
    >
      <div className="text-center">
        <h2
          id="how-it-works-heading"
          className="font-display text-[25px] font-bold leading-tight text-[#322116] sm:text-[30px]"
        >
          How AI Virtual Try-On Works?
        </h2>
        <p className="mt-1 text-xs text-[#493727] sm:text-sm">
          Get your perfect look in just 3 simple steps.
        </p>
      </div>

      <div className="mt-5 grid gap-2 rounded-[20px] bg-[#f8e9dc] p-3 sm:p-4 md:grid-cols-3 md:gap-4 lg:px-6">
        {steps.map(({ icon: Icon, title, description }, index) => (
          <div
            key={title}
            className="relative flex min-h-[76px] items-center gap-3 rounded-2xl px-2 py-2 sm:gap-4 sm:px-3"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[#f1ddc6] bg-[#fff4e5] text-[#704316] shadow-sm sm:h-16 sm:w-16">
              <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-extrabold text-[#21170f] sm:text-sm">
                {title}
              </span>
              <span className="mt-1 block max-w-[190px] text-[11px] leading-snug text-[#473527] sm:text-xs">
                {description}
              </span>
            </span>
            {index < steps.length - 1 && (
              <ArrowRight
                size={23}
                strokeWidth={1.6}
                className="ml-auto hidden shrink-0 text-[#9c7044] md:block"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default HowItWorks;

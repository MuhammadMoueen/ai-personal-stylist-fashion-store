import { ArrowRight, Cpu, Ruler, Shirt } from "lucide-react";

const steps = [
  {
    number: "1",
    icon: Ruler,
    title: "Enter Measurements",
    description: "Provide your height, weight and body measurements.",
  },
  {
    number: "2",
    icon: Cpu,
    title: "Measurement Rules",
    description: "The service compares measurements with its supported size ranges.",
  },
  {
    number: "3",
    icon: Shirt,
    title: "Get Your Size",
    description: "Receive an accurate size recommendation instantly.",
  },
];

function SizeRecommendationHowItWorks() {
  return (
    <section className="grid bg-[#fffaf6] lg:min-h-[214px] lg:grid-cols-[390px_minmax(0,1fr)]">
      <div className="flex min-h-[172px] flex-col justify-center bg-[#713f1d] px-7 py-7 text-[#fff7ec] sm:px-10 lg:min-h-0 lg:px-[50px]">
        <h2 className="font-display text-[34px] font-bold leading-tight sm:text-[38px]">
          How It Works?
        </h2>
        <p className="mt-3 text-[14px] leading-relaxed sm:text-[15px]">
          Get a size estimate in 3 simple steps.
        </p>
      </div>

      <div className="grid items-center gap-4 px-5 py-6 sm:px-8 md:grid-cols-3 lg:gap-5 lg:px-8 xl:px-11">
        {steps.map(({ number, icon: Icon, title, description }, index) => (
          <div key={number} className="relative">
            <article className="flex min-h-[132px] items-center gap-3 rounded-[22px] border border-[#eee2d4] bg-[#fffaf5]/90 px-4 py-4 shadow-[0_3px_12px_rgba(71,45,24,.05)] sm:min-h-[148px] sm:px-5">
              <span className="relative grid h-[62px] w-[62px] shrink-0 place-items-center rounded-full bg-[#fbeddc] text-[#704316] sm:h-[70px] sm:w-[70px]">
                <Icon size={34} strokeWidth={1.7} aria-hidden="true" />
                <span className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-[#704316] text-[14px] font-extrabold text-white">
                  {number}
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-[14px] font-extrabold text-[#2d2117] sm:text-[15px]">
                  {title}
                </h3>
                <p className="mt-1 text-[12px] leading-[1.45] text-[#513d2b] sm:text-[13px]">
                  {description}
                </p>
              </div>
            </article>

            {index < steps.length - 1 && (
              <ArrowRight
                size={24}
                strokeWidth={2}
                className="absolute -right-5 top-1/2 z-10 hidden -translate-y-1/2 text-[#704316] md:block"
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export default SizeRecommendationHowItWorks;

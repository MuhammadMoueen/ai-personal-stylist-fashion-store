import {
  Shirt,
  Target,
  Undo2,
} from "lucide-react";
import heroBackground from "../../assets/Model/AI  Size Recommendation/Warm Sunlit Cream Wall with Plant Shadow.webp";
import modelImage from "../../assets/Model/AI  Size Recommendation/AI Size Recommendation Model.webp";

const benefits = [
  {
    icon: Target,
    title: "Accurate & Personalized",
    description: "AI-powered size suggestions",
  },
  {
    icon: Undo2,
    title: "Reduced Returns",
    description: "Choose the right size the first time",
  },
  {
    icon: Shirt,
    title: "Better Fit",
    description: "A more comfortable and confident look",
  },
];

function SizeRecommendationHero({ formCard }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#f2dfc9]">
      <img
        src={heroBackground}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,249,242,.82)_0%,rgba(255,245,234,.42)_38%,rgba(255,246,236,.08)_67%,rgba(255,249,242,.34)_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid max-w-[1536px] items-stretch gap-5 px-5 py-8 sm:px-8 lg:px-8 xl:min-h-[680px] xl:grid-cols-[minmax(300px,.74fr)_minmax(340px,1.06fr)_minmax(400px,1fr)] xl:gap-3 xl:px-[4.75%] xl:py-0">
        <div className="relative z-20 flex min-w-0 flex-col justify-center py-2 xl:py-8">
          <p className="text-[13px] font-extrabold uppercase tracking-[.8px] text-[#713f1d]">
            AI SIZE RECOMMENDATION
          </p>
          <h1 className="mt-4 max-w-[390px] font-display text-[46px] font-bold leading-[.96] tracking-[-1.8px] text-[#332116] sm:text-[52px] lg:text-[48px] xl:text-[58px]">
            Find Your
            <br />
            Perfect Size
            <br />
            with AI
          </h1>
          <p className="mt-5 max-w-[370px] text-[14px] leading-[1.55] text-[#34271d] sm:text-[15px]">
            Get an accurate size recommendation based on your body measurements,
            fit preference, and garment type.
          </p>

          <div className="mt-5 grid gap-2">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article
                key={title}
                className="flex min-h-[72px] items-center gap-3 rounded-[22px] border border-white/45 bg-[#fffaf3]/65 px-3 py-2 shadow-[0_3px_12px_rgba(87,54,30,.04)] backdrop-blur-[2px] sm:px-4"
              >
                <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full bg-[#fff0dc] text-[#6d421f] sm:h-[64px] sm:w-[64px]">
                  <Icon size={30} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-[13px] font-extrabold text-[#21170f] sm:text-[14px]">
                    {title}
                  </h2>
                  <p className="mt-0.5 text-[11px] leading-tight text-[#51402f] sm:text-[12px]">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="relative z-10 hidden min-h-[650px] items-end justify-center xl:flex xl:min-h-[680px]">
          <img
            src={modelImage}
            alt="Model illustration with bust, waist, and hips measurement rings and labels"
            fetchPriority="high"
            decoding="async"
            className="absolute bottom-0 left-1/2 h-full max-h-[680px] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
          />
        </div>

        <div className="relative mx-auto h-[330px] w-full max-w-[600px] overflow-hidden sm:h-[430px] xl:hidden">
          <img
            src={modelImage}
            alt="Model illustration with bust, waist, and hips measurement rings and labels"
            decoding="async"
            className="absolute bottom-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
          />
        </div>

        <div className="relative z-30 flex min-w-0 items-center py-2 xl:py-8">
          {formCard}
        </div>
      </div>
    </section>
  );
}

export default SizeRecommendationHero;

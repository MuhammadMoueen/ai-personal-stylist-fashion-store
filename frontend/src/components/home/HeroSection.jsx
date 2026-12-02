
import {
  ArrowRight,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Shirt,
  Sparkles,
  Truck,
} from "lucide-react";

import heroBackground from "../../assets/images/home/hero-section/Sunlit Beige Interior with Plants.png";
import heroBackgroundWebp from "../../assets/images/home/hero-section/Sunlit Beige Interior with Plants.webp";
import heroBackground900 from "../../assets/images/home/hero-section/Sunlit Beige Interior with Plants-900.webp";
import heroBackground480 from "../../assets/images/home/hero-section/Sunlit Beige Interior with Plants-480.webp";
import heroModel from "../../assets/images/home/hero-section/Confident_Woman_in_Camel_Blazer-removebg-preview.png";
import heroModelWebp from "../../assets/images/home/hero-section/Confident_Woman_in_Camel_Blazer-removebg-preview.webp";

const heroBackgroundSrcSet = [
  `${heroBackground480} 480w`,
  `${heroBackground900} 900w`,
  `${heroBackgroundWebp} 1774w`,
].join(", ");

const aiFeatures = [
  {
    icon: Sparkles,
    title: "AI Outfit",
    secondTitle: "Recommendations",
    description: "Get personalized outfit combinations.",
  },
  {
    icon: Shirt,
    title: "Virtual Try-On",
    secondTitle: "",
    description: "See how clothes look on you.",
  },
  {
    icon: Ruler,
    title: "AI Size",
    secondTitle: "Recommendations",
    description: "Find your perfect size.",
  },
];

const shoppingBenefits = [
  { icon: Truck, label: "Fast Delivery" },
  { icon: ShieldCheck, label: "Secure Shopping" },
  { icon: RefreshCw, label: "Easy Returns" },
];

function HeroSection() {
  return (
    <section className="relative isolate w-full min-h-[420px] overflow-hidden bg-[#f5e4d5] lg:min-h-[520px]">

      <picture className="absolute inset-0 -z-[2] block h-full w-full">
        <source
          type="image/webp"
          srcSet={heroBackgroundSrcSet}
          sizes="100vw"
        />
        <img
          className="h-full w-full object-cover object-[center_42%]"
          src={heroBackground}
          alt=""
          width="1774"
          height="887"
          fetchPriority="high"
          decoding="async"
          aria-hidden="true"
        />
      </picture>

      {/* Background Overlay */}
      <div
        className="absolute inset-0 -z-[1] bg-[linear-gradient(90deg,rgba(248,233,220,.94)_0%,rgba(245,227,211,.72)_43%,rgba(245,227,211,.16)_76%,rgba(245,227,211,.04)_100%)]"
        aria-hidden="true"
      />

      {/* Main Container */}
      <div className="relative z-[1] mx-auto flex w-full max-w-[1920px] flex-col items-stretch gap-8 px-6 py-8 min-[900px]:px-10 min-[900px]:py-9 lg:grid lg:min-h-[520px] lg:grid-cols-[minmax(0,1fr)_270px] lg:items-center lg:gap-12 lg:px-16 lg:py-8 xl:gap-16 xl:px-24">

        {/* Left Content */}
        <div className="relative z-[1] w-full min-w-0 max-w-[480px]">

          <p className="mb-3 text-[12px] font-bold uppercase tracking-[1.4px] text-[#59391f]">
            Your AI Personal Stylist
          </p>

          <h1 className="m-0 font-display text-[clamp(36px,4vw,54px)] font-bold leading-[0.98] tracking-[-1.5px] text-[#3d2818] max-[639px]:text-[38px]">
            Discover Your
            <br />
            Perfect Style
          </h1>

          <p className="mt-4 w-full max-w-[410px] text-[14px] leading-[1.6] text-[#21170f] break-words max-[639px]:text-[13px]">
            An AI-powered fashion store that understands your style,
            recommends complete outfits, lets you try them virtually,
            and helps you find the right size.
          </p>

          {/* Buttons */}
          <div className="mt-5 flex flex-wrap items-center gap-3">

            <a
              href="#categories"
              className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] border border-[#593719] bg-[#593719] px-[22px] text-[13px] font-semibold text-white no-underline transition-colors duration-200 hover:bg-[#754c2a]"
            >
              Shop Now
              <ArrowRight size={16} />
            </a>

            <a
              href="#ai-experience"
              className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[11px] border border-[#6d4828] bg-white/45 px-[22px] text-[13px] font-semibold text-[#21170f] no-underline transition-colors duration-200 hover:bg-white/85"
            >
              <Sparkles size={17} />
              Get Styled by AI
            </a>

          </div>

          {/* Shopping Benefits */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 max-[639px]:gap-x-4 max-[639px]:gap-y-3">

            {shoppingBenefits.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="inline-flex items-center gap-[7px] whitespace-nowrap text-[11px] font-medium text-[#24180f]"
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </div>
            ))}

          </div>
        </div>

        <picture className="pointer-events-none absolute bottom-0 right-[8%] z-0 block max-h-full w-[min(58vw,920px)] max-[639px]:relative max-[639px]:right-auto max-[639px]:bottom-auto max-[639px]:-z-0 max-[639px]:-mx-[12.5%] max-[639px]:mb-0 max-[639px]:mt-[-4px] max-[639px]:h-[220px] max-[639px]:w-[125%] max-[639px]:max-h-none max-[639px]:max-w-none min-[640px]:max-[1023px]:absolute min-[640px]:max-[1023px]:top-7 min-[640px]:max-[1023px]:right-[-18%] min-[640px]:max-[1023px]:bottom-auto min-[640px]:max-[1023px]:w-[min(68vw,620px)] min-[640px]:max-[1023px]:max-h-none xl:right-[12%] xl:w-[min(70vw,920px)]">
          <source type="image/webp" srcSet={heroModelWebp} />
          <img
            className="h-full w-full object-contain object-right-bottom max-[639px]:object-[right_bottom]"
            src={heroModel}
            alt="Fashion model wearing a camel blazer"
            width="707"
            height="353"
            fetchPriority="high"
            decoding="async"
          />
        </picture>

        {/* Right Feature Cards */}
        <div className="relative z-[1] flex w-full min-w-0 flex-col gap-3 scroll-mt-[100px] min-[900px]:grid min-[900px]:grid-cols-3 lg:flex lg:flex-col max-[639px]:flex">

          {aiFeatures.map(
            ({ icon: Icon, title, secondTitle, description }) => (
              <article
                key={title}
                className="flex min-h-[88px] w-full items-center gap-[13px] rounded-[18px] border border-[rgba(234,213,192,.85)] bg-[rgba(255,240,223,.96)] px-4 py-[14px] shadow-[0_3px_8px_rgba(80,45,20,.08)] lg:min-h-[88px] lg:px-[14px] lg:py-3 max-[639px]:min-h-[82px] max-[639px]:rounded-[15px]"
              >

                <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-[#f9dfb3] text-[#65421d]">
                  <Icon
                    size={27}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">

                  <h2 className="m-0 text-[14px] font-extrabold leading-[1.2] text-[#111]">
                    {title}

                    {secondTitle && (
                      <>
                        <br />
                        {secondTitle}
                      </>
                    )}
                  </h2>

                  <p className="mt-[5px] text-[11px] leading-[1.4] text-[#24180f]">
                    {description}
                  </p>

                </div>
              </article>
            )
          )}

        </div>
      </div>

    </section>
  );
}

export default HeroSection;

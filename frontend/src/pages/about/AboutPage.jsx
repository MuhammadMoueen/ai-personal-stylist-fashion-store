import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Eye,
  Heart,
  Lightbulb,
  Play,
  Ruler,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Target,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import aboutStory from "../../assets/images/about/about-story.webp";
import aboutValues from "../../assets/images/about/about-values.webp";
import heroBackground from "../../assets/images/home/hero-section/Sunlit Beige Interior with Plants.webp";
import heroModel from "../../assets/images/home/hero-section/Confident_Woman_in_Camel_Blazer-removebg-preview.webp";

const statistics = [
  { icon: CalendarDays, value: "2026", label: "Founded" },
  { icon: UsersRound, value: "10K+", label: "Happy Customers" },
  { icon: ShoppingBag, value: "1K+", label: "Fashion Collections" },
];

const features = [
  {
    icon: Sparkles,
    title: "AI Personalization",
    description: "Get outfit recommendations tailored to your style.",
  },
  {
    icon: Shirt,
    title: "Virtual Try-On",
    description: "See how clothes look on you before you choose.",
  },
  {
    icon: Ruler,
    title: "Smart Size Guide",
    description: "Find your perfect fit with helpful size suggestions.",
  },
  {
    icon: ShieldCheck,
    title: "Trusted & Secure",
    description: "Enjoy a safe, reliable, and confident shopping experience.",
  },
];

const values = [
  {
    icon: Heart,
    title: "Customer First",
    description: "Your style, comfort, and satisfaction are our priority.",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description: "Using AI to make shopping smarter and easier.",
  },
  {
    icon: BadgeCheck,
    title: "Quality",
    description: "Curated, trend-focused, high-quality fashion.",
  },
  {
    icon: Check,
    title: "Trust",
    description: "A transparent and secure shopping experience.",
  },
];

function AboutPage() {
  const scrollToStory = (event) => {
    event.preventDefault();
    document.getElementById("our-story")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };

  return (
    <main className="min-h-screen flex-1 bg-[#fff9f2] text-[#21170f]">
      <section
        className="relative isolate min-h-[310px] overflow-hidden bg-[#f0d7c1] max-[760px]:min-h-[390px] max-[520px]:min-h-[470px]"
        aria-labelledby="about-hero-title"
      >
        <img
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_47%]"
          src={heroBackground}
          alt=""
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(255,246,237,0.96)_0%,rgba(255,242,228,0.88)_37%,rgba(255,242,228,0.24)_67%,rgba(255,242,228,0.02)_100%)] max-[520px]:bg-[linear-gradient(180deg,rgba(255,246,237,0.98)_0%,rgba(255,242,228,0.92)_47%,rgba(255,242,228,0.15)_100%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto flex min-h-[310px] w-[min(100%_-_48px,1240px)] items-center px-6 py-[34px] min-[1400px]:w-[min(100%_-_80px,1240px)] max-[760px]:min-h-[390px] max-[760px]:w-[min(100%_-_32px,600px)] max-[760px]:items-start max-[760px]:px-2 max-[760px]:py-8 max-[520px]:min-h-[470px] max-[520px]:w-[calc(100%_-_32px)] max-[520px]:px-0 max-[520px]:py-[26px]">
          <div className="relative z-[1] w-[min(48%,500px)] max-[760px]:w-[min(75%,430px)] max-[520px]:w-full">
            <p className="mb-[10px] text-[11px] font-bold uppercase leading-[1.4] tracking-[1.4px] text-[#815323]">
              About AI Fashion
            </p>
            <h1
              className="max-w-[520px] font-display text-[clamp(36px,4.2vw,56px)] font-bold leading-[1.02] tracking-[-1.6px] text-[#3d2818] max-[760px]:text-[clamp(35px,7vw,48px)] max-[520px]:max-w-[360px] max-[520px]:text-[clamp(34px,10vw,44px)]"
              id="about-hero-title"
            >
              Where Fashion Meets Artificial Intelligence
            </h1>
            <p className="mt-[13px] max-w-[410px] text-[14px] leading-[1.55] text-[#302319] max-[520px]:max-w-[330px] max-[520px]:text-[13px]">
              We combine the power of AI with the latest fashion trends to give
              you a smarter, more personal, and more confident shopping
              experience.
            </p>
            <div className="mt-[18px] flex flex-wrap gap-[10px]">
              <Link
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-transparent px-5 text-[13px] font-semibold transition-all duration-200 hover:-translate-y-px focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#c99545] focus-visible:outline-offset-[3px] active:translate-y-0 motion-reduce:transition-none bg-[#704316] text-white hover:bg-[#8a5827]"
                to="/products"
              >
                Shop Now <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#78502d] px-5 text-[13px] font-semibold text-[#302319] transition-all duration-200 hover:-translate-y-px hover:bg-[#fff9f2] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#c99545] focus-visible:outline-offset-[3px] active:translate-y-0 motion-reduce:transition-none bg-[#fff9f2]/55"
                href="#our-story"
                onClick={scrollToStory}
              >
                <Play size={16} aria-hidden="true" /> Watch Our Story
              </a>
            </div>
          </div>
          <img
            className="pointer-events-none absolute bottom-0 right-[7%] max-h-full w-[min(46vw,590px)] object-contain object-[right_bottom] max-[760px]:right-[-13%] max-[760px]:top-7 max-[760px]:bottom-auto max-[760px]:w-[min(68vw,450px)] max-[760px]:max-h-none max-[520px]:right-[-9%] max-[520px]:w-[86vw] max-[520px]:max-h-[54%]"
            src={heroModel}
            alt="Model wearing a camel blazer"
            fetchPriority="high"
          />
        </div>
      </section>

      <div className="mx-auto w-[min(100%_-_48px,1240px)] max-[860px]:w-[min(100%_-_32px,600px)]">
        <section
          className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-[clamp(28px,5vw,64px)] scroll-mt-6 px-2 pt-7 pb-[26px] max-[860px]:grid-cols-1 max-[860px]:gap-[22px] max-[860px]:px-0 max-[520px]:pt-5 max-[520px]:pb-5"
          id="our-story"
          aria-labelledby="our-story-title"
        >
          <img
            className="block aspect-[1.55] w-full rounded-[19px] object-cover shadow-[0_12px_30px_rgba(83,49,22,0.11)] max-[760px]:aspect-[1.7]"
            src={aboutStory}
            alt="A warm boutique display of carefully selected clothing"
            decoding="async"
          />
          <div>
            <p className="mb-[7px] text-[11px] font-bold uppercase leading-[1.4] tracking-[1.4px] text-[#815323]">
              A smarter way to shop
            </p>
            <h2
              className="font-display text-[clamp(30px,3.2vw,40px)] font-bold leading-[1.12] tracking-[-0.8px] text-[#23170f]"
              id="our-story-title"
            >
              Our Story
            </h2>
            <p className="mt-[11px] text-[14px] leading-[1.65] text-[#34271e]">
              AI Fashion was created with a simple idea — to make fashion
              shopping easier, smarter, and more personalized for everyone. We
              use artificial intelligence to understand your style, recommend
              the perfect outfits, and help you find the right size, all in one
              place.
            </p>
            <div className="mt-[18px] grid grid-cols-3 max-[520px]:mt-4">
              {statistics.map(({ icon: Icon, value, label }, index) => (
                <div
                  className={`flex min-w-0 flex-col items-center gap-1 px-[10px] text-center text-[#87531f] max-[520px]:px-[5px] ${
                    index > 0 ? "border-l border-[#ead8c7]" : ""
                  }`}
                  key={label}
                >
                  <Icon
                    className="max-[520px]:h-6 max-[520px]:w-6"
                    size={28}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <strong className="text-[19px] leading-[1.2] text-[#21170f] max-[520px]:text-[17px]">
                    {value}
                  </strong>
                  <span className="text-[12px] leading-[1.35] text-[#34271e] max-[520px]:text-[10px]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          className="grid grid-cols-2 overflow-hidden rounded-[18px] bg-[#f4e3d4] max-[520px]:grid-cols-1"
          aria-label="Our mission and vision"
        >
          <article className="flex min-h-[112px] items-center gap-[22px] bg-[#704b2c] px-[clamp(22px,4vw,48px)] py-[22px] text-[#fff9f2] max-[760px]:gap-[15px] max-[760px]:p-5 max-[520px]:min-h-[104px] max-[520px]:p-[18px]">
            <Target
              className="w-12 shrink-0 max-[760px]:w-[38px]"
              size={48}
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div>
              <h2 className="mb-[5px] font-display text-[25px] leading-[1.15] text-[#fff8f0] max-[760px]:text-[22px]">
                Our Mission
              </h2>
              <p className="max-w-[430px] text-[13px] leading-[1.5]">
                To make fashion simple, smart and accessible for everyone with
                the power of AI.
              </p>
            </div>
          </article>
          <article className="flex min-h-[112px] items-center gap-[22px] px-[clamp(22px,4vw,48px)] py-[22px] text-[#291d14] max-[760px]:gap-[15px] max-[760px]:p-5 max-[520px]:min-h-[104px] max-[520px]:p-[18px]">
            <Eye
              className="w-12 shrink-0 text-[#87531f] max-[760px]:w-[38px]"
              size={48}
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div>
              <h2 className="mb-[5px] font-display text-[25px] leading-[1.15] max-[760px]:text-[22px]">
                Our Vision
              </h2>
              <p className="max-w-[430px] text-[13px] leading-[1.5]">
                To be the leading AI-powered fashion platform that understands
                every person’s unique style.
              </p>
            </div>
          </article>
        </section>

        <section className="px-1 pt-6 pb-[26px] max-[520px]:pt-[22px] max-[520px]:pb-[22px]" aria-labelledby="features-title">
          <div className="mb-[14px] text-center">
            <p className="mb-[5px] text-[11px] font-bold uppercase leading-[1.4] tracking-[1.4px] text-[#815323]">
              Style, made personal
            </p>
            <h2
              className="font-display text-[clamp(30px,3.2vw,40px)] font-bold leading-[1.12] tracking-[-0.8px] text-[#23170f]"
              id="features-title"
            >
              Why Choose AI Fashion?
            </h2>
          </div>
          <div className="grid grid-cols-4 gap-[14px] max-[860px]:grid-cols-2 max-[520px]:gap-[10px]">
            {features.map(({ icon: Icon, title, description }) => (
              <article
                className="flex min-h-[148px] flex-col items-center justify-center rounded-[17px] border border-[rgba(228,207,187,0.7)] bg-[linear-gradient(145deg,#f8eadc,#f4e4d7)] px-4 py-[18px] text-center text-[#86551f] transition-[transform,box-shadow] duration-200 hover:-translate-y-[3px] hover:shadow-[0_10px_24px_rgba(83,49,22,0.1)] max-[520px]:min-h-[145px] max-[520px]:px-[10px] max-[520px]:py-[15px] motion-reduce:transition-none"
                key={title}
              >
                <Icon size={36} strokeWidth={1.7} aria-hidden="true" />
                <h3 className="mt-2 mb-[3px] text-[14px] font-bold text-[#21170f] max-[520px]:text-[13px]">
                  {title}
                </h3>
                <p className="max-w-[230px] text-[12px] leading-[1.45] text-[#34271e] max-[520px]:text-[11px]">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="grid grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] items-center gap-[clamp(28px,5vw,64px)] px-2 pb-7 max-[860px]:grid-cols-1 max-[860px]:gap-[22px] max-[860px]:px-0 max-[520px]:pb-[22px]"
          aria-labelledby="values-title"
        >
          <div>
            <p className="mb-[7px] text-[11px] font-bold uppercase leading-[1.4] tracking-[1.4px] text-[#815323]">
              What matters to us
            </p>
            <h2
              className="font-display text-[clamp(30px,3.2vw,40px)] font-bold leading-[1.12] tracking-[-0.8px] text-[#23170f]"
              id="values-title"
            >
              Our Values
            </h2>
            <p className="mt-[11px] text-[14px] leading-[1.65] text-[#34271e]">
              The principles that guide everything we do.
            </p>
            <ul className="mt-[17px] grid list-none gap-[11px] p-0">
              {values.map(({ icon: Icon, title, description }) => (
                <li className="flex items-start gap-[11px]" key={title}>
                  <span className="mt-px grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-[#815323] text-[#fff9f2]">
                    <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-bold leading-[1.35] text-[#21170f]">
                      {title}
                    </h3>
                    <p className="mt-px text-[12px] leading-[1.45] text-[#34271e]">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <img
            className="block aspect-[1.74] w-full rounded-[22px] object-cover shadow-[0_12px_30px_rgba(83,49,22,0.1)] max-[860px]:order-first max-[520px]:aspect-[1.35]"
            src={aboutValues}
            alt="Thoughtfully arranged fashion in a warm boutique"
            loading="lazy"
            decoding="async"
          />
        </section>
      </div>

      <section
        className="relative overflow-hidden bg-[radial-gradient(ellipse_at_18%_110%,rgba(234,194,146,0.3),transparent_42%),linear-gradient(110deg,#9b704b_0%,#735033_50%,#503722_100%)] px-6 py-7 text-center text-[#fff9f2] before:pointer-events-none before:absolute before:top-[-50%] before:left-[-12%] before:h-[200%] before:w-[28%] before:rounded-[50%] before:border before:border-[#fff0de]/[0.12] before:content-[''] after:pointer-events-none after:absolute after:top-[-50%] after:right-[-12%] after:h-[200%] after:w-[28%] after:rounded-[50%] after:border after:border-[#fff0de]/[0.12] after:content-[''] max-[520px]:px-5 max-[520px]:py-[30px]"
        aria-labelledby="about-cta-title"
      >
        <div className="relative z-[1] mx-auto max-w-[700px]">
          <p className="mb-[6px] text-[11px] font-bold uppercase leading-[1.4] tracking-[1.4px] text-[#f2d5b3]">
            Your style, your story
          </p>
          <h2
            className="font-display text-[clamp(28px,3.5vw,40px)] font-bold leading-[1.15] tracking-[-0.7px]"
            id="about-cta-title"
          >
            Be Part of Our Fashion Journey
          </h2>
          <p className="mt-2 mb-4 text-[14px] leading-[1.5] text-[#fff1e2] max-[520px]:text-[13px]">
            Join thousands of fashion lovers who shop smarter with AI Fashion.
          </p>
          <Link
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-transparent bg-[#fff8ef] px-5 text-[13px] font-semibold text-[#352416] transition-all duration-200 hover:-translate-y-px hover:bg-[#f0dfcc] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#c99545] focus-visible:outline-offset-[3px] active:translate-y-0 motion-reduce:transition-none"
            to="/products"
          >
            Shop Now <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}

export default AboutPage;

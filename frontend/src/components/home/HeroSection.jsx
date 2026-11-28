
import {
  ArrowRight,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Shirt,
  Sparkles,
  Truck,
} from "lucide-react";

import heroBackground from "../../assets/images/home/hero-section/hero back.webp";
import heroModel from "../../assets/images/home/hero-section/hero pic.webp";
import "./HeroSection.css";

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
    <section className="fashion-hero">

      <img
        className="fashion-hero__background"
        src={heroBackground}
        alt=""
        fetchPriority="high"
        decoding="async"
        aria-hidden="true"
      />

      {/* Background Overlay */}
      <div
        className="fashion-hero__overlay"
        aria-hidden="true"
      />

      {/* Main Container */}
      <div className="fashion-hero__container">

        {/* Left Content */}
        <div className="fashion-hero__content">

          <p className="fashion-hero__eyebrow">
            Your AI Personal Stylist
          </p>

          <h1 className="fashion-hero__title font-display">
            Discover Your
            <br />
            Perfect Style
          </h1>

          <p className="fashion-hero__description">
            An AI-powered fashion store that understands your style,
            recommends complete outfits, lets you try them virtually,
            and helps you find the right size.
          </p>

          {/* Buttons */}
          <div className="fashion-hero__actions">

            <a
              href="#categories"
              className="fashion-hero__button fashion-hero__button--primary"
            >
              Shop Now
              <ArrowRight size={16} />
            </a>

            <a
              href="#ai-experience"
              className="fashion-hero__button fashion-hero__button--secondary"
            >
              <Sparkles size={17} />
              Get Styled by AI
            </a>

          </div>

          {/* Shopping Benefits */}
          <div className="fashion-hero__benefits">

            {shoppingBenefits.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="fashion-hero__benefit"
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </div>
            ))}

          </div>
        </div>

        <img
          className="fashion-hero__model"
          src={heroModel}
          alt="Fashion model wearing a camel blazer"
          fetchPriority="high"
          decoding="async"
        />

        {/* Right Feature Cards */}
        <div className="fashion-hero__features">

          {aiFeatures.map(
            ({ icon: Icon, title, secondTitle, description }) => (
              <article
                key={title}
                className="fashion-hero__feature-card"
              >

                <div className="fashion-hero__feature-icon">
                  <Icon
                    size={27}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>

                <div className="fashion-hero__feature-content">

                  <h2 className="fashion-hero__feature-title">
                    {title}

                    {secondTitle && (
                      <>
                        <br />
                        {secondTitle}
                      </>
                    )}
                  </h2>

                  <p className="fashion-hero__feature-description">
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

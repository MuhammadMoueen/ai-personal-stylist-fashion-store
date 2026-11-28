import logo from "../../../assets/images/logo/logo.webp";

function LoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[1000] grid place-items-center bg-[#fffaf6] p-6 text-[#4b2b12]"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center text-center">
        <div className="grid h-[120px] w-[120px] place-items-center">
          <img
            className="block h-auto w-28 origin-center animate-fashion-hanger-spin motion-reduce:animate-none"
            src={logo}
            alt=""
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-2 font-display text-[clamp(22px,5vw,27px)] font-bold leading-tight text-[#4b2b12]">
          AI Fashion
        </h1>
        <p className="mt-1.5 text-[clamp(11px,3vw,13px)] tracking-[0.02em] text-[#755e4b]">
          Personal Stylist &amp; Smart Fashion Store
        </p>

        <div className="mt-6 flex gap-[7px]" aria-hidden="true">
          <span className="h-[7px] w-[7px] animate-fashion-loader-pulse rounded-full bg-[#9a6a32] motion-reduce:animate-none" />
          <span className="h-[7px] w-[7px] animate-fashion-loader-pulse rounded-full bg-[#9a6a32] [animation-delay:150ms] motion-reduce:animate-none" />
          <span className="h-[7px] w-[7px] animate-fashion-loader-pulse rounded-full bg-[#9a6a32] [animation-delay:300ms] motion-reduce:animate-none" />
        </div>

        <span className="sr-only">Loading AI Fashion</span>
      </div>
    </div>
  );
}

export default LoadingScreen;

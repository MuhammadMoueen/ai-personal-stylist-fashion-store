import { useState } from "react";
import {
  ArrowRight,
  ScanLine,
  Sparkles,
  UserRound,
} from "lucide-react";
import { apiRequest } from "../../lib/apiClient.js";

const initialMeasurements = {
  height: "165",
  weight: "55",
  bust: "86",
  waist: "68",
  hips: "94",
};

const measurementFields = [
  { name: "height", label: "Height", unitName: "heightUnit", defaultUnit: "cm", units: ["cm", "in"] },
  { name: "weight", label: "Weight", unitName: "weightUnit", defaultUnit: "kg", units: ["kg", "lb"] },
  { name: "bust", label: "Bust", unitName: "bustUnit", defaultUnit: "cm", units: ["cm", "in"] },
  { name: "waist", label: "Waist", unitName: "waistUnit", defaultUnit: "cm", units: ["cm", "in"] },
  { name: "hips", label: "Hips", unitName: "hipsUnit", defaultUnit: "cm", units: ["cm", "in"] },
];

function SizeRecommendationForm() {
  const [gender, setGender] = useState("Women");
  const [measurements, setMeasurements] = useState(initialMeasurements);
  const [units, setUnits] = useState({
    heightUnit: "cm",
    weightUnit: "kg",
    bustUnit: "cm",
    waistUnit: "cm",
    hipsUnit: "cm",
  });
  const [fitPreference, setFitPreference] = useState("Regular");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMeasurementChange = (event) => {
    const { name, value } = event.target;
    setMeasurements((current) => ({ ...current, [name]: value }));
    setError("");
    setResult(null);
  };

  const handleUnitChange = (event) => {
    const { name, value } = event.target;
    setUnits((current) => ({ ...current, [name]: value }));
    setError("");
    setResult(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const missing = measurementFields.filter(
      ({ name }) => String(measurements[name]).trim() === "",
    );

    if (missing.length > 0) {
      setResult(null);
      setError(`Please enter ${missing.map(({ label }) => label.toLowerCase()).join(", ")}.`);
      return;
    }

    const invalid = measurementFields.find(({ name }) => {
      const value = Number(measurements[name]);
      return !Number.isFinite(value) || value <= 0;
    });

    if (invalid) {
      setResult(null);
      setError(`${invalid.label} must be a valid positive number.`);
      return;
    }

    setError("");
    setResult(null);
    setIsSubmitting(true);
    try {
      const response = await apiRequest("/ai/size-recommendation/", {
        method: "POST",
        body: {
          ...measurements,
          ...units,
          gender,
          fit: fitPreference,
        },
      });
      setResult(response);
    } catch (requestError) {
      setError(requestError.message || "Size recommendation could not be calculated.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-[30px] border border-white/80 bg-[#fffaf5]/90 px-5 py-6 shadow-[0_16px_38px_rgba(91,57,31,.16)] backdrop-blur-md sm:px-6 xl:px-8 xl:py-8"
      noValidate
    >
      <div className="flex items-start gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[18px] border border-[#e4d1b9] bg-[#fff2df] text-[#704316] sm:h-16 sm:w-16 xl:h-[78px] xl:w-[78px]">
          <ScanLine size={40} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-[25px] font-bold leading-tight text-[#302014] sm:text-[28px] xl:text-[30px]">
            Get Your Size
          </h2>
          <p className="mt-1 text-[12px] leading-[1.45] text-[#55422f] sm:text-[13px] xl:text-[14px]">
            Enter your measurements to receive a measurement-based size estimate.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3" role="group" aria-label="Gender">
        {["Women", "Men"].map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={gender === option}
            onClick={() => {
              setGender(option);
              setError("");
              setResult(null);
            }}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-full border text-[13px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] ${
              gender === option
                ? "border-[#704316] bg-[#704316] text-white"
                : "border-[#8a5e3d] bg-white text-[#4a3523] hover:bg-[#f7eade]"
            }`}
          >
            <UserRound size={20} strokeWidth={1.7} aria-hidden="true" />
            {option}
          </button>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 xl:gap-y-5">
        {measurementFields.map(({ name, label, unitName, units: fieldUnits }) => (
          <label
            key={name}
            className="grid min-w-0 grid-cols-[50px_minmax(0,1fr)] items-center gap-2 text-[12px] font-extrabold text-[#322316]"
          >
            {label}
            <span className="flex h-11 min-w-0 items-center rounded-[15px] border border-[#e1cdb8] bg-white pl-2 pr-1 transition-colors focus-within:border-[#704316] xl:h-12">
              <input
                type="number"
                name={name}
                value={measurements[name]}
                onChange={handleMeasurementChange}
                min="1"
                step="0.1"
                className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#322316] outline-none"
              />
              <select
                name={unitName}
                value={units[unitName]}
                onChange={handleUnitChange}
                aria-label={`${label} unit`}
                className="h-9 rounded-full border-0 bg-transparent px-1 text-[11px] font-semibold text-[#68472e] outline-none focus-visible:ring-2 focus-visible:ring-[#704316]"
              >
                {fieldUnits.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </span>
          </label>
        ))}
      </div>

      <fieldset className="mt-5 xl:mt-6">
        <legend className="text-[12px] font-extrabold text-[#322316]">
          Fit Preference
        </legend>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {["Fitted", "Regular", "Relaxed"].map((fit) => (
            <button
              key={fit}
              type="button"
              aria-pressed={fitPreference === fit}
              onClick={() => {
                setFitPreference(fit);
                setResult(null);
              }}
              className={`min-h-12 rounded-full border text-[12px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] xl:min-h-[50px] ${
                fitPreference === fit
                  ? "border-[#704316] bg-[#704316] text-white"
                  : "border-[#c6a98b] bg-white text-[#55412f] hover:bg-[#f7eade]"
              }`}
            >
              {fit}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[#dfad9e] bg-[#fff1ec] px-3 py-2 text-[12px] font-semibold text-[#8a3524]"
        >
          {error}
        </p>
      )}

      {result && (
        <div
          role="status"
          aria-live="polite"
          className="mt-3 rounded-xl border border-[#d7b58e] bg-[#fff1df] px-3 py-2.5 text-[#4c321c]"
        >
          <p className="text-[11px] font-bold uppercase tracking-[.5px]">
            Measurement-based estimate
          </p>
          <p className="mt-1 flex items-center gap-2 text-[13px] font-extrabold">
            <Sparkles size={16} aria-hidden="true" />
            Recommended size: {result.recommended_size}
          </p>
          <p className="mt-1 text-[10px] leading-tight text-[#74593f]">
            {result.explanation} Estimated confidence: {result.confidence}%.
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-5 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[13px] font-extrabold text-white shadow-[0_8px_20px_rgba(112,67,22,.22)] transition hover:bg-[#865326] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] disabled:cursor-not-allowed disabled:opacity-60 sm:text-[14px] xl:mt-7 xl:min-h-[60px]"
      >
        <Sparkles size={18} aria-hidden="true" />
        {isSubmitting ? "Calculating..." : "Get Size Recommendation"}
        {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
      </button>
    </form>
  );
}

export default SizeRecommendationForm;

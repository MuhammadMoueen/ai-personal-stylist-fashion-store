import {
  CalendarDays,
  ChevronDown,
  Layers3,
  Palette,
  Sparkles,
  Sun,
} from "lucide-react";

const fields = [
  {
    name: "occasion",
    label: "Occasion",
    icon: CalendarDays,
    options: ["Casual", "Office", "Party", "Formal", "Travel"],
  },
  {
    name: "style",
    label: "Style",
    icon: Layers3,
    options: ["Modern", "Classic", "Streetwear", "Relaxed"],
  },
  {
    name: "season",
    label: "Season",
    icon: Sun,
    options: ["Winter", "Spring", "Summer", "Autumn"],
  },
];

const colorOptions = [
  { name: "Brown", value: "#a66b24" },
  { name: "Black", value: "#151515" },
  { name: "Beige", value: "#f0ddc8" },
  { name: "Olive", value: "#68734b" },
];

function PreferenceSelect({ field, value, onChange }) {
  const { name, label, icon: Icon, options } = field;
  const id = `recommendation-${name}`;

  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-[11px] font-semibold text-[#302319] sm:text-xs"
      >
        {label}
      </label>
      <div className="relative flex h-10 items-center rounded-xl border border-[#e7d2be] bg-[#fffaf5]/90 px-3 text-[#543a20] transition-colors focus-within:border-[#a66b24] focus-within:ring-2 focus-within:ring-[#a66b24]/15">
        <Icon size={16} className="shrink-0" aria-hidden="true" />
        <select
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          className="h-full min-w-0 flex-1 appearance-none bg-transparent pl-2 pr-6 text-[12px] text-[#21170f] outline-none"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 text-[#614321]"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function RecommendationPreferences({
  preferences,
  onPreferenceChange,
  onSubmit,
  statusMessage,
}) {
  return (
    <section
      aria-labelledby="preferences-heading"
      className="relative z-10 mx-auto -mt-2 w-[calc(100%_-_24px)] max-w-[1188px] rounded-[22px] border border-[#efdfcf] bg-[#fffaf4]/95 p-4 shadow-[0_8px_24px_rgba(83,49,22,0.08)] backdrop-blur-sm sm:-mt-3 sm:w-[calc(100%_-_40px)] sm:p-5 lg:px-7 lg:py-5"
    >
      <h2
        id="preferences-heading"
        className="mb-4 flex items-center gap-2 font-display text-[20px] font-bold leading-tight text-[#362417] sm:text-[22px]"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#f8e6cd] text-[#8d5813]">
          <Sparkles size={16} aria-hidden="true" />
        </span>
        Tell Us What You Need
      </h2>

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(130px,1fr)_minmax(130px,1fr)_minmax(130px,1fr)_minmax(185px,1.25fr)_auto] lg:items-end lg:gap-4">
          {fields.map((field) => (
            <PreferenceSelect
              key={field.name}
              field={field}
              value={preferences[field.name]}
              onChange={onPreferenceChange}
            />
          ))}

          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-[11px] font-semibold text-[#302319] sm:text-xs">
              Color Preference
            </legend>
            <div className="flex h-10 items-center gap-2 rounded-xl border border-[#e7d2be] bg-[#fffaf5]/90 px-3">
              <Palette
                size={16}
                className="mr-1 shrink-0 text-[#543a20]"
                aria-hidden="true"
              />
              {colorOptions.map(({ name, value }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Choose ${name} color`}
                  aria-pressed={preferences.color === name}
                  onClick={() =>
                    onPreferenceChange({
                      target: { name: "color", value: name },
                    })
                  }
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] ${
                    preferences.color === name
                      ? "border-[#7b4b1f] ring-2 ring-[#a66b24]/35"
                      : "border-[#dbc7b2] hover:scale-105"
                  }`}
                  style={{ backgroundColor: value }}
                >
                  {preferences.color === name && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        name === "Black" || name === "Brown"
                          ? "bg-white"
                          : "bg-[#302319]"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#704316] px-5 text-[13px] font-bold text-white shadow-[0_4px_12px_rgba(83,49,22,0.15)] transition hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] active:translate-y-px motion-reduce:transition-none lg:whitespace-nowrap"
          >
            <Sparkles size={16} aria-hidden="true" />
            Get AI Recommendations
          </button>
        </div>
      </form>

      {statusMessage && (
        <p
          className="mt-3 text-xs font-medium text-[#704316]"
          role="status"
          aria-live="polite"
        >
          {statusMessage}
        </p>
      )}
    </section>
  );
}

export default RecommendationPreferences;

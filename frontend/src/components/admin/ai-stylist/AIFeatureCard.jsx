import { Camera, Ruler, Shirt, Trash2, Plus } from "lucide-react";

const featureIcons = {
  "outfit-recommendations": Shirt,
  "size-recommendation": Ruler,
  "virtual-try-on": Camera,
};

function AIFeatureCard({ feature, active, onRemove, onAdd }) {
  const Icon = featureIcons[feature.id];

  return (
    <article className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-start gap-4">
        <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-[14px] border border-[#eadbc7] bg-[#fff0d6] text-[#704316]">
          <Icon size={29} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-[16px] font-extrabold text-[#302319]">
              {feature.name}
            </h2>
            <span
              className={`inline-flex min-h-7 items-center rounded-full px-3 text-[11px] font-extrabold ${
                active
                  ? "bg-[#ddf3df] text-[#2c7a43]"
                  : "bg-[#eee9e1] text-[#64584b]"
              }`}
            >
              {active ? "Active" : "Available"}
            </span>
          </div>
          <p className="mt-2 max-w-[520px] text-[12px] leading-relaxed text-[#604f40]">
            {feature.description}
          </p>
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        {active ? (
          <button
            type="button"
            onClick={() => onRemove(feature)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#dfb3a6] px-4 text-[12px] font-extrabold text-[#9b4438] transition hover:bg-[#fdebe7]"
          >
            <Trash2 size={16} aria-hidden="true" />
            Remove
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAdd(feature)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[12px] font-extrabold text-white transition hover:bg-[#89572a]"
          >
            <Plus size={16} aria-hidden="true" />
            Add
          </button>
        )}
      </div>
    </article>
  );
}

export default AIFeatureCard;

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function CMSImagePicker({ image, onChange, label = "Image" }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const selectImage = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be 2 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("The selected image could not be previewed.");
        return;
      }
      onChange(reader.result);
      setError("");
    };
    reader.onerror = () => setError("The selected image could not be read.");
    reader.onabort = () => setError("Image loading was cancelled.");
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <p className="text-[12px] font-extrabold text-[#302319]">{label}</p>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {image ? (
          <img
            src={image}
            alt={`${label} preview`}
            className="h-20 w-32 rounded-[10px] border border-[#eadbc8] object-cover"
          />
        ) : (
          <div className="grid h-20 w-32 place-items-center rounded-[10px] border border-dashed border-[#cdb99e] bg-[#fff5e8] text-[#856340]">
            <ImagePlus size={22} aria-hidden="true" />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="min-h-10 rounded-full border border-[#cba775] px-4 text-[11px] font-extrabold text-[#704316]"
          >
            {image ? "Replace image" : "Upload image"}
          </button>
          {image && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setError("");
              }}
              className="flex min-h-10 items-center gap-1 rounded-full border border-[#e5c7bc] px-3 text-[11px] font-extrabold text-[#9a3f35]"
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={selectImage}
          className="hidden"
          aria-label={`Upload ${label.toLowerCase()}`}
        />
      </div>
      <p className="mt-1 text-[10px] text-[#786655]">
        JPG, PNG, or WebP; maximum 2 MB. Preview is saved only in this browser.
      </p>
      {error && (
        <p role="alert" className="mt-1 text-[11px] font-bold text-[#9a3f35]">
          {error}
        </p>
      )}
    </div>
  );
}

export default CMSImagePicker;

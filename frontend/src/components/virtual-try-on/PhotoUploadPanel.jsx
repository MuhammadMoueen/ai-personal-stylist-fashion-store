import { useRef, useState } from "react";
import { Check, CloudUpload, Lightbulb, Upload, X } from "lucide-react";

const photoTips = [
  "Use a clear, well-lit photo",
  "Face the camera directly",
  "Wear simple, fitted clothing",
  "Avoid hats or sunglasses",
];

function PhotoUploadPanel({
  fileName,
  error,
  providerConfigured,
  onClearPhoto,
  onPhotoSelect,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const openFilePicker = () => inputRef.current?.click();

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    onPhotoSelect(event.dataTransfer.files?.[0]);
  };

  return (
    <section
      aria-labelledby="upload-photo-heading"
      className="rounded-[22px] border border-[#ead4bd] bg-[#fffaf5] p-4 shadow-[0_5px_16px_rgba(83,49,22,0.06)] sm:p-5"
    >
      <h2
        id="upload-photo-heading"
        className="font-display text-[19px] font-bold text-[#302116]"
      >
        Upload Your Photo
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="sr-only"
        aria-label="Choose a photo to preview"
        onChange={(event) => {
          onPhotoSelect(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label="Drag and drop your photo here or click to upload"
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsDragging(false);
          }
        }}
        onDrop={handleDrop}
        className={`mt-4 flex min-h-[174px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] ${
          isDragging
            ? "border-[#704316] bg-[#f6e5d2]"
            : "border-[#c9a887] bg-[#fff8f1] hover:bg-[#fbefe2]"
        }`}
      >
        <CloudUpload
          size={37}
          strokeWidth={1.5}
          className="text-[#80501f]"
          aria-hidden="true"
        />
        <p className="mt-2 text-xs font-medium text-[#302319]">
          Drag &amp; drop your photo here
          <br />
          or click to upload
        </p>
        <p className="mt-2 text-[10px] text-[#6e5844]">
          JPG, JPEG, PNG (Max 10 MB)
        </p>
      </div>

      <button
        type="button"
        onClick={openFilePicker}
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#704316] px-4 text-sm font-bold text-white transition-colors hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24]"
      >
        <Upload size={17} aria-hidden="true" />
        {fileName ? "Replace Photo" : "Upload Photo"}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-[#9b3128]">
          {error}
        </p>
      )}

      {fileName && (
        <>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#edf4e9] px-3 py-2 text-xs text-[#36532a]">
            <Check size={15} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate" title={fileName}>
              {fileName}
            </span>
            <button
              type="button"
              onClick={onClearPhoto}
              aria-label="Remove uploaded photo"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#36532a] hover:bg-[#dce9d5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#704316]"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
          <p role="status" className="mt-2 text-[10px] leading-relaxed text-[#705a46]">
            {providerConfigured
              ? "Submitting uploads this photo to the server and configured provider. The temporary server upload is removed after processing."
              : "No photo is uploaded while the AI provider is unavailable; this is only a browser preview."}
          </p>
        </>
      )}

      <div className="mt-4 rounded-xl bg-[#f8eadc] p-3.5">
        <h3 className="flex items-center gap-2 text-xs font-extrabold text-[#302319] sm:text-[13px]">
          <Lightbulb size={18} className="text-[#94611f]" aria-hidden="true" />
          Tips for Best Results
        </h3>
        <ul className="mt-2 space-y-1.5">
          {photoTips.map((tip) => (
            <li
              key={tip}
              className="flex items-start gap-2 text-[10px] leading-snug text-[#443427] sm:text-[11px]"
            >
              <Check
                size={12}
                strokeWidth={2.5}
                className="mt-px shrink-0 text-[#80501f]"
                aria-hidden="true"
              />
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default PhotoUploadPanel;

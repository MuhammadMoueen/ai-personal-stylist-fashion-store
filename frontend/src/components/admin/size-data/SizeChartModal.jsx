import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

const emptyChart = {
  name: "",
  category: "Men",
  gender: "Men",
  unit: "CM",
  fields: ["Chest", "Waist", "Hip"],
  rows: [["", "", "", ""]],
};

function SizeChartModal({ open, chart, onClose, onSave }) {
  const [form, setForm] = useState(() => {
    if (!chart) return emptyChart;
    return {
      name: chart.name,
      category: chart.category,
      gender: chart.gender,
      unit: chart.unit,
      fields: [...chart.fields],
      rows: chart.rows.map((row) => [...row]),
    };
  });
  const [error, setError] = useState("");

  if (!open) return null;

  const updateFieldName = (index, value) => {
    setForm((current) => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index ? value : field,
      ),
    }));
  };

  const removeField = (index) => {
    if (form.fields.length <= 1) return;
    setForm((current) => ({
      ...current,
      fields: current.fields.filter((_, fieldIndex) => fieldIndex !== index),
      rows: current.rows.map((row) =>
        row.filter((_, fieldIndex) => fieldIndex !== index + 1),
      ),
    }));
  };

  const addField = () => {
    setForm((current) => ({
      ...current,
      fields: [...current.fields, `Measurement ${current.fields.length + 1}`],
      rows: current.rows.map((row) => [...row, ""]),
    }));
  };

  const updateRow = (rowIndex, columnIndex, value) => {
    setForm((current) => ({
      ...current,
      rows: current.rows.map((row, currentRowIndex) =>
        currentRowIndex === rowIndex
          ? row.map((cell, currentColumnIndex) =>
              currentColumnIndex === columnIndex ? value : cell,
            )
          : row,
      ),
    }));
  };

  const addRow = () => {
    setForm((current) => ({
      ...current,
      rows: [...current.rows, ["", ...current.fields.map(() => "")]],
    }));
  };

  const removeRow = (rowIndex) => {
    if (form.rows.length <= 1) return;
    setForm((current) => ({
      ...current,
      rows: current.rows.filter((_, index) => index !== rowIndex),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setError("Chart name is required.");
      return;
    }
    if (form.fields.some((field) => !field.trim())) {
      setError("Measurement field names cannot be empty.");
      return;
    }
    if (new Set(form.fields.map((field) => field.trim().toLowerCase())).size !== form.fields.length) {
      setError("Measurement field names must be unique.");
      return;
    }
    const sizeLabels = form.rows.map((row) => row[0].trim()).filter(Boolean);
    if (sizeLabels.length !== form.rows.length) {
      setError("Every size row needs a size label.");
      return;
    }
    if (new Set(sizeLabels.map((label) => label.toLowerCase())).size !== sizeLabels.length) {
      setError("Size labels must be unique.");
      return;
    }
    if (form.rows.some((row) => row.slice(1).some((value) => !value.trim()))) {
      setError("Complete all measurement values.");
      return;
    }
    setError("");
    onSave({
      ...form,
      name: form.name.trim(),
      fields: form.fields.map((field) => field.trim()),
      rows: form.rows.map((row) => row.map((cell) => cell.trim())),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="max-h-[calc(100dvh-32px)] w-full max-w-[760px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {chart ? "Edit Size Chart" : "Add Size Chart"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close size chart form" className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8]">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
            Chart Name
            <input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Category
            <select
              value={form.category}
              onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px]"
            >
              {["Men", "Women", "Kids", "Unisex", "Footwear", "Accessories"].map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Gender / Target
            <input
              value={form.gender}
              onChange={(event) => setForm((current) => ({ ...current, gender: event.target.value }))}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Measurement Unit
            <select
              value={form.unit}
              onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px]"
            >
              <option>CM</option>
              <option>Inches</option>
            </select>
          </label>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-extrabold text-[#302319]">Measurement Fields</p>
            <button type="button" onClick={addField} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#704316]">
              <Plus size={15} /> Add Column
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {form.fields.map((field, index) => (
              <div key={index} className="flex gap-1">
                <input
                  value={field}
                  onChange={(event) => updateFieldName(index, event.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-[9px] border border-[#e5d5c1] px-2 text-[11px]"
                  aria-label={`Measurement field ${index + 1}`}
                />
                {form.fields.length > 1 && (
                  <button type="button" onClick={() => removeField(index)} aria-label={`Remove measurement field ${field}`} className="grid h-10 w-9 place-items-center text-[#9b4438]">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-extrabold text-[#302319]">Size Rows</p>
            <button type="button" onClick={addRow} className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#704316]">
              <Plus size={15} /> Add Row
            </button>
          </div>
          {form.rows.map((row, rowIndex) => (
            <div key={rowIndex} className="mb-2 flex min-w-[520px] gap-2">
              {row.map((value, columnIndex) => (
                <input
                  key={columnIndex}
                  value={value}
                  onChange={(event) => updateRow(rowIndex, columnIndex, event.target.value)}
                  placeholder={columnIndex === 0 ? "Size" : form.fields[columnIndex - 1]}
                  className="h-10 min-w-[100px] flex-1 rounded-[9px] border border-[#e5d5c1] px-2 text-[11px]"
                  aria-label={columnIndex === 0 ? `Size row ${rowIndex + 1}` : `${form.fields[columnIndex - 1]} for row ${rowIndex + 1}`}
                />
              ))}
              {form.rows.length > 1 && (
                <button type="button" onClick={() => removeRow(rowIndex)} aria-label={`Remove size row ${rowIndex + 1}`} className="grid h-10 w-9 shrink-0 place-items-center text-[#9b4438]">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>

        <button type="submit" className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-[#704316] text-[14px] font-extrabold text-white">
          {chart ? "Save Size Chart" : "Add Size Chart"}
        </button>
      </form>
    </div>
  );
}

export default SizeChartModal;

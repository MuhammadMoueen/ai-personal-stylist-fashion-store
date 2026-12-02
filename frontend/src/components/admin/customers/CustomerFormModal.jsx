import { useState } from "react";
import { Check, X } from "lucide-react";
import customerAvatar from "../../../assets/profile/1.webp";

const emptyCustomer = {
  name: "",
  email: "",
  phone: "",
  status: "Active",
};

function CustomerFormModal({ open, customer, onClose, onSave, existingEmails = [] }) {
  const [form, setForm] = useState(() =>
    customer ? { ...customer } : emptyCustomer,
  );
  const [error, setError] = useState("");

  if (!open) return null;

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError("Complete all required customer fields.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Enter a valid email address.");
      return;
    }
    const duplicateEmail = existingEmails.some(
      (email) =>
        email.toLowerCase() === form.email.trim().toLowerCase() &&
        email.toLowerCase() !== customer?.email?.toLowerCase(),
    );
    if (duplicateEmail) {
      setError("A customer with this email already exists.");
      return;
    }
    onSave({
      ...form,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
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
        className="max-h-[calc(100dvh-32px)] w-full max-w-[520px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {customer ? "Edit Customer" : "Add Customer"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer form"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]">
            {error}
          </p>
        )}

        <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-[#eee3d5] p-3">
          <img
            src={customer?.avatar || customerAvatar}
            alt=""
            className="h-[58px] w-[58px] rounded-full object-cover"
          />
          <p className="text-[12px] font-semibold leading-relaxed text-[#604f40]">
            Customer details are stored locally in this frontend demo.
          </p>
        </div>

        <div className="mt-4 grid gap-3">
          {[
            ["name", "Full Name"],
            ["email", "Email"],
            ["phone", "Phone Number"],
          ].map(([name, label]) => (
            <label key={name} className="text-[12px] font-extrabold text-[#302319]">
              {label}
              <input
                type={name === "email" ? "email" : "text"}
                name={name}
                value={form[name]}
                onChange={update}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
              />
            </label>
          ))}
          <label className="text-[12px] font-extrabold text-[#302319]">
            Customer Status
            <select
              name="status"
              value={form.status}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none"
            >
              <option>Active</option>
              <option>Inactive</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#704316] text-[14px] font-extrabold text-white"
        >
          <Check size={18} aria-hidden="true" />
          {customer ? "Save Changes" : "Add Customer"}
        </button>
      </form>
    </div>
  );
}

export default CustomerFormModal;

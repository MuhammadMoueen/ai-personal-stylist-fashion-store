import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Settings } from "lucide-react";
import AccountSidebar from "../../components/orders/AccountSidebar.jsx";
import { apiRequest } from "../../lib/apiClient.js";

const initialPasswords = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisible,
  error,
}) {
  return (
    <label htmlFor={id} className="block">
      <span className="text-[13px] font-extrabold text-[#302319]">{label}</span>
      <span
        className={`mt-2 flex h-12 items-center rounded-[12px] border bg-white px-3 transition-colors focus-within:border-[#a66b24] ${
          error ? "border-[#bd725e]" : "border-[#e5d5c1]"
        }`}
      >
        <LockKeyhole
          size={18}
          strokeWidth={1.8}
          className="mr-3 shrink-0 text-[#704316]"
          aria-hidden="true"
        />
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={
            id === "currentPassword"
              ? "current-password"
              : "new-password"
          }
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className="min-w-0 flex-1 bg-transparent text-[14px] text-[#302319] outline-none"
        />
        <button
          type="button"
          onClick={onToggleVisible}
          aria-label={`${visible ? "Hide" : "Show"} ${label}`}
          aria-pressed={visible}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#704316] hover:bg-[#f7eadb]"
        >
          {visible ? (
            <EyeOff size={19} aria-hidden="true" />
          ) : (
            <Eye size={19} aria-hidden="true" />
          )}
        </button>
      </span>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1.5 text-[11px] font-bold text-[#9a3f35]"
        >
          {error}
        </p>
      )}
    </label>
  );
}

function SettingsPage() {
  const [passwords, setPasswords] = useState(initialPasswords);
  const [errors, setErrors] = useState({});
  const [visibleFields, setVisibleFields] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  const updatePassword = (field, value) => {
    setPasswords((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setSuccessMessage("");
    setSubmitError("");
  };

  const validate = () => {
    const nextErrors = {};

    if (!passwords.currentPassword) {
      nextErrors.currentPassword = "Enter your current password.";
    }
    if (!passwords.newPassword) {
      nextErrors.newPassword = "Enter a new password.";
    } else if (passwords.newPassword.length < 8) {
      nextErrors.newPassword = "New password must be at least 8 characters.";
    } else if (passwords.newPassword === passwords.currentPassword) {
      nextErrors.newPassword =
        "New password must be different from the current password.";
    }
    if (!passwords.confirmPassword) {
      nextErrors.confirmPassword = "Confirm your new password.";
    } else if (
      passwords.newPassword &&
      passwords.confirmPassword !== passwords.newPassword
    ) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSuccessMessage("");
    setSubmitError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await apiRequest("/auth/password/", {
        method: "POST",
        body: {
          old_password: passwords.currentPassword,
          new_password: passwords.newPassword,
          confirm_password: passwords.confirmPassword,
        },
      });
      setPasswords(initialPasswords);
      setErrors({});
      setVisibleFields({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
      });
      setSuccessMessage("Your password has been updated.");
    } catch (error) {
      const fieldNames = {
        old_password: "currentPassword",
        new_password: "newPassword",
        confirm_password: "confirmPassword",
      };
      const payloadErrors = error.payload?.error?.errors || error.payload || {};
      const fieldErrors = Object.fromEntries(
        Object.entries(payloadErrors)
          .filter(([name]) => fieldNames[name])
          .map(([name, value]) => [
            fieldNames[name],
            Array.isArray(value) ? value.join(" ") : String(value),
          ]),
      );
      setErrors(fieldErrors);
      setSubmitError(
        Object.keys(fieldErrors).length ? "" : error.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setPasswords(initialPasswords);
    setErrors({});
    setSuccessMessage("");
    setSubmitError("");
    setVisibleFields({
      currentPassword: false,
      newPassword: false,
      confirmPassword: false,
    });
  };

  return (
    <main className="w-full flex-1 overflow-hidden bg-[linear-gradient(135deg,#fffaf3_0%,#f8ead9_100%)] text-[#21170f]">
      <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-4 py-7 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8 sm:py-9">
        <AccountSidebar activeItem="Settings" />

        <section className="min-w-0">
          <header className="flex items-center gap-3">
            <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border border-[#ead8c0] bg-[#fff3e2] text-[#704316]">
              <Settings size={29} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-[34px] font-bold leading-tight text-[#302319] sm:text-[40px]">
                Settings
              </h1>
              <p className="mt-1 text-[12px] text-[#604a36] sm:text-[14px]">
                Manage your account security and preferences.
              </p>
            </div>
          </header>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 max-w-[720px] rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)] sm:p-7"
          >
            <div className="border-b border-[#eee3d5] pb-4">
              <h2 className="flex items-center gap-2 font-display text-[24px] font-bold text-[#302319]">
                <LockKeyhole
                  size={23}
                  className="text-[#704316]"
                  aria-hidden="true"
                />
                Change Password
              </h2>
            </div>

            {successMessage && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 rounded-[12px] border border-[#d6dfbe] bg-[#f4f7e8] px-4 py-3 text-[12px] font-bold text-[#55702d]"
              >
                {successMessage}
              </p>
            )}
            {submitError && (
              <p
                role="alert"
                className="mt-4 rounded-[12px] border border-[#e7bdb2] bg-[#fff0eb] px-4 py-3 text-[12px] font-bold text-[#9a3f35]"
              >
                {submitError}
              </p>
            )}

            <div className="mt-5 grid gap-4">
              <PasswordField
                id="currentPassword"
                label="Current Password"
                value={passwords.currentPassword}
                onChange={(event) =>
                  updatePassword("currentPassword", event.target.value)
                }
                visible={visibleFields.currentPassword}
                onToggleVisible={() =>
                  setVisibleFields((current) => ({
                    ...current,
                    currentPassword: !current.currentPassword,
                  }))
                }
                error={errors.currentPassword}
              />
              <PasswordField
                id="newPassword"
                label="New Password"
                value={passwords.newPassword}
                onChange={(event) =>
                  updatePassword("newPassword", event.target.value)
                }
                visible={visibleFields.newPassword}
                onToggleVisible={() =>
                  setVisibleFields((current) => ({
                    ...current,
                    newPassword: !current.newPassword,
                  }))
                }
                error={errors.newPassword}
              />
              <PasswordField
                id="confirmPassword"
                label="Confirm New Password"
                value={passwords.confirmPassword}
                onChange={(event) =>
                  updatePassword("confirmPassword", event.target.value)
                }
                visible={visibleFields.confirmPassword}
                onToggleVisible={() =>
                  setVisibleFields((current) => ({
                    ...current,
                    confirmPassword: !current.confirmPassword,
                  }))
                }
                error={errors.confirmPassword}
              />
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="min-h-12 rounded-full border border-[#a66b24] px-6 text-[13px] font-extrabold text-[#704316] transition hover:bg-[#f6eadb] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-12 min-w-[170px] items-center justify-center rounded-full bg-[#704316] px-6 text-[13px] font-extrabold text-white transition hover:bg-[#89572a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

export default SettingsPage;

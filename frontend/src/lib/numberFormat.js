export function parseOptionalNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value !== "string" || value.trim() === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatFixedNumber(value, decimals = 2, fallback = "—") {
  const parsed = parseOptionalNumber(value);
  return parsed === null ? fallback : parsed.toFixed(decimals);
}

export function formatCurrency(value, fallback = "Price unavailable") {
  const parsed = parseOptionalNumber(value);
  return parsed === null ? fallback : parsed.toLocaleString("en-PK");
}

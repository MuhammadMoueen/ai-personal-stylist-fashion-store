import { useEffect, useMemo, useState } from "react";
import { BarChart3, ChevronDown } from "lucide-react";
import { apiRequest } from "../../lib/apiClient.js";
import {
  formatFixedNumber,
  parseOptionalNumber,
} from "../../lib/numberFormat.js";

const ranges = [
  { label: "Last 30 Days", value: "30d" },
  { label: "Last 7 Days", value: "7d" },
  { label: "This Month", value: "this_month" },
];
const EMPTY_SERIES = [];

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`;
}

function formatAxisValue(value) {
  const parsed = parseOptionalNumber(value);
  if (parsed === null) return "0";
  if (parsed >= 1000000) return `${formatFixedNumber(parsed / 1000000, 1)}M`;
  if (parsed >= 1000) return `${Math.round(parsed / 1000)}K`;
  return Math.round(parsed).toString();
}

function SalesOverview() {
  const [range, setRange] = useState(ranges[0]);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [salesResult, setSalesResult] = useState({
    range: "30d",
    data: null,
    error: "",
    isLoading: true,
  });

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/admin/analytics/sales/?range=${range.value}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSalesResult({
            range: range.value,
            data,
            error: "",
            isLoading: false,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSalesResult({
            range: range.value,
            data: null,
            error: error.message,
            isLoading: false,
          });
        }
      });
    return () => controller.abort();
  }, [range]);

  const isCurrentRange = salesResult.range === range.value;
  const sales = isCurrentRange ? salesResult.data : null;
  const isLoading = !isCurrentRange || salesResult.isLoading;
  const loadError = isCurrentRange ? salesResult.error : "";
  const series = sales?.series ?? EMPTY_SERIES;
  const chartValues = series.map((point) => Number(point.revenue || 0));
  const chartMaximum = Math.max(...chartValues, 1);
  const gridValues = [0, 0.25, 0.5, 0.75, 1].map(
    (fraction) => chartMaximum * fraction,
  );
  const labels = useMemo(() => {
    if (!series.length) return [];
    const count = Math.min(6, series.length);
    const indexes = Array.from({ length: count }, (_, index) =>
      Math.round((index * (series.length - 1)) / Math.max(1, count - 1)),
    );
    return indexes.map((index) => ({
      index,
      label: new Date(`${series[index].date}T00:00:00`).toLocaleDateString(
        "en-PK",
        { month: "short", day: "numeric" },
      ),
    }));
  }, [series]);

  const width = 620;
  const height = 184;
  const left = 48;
  const right = 610;
  const top = 8;
  const bottom = 150;
  const x = (index) =>
    left +
    (index * (right - left)) / Math.max(1, chartValues.length - 1);
  const y = (value) => bottom - (value / chartMaximum) * (bottom - top);
  const points = chartValues.length
    ? chartValues.map((value, index) => `${x(index)},${y(value)}`).join(" ")
    : `${left},${bottom} ${right},${bottom}`;
  const area = `${left},${bottom} ${points} ${right},${bottom}`;
  const revenueChange = sales?.previous_period?.revenue_change_percent;
  const parsedRevenueChange = parseOptionalNumber(revenueChange);

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
          <BarChart3 size={22} className="text-[#a66b24]" aria-hidden="true" />
          Sales Overview
        </h2>
        <div className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={rangeOpen}
            onClick={() => setRangeOpen((open) => !open)}
            className="flex h-[40px] items-center gap-4 rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#302319]"
          >
            {range.label}
            <ChevronDown size={15} aria-hidden="true" />
          </button>
          {rangeOpen && (
            <div
              role="listbox"
              aria-label="Sales date range"
              className="absolute right-0 top-full z-10 mt-1 w-full rounded-[10px] border border-[#eadbc8] bg-white p-1 shadow-lg"
            >
              {ranges.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={range.value === option.value}
                  onClick={() => {
                    setRange(option);
                    setRangeOpen(false);
                  }}
                  className="block w-full rounded-md px-3 py-2 text-left text-[12px] font-bold text-[#302319] hover:bg-[#f7eadb]"
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <p className="text-[25px] font-extrabold text-[#241a11]">
          {isLoading
            ? "Loading…"
            : sales
              ? formatCurrency(sales.revenue)
              : "—"}
        </p>
        <p
          className={`pb-1 text-[12px] font-bold ${
            parsedRevenueChange === null
              ? "text-[#725f4b]"
              : parsedRevenueChange >= 0
                ? "text-[#289b58]"
                : "text-[#a24737]"
          }`}
        >
          {parsedRevenueChange === null
            ? "No previous-period comparison"
            : `${parsedRevenueChange >= 0 ? "↑" : "↓"} ${formatFixedNumber(
                Math.abs(parsedRevenueChange),
                1,
              )}%`}
          <span className="font-semibold text-[#725f4b]">
            {" "}
            (vs. previous period)
          </span>
        </p>
      </div>

      {loadError && (
        <p role="alert" className="mt-2 text-[11px] font-bold text-[#a24737]">
          Sales data could not be loaded: {loadError}
        </p>
      )}

      <div className="mt-3 min-w-0 overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Paid sales trend for ${range.label.toLowerCase()}`}
          className="h-[190px] w-full"
        >
          <defs>
            <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e6ae55" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#e6ae55" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          {gridValues.map((value) => (
            <g key={value}>
              <line
                x1={left}
                x2={right}
                y1={y(value)}
                y2={y(value)}
                stroke="#eadfce"
                strokeWidth="1"
              />
              <text
                x="38"
                y={y(value) + 4}
                textAnchor="end"
                fontSize="10"
                fill="#604f40"
              >
                {formatAxisValue(value)}
              </text>
            </g>
          ))}
          <polygon points={area} fill="url(#salesFill)" />
          <polyline
            points={points}
            fill="none"
            stroke="#cc8a24"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {chartValues.map((value, index) => (
            <circle
              key={series[index].date}
              cx={x(index)}
              cy={y(value)}
              r="3"
              fill="#fffaf4"
              stroke="#cc8a24"
              strokeWidth="2"
            />
          ))}
          {labels.map(({ index, label }) => (
            <text
              key={`${index}-${label}`}
              x={x(index)}
              y="174"
              textAnchor="middle"
              fontSize="10"
              fill="#604f40"
            >
              {label}
            </text>
          ))}
        </svg>
      </div>
    </article>
  );
}

export default SalesOverview;

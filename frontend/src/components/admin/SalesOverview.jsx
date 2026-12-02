import { useState } from "react";
import { BarChart3, ChevronDown } from "lucide-react";

const ranges = ["Last 30 Days", "Last 7 Days", "Last 90 Days"];
const chartValues = [50, 90, 82, 150, 130, 188, 145, 200, 190, 245, 205, 285];
const chartLabels = ["Nov 1", "Nov 5", "Nov 9", "Nov 13", "Nov 17", "Nov 21", "Nov 25", "Nov 30"];

function SalesOverview() {
  const [range, setRange] = useState(ranges[0]);
  const [rangeOpen, setRangeOpen] = useState(false);

  const width = 620;
  const height = 184;
  const left = 48;
  const right = 610;
  const top = 8;
  const bottom = 150;
  const max = 300;
  const x = (index) =>
    left + (index * (right - left)) / (chartValues.length - 1);
  const y = (value) => bottom - (value / max) * (bottom - top);
  const points = chartValues.map((value, index) => `${x(index)},${y(value)}`).join(" ");
  const area = `${left},${bottom} ${points} ${right},${bottom}`;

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
            {range}
            <ChevronDown size={15} aria-hidden="true" />
          </button>
          {rangeOpen && (
            <div role="listbox" className="absolute right-0 top-full z-10 mt-1 w-full rounded-[10px] border border-[#eadbc8] bg-white p-1 shadow-lg">
              {ranges.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="option"
                  aria-selected={range === option}
                  onClick={() => {
                    setRange(option);
                    setRangeOpen(false);
                  }}
                  className="block w-full rounded-md px-3 py-2 text-left text-[12px] font-bold text-[#302319] hover:bg-[#f7eadb]"
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <p className="text-[25px] font-extrabold text-[#241a11]">Rs. 2,485,320</p>
        <p className="pb-1 text-[12px] font-bold text-[#289b58]">↑ +21.9% <span className="font-semibold text-[#725f4b]">(vs. previous 30 days)</span></p>
      </div>

      <div className="mt-3 min-w-0 overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Sales trend for the selected period" className="h-[190px] w-full">
          <defs>
            <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e6ae55" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#e6ae55" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          {[0, 50, 100, 150, 200, 250, 300].map((value) => (
            <g key={value}>
              <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#eadfce" strokeWidth="1" />
              <text x="38" y={y(value) + 4} textAnchor="end" fontSize="10" fill="#604f40">
                {value === 300 ? "300K" : value === 250 ? "250K" : value === 200 ? "200K" : value === 150 ? "150K" : value === 100 ? "100K" : value === 50 ? "50K" : "0"}
              </text>
            </g>
          ))}
          <polygon points={area} fill="url(#salesFill)" />
          <polyline points={points} fill="none" stroke="#cc8a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          {chartValues.map((value, index) => (
            <circle key={index} cx={x(index)} cy={y(value)} r="4" fill="#fffaf4" stroke="#cc8a24" strokeWidth="2" />
          ))}
          {chartLabels.map((label, index) => (
            <text
              key={label}
              x={left + (index * (right - left)) / (chartLabels.length - 1)}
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

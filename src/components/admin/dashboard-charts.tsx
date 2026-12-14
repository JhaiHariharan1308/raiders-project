"use client";

import * as React from "react";
import { formatCurrency, formatTripType } from "@/lib/utils";
import { TripType } from "@/lib/domain/types";

interface BookingTrendPoint {
  date: string;
  bookings: number;
  revenue: number;
}

export function BookingsRevenueChart({
  data,
}: {
  data: BookingTrendPoint[];
}) {
  const [metric, setMetric] = React.useState<"combined" | "revenue" | "bookings">(
    "combined"
  );
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
        No booking trend data yet.
      </div>
    );
  }

  const W = 560;
  const H = 245;
  const padL = 44;
  const padR = 24;
  const padT = 36;
  const padB = 36;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxRev = Math.max(1000, ...data.map((d) => d.revenue));
  const effectiveMaxRev = metric === "combined" ? maxRev * 1.24 : maxRev;
  const maxBk = Math.max(2, ...data.map((d) => d.bookings));
  const colSlot = innerW / data.length;
  const barW = Math.min(36, Math.max(16, colSlot * 0.46));

  const getLineY = (bookings: number) =>
    padT + innerH - (bookings / maxBk) * (innerH * 0.92);

  const linePoints = data
    .map((d, i) => {
      const cx = padL + colSlot * i + colSlot / 2;
      const cy = getLineY(d.bookings);
      return `${cx.toFixed(1)},${cy.toFixed(1)}`;
    })
    .join(" ");

  const activePoint =
    hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Revenue (₹)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
            Bookings (#)
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-medium">
          {(
            [
              { id: "combined", label: "Combined" },
              { id: "revenue", label: "Revenue" },
              { id: "bookings", label: "Bookings" },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setMetric(mode.id)}
              className={`rounded-md px-2.5 py-1 transition ${
                metric === mode.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected / Hovered Value Readout */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
          <span className="font-mono font-semibold text-slate-700">
            {activePoint.date}
          </span>
          <div className="flex items-center gap-4">
            <span className="text-slate-600">
              Bookings:{" "}
              <strong className="text-slate-900">{activePoint.bookings}</strong>
            </span>
            <span className="text-slate-600">
              Revenue:{" "}
              <strong className="text-emerald-700">
                {formatCurrency(activePoint.revenue)}
              </strong>
            </span>
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Bookings and revenue bar and trend chart"
      >
        {/* Horizontal Gridlines & Y-Axis Labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padT + innerH - t * innerH;
          const labelVal =
            metric === "bookings"
              ? Math.round(maxBk * t)
              : Math.round((effectiveMaxRev * t) / 100) * 100;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={t === 0 ? undefined : "3 3"}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill="#64748b"
                fontSize="9.5"
              >
                {metric === "bookings"
                  ? labelVal
                  : labelVal >= 1000
                    ? `₹${(labelVal / 1000).toFixed(1)}k`
                    : `₹${labelVal}`}
              </text>
            </g>
          );
        })}

        {/* Revenue / Bookings Bars */}
        {data.map((pt, i) => {
          const cx = padL + colSlot * i + colSlot / 2;
          const ratio =
            metric === "bookings"
              ? pt.bookings / maxBk
              : pt.revenue / effectiveMaxRev;
          const barH = Math.max(4, ratio * innerH);
          const barY = padT + innerH - barH;
          const isHovered = hoveredIdx === i;
          const lineY = getLineY(pt.bookings);
          const dotNearTopLabel =
            metric === "combined" && Math.abs(lineY - (barY - 6)) < 26;
          const putLabelInsideBar = dotNearTopLabel && barH >= 32;

          return (
            <g
              key={pt.date}
              onMouseEnter={() => setHoveredIdx(i)}
              onClick={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              {/* Invisible hover column */}
              <rect
                x={padL + colSlot * i}
                y={padT}
                width={colSlot}
                height={innerH}
                fill={isHovered ? "#f1f5f9" : "transparent"}
                rx="4"
              />
              {/* Main Bar */}
              <rect
                x={cx - barW / 2}
                y={barY}
                width={barW}
                height={barH}
                rx="6"
                fill={
                  metric === "bookings"
                    ? isHovered
                      ? "#0f172a"
                      : "#334155"
                    : isHovered
                      ? "#059669"
                      : "#10b981"
                }
              />
              {/* Exact Value Label (Inside bar if line dot sits near top, else cleanly above bar) */}
              <text
                x={cx}
                y={putLabelInsideBar ? barY + 18 : barY - 6}
                textAnchor="middle"
                fill={putLabelInsideBar ? "#ffffff" : "#0f172a"}
                fontSize="8.5"
                fontWeight="700"
              >
                {metric === "bookings"
                  ? `${pt.bookings}`
                  : formatCurrency(pt.revenue)}
              </text>
              {/* X-Axis Date Label */}
              <text
                x={cx}
                y={H - 12}
                textAnchor="middle"
                fill="#475569"
                fontSize="9.5"
                fontWeight="500"
              >
                {pt.date.slice(5)}
              </text>
            </g>
          );
        })}

        {/* Bookings Trend Line Overlay in Combined Mode */}
        {metric === "combined" && (
          <g pointerEvents="none">
            <polyline
              points={linePoints}
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {data.map((pt, i) => {
              const cx = padL + colSlot * i + colSlot / 2;
              const cy = getLineY(pt.bookings);
              return (
                <g key={`dot-${pt.date}`}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r="4.5"
                    fill="#ffffff"
                    stroke="#0f172a"
                    strokeWidth="2.5"
                  />
                  <rect
                    x={cx - 11}
                    y={cy - 21}
                    width="22"
                    height="14"
                    rx="4"
                    fill="#0f172a"
                  />
                  <text
                    x={cx}
                    y={cy - 11}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {pt.bookings}
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
}

const STATUS_PALETTE: Record<string, string> = {
  PAYMENT_COMPLETED: "#10b981",
  TRIP_COMPLETED: "#059669",
  TRIP_IN_PROGRESS: "#0ea5e9",
  TRIP_STARTED: "#38bdf8",
  DRIVER_EN_ROUTE: "#6366f1",
  DRIVER_ARRIVED: "#8b5cf6",
  DRIVER_ASSIGNED: "#f59e0b",
  DRIVER_ACCEPTED: "#fbbf24",
  PENDING_ASSIGNMENT: "#f97316",
  BOOKING_RECEIVED: "#fb923c",
  PAYMENT_PENDING: "#eab308",
  CANCELLED_BY_CUSTOMER: "#ef4444",
  CANCELLED_BY_DRIVER: "#f87171",
  CANCELLED_BY_ADMIN: "#dc2626",
};

export function StatusDonutChart({
  data,
}: {
  data: Array<{ status: string; count: number }>;
}) {
  const [activeStatus, setActiveStatus] = React.useState<string | null>(null);
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const size = 180;
  const strokeW = 24;
  const r = (size - strokeW) / 2;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const focusedItem = data.find((d) => d.status === activeStatus);

  return (
    <div className="flex flex-col items-center gap-6 xl:flex-row">
      <div className="relative mx-auto flex h-40 w-40 shrink-0 items-center justify-center">
        <svg
          className="h-40 w-40"
          viewBox={`0 0 ${size} ${size}`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeW}
          />
          {total > 0 &&
            data.map((item) => {
              const frac = item.count / total;
              const dashLen = frac * circumference;
              const dashOffset = -offset;
              offset += dashLen;
              const color = STATUS_PALETTE[item.status] || "#64748b";
              const dimmed =
                activeStatus !== null && activeStatus !== item.status;
              return (
                <circle
                  key={item.status}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={color}
                  strokeWidth={
                    activeStatus === item.status ? strokeW + 3 : strokeW
                  }
                  opacity={dimmed ? 0.35 : 1}
                  strokeDasharray={`${dashLen} ${circumference - dashLen}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="cursor-pointer transition-all duration-200"
                  onClick={() =>
                    setActiveStatus((prev) =>
                      prev === item.status ? null : item.status
                    )
                  }
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="text-3xl font-extrabold text-slate-900">
            {focusedItem ? focusedItem.count : total}
          </span>
          <span className="text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
            {focusedItem
              ? focusedItem.status.replace(/_/g, " ")
              : "Total Trips"}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {data.map((item) => {
          const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
          const color = STATUS_PALETTE[item.status] || "#64748b";
          const isSelected = activeStatus === item.status;
          return (
            <button
              key={item.status}
              type="button"
              onClick={() =>
                setActiveStatus((prev) =>
                  prev === item.status ? null : item.status
                )
              }
              className={`w-full space-y-1 rounded-lg px-2 py-1 text-left text-xs transition ${
                isSelected
                  ? "bg-slate-100 ring-1 ring-slate-300"
                  : "hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  {item.status.replace(/_/g, " ")}
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {item.count}{" "}
                  <span className="font-normal text-slate-500">({pct}%)</span>
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TripTypeVisualBars({
  data,
}: {
  data: Array<{ tripType: string; count: number }>;
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const colors = ["#10b981", "#0ea5e9", "#6366f1", "#f59e0b"];

  return (
    <div className="space-y-3">
      {data.map((item, idx) => {
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
        const barColor = colors[idx % colors.length];
        return (
          <div key={item.tripType} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                {formatTripType(item.tripType as TripType)}
              </span>
              <span className="font-mono font-bold text-slate-900">
                {item.count} {item.count === 1 ? "trip" : "trips"}{" "}
                <span className="font-normal text-slate-500">({pct}%)</span>
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="flex h-full items-center justify-end rounded-full pr-2 text-[9px] font-bold text-white transition-all duration-500"
                style={{
                  width: `${Math.max(10, pct)}%`,
                  backgroundColor: barColor,
                }}
              >
                {pct >= 18 ? `${pct}%` : ""}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

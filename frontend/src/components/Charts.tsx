"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { compact, pct, percentChange, timeAgo } from "@/lib/format";
import type { Snapshot, Video } from "@/lib/types";

/** Compare-page series, in pick order. Cobalt, tally red, teal, ochre: distinct for colour-blind readers too. */
export const SERIES_COLORS = ["#2445c8", "#d3302a", "#0b7a6e", "#9a6408"];

const INK = "#15171c";
const GRAPHITE = "#586070";
const GRID = "#e6e8ec";
const TALLY = "#d3302a";
const COBALT = "#2445c8";
const BAR = "#3a4152";

// Two decimals on axes so a 2.1M→2.3M range doesn't render as "2.2M, 2.2M, 2.3M".
const axisFmt = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 });
const axisNum = (v: number) => axisFmt.format(v);

const axis = { stroke: GRAPHITE, tick: { fill: GRAPHITE, fontSize: 12 }, tickLine: false, axisLine: false } as const;
const tooltipStyle = {
  contentStyle: {
    background: "#ffffff",
    border: "1px solid #dadde3",
    borderRadius: 8,
    fontSize: 12,
    boxShadow: "0 4px 16px rgba(21,23,28,0.08)",
  },
  labelStyle: { color: INK, fontWeight: 600, marginBottom: 2 },
  itemStyle: { color: INK },
};
const shortDate = (iso: string | number) =>
  new Date(iso).toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" });

/** Round a maximum up to a tidy axis value whose half is also tidy (e.g. 526K becomes 600K, 379M becomes 400M). */
export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  for (const step of [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10]) if (step * pow >= max) return step * pow;
  return 10 * pow;
}

/**
 * The last uploads as a filmstrip: one bar per video (height = views), each standing on its own
 * thumbnail, oldest on the left. The best performer is drawn in tally red. Hovering or focusing a
 * bar names that video in the caption above.
 */
export function UploadFilmstrip({ videos, topId }: { videos: Video[]; topId: string | null }) {
  const data = [...videos].reverse();
  const top = Math.max(...data.map((v) => v.views ?? 0), 0);
  const scaleMax = niceMax(top);
  const ticks = [scaleMax, scaleMax / 2, 0];
  const topIndex = data.findIndex((v) => v.id === topId);
  const defaultIndex = topIndex >= 0 ? topIndex : data.length - 1;
  const [active, setActive] = useState<number | null>(null);
  const shown = data[active ?? defaultIndex];
  const cols = { gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` };

  return (
    <figure>
      <figcaption className="mb-4 flex min-h-12 items-start gap-3" aria-live="polite">
        {shown && (
          <>
            <span
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ background: shown.id === topId ? TALLY : BAR }}
              aria-hidden
            />
            <span className="min-w-0">
              <span className="line-clamp-1 font-semibold text-ink">{shown.title}</span>
              <span className="text-sm text-graphite">
                <span className="font-semibold text-ink">{compact(shown.views)} views</span>
                <span className="mx-2" aria-hidden>
                  /
                </span>
                {timeAgo(shown.published_at)}
                {shown.id === topId && <span className="ml-2 font-semibold text-tally">Best of these {data.length}</span>}
              </span>
            </span>
          </>
        )}
      </figcaption>

      <div className="flex gap-2">
        <div className="relative hidden w-11 shrink-0 text-right text-xs text-graphite sm:block" aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / 2) * 100}%` }}>
              {axisNum(t)}
            </span>
          ))}
        </div>
        <div className="relative h-56 flex-1">
          {ticks.map((t, i) => (
            <span
              key={t}
              className="absolute inset-x-0 border-t border-rule-soft"
              style={{ top: `${(i / 2) * 100}%` }}
              aria-hidden
            />
          ))}
          <ol className="relative grid h-full items-end gap-[3px] sm:gap-1.5" style={cols}>
            {data.map((v, i) => {
              const isTop = v.id === topId;
              const height = Math.max(((v.views ?? 0) / scaleMax) * 100, 0.8);
              return (
                <li key={v.id} className="flex h-full items-end">
                  <a
                    href={`https://www.youtube.com/watch?v=${v.id}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${v.title}: ${compact(v.views)} views, ${timeAgo(v.published_at)}`}
                    className="group flex h-full w-full items-end rounded-t-[3px] focus-visible:outline-offset-1"
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                  >
                    <span
                      className={`block w-full rounded-t-[3px] transition-colors ${
                        isTop ? "bg-tally" : active === i ? "bg-cobalt" : "bg-[#3a4152] group-hover:bg-cobalt"
                      }`}
                      style={{ height: `${height}%` }}
                    />
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="hidden w-11 shrink-0 sm:block" />
        <div className="flex-1">
          <ol className="mt-1.5 hidden gap-1.5 sm:grid" style={cols} aria-hidden>
            {data.map((v) => (
              <li key={v.id}>
                {v.thumbnail_url ? (
                  <Image
                    src={v.thumbnail_url}
                    alt=""
                    width={96}
                    height={54}
                    unoptimized
                    className={`aspect-video w-full rounded-[3px] bg-rule-soft object-cover ${
                      v.id === topId ? "ring-2 ring-tally ring-offset-1" : ""
                    }`}
                  />
                ) : (
                  <span className="block aspect-video w-full rounded-[3px] bg-rule-soft" />
                )}
              </li>
            ))}
          </ol>
          <div className="mt-2 flex justify-between text-xs text-graphite">
            <span>{data[0]?.published_at ? shortDate(data[0].published_at) : ""}</span>
            <span>{data.at(-1)?.published_at ? shortDate(data.at(-1)!.published_at!) : ""}</span>
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Engagement of each upload over time: a dot per upload joined by straight lines (no curve, so it never overshoots a real value), with the average. */
export function EngagementChart({ videos, average }: { videos: Video[]; average: number | null }) {
  const data = videos
    .filter((v) => v.published_at && v.engagement_rate != null)
    .map((v) => ({ title: v.title, t: Date.parse(v.published_at!), rate: v.engagement_rate! }))
    .sort((a, b) => a.t - b.t);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -8 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="t"
          type="number"
          domain={["dataMin", "dataMax"]}
          tickFormatter={shortDate}
          {...axis}
          minTickGap={24}
          scale="time"
        />
        <YAxis dataKey="rate" type="number" tickFormatter={(v) => `${v}%`} {...axis} width={48} />
        <Tooltip
          {...tooltipStyle}
          cursor={{ stroke: "#c4c8d0" }}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !p) return null;
            return (
              <div style={tooltipStyle.contentStyle} className="max-w-64 px-3 py-2">
                <div className="line-clamp-2 font-semibold text-ink">{p.title}</div>
                <div className="text-graphite">
                  {pct(p.rate)} engagement, {shortDate(p.t)}
                </div>
              </div>
            );
          }}
        />
        {average != null && (
          <ReferenceLine y={average} stroke={GRAPHITE} strokeDasharray="4 4" />
        )}
        <Line
          type="linear"
          dataKey="rate"
          stroke={COBALT}
          strokeWidth={2}
          dot={{ r: 3.5, fill: COBALT, stroke: "#ffffff", strokeWidth: 1.5 }}
          activeDot={{ r: 5.5, fill: COBALT, stroke: "#ffffff", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export type GrowthMetric = "subscribers" | "views";

export function GrowthChart({ snapshots, metric }: { snapshots: Snapshot[]; metric: GrowthMetric }) {
  const data = snapshots.map((s) => ({ day: s.day, value: s[metric] }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" tickFormatter={shortDate} {...axis} minTickGap={24} />
        <YAxis tickFormatter={axisNum} {...axis} width={56} domain={["auto", "auto"]} />
        <Tooltip
          {...tooltipStyle}
          labelFormatter={(d) => shortDate(String(d))}
          formatter={(v) => [compact(Number(v)), metric === "subscribers" ? "Subscribers" : "Total views"]}
        />
        <Line type="linear" dataKey="value" stroke={COBALT} strokeWidth={2.2} dot={false} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Horizontal bars with the value printed at the end of each, so a small value is still readable next to a huge one. */
export function CompareBarChart({
  rows,
  format = compact,
}: {
  rows: { name: string; value: number | null }[];
  format?: (n: number) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 52)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 4 }} barCategoryGap={10}>
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis type="category" dataKey="name" {...axis} tick={{ fill: INK, fontSize: 13 }} width={112} />
        <Tooltip {...tooltipStyle} cursor={{ fill: "rgba(36,69,200,0.06)" }} formatter={(v) => [format(Number(v)), ""]} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} minPointSize={2}>
          {rows.map((r, i) => (
            <Cell key={r.name} fill={SERIES_COLORS[i % SERIES_COLORS.length]} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            formatter={(v: unknown) => (v == null ? "" : format(Number(v)))}
            style={{ fill: INK, fontSize: 13, fontWeight: 600 }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Subscriber growth as % change from each channel's first snapshot, so a 50K and a 5M channel fit one chart. */
export function CompareGrowthChart({ series }: { series: { name: string; snapshots: Snapshot[] }[] }) {
  const days = [...new Set(series.flatMap((s) => s.snapshots.map((x) => x.day)))].sort();
  const lookups = series.map((s) => {
    const byDay = new Map(s.snapshots.map((x) => [x.day, x.subscribers]));
    const changes = percentChange(days.map((d) => byDay.get(d) ?? null));
    return new Map(days.map((d, i) => [d, changes[i]]));
  });
  const data = days.map((day) => {
    const row: Record<string, string | number | null> = { day };
    series.forEach((s, i) => (row[s.name] = lookups[i].get(day) ?? null));
    return row;
  });
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -4 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="day" tickFormatter={shortDate} {...axis} minTickGap={24} />
        <YAxis tickFormatter={(v) => `${Number(v).toFixed(1)}%`} {...axis} width={52} />
        <Tooltip
          {...tooltipStyle}
          labelFormatter={(d) => shortDate(String(d))}
          formatter={(v, name) => [`${Number(v) >= 0 ? "+" : ""}${Number(v).toFixed(2)}%`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 13, color: INK }} />
        {series.map((s, i) => (
          <Line
            key={s.name}
            type="linear"
            dataKey={s.name}
            stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

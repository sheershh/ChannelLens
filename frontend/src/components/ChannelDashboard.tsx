"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { explain } from "@/lib/api";
import { compact, full, pct, share, signed, usdRange } from "@/lib/format";
import type { ChannelReport, Delta, Snapshot } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import Avatar from "./Avatar";
import { EngagementChart, GrowthChart, type GrowthMetric, UploadFilmstrip } from "./Charts";
import StatCard, { ErrorBox, Skeleton } from "./StatCard";
import VideoTable from "./VideoTable";
import WatchButton from "./WatchButton";

function deltaBadge(d: Delta | null, key: "subscribers" | "views", label: string) {
  const n = d?.[key];
  if (n == null) return undefined;
  return { text: `${signed(n)} ${label}`, positive: n === 0 ? null : n > 0 };
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="flex items-center gap-5">
        <Skeleton className="h-16 w-16 rounded-full" />
        <Skeleton className="h-9 w-64" />
      </div>
      <Skeleton className="h-52" />
      <Skeleton className="h-80" />
    </div>
  );
}

const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const bigCell = "lg:border-l lg:border-rule lg:pl-6 lg:first:border-l-0 lg:first:pl-0";

export default function ChannelDashboard() {
  const { id } = useParams<{ id: string }>();
  const report = useApi<ChannelReport>(`/channels/${id}`);
  const history = useApi<{ snapshots: Snapshot[] }>(`/channels/${id}/history?days=90`);
  const [metric, setMetric] = useState<GrowthMetric>("subscribers");
  const [sort, setSort] = useState<"published_at" | "views" | "engagement_rate">("published_at");

  const title = report.data?.channel.title;
  useEffect(() => {
    if (title) document.title = `${title} · ChannelLens`;
  }, [title]);

  if (report.error) {
    return (
      <div className="space-y-4">
        <ErrorBox message={explain(report.error)} onRetry={report.reload} />
        <Link href="/" className="text-sm font-medium text-cobalt hover:text-cobalt-deep">
          Back to search
        </Link>
      </div>
    );
  }
  if (!report.data) return <DashboardSkeleton />;

  const { channel, summary, growth, videos } = report.data;
  const snaps = history.data?.snapshots ?? [];
  const joined = channel.published_at ? new Date(channel.published_at).getFullYear() : null;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <Avatar src={channel.thumbnail_url} name={channel.title} size={64} />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="wide truncate text-[1.75rem] leading-tight font-bold text-ink sm:text-[2.25rem]">
            {channel.title}
          </h1>
          <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-graphite">
            {channel.handle && <span>{channel.handle}</span>}
            {channel.country && <span>{channel.country}</span>}
            {joined && <span>On YouTube since {joined}</span>}
            <a
              className="font-medium text-cobalt underline-offset-2 hover:underline"
              href={`https://www.youtube.com/channel/${channel.id}`}
              target="_blank"
              rel="noreferrer"
            >
              Open on YouTube
            </a>
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <WatchButton channelId={channel.id} />
          <Link href={`/compare?ids=${channel.id}`} className="btn btn-ghost">
            Compare
          </Link>
        </div>
      </header>

      <section className="card p-5 sm:p-6" aria-label="Channel totals">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-0">
          <div className={bigCell}>
            <StatCard
              label="Subscribers"
              value={channel.subscribers == null ? "Hidden" : compact(channel.subscribers)}
              hint={channel.subscribers == null ? "The creator hides this" : full(channel.subscribers)}
              delta={deltaBadge(growth.d30, "subscribers", "in 30 days")}
            />
          </div>
          <div className={bigCell}>
            <StatCard
              label="Total views"
              value={compact(channel.views)}
              hint={full(channel.views)}
              delta={deltaBadge(growth.d30, "views", "in 30 days")}
            />
          </div>
          <div className={bigCell}>
            <StatCard label="Videos" value={full(channel.videos)} hint={`Figures below use the last ${summary.sample_size}`} />
          </div>
          <div className={bigCell}>
            <StatCard label="Views per upload" value={compact(summary.avg_views)} hint={`Median ${compact(summary.median_views)}`} />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6 border-t border-rule-soft pt-5 lg:grid-cols-4 lg:gap-0">
          <div className={bigCell}>
            <StatCard size="sm" label="Engagement" value={pct(summary.engagement_rate)} hint="Likes and comments per view" />
          </div>
          <div className={bigCell}>
            <StatCard
              size="sm"
              label="Upload pace"
              value={summary.uploads_per_week == null ? "—" : `${summary.uploads_per_week} a week`}
              hint="Across recent uploads"
            />
          </div>
          <div className={bigCell}>
            <StatCard size="sm" label="Short-form" value={share(summary.short_form_share)} hint="Uploads of 3 minutes or less" />
          </div>
          <div className={bigCell}>
            <StatCard
              size="sm"
              label="Estimated revenue"
              value={usdRange(summary.est_revenue_usd)}
              hint="Recent uploads at $1 to $4 per 1,000 views"
            />
          </div>
        </div>
      </section>

      {videos.length > 0 && (
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">How the last {videos.length} uploads did</h2>
          <p className="mb-5 text-sm text-graphite">
            Bar height is views, oldest upload on the left. Red marks the most-viewed one. Point at a bar to see which
            video it is.
          </p>
          <UploadFilmstrip videos={videos} topId={summary.top_video_id} />
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {videos.length > 0 && (
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-ink">Engagement by upload</h2>
            <p className="mb-4 text-sm text-graphite">
              Likes and comments as a share of views, oldest upload on the left. Each dot is one upload; the dashed line is the average
              {summary.engagement_rate != null ? `, ${pct(summary.engagement_rate)}` : ""}.
            </p>
            <EngagementChart videos={videos} average={summary.engagement_rate} />
          </section>
        )}

        <section className={`card p-5 sm:p-6 ${videos.length > 0 ? "" : "lg:col-span-2"}`}>
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">Growth</h2>
              <p className="text-sm text-graphite">
                {growth.days_tracked} daily snapshot{growth.days_tracked === 1 ? "" : "s"}
                {growth.since ? ` since ${longDate(growth.since)}` : ""}
                {growth.d7 ? `. Last 7 days: ${signed(growth.d7.subscribers)} subscribers, ${signed(growth.d7.views)} views` : ""}
              </p>
            </div>
            <div className="flex rounded-lg border border-rule p-0.5 text-sm" role="tablist" aria-label="Growth measure">
              {(["subscribers", "views"] as const).map((m) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={metric === m}
                  onClick={() => setMetric(m)}
                  className={`min-h-8 rounded-md px-3 font-medium capitalize transition-colors ${
                    metric === m ? "bg-ink text-white" : "text-graphite hover:text-ink"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          {!history.data && history.loading ? (
            <Skeleton className="h-[260px]" />
          ) : snaps.length >= 2 ? (
            <GrowthChart snapshots={snaps} metric={metric} />
          ) : (
            <div className="flex h-[240px] items-center rounded-lg border border-dashed border-rule p-6 text-sm leading-relaxed text-graphite">
              <p>
                YouTube&apos;s API only reports today&apos;s totals, so ChannelLens records them once a day for every
                channel on a watchlist. Add this channel to yours and its growth line starts tomorrow.
              </p>
            </div>
          )}
        </section>
      </div>

      {videos.length > 0 && (
        <section className="card px-2 pt-4 pb-2 sm:px-4">
          <h2 className="px-3 text-lg font-semibold text-ink">Recent uploads</h2>
          <VideoTable videos={videos} topId={summary.top_video_id} sort={sort} onSort={setSort} />
        </section>
      )}
    </div>
  );
}

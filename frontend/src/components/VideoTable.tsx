import Image from "next/image";
import { compact, duration, pct, timeAgo } from "@/lib/format";
import type { Video } from "@/lib/types";

type SortKey = "published_at" | "views" | "engagement_rate";

export function sortVideos(videos: Video[], key: SortKey): Video[] {
  return [...videos].sort((a, b) => {
    if (key === "published_at") return (b.published_at ?? "").localeCompare(a.published_at ?? "");
    return (b[key] ?? -1) - (a[key] ?? -1);
  });
}

export default function VideoTable({
  videos,
  topId,
  sort,
  onSort,
}: {
  videos: Video[];
  topId: string | null;
  sort: SortKey;
  onSort: (k: SortKey) => void;
}) {
  // Columns marked `wide` only appear from the sm breakpoint; on a phone the publish date moves under the title.
  const header = (key: SortKey, label: string, wide = false) => (
    <th
      className={`px-2 py-2.5 text-right font-medium sm:px-3 ${wide ? "hidden sm:table-cell" : ""}`}
      aria-sort={sort === key ? "descending" : "none"}
    >
      <button
        className={`whitespace-nowrap transition-colors hover:text-ink ${sort === key ? "font-semibold text-ink" : ""}`}
        onClick={() => onSort(key)}
      >
        {label}
        {sort === key ? " ↓" : ""}
      </button>
    </th>
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-graphite">
          <tr className="border-b border-rule">
            <th className="px-2 py-2.5 text-left font-medium sm:px-3">Video</th>
            {header("published_at", "Published", true)}
            <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Length</th>
            {header("views", "Views")}
            <th className="hidden px-3 py-2.5 text-right font-medium md:table-cell">Likes</th>
            {header("engagement_rate", "Engagement")}
          </tr>
        </thead>
        <tbody>
          {sortVideos(videos, sort).map((v) => (
            <tr key={v.id} className="border-b border-rule-soft last:border-b-0 hover:bg-paper">
              <td className="px-2 py-2.5 sm:px-3">
                <a
                  href={`https://www.youtube.com/watch?v=${v.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3"
                >
                  {v.thumbnail_url ? (
                    <Image
                      src={v.thumbnail_url}
                      alt=""
                      width={80}
                      height={45}
                      unoptimized
                      className={`hidden h-[45px] w-20 shrink-0 rounded bg-rule-soft object-cover sm:block ${
                        v.id === topId ? "ring-2 ring-tally ring-offset-1" : ""
                      }`}
                    />
                  ) : null}
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-medium text-ink group-hover:text-cobalt">
                      {v.title}
                      {v.id === topId && (
                        <span className="ml-2 rounded bg-tally px-1.5 py-0.5 text-[11px] font-semibold text-white">Top</span>
                      )}
                    </span>
                    <span className="text-xs text-graphite sm:hidden">{timeAgo(v.published_at)}</span>
                  </span>
                </a>
              </td>
              <td className="hidden px-3 py-2.5 text-right whitespace-nowrap text-graphite sm:table-cell">
                {timeAgo(v.published_at)}
              </td>
              <td className="hidden px-3 py-2.5 text-right text-graphite md:table-cell">{duration(v.duration_seconds)}</td>
              <td className="px-2 py-2.5 text-right font-semibold text-ink sm:px-3">{compact(v.views)}</td>
              <td className="hidden px-3 py-2.5 text-right text-graphite md:table-cell">
                {v.likes == null ? "Hidden" : compact(v.likes)}
              </td>
              <td className="px-2 py-2.5 text-right text-ink sm:px-3">{pct(v.engagement_rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

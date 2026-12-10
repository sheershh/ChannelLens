import HomeSearch from "@/components/HomeSearch";

const WHAT_YOU_GET = [
  {
    title: "Look up a channel",
    body: "Subscribers, total views, upload pace, engagement and how each of the last 20 uploads performed.",
  },
  {
    title: "Compare up to four",
    body: "Put channels side by side. The leader on each measure is marked.",
  },
  {
    title: "Track growth daily",
    body: "YouTube only reports today's totals. Add a channel to your watchlist and ChannelLens records its numbers every day.",
  },
];

export default function Home() {
  return (
    <div className="py-4 sm:py-10">
      <section className="max-w-3xl">
        <h1 className="wide text-[2.25rem] leading-[1.05] font-bold tracking-tight text-ink sm:text-[3.5rem]">
          Look up any YouTube channel.
        </h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-graphite">
          Paste a name, an @handle or a channel link to see how the channel and its recent uploads are doing.
        </p>
        <div className="mt-8">
          <HomeSearch />
        </div>
      </section>

      <dl className="mt-16 grid border-t border-rule sm:grid-cols-3">
        {WHAT_YOU_GET.map((f, i) => (
          <div
            key={f.title}
            className={`py-6 sm:pr-8 ${i > 0 ? "border-t border-rule sm:border-t-0 sm:border-l sm:pl-8" : ""}`}
          >
            <dt className="font-semibold text-ink">{f.title}</dt>
            <dd className="mt-2 max-w-sm text-sm leading-relaxed text-graphite">{f.body}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

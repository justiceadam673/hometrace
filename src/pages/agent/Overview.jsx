import { useMemo } from "react";
import { Link } from "react-router-dom";
import ActivityList from "@/components/ActivityList";
import PageHead from "@/components/PageHead";
import ViewsChart from "@/components/ViewsChart";
import { Count } from "@/components/ui";
import { useAgent } from "@/lib/store";
import { CONTACT } from "@/data/site";

export default function Overview() {
  const { user, listings, orders, activity, views, totalViews } = useAgent();
  const ids = useMemo(() => listings.map((l) => l.id), [listings]);
  const stats = [
    ["Active listings", listings.filter((l) => l.status === "active").length, "/agent/listings"],
    ["Open requests", orders.filter((o) => o.status === "Process").length, "/agent/orders"],
    ["Completed", orders.filter((o) => o.status === "Completed").length, "/agent/orders"],
    ["Listing views", totalViews, "/agent/listings"],
  ];
  const v = user.verification;
  return (
    <>
      <PageHead title={`Welcome, ${user.fullName.split(" ")[0]}`} text="Here's what's happening on HomeTrace right now." add />
      {v.status === "none" && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sun p-5">
          <p className="font-medium">Get verified so buyers know they can trust you.</p>
          <Link to="/verification" className="btn btn-sm btn-brand">Start verification</Link>
        </div>
      )}
      {v.status === "pending" && (
        <div className="mb-5 rounded-2xl bg-sun p-5">
          <p className="font-medium">Your verification is waiting for your certificate.</p>
          <p className="mt-1">
            Email {v.documentName} to <a className="underline underline-offset-4" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("Agent verification: " + user.fullName)}&body=${encodeURIComponent(`Name: ${user.fullName}\nEmail: ${user.email}\nPhone: ${user.phone}\n\nMy certificate is attached.`)}`}>{CONTACT.email}</a> so our team can review it.
          </p>
        </div>
      )}
      <div className="panel mb-5 grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        {stats.map(([t, n, to]) => (
          <Link key={t} to={to} className="-mt-px -ml-px border-t border-l border-line p-5 transition-colors hover:bg-wash sm:p-6">
            <span className="block text-4xl font-semibold tracking-tight text-brand sm:text-5xl"><Count value={n} /></span>
            <span className="mt-1.5 block text-[15px] text-muted">{t}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <ViewsChart views={views} ids={ids} />
        <section className="panel p-5 sm:p-7">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xl">Recent activity</h2>
            <Link to="/agent/activity" className="py-2 text-[15px] text-brand underline underline-offset-4">View all</Link>
          </div>
          <ActivityList items={activity.slice(0, 5)} />
        </section>
      </div>
    </>
  );
}

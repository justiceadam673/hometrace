import ActivityList from "@/components/ActivityList";
import PageHead from "@/components/PageHead";
import { useAgent } from "@/lib/store";

export default function Activity() {
  const { activity } = useAgent();
  return (
    <>
      <PageHead title="Activity" text="Requests, listing changes and alerts, newest first." />
      <div className="panel px-5 py-2 sm:px-7"><ActivityList items={activity} /></div>
    </>
  );
}

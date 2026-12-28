import { useNavigate } from "react-router-dom";
import PlanCards from "@/components/PlanCards";
import { attempt } from "@/components/toast";
import { choosePlan, useUser } from "@/lib/store";
import { PLANS } from "@/data/site";

export default function Plans() {
  const user = useUser();
  const go = useNavigate();
  return (
    <div className="wrap py-14 pb-24">
      <title>Plans and pricing | HomeTrace</title>
      <h1 className="h-section">Plans and pricing</h1>
      <p className="mt-3 mb-10 text-lg text-muted">Choose the plan that fits your property goals. Online payment isn't open yet, so paid plans are free to try for now.</p>
      <PlanCards
        current={user?.plan}
        onPick={async (plan) => {
          if (!user) go(`/signup?plan=${plan}`, { viewTransition: true });
          else if (await attempt(() => choosePlan(plan), `You're on the ${PLANS[plan].name} plan`)) go("/agent", { viewTransition: true });
        }}
      />
    </div>
  );
}

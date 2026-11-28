import DashboardLayout from "@/component/layout/Dashboardlayout";
import LiveMatches from "@/component/dashboard/Livematches";
import Statscards from "@/component/dashboard/Statscards";
import Fixtures from "@/component/dashboard/Fixtures";
import FeaturedMatch from "@/component/dashboard/FeaturedMatch";

export default function Home() {
  return (
    <DashboardLayout>
      <div className="space-y-10">
        <FeaturedMatch />
        <Statscards />
        <LiveMatches />
        <Fixtures />
      </div>
    </DashboardLayout>
  );
}

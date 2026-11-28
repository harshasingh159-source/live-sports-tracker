import Navbar from "./navbar";
import Sidebar from "./sidebar";
import { ScoreboardProvider } from "@/lib/scoreboard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ScoreboardProvider>
      <div className="relative min-h-screen bg-slate-950">
        {/* ambient glow behind the dashboard */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 bg-[radial-gradient(60%_40%_at_70%_0%,rgba(37,99,235,0.12),transparent),radial-gradient(40%_30%_at_10%_100%,rgba(124,58,237,0.08),transparent)]"
        />
        <Navbar />
        <div className="relative z-10 flex items-start">
          <Sidebar />
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </ScoreboardProvider>
  );
}

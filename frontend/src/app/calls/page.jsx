"use client";

import MainSidebar from "@/components/layout/MainSidebar";
import CallHistory from "@/components/call/CallHistory";

export default function CallsPage() {
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--background)]">
      <MainSidebar railOnly hideOnMobile />
      <CallHistory />
    </div>
  );
}

"use client";
import Sidebar from "@/components/layout/MainSidebar";

const Home = () => (
  <div className="bg-[var(--background)] w-full flex">
    <Sidebar />
    <div className="hidden md:flex flex-1 justify-center items-center relative overflow-hidden">
      <div className="absolute size-[32rem] rounded-full bg-indigo-500/10 blur-3xl" />
      <div className="relative text-center">
        <p className="text-sm uppercase tracking-[0.35em] text-[var(--accent)] font-bold mb-3">
          Chatzio
        </p>
        <h1 className="text-center text-5xl font-bold text-[var(--text)]">
          Your conversations, elevated.
        </h1>
      </div>
    </div>
  </div>
);
export default Home;

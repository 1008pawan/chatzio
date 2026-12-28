"use client";

import Link from "next/link";
import {
  IconCircleDashed,
  IconMessageCircle,
  IconPhoto,
  IconPhoneCall,
  IconUsers,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { ThemeToggle } from "../theme/ThemeProvider";

export default function SidebarRail({
  railOnly,
  hideOnMobile,
  chatsOpen,
  callsOpen,
  groupsOpen,
  messageSounds,
  onOpenStatus,
  onOpenMedia,
  onToggleMessageSounds,
}) {
  return (
    <nav
      className={`${railOnly ? `${hideOnMobile ? "hidden md:flex" : "flex"}` : "hidden md:flex"} w-16 shrink-0 h-full border-r border-[var(--border)] bg-[var(--surface)] flex-col items-center gap-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3`}
    >
      <Link
        href="/home"
        aria-label="Chats"
        aria-current={chatsOpen ? "page" : undefined}
        title="Chats"
        className={`size-11 cursor-pointer rounded-xl flex items-center justify-center ${chatsOpen ? "text-[var(--accent)] bg-[var(--accent)]/10" : "text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)]"}`}
      >
        <IconMessageCircle size={22} />
      </Link>
      <Link
        href="/calls"
        aria-label="Calls"
        aria-current={callsOpen ? "page" : undefined}
        title="Calls"
        className={`size-11 cursor-pointer rounded-xl flex items-center justify-center ${callsOpen ? "text-[var(--accent)] bg-[var(--accent)]/10" : "text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)]"}`}
      >
        <IconPhoneCall size={22} />
      </Link>
      <button
        type="button"
        onClick={onOpenStatus}
        aria-label="Status"
        title="Status"
        className="size-11 cursor-pointer rounded-xl text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
      >
        <IconCircleDashed size={22} />
      </button>
      <Link
        href="/creategroup"
        aria-label="Groups"
        aria-current={groupsOpen ? "page" : undefined}
        title="Groups"
        className={`size-11 cursor-pointer rounded-xl flex items-center justify-center ${groupsOpen ? "text-[var(--accent)] bg-[var(--accent)]/10" : "text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)]"}`}
      >
        <IconUsers size={22} />
      </Link>
      <button
        type="button"
        onClick={onOpenMedia}
        aria-label="Media"
        title="Shared media"
        className="size-11 cursor-pointer rounded-xl text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
      >
        <IconPhoto size={21} />
      </button>
      <div className="flex-1" />
      <ThemeToggle placement="right" />
      <button
        type="button"
        aria-label={
          messageSounds ? "Turn message sounds off" : "Turn message sounds on"
        }
        title={`Message sounds ${messageSounds ? "on" : "off"}`}
        onClick={onToggleMessageSounds}
        className={`size-11 cursor-pointer rounded-xl hover:bg-[var(--surface-hover)] flex items-center justify-center ${messageSounds ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
      >
        {messageSounds ? (
          <IconVolume size={21} />
        ) : (
          <IconVolumeOff size={21} />
        )}
      </button>
    </nav>
  );
}

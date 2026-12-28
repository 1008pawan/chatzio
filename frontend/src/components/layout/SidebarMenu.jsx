"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconArchive,
  IconDotsVertical,
  IconHeart,
  IconLock,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { logout } from "@/lib/api";

export default function SidebarMenu({
  chatLists,
  messageSounds,
  onToggleMessageSounds,
  onSelectFilter,
  onOpenMedia,
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  const showChatFilter = (filter) => {
    onSelectFilter(filter);
    setMenuOpen(false);
  };

  return (
    <div ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-label="More options"
        aria-expanded={menuOpen}
        className="size-10 cursor-pointer rounded-full flex justify-center items-center bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
      >
        <IconDotsVertical />
      </button>
      {menuOpen && (
        <div className="absolute right-0 top-full w-60 max-w-[calc(100vw-1.5rem)] bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-xl p-2 z-50">
          <button
            className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
            onClick={() => {
              setMenuOpen(false);
              router.push("/creategroup");
            }}
          >
            New group
          </button>
          <button
            className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
            onClick={() => {
              setMenuOpen(false);
              onOpenMedia();
            }}
          >
            Shared media
          </button>
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-lg p-2.5 text-left hover:bg-[var(--surface-hover)]"
            onClick={onToggleMessageSounds}
          >
            {messageSounds ? (
              <IconVolume size={17} />
            ) : (
              <IconVolumeOff size={17} />
            )}
            Message sounds {messageSounds ? "on" : "off"}
          </button>
          <button
            className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
            onClick={() => showChatFilter("Favorites")}
          >
            <span className="flex items-center gap-2">
              <IconHeart size={17} />
              Favorites
            </span>
          </button>
          <button
            className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
            onClick={() => showChatFilter("Archived")}
          >
            <span className="flex items-center gap-2">
              <IconArchive size={17} />
              Archived chats
            </span>
          </button>
          <button
            className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
            onClick={() => showChatFilter("Locked")}
          >
            <span className="flex items-center gap-2">
              <IconLock size={17} />
              Locked chats
            </span>
          </button>
          {chatLists.length > 0 && (
            <>
              <div className="my-1 border-t border-[var(--border)]" />
              {chatLists.map((list) => (
                <button
                  key={list.name}
                  className="block w-full truncate rounded-lg p-2.5 text-left hover:bg-[var(--surface-hover)]"
                  onClick={() => showChatFilter(`list:${list.name}`)}
                >
                  {list.name}
                </button>
              ))}
            </>
          )}
          <div className="my-1 border-t border-[var(--border)]" />
          <button
            className="block w-full text-left p-2.5 rounded-lg text-red-500 hover:bg-red-500/10"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

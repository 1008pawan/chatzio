"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  IconArchive,
  IconBellOff,
  IconCheck,
  IconChevronRight,
  IconDotsVertical,
  IconHeart,
  IconLock,
  IconLogout,
  IconPin,
  IconTrash,
  IconUsersGroup,
} from "@tabler/icons-react";
import { formatLastSeen } from "@/lib/formatLastSeen";
import Avatar from "./Avatar";

const UserList = ({
  chats,
  chatLists,
  unread,
  selected,
  loading = false,
  loadError = "",
  onRetry,
  onToggleArchive,
  onTogglePreference,
  onLockChat,
  onUnlockChat,
  onClearChat,
  onExitGroup,
  onCreateList,
}) => {
  const [openMenuId, setOpenMenuId] = useState(null);
  const [openListMenuId, setOpenListMenuId] = useState(null);
  const openMenuRef = useRef(null);

  useEffect(() => {
    setOpenMenuId(null);
    setOpenListMenuId(null);
  }, [selected]);

  useEffect(() => {
    if (openMenuId === null) {
      setOpenListMenuId(null);
      return;
    }

    const closeOnOutsideClick = (event) => {
      if (!openMenuRef.current?.contains(event.target)) setOpenMenuId(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpenMenuId(null);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMenuId]);

  return (
    <div className="mt-4 flex-1 overflow-auto pb-[env(safe-area-inset-bottom)] scrollbar-hide">
      {chats.map((c) => (
        <div
          key={c._id}
          className={`group mb-0.5 flex items-center gap-1 rounded-xl p-1.5 transition ${selected === c._id ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface)]"}`}
        >
          <Link
            href={`/message/${c._id}`}
            onClick={(event) => {
              if (c.isLocked) {
                event.preventDefault();
                onUnlockChat(c, { open: true });
              }
            }}
            className="flex min-w-0 flex-1 items-center gap-3 p-1"
          >
            <Avatar src={c.photo} isGroup={c.isGroup} isOnline={c.isOnline} />
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <h2 className="truncate text-sm font-semibold">{c.name}</h2>
                {c.isLocked && (
                  <IconLock
                    size={13}
                    aria-label="Locked chat"
                    className="shrink-0 text-[var(--muted)]"
                  />
                )}
                {c.isPinned && (
                  <IconPin
                    size={13}
                    aria-label="Pinned chat"
                    className="shrink-0 text-[var(--accent)]"
                  />
                )}
                {c.isGroup && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)]/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                    <IconUsersGroup size={11} />
                    Group
                  </span>
                )}
              </div>
              <p className="truncate text-[11px]">
                {c.isGroup ? (
                  <span className="text-[var(--muted)]">
                    {c.memberCount ?? c.members?.length ?? 0} members
                  </span>
                ) : c.isOnline ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-500">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Online
                  </span>
                ) : (
                  <span className="text-[var(--muted)]">
                    {formatLastSeen(c.lastSeen)}
                  </span>
                )}
              </p>
              <p className="truncate text-xs text-[var(--muted)]">
                {c.isLocked
                  ? "Locked chat"
                  : c.last?.message ||
                  (c.last?.mediaType && c.last.mediaType !== "text"
                    ? c.last.mediaType === "file"
                      ? "📎 Attachment"
                      : `📎 ${c.last.mediaType}`
                    : "No messages yet")}
              </p>
            </div>
            <span className="shrink-0 text-xs text-[var(--muted)]">
              {c.last &&
                new Date(c.last.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
            </span>
            {unread.includes(c._id) && (
              <span className="size-2 shrink-0 rounded-full bg-[var(--accent)]" />
            )}
          </Link>
          <div
            ref={openMenuId === c._id ? openMenuRef : null}
            className="relative shrink-0"
          >
            <button
              type="button"
              aria-label={`Options for ${c.name}`}
              aria-expanded={openMenuId === c._id}
              onClick={() =>
                setOpenMenuId((current) =>
                  current === c._id ? null : c._id,
                )
              }
              className={`flex size-8 items-center justify-center rounded-full text-[var(--muted)] transition hover:bg-[var(--surface-hover)] ${openMenuId === c._id ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"}`}
            >
              <IconDotsVertical size={18} />
            </button>
            {openMenuId === c._id && (
              <div className="absolute right-0 top-full z-40 mt-1 max-h-[80dvh] w-56 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-1.5 text-[var(--text)] shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onToggleArchive(c);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconArchive size={17} />
                  {c.isArchived ? "Unarchive chat" : "Archive chat"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    c.isLocked ? onUnlockChat(c, { permanent: true }) : onLockChat(c);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconLock size={17} />
                  {c.isLocked ? "Unlock chat" : "Lock chat"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onTogglePreference(c, "mute", !c.isMuted);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconBellOff size={17} />
                  {c.isMuted ? "Unmute notifications" : "Mute notifications"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onTogglePreference(c, "pin", !c.isPinned);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconPin size={17} />
                  {c.isPinned ? "Unpin chat" : "Pin chat"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onTogglePreference(c, "unread", !c.isUnread);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconCheck size={17} />
                  {c.isUnread ? "Mark as read" : "Mark as unread"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onTogglePreference(c, "favorite", !c.isFavorite);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconHeart size={17} />
                  {c.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                </button>
                <button
                  type="button"
                  aria-expanded={openListMenuId === c._id}
                  onClick={() =>
                    setOpenListMenuId((current) =>
                      current === c._id ? null : c._id,
                    )
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <span>Add to list</span>
                  <IconChevronRight size={16} />
                </button>
                {openListMenuId === c._id && (
                  <div className="max-h-48 overflow-y-auto border-y border-[var(--border)] py-1">
                    {chatLists.map((list) => {
                      const selectedList = (c.listNames || []).includes(
                        list.name,
                      );
                      return (
                        <button
                          key={list.name}
                          type="button"
                          onClick={() =>
                            onTogglePreference(
                              c,
                              "list",
                              !selectedList,
                              list.name,
                            )
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--surface-hover)]"
                        >
                          <span className="truncate">{list.name}</span>
                          {selectedList && <IconCheck size={16} />}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => onCreateList(c)}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--accent)] hover:bg-[var(--surface-hover)]"
                    >
                      Create new list
                    </button>
                  </div>
                )}
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuId(null);
                    onClearChat(c);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconTrash size={17} />
                  Clear chat
                </button>
                {c.isGroup && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      onExitGroup(c);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--surface-hover)]"
                  >
                    <IconLogout size={17} />
                    Exit group
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ))}
      {!chats.length && (
        <div className="flex flex-col items-center gap-3 px-3 py-8 text-center text-sm text-[var(--muted)]">
          {loading ? (
            <>
              <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
              <p>Loading chats...</p>
            </>
          ) : loadError ? (
            <>
              <p role="alert">{loadError}</p>
              <button
                type="button"
                onClick={onRetry}
                className="rounded-full px-3 py-1.5 font-medium text-[var(--accent)] hover:bg-[var(--surface-hover)]"
              >
                Retry
              </button>
            </>
          ) : (
            <p>No chats found.</p>
          )}
        </div>
      )}
    </div>
  );
};
export default UserList;

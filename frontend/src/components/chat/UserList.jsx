"use client";
import Link from "next/link";
import { IconUsersGroup } from "@tabler/icons-react";
import { formatLastSeen } from "@/lib/formatLastSeen";
import Avatar from "./Avatar";

const UserList = ({ chats, unread, selected }) => (
  <div className="mt-4 flex-1 overflow-auto scrollbar-hide">
    {chats.map((c) => (
      <Link
        key={c._id}
        href={`/message/${c._id}`}
        className={`flex items-center gap-3 rounded-xl p-2.5 mb-0.5 transition ${selected === c._id ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface)]"}`}
      >
        <Avatar src={c.photo} isGroup={c.isGroup} isOnline={c.isOnline} />
        <div className="flex-1 min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <h2 className="truncate text-sm font-semibold">{c.name}</h2>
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
          <p className="text-xs text-[var(--muted)] truncate">
            {c.last?.message ||
              (c.last?.mediaType && c.last.mediaType !== "text"
                ? c.last.mediaType === "file"
                  ? "📎 Attachment"
                  : `📎 ${c.last.mediaType}`
                : "No messages yet")}
          </p>
        </div>
        <span className="text-xs text-[var(--muted)]">
          {c.last &&
            new Date(c.last.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
        </span>
        {unread.includes(c._id) && (
          <span className="size-2 rounded-full bg-[var(--accent)]" />
        )}
      </Link>
    ))}
  </div>
);
export default UserList;

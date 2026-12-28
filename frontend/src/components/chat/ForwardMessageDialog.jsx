"use client";

import { IconShare3, IconX } from "@tabler/icons-react";
import Avatar from "./Avatar";
import { messagePreview } from "./chatUtils";

const ForwardMessageDialog = ({
  message,
  chats,
  loading,
  forwardingToId,
  onSelectChat,
  onClose,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="forward-title"
    onClick={() => !forwardingToId && onClose()}
    className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
  >
    <section
      onClick={(event) => event.stopPropagation()}
      className="flex max-h-[min(80dvh,36rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
    >
      <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
        <div>
          <h2 id="forward-title" className="font-semibold">
            Forward message
          </h2>
          <p className="max-w-64 truncate text-xs text-[var(--muted)]">
            {messagePreview(message)}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close forwarding dialog"
          disabled={Boolean(forwardingToId)}
          onClick={onClose}
          className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
        >
          <IconX size={19} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="flex justify-center py-10">
            <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
          </div>
        ) : chats.length ? (
          chats.map((target) => (
            <button
              key={target._id}
              type="button"
              disabled={Boolean(forwardingToId)}
              onClick={() => onSelectChat(target)}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[var(--surface-hover)] disabled:opacity-60"
            >
              <Avatar src={target.photo} isGroup={target.isGroup} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {target.name}
                </span>
                <span className="block text-xs text-[var(--muted)]">
                  {target.isGroup ? "Group" : "Chat"}
                </span>
              </span>
              {forwardingToId === target._id ? (
                <span className="size-4 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
              ) : (
                <IconShare3 size={18} className="text-[var(--accent)]" />
              )}
            </button>
          ))
        ) : (
          <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
            No other chats are available to forward to.
          </p>
        )}
      </div>
    </section>
  </div>
);

export default ForwardMessageDialog;

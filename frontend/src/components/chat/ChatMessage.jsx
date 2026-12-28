"use client";

import {
  IconArrowBackUp,
  IconCheck,
  IconChecks,
  IconCopy,
  IconDotsVertical,
  IconDownload,
  IconFile,
  IconMusic,
  IconMoodPlus,
  IconMoodSmile,
  IconPin,
  IconPhoto,
  IconShare3,
  IconStar,
  IconTrash,
  IconVideo,
  IconX,
} from "@tabler/icons-react";
import { getDownloadUrl, messagePreview, QUICK_REACTIONS, EMOJIS } from "./chatUtils";

const ChatMessage = ({
  message: m,
  mine,
  me,
  isGroup,
  reactionPickerMessageId,
  setReactionPickerMessageId,
  expandedReactionPickerId,
  setExpandedReactionPickerId,
  reactionPickerRef,
  updateReaction,
  openingOnceId,
  openViewOnce,
  openMessageMenuId,
  setOpenMessageMenuId,
  messageMenuRef,
  deletingMessageId,
  setReplyToMessage,
  messageInput,
  copyMessage,
  openForwardDialog,
  updateMessageFlag,
  deleteChatMessage,
}) => {
  if (m.isSystemMessage)
    return (
      <div
        aria-live="polite"
        className="mx-auto my-2 w-fit max-w-[90%] rounded-full bg-[var(--surface)] px-4 py-1.5 text-center text-xs text-[var(--muted)] shadow-sm"
      >
        {m.message}
      </div>
    );

  const reactionCounts = (m.reactions || []).reduce(
    (counts, reaction) =>
      counts.set(reaction.emoji, (counts.get(reaction.emoji) || 0) + 1),
    new Map(),
  );

  return (
    <div
      className={`flex ${mine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`group relative flex items-start gap-1 ${mine ? "flex-row-reverse" : ""} ${reactionCounts.size > 0 && !m.deletedAt ? "pb-8" : ""}`}
      >
        {!m.deletedAt && (
          <div
            className={`absolute top-full z-20 mt-1 max-w-[calc(100vw-1.5rem)] items-center gap-0.5 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--sidebar)] px-1 py-1 shadow-lg md:bottom-full md:top-auto md:mb-2 md:mt-0 ${reactionPickerMessageId === m._id ? "flex" : "hidden group-hover:flex group-focus-within:flex"} ${mine ? "right-0" : "left-0"}`}
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`React with ${emoji}`}
                title={emoji}
                onClick={() => updateReaction(m, emoji)}
                className="flex size-8 items-center justify-center rounded-full text-lg transition hover:scale-125 hover:bg-[var(--surface-hover)]"
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              aria-label="More reaction emojis"
              title="More emojis"
              aria-expanded={expandedReactionPickerId === m._id}
              onClick={() =>
                setExpandedReactionPickerId((current) =>
                  current === m._id ? null : m._id,
                )
              }
              className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-hover)]"
            >
              <IconMoodSmile size={17} />
              <span>More</span>
            </button>
          </div>
        )}
        {expandedReactionPickerId === m._id && !m.deletedAt && (
          <div
            ref={reactionPickerRef}
            className={`absolute top-full z-30 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-3 text-[var(--text)] shadow-2xl md:bottom-full md:top-auto md:mb-2 md:mt-0 ${mine ? "right-0" : "left-0"}`}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-xs font-semibold text-[var(--muted)]">
                Choose a reaction
              </p>
              <button
                type="button"
                aria-label="Close emoji picker"
                onClick={() => {
                  setExpandedReactionPickerId(null);
                  setReactionPickerMessageId(null);
                }}
                className="rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              >
                <IconX size={15} />
              </button>
            </div>
            <div className="grid max-h-40 grid-cols-8 gap-1 overflow-y-auto">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React with ${emoji}`}
                  title={emoji}
                  onClick={() => updateReaction(m, emoji)}
                  className="flex size-8 items-center justify-center rounded-lg text-xl hover:bg-[var(--surface-hover)]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
        <div
          className={`max-w-[88%] break-words rounded-2xl px-4 py-2 text-[var(--text)] sm:max-w-lg ${mine ? "bg-[var(--bubble-me)]" : "bg-[var(--bubble-other)]"}`}
        >
          {m.isForwarded && !m.deletedAt && (
            <p className="mb-1 flex items-center gap-1 text-[11px] italic text-[var(--muted)]">
              <IconShare3 size={13} />
              Forwarded
            </p>
          )}
          {m.replyTo && !m.deletedAt && (
            <div className="mb-2 rounded-lg border-l-2 border-[var(--accent)] bg-black/5 px-2.5 py-1.5 dark:bg-white/5">
              <p className="truncate text-xs font-semibold text-[var(--accent)]">
                {m.replyTo.senderId?.fullName || "Message"}
              </p>
              <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                {messagePreview(m.replyTo)}
              </p>
            </div>
          )}
          {isGroup && !mine && (
            <p className="text-xs font-semibold text-[var(--accent)]">
              {m.senderId.fullName}
            </p>
          )}
          {m.deletedAt ? (
            <p className="py-1 text-sm italic text-[var(--muted)]">
              {mine ? "You deleted this message" : "This message was deleted"}
            </p>
          ) : m.viewOnce ? (
            <div className="mb-2 flex w-56 max-w-full items-center gap-3 rounded-xl bg-black/10 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
                {m.mediaType === "image" ? (
                  <IconPhoto size={21} />
                ) : (
                  <IconVideo size={21} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {m.mediaType === "image" ? "Photo" : "Video"} · View once
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {m.viewOnceOpened
                    ? "Opened"
                    : mine
                      ? "Waiting to be opened"
                      : "Only you can open this once"}
                </p>
              </div>
              {!mine && !m.viewOnceOpened && (
                <button
                  type="button"
                  disabled={openingOnceId === m._id}
                  onClick={() => openViewOnce(m)}
                  className="shrink-0 rounded-full bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-60"
                >
                  {openingOnceId === m._id ? "Opening..." : "Tap to view"}
                </button>
              )}
            </div>
          ) : (
            <>
              {m.mediaType === "image" && m.mediaUrl && (
                <div className="mb-2">
                  <a href={m.mediaUrl} target="_blank" rel="noreferrer">
                    <img
                      src={m.mediaUrl}
                      alt={m.mediaName || "Shared photo"}
                      className="max-h-80 max-w-full rounded-xl object-contain"
                    />
                  </a>
                  <a
                    href={getDownloadUrl(m.mediaUrl)}
                    download={m.mediaName || "chatzio-photo"}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                  >
                    <IconDownload size={15} />
                    Download photo
                  </a>
                </div>
              )}
              {m.mediaType === "video" && m.mediaUrl && (
                <div className="mb-2">
                  <video
                    src={m.mediaUrl}
                    controls
                    playsInline
                    className="max-h-80 max-w-full rounded-xl"
                  />
                  <a
                    href={getDownloadUrl(m.mediaUrl)}
                    download={m.mediaName || "chatzio-video"}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                  >
                    <IconDownload size={15} />
                    Download video
                  </a>
                </div>
              )}
              {m.mediaType === "audio" && m.mediaUrl && (
                <div className="mb-2 w-56 max-w-full">
                  <p className="mb-1 flex items-center gap-2 text-xs">
                    <IconMusic size={15} />
                    {m.mediaName || "Audio"}
                  </p>
                  <audio src={m.mediaUrl} controls className="max-w-full" />
                  <a
                    href={getDownloadUrl(m.mediaUrl)}
                    download={m.mediaName || "chatzio-audio"}
                    className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                  >
                    <IconDownload size={15} />
                    Download audio
                  </a>
                </div>
              )}
              {m.mediaType === "file" && m.mediaUrl && (
                <div className="mb-2 flex items-center gap-2 rounded-xl bg-black/10 p-3">
                  <IconFile size={22} />
                  <a
                    href={m.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate text-sm underline"
                  >
                    {m.mediaName || "Shared file"}
                  </a>
                  <a
                    href={getDownloadUrl(m.mediaUrl)}
                    download={m.mediaName || "chatzio-file"}
                    aria-label={`Download ${m.mediaName || "file"}`}
                    title="Download file"
                    className="shrink-0 rounded-lg p-2 text-[var(--accent)] hover:bg-black/10"
                  >
                    <IconDownload size={18} />
                  </a>
                </div>
              )}
              {m.message && <p className="whitespace-pre-wrap">{m.message}</p>}
            </>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5 text-[10px] text-[var(--muted)]">
            {m.isPinned && <IconPin size={12} aria-label="Pinned" />}
            {m.isStarred && <IconStar size={12} aria-label="Starred" />}
            <span>{new Date(m.createdAt).toLocaleString()}</span>
            {mine && !isGroup && !m.deletedAt && (
              <span
                aria-label={
                  m.seenAt
                    ? `Read at ${new Date(m.seenAt).toLocaleString()}`
                    : m.deliveredAt
                      ? "Delivered"
                      : "Sent"
                }
                title={
                  m.seenAt
                    ? `Read at ${new Date(m.seenAt).toLocaleString()}`
                    : m.deliveredAt
                      ? "Delivered"
                      : "Sent"
                }
                className={m.seenAt ? "text-sky-500" : "text-[var(--muted)]"}
              >
                {m.deliveredAt || m.seenAt ? (
                  <IconChecks size={14} />
                ) : (
                  <IconCheck size={14} />
                )}
              </span>
            )}
            {mine && m.seenAt && !isGroup && !m.deletedAt && (
              <span className="text-sky-600 dark:text-sky-400">
                Read{" "}
                {new Date(m.seenAt).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        </div>
        {reactionCounts.size > 0 && !m.deletedAt && (
          <div
            className={`absolute bottom-0 z-10 flex gap-1 ${mine ? "right-0" : "left-0"}`}
          >
            {[...reactionCounts].map(([emoji, count]) => {
              const selected = (m.reactions || []).some(
                (reaction) =>
                  String(reaction.userId) === String(me) &&
                  reaction.emoji === emoji,
              );
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => updateReaction(m, selected ? null : emoji)}
                  aria-label={`${emoji} reaction, ${count} ${count === 1 ? "person" : "people"}`}
                  className={`flex h-7 items-center gap-1 rounded-full border px-2 text-xs shadow-sm ${selected ? "border-[var(--accent)] bg-[var(--accent)]/15" : "border-[var(--border)] bg-[var(--sidebar)]"}`}
                >
                  <span>{emoji}</span>
                  <span className="text-[var(--muted)]">{count}</span>
                </button>
              );
            })}
          </div>
        )}
        {!m.deletedAt && (
          <div
            ref={openMessageMenuId === m._id ? messageMenuRef : null}
            className="relative mt-1"
          >
            <button
              type="button"
              aria-label="Message options"
              aria-expanded={openMessageMenuId === m._id}
              disabled={deletingMessageId === m._id}
              onClick={() =>
                setOpenMessageMenuId((current) =>
                  current === m._id ? null : m._id,
                )
              }
              className={`rounded-full p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-50 ${openMessageMenuId === m._id ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"}`}
            >
              <IconDotsVertical size={18} />
            </button>
            {openMessageMenuId === m._id && (
              <div
                className={`absolute top-0 z-40 w-52 max-w-[calc(100vw-1.5rem)] rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-1.5 text-[var(--text)] shadow-xl ${mine ? "right-0 md:right-full md:mr-1" : "left-0 md:left-full md:ml-1"}`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setReplyToMessage(m);
                    setOpenMessageMenuId(null);
                    messageInput.current?.focus();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconArrowBackUp size={16} />
                  Reply
                </button>
                {m.message && (
                  <button
                    type="button"
                    onClick={() => copyMessage(m)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                  >
                    <IconCopy size={16} />
                    Copy
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReactionPickerMessageId((current) =>
                      current === m._id ? null : m._id,
                    );
                    setExpandedReactionPickerId(m._id);
                    setOpenMessageMenuId(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconMoodPlus size={16} />
                  React
                </button>
                <button
                  type="button"
                  disabled={m.viewOnce}
                  onClick={() => openForwardDialog(m)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <IconShare3 size={16} />
                  Forward
                </button>
                <button
                  type="button"
                  onClick={() => updateMessageFlag(m, "pin")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconPin size={16} />
                  {m.isPinned ? "Unpin for me" : "Pin for me"}
                </button>
                <button
                  type="button"
                  onClick={() => updateMessageFlag(m, "star")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                >
                  <IconStar size={16} />
                  {m.isStarred ? "Remove star" : "Star"}
                </button>
                <div className="my-1 border-t border-[var(--border)]" />
                <button
                  type="button"
                  disabled={deletingMessageId === m._id}
                  onClick={() => deleteChatMessage(m, "me")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50"
                >
                  <IconTrash size={16} />
                  Delete for me
                </button>
                {mine && (
                  <button
                    type="button"
                    disabled={deletingMessageId === m._id}
                    onClick={() => deleteChatMessage(m, "everyone")}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <IconTrash size={16} />
                    Delete for everyone
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;

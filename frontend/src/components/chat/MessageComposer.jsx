"use client";

import {
  IconCamera,
  IconEye,
  IconEyeOff,
  IconFile,
  IconMusic,
  IconMoodSmile,
  IconPhoto,
  IconPlus,
  IconSend,
  IconVideo,
  IconX,
} from "@tabler/icons-react";
import { EMOJIS, messagePreview } from "./chatUtils";

export default function MessageComposer({
  chat,
  replyToMessage,
  setReplyToMessage,
  send,
  imageInput,
  videoInput,
  audioInput,
  fileInput,
  cameraPhotoInput,
  cameraVideoInput,
  uploadAttachment,
  attachmentPicker,
  attachmentMenu,
  setAttachmentMenu,
  emojiOpen,
  setEmojiOpen,
  openCamera,
  viewOnceNext,
  setViewOnceNext,
  emojiPicker,
  insertEmoji,
  messageInput,
  text,
  setText,
  uploading,
}) {
  return (
    <>
      {replyToMessage && (
        <div className="mx-2 mt-2 flex items-center gap-3 rounded-2xl border-l-4 border-[var(--accent)] bg-[var(--surface)] px-3 py-2 sm:mx-4">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-[var(--accent)]">
              Replying to {replyToMessage.senderId?.fullName || "message"}
            </span>
            <span className="block truncate text-sm text-[var(--muted)]">
              {messagePreview(replyToMessage)}
            </span>
          </span>
          <button
            type="button"
            aria-label="Cancel reply"
            onClick={() => setReplyToMessage(null)}
            className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          >
            <IconX size={18} />
          </button>
        </div>
      )}
      {chat?.isBlocked && !chat.isGroup ? (
        <div className="border-t border-[var(--border)] bg-[var(--sidebar)] px-4 py-4 text-center text-sm text-[var(--muted)]">
          Messaging and calling are unavailable for this chat.
        </div>
      ) : (
        <form
          onSubmit={send}
          className="pl-[calc(0.5rem+env(safe-area-inset-left))] pr-[calc(0.5rem+env(safe-area-inset-right))] pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-4 flex gap-1.5 sm:gap-2 items-center"
        >
          <input
            ref={imageInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={uploadAttachment}
          />
          <input
            ref={videoInput}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={uploadAttachment}
          />
          <input
            ref={audioInput}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={uploadAttachment}
          />
          <input
            ref={fileInput}
            type="file"
            className="hidden"
            onChange={uploadAttachment}
          />
          <input
            ref={cameraPhotoInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={uploadAttachment}
          />
          <input
            ref={cameraVideoInput}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={uploadAttachment}
          />
          <div ref={attachmentPicker} className="relative">
            <button
              type="button"
              aria-label="Attach a file"
              onClick={() => {
                setEmojiOpen(false);
                setAttachmentMenu((open) => !open);
              }}
              className="size-11 shrink-0 rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
            >
              {attachmentMenu ? <IconX size={22} /> : <IconPlus size={23} />}
            </button>
            {attachmentMenu && (
              <div className="absolute bottom-14 left-0 z-30 w-52 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-2 shadow-2xl">
                {[
                  { label: "Photos", icon: IconPhoto, input: imageInput },
                  { label: "Videos", icon: IconVideo, input: videoInput },
                  {
                    label: "Take a photo",
                    icon: IconCamera,
                    action: () => openCamera("photo"),
                  },
                  {
                    label: "Record a video",
                    icon: IconVideo,
                    action: () => openCamera("video"),
                  },
                  { label: "Music & audio", icon: IconMusic, input: audioInput },
                  {
                    label: "Documents & other files",
                    icon: IconFile,
                    input: fileInput,
                  },
                ].map(({ label, icon: Icon, input, action }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setAttachmentMenu(false);
                      if (action) action();
                      else input.current?.click();
                    }}
                    className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-[var(--text)] hover:bg-[var(--surface-hover)] flex items-center gap-3"
                  >
                    <Icon size={19} className="text-[var(--accent)]" />
                    {label}
                  </button>
                ))}
                <div className="mt-1 border-t border-[var(--border)] pt-1">
                  <button
                    type="button"
                    aria-pressed={viewOnceNext}
                    onClick={() => setViewOnceNext((enabled) => !enabled)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] ${viewOnceNext ? "text-[var(--accent)]" : "text-[var(--text)]"}`}
                  >
                    {viewOnceNext ? (
                      <IconEye size={19} />
                    ) : (
                      <IconEyeOff size={19} />
                    )}
                    <span className="flex-1">View once</span>
                    <span
                      className={`flex size-5 items-center justify-center rounded-full border text-[10px] font-bold ${viewOnceNext ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-[var(--muted)]"}`}
                    >
                      1
                    </span>
                  </button>
                  <p className="px-3 pb-1 text-[10px] text-[var(--muted)]">
                    Applies to the next photo or video
                  </p>
                </div>
              </div>
            )}
          </div>
          <div ref={emojiPicker} className="relative">
            <button
              type="button"
              aria-label="Choose an emoji"
              aria-expanded={emojiOpen}
              onClick={() => {
                setAttachmentMenu(false);
                setEmojiOpen((open) => !open);
              }}
              className={`size-11 shrink-0 rounded-full flex items-center justify-center hover:bg-[var(--surface-hover)] ${emojiOpen ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
            >
              <IconMoodSmile size={23} />
            </button>
            {emojiOpen && (
              <div className="absolute bottom-14 right-0 z-30 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-3 shadow-2xl">
                <p className="mb-2 px-1 text-xs font-semibold text-[var(--muted)]">
                  Choose an emoji
                </p>
                <div className="grid grid-cols-8 gap-1">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label={`Insert emoji ${emoji}`}
                      title={emoji}
                      onClick={() => insertEmoji(emoji)}
                      className="flex size-8 items-center justify-center rounded-lg text-xl hover:bg-[var(--surface-hover)]"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <input
            ref={messageInput}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2000}
            placeholder="Type a message..."
            className="flex-1 min-w-0 px-4 py-3 rounded-full bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            aria-label="Send"
            disabled={uploading || !text.trim()}
            className="size-11 shrink-0 rounded-full bg-[var(--accent)] text-white flex justify-center items-center disabled:opacity-50"
          >
            {uploading ? (
              <span className="size-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <IconSend />
            )}
          </button>
        </form>
      )}
    </>
  );
}

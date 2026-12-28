"use client";

import {
  IconCrop,
  IconMoodSmile,
  IconMusic,
  IconSend,
  IconX,
} from "@tabler/icons-react";

export default function StatusDraftEditor({
  draft,
  setDraft,
  cropToFill,
  setCropToFill,
  editorTool,
  setEditorTool,
  draftMusicRef,
  selectDraftMusic,
  overlayText,
  setOverlayText,
  sticker,
  setSticker,
  draftCaption,
  setDraftCaption,
  draftMusic,
  setDraftMusic,
  publishDraft,
  creating,
}) {
  return (
    <div className="fixed inset-0 z-[90] flex h-dvh flex-col bg-[#090d10] text-white">
      <div className="h-[calc(4rem+env(safe-area-inset-top))] shrink-0 px-4 pt-[env(safe-area-inset-top)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDraft(null)}
            aria-label="Close editor"
            className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <IconX size={22} />
          </button>
          <button
            onClick={() => setDraft(null)}
            aria-label="Reset image"
            className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <span className="text-xl">↶</span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            aria-label="Crop"
            onClick={() => setCropToFill((value) => !value)}
            className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 ${cropToFill ? "bg-white/15" : ""}`}
          >
            <IconCrop size={20} />
          </button>
          <button
            aria-label="Add text overlay"
            onClick={() => setEditorTool(editorTool === "text" ? null : "text")}
            className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 font-serif text-xl ${editorTool === "text" ? "bg-white/15" : ""}`}
          >
            Aa
          </button>
          <button
            aria-label="Sticker"
            onClick={() =>
              setEditorTool(editorTool === "stickers" ? null : "stickers")
            }
            className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 ${editorTool === "stickers" ? "bg-white/15" : ""}`}
          >
            <span className="size-5 rounded-full border-2 border-white flex items-center justify-center text-xs">
              :)
            </span>
          </button>
          <button
            aria-label="Music"
            onClick={() => draftMusicRef.current?.click()}
            className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <IconMusic size={20} />
          </button>
          <button
            aria-label="Emoji"
            onClick={() =>
              setEditorTool(editorTool === "stickers" ? null : "stickers")
            }
            className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
          >
            <IconMoodSmile size={20} />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 flex items-center justify-center px-5 py-2">
        <div className="relative h-full max-h-[70dvh] aspect-[9/16] max-w-[70vw] overflow-hidden rounded-sm bg-black shadow-2xl">
          {draft.kind === "video" ? (
            <video
              src={draft.preview}
              controls
              muted
              autoPlay
              playsInline
              className={`absolute inset-0 w-full h-full ${cropToFill ? "object-cover" : "object-contain"}`}
            />
          ) : (
            <img
              src={draft.preview}
              alt="Status preview"
              className={`absolute inset-0 w-full h-full ${cropToFill ? "object-cover" : "object-contain"}`}
            />
          )}
          {overlayText && (
            <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 z-10 text-center pointer-events-none">
              <span className="inline-block max-w-full whitespace-pre-wrap break-words bg-black/45 px-3 py-1.5 text-2xl font-bold text-white shadow [text-shadow:0_2px_8px_rgba(0,0,0,0.8)]">
                {overlayText}
              </span>
            </div>
          )}
          {sticker && (
            <div className="absolute bottom-20 left-0 right-0 z-10 text-center text-6xl drop-shadow-lg pointer-events-none">
              {sticker}
            </div>
          )}
          {editorTool === "text" && (
            <div className="absolute inset-x-3 top-3 z-20 rounded-xl bg-black/75 p-3 backdrop-blur">
              <input
                autoFocus
                value={overlayText}
                onChange={(event) =>
                  setOverlayText(event.target.value.slice(0, 200))
                }
                placeholder="Type text on your photo"
                className="w-full bg-transparent text-center text-white outline-none placeholder:text-white/60"
              />
              <div className="mt-2 flex justify-end">
                <button
                  onClick={() => setEditorTool(null)}
                  className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white"
                >
                  Done
                </button>
              </div>
            </div>
          )}
          {editorTool === "stickers" && (
            <div className="absolute inset-x-3 top-3 z-20 flex flex-wrap justify-center gap-2 rounded-xl bg-black/75 p-3 backdrop-blur">
              {[
                "❤️",
                "😂",
                "🔥",
                "😍",
                "👍",
                "🎉",
                "✨",
                "🥰",
                "🙌",
                "☀️",
              ].map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => {
                    setSticker(emoji);
                    setEditorTool(null);
                  }}
                  className="size-10 rounded-lg text-2xl hover:bg-white/15"
                >
                  {emoji}
                </button>
              ))}
              {sticker && (
                <button
                  onClick={() => setSticker("")}
                  className="basis-full text-xs text-white/70 hover:text-white"
                >
                  Remove sticker
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <input
        ref={draftMusicRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={selectDraftMusic}
      />
      <div className="h-[calc(6rem+env(safe-area-inset-bottom))] shrink-0 px-3 pb-[env(safe-area-inset-bottom)] sm:px-5 md:px-8 flex items-center gap-2 sm:gap-3">
        <div className="relative size-12 shrink-0 rounded-lg border-2 border-emerald-500 p-0.5">
          {draft.kind === "video" ? (
            <video
              src={draft.preview}
              muted
              className="w-full h-full rounded object-cover"
            />
          ) : (
            <img
              src={draft.preview}
              alt=""
              className="w-full h-full rounded object-cover"
            />
          )}
        </div>
        <input
          value={draftCaption}
          onChange={(event) => setDraftCaption(event.target.value)}
          maxLength={500}
          placeholder="Add a caption"
          className="h-12 min-w-0 flex-1 rounded-full bg-white/10 px-5 text-white placeholder:text-white/60 outline-none border border-white/5"
        />
        {draftMusic && (
          <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs text-white max-w-52">
            <span className="truncate max-w-20">{draftMusic.title}</span>
            <audio src={draftMusic.preview} controls className="h-8 w-28" />
            <button
              onClick={() => setDraftMusic(null)}
              aria-label="Remove music"
              className="text-white/70 hover:text-white"
            >
              <IconX size={14} />
            </button>
          </div>
        )}
        <button
          onClick={publishDraft}
          disabled={creating}
          aria-label="Share status"
          className="size-14 shrink-0 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white flex items-center justify-center"
        >
          {creating ? (
            <span className="size-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          ) : (
            <IconSend size={23} fill="currentColor" />
          )}
        </button>
      </div>
    </div>
  );
}

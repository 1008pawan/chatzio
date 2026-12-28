"use client";

import { IconArrowLeft, IconCircleDashed, IconPlayerPlay } from "@tabler/icons-react";

export default function StatusViewer({ selected, onClose }) {
  return (
    <main
      onClick={() => selected && onClose()}
      className={`relative flex-1 items-center justify-center overflow-hidden bg-[#111b21] ${selected ? "flex" : "hidden md:flex"}`}
    >
      {selected ? (
        <div
          onClick={(event) => event.stopPropagation()}
          className="w-full h-full max-w-xl p-6 flex items-center justify-center"
        >
          <button
            onClick={onClose}
            aria-label="Back to status list"
            className="absolute left-4 top-4 z-30 size-10 rounded-full bg-black/40 text-white flex items-center justify-center md:hidden"
          >
            <IconArrowLeft size={20} />
          </button>
          <div className="relative w-full aspect-[9/16] max-h-[calc(100dvh-3rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-800 shadow-2xl flex flex-col overflow-hidden">
            {selected.status.mediaUrl &&
              (selected.status.mediaType === "video" ? (
                <video
                  key={selected.status._id}
                  src={selected.status.mediaUrl}
                  controls
                  autoPlay
                  muted
                  playsInline
                  className="absolute inset-0 z-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  key={selected.status._id}
                  src={selected.status.mediaUrl}
                  alt="Status media"
                  className="absolute inset-0 z-0 w-full h-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ))}
            <div className="absolute inset-0 z-[1] bg-gradient-to-b from-black/35 via-transparent to-black/55" />
            <p className="relative z-10 p-4 text-sm font-bold text-white">
              {selected.status.userId?.fullName || "My status"}
            </p>
            {(selected.status.overlayText || selected.status.sticker) && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 pointer-events-none">
                {selected.status.overlayText && (
                  <span className="max-w-full whitespace-pre-wrap break-words bg-black/45 px-3 py-1.5 text-center text-2xl font-bold text-white shadow [text-shadow:0_2px_8px_rgba(0,0,0,0.8)]">
                    {selected.status.overlayText}
                  </span>
                )}
                {selected.status.sticker && (
                  <span className="text-6xl drop-shadow-lg">
                    {selected.status.sticker}
                  </span>
                )}
              </div>
            )}
            <p
              className={`relative z-10 max-w-md px-10 text-center text-3xl font-bold text-white break-words ${selected.status.mediaUrl ? "mt-auto mb-16 self-center" : "m-auto"}`}
            >
              {selected.status.text}
            </p>
            {selected.status.musicUrl && (
              <div className="relative z-20 mx-5 mb-5 rounded-2xl border border-white/20 bg-black/45 backdrop-blur-md p-3 text-white">
                <div className="flex items-center gap-3">
                  <button
                    onClick={(event) => {
                      event.preventDefault();
                      const audio =
                        event.currentTarget.parentElement.querySelector("audio");
                      audio.paused ? audio.play() : audio.pause();
                    }}
                    className="size-10 shrink-0 rounded-full bg-white text-indigo-700 flex items-center justify-center"
                  >
                    <IconPlayerPlay size={18} fill="currentColor" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">
                      {selected.status.musicTitle || "Music status"}
                    </p>
                    <p className="text-xs text-white/70">Now playing</p>
                  </div>
                  <audio
                    className="hidden"
                    src={selected.status.musicUrl}
                    controls
                    preload="metadata"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center text-white/65 px-5">
          <IconCircleDashed
            size={64}
            stroke={1.7}
            className="mx-auto mb-7 text-white/25"
          />
          <h2 className="text-2xl md:text-3xl font-normal text-white mb-3">
            Share statuses
          </h2>
          <p className="text-sm md:text-base">
            Share photos, videos and text that disappear after 24 hours.
          </p>
        </div>
      )}
    </main>
  );
}

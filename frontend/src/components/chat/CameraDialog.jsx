"use client";

import {
  IconCamera,
  IconSwitchHorizontal,
  IconVideo,
  IconX,
} from "@tabler/icons-react";

const CameraDialog = ({
  mode,
  facing,
  setFacing,
  ready,
  recording,
  error,
  previewRef,
  onClose,
  onFallback,
  onCapture,
  onStartRecording,
  onFinishRecording,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="camera-title"
    onClick={onClose}
    className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
  >
    <div
      onClick={(event) => event.stopPropagation()}
      className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
    >
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <div>
          <h2 id="camera-title" className="font-semibold">
            {mode === "photo" ? "Take a photo" : "Record a video"}
          </h2>
          <p className="text-xs text-[var(--muted)]">
            {mode === "photo"
              ? "Capture a photo to send in this chat"
              : "Record a video to send in this chat"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={
              facing === "environment"
                ? "Switch to front camera"
                : "Switch to back camera"
            }
            title={
              facing === "environment"
                ? "Switch to front camera"
                : "Switch to back camera"
            }
            disabled={!ready || recording}
            onClick={() =>
              setFacing((current) =>
                current === "environment" ? "user" : "environment",
              )
            }
            className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40"
          >
            <IconSwitchHorizontal size={20} />
          </button>
          <button
            type="button"
            aria-label="Close camera"
            onClick={onClose}
            className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          >
            <IconX size={20} />
          </button>
        </div>
      </div>
      <div className="relative aspect-video bg-black">
        <video
          ref={previewRef}
          autoPlay
          muted
          playsInline
          className="size-full object-contain"
        />
        {recording && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
            <span className="size-2 rounded-full bg-red-500" />
            Recording
          </span>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/75 p-6 text-center text-sm text-white">
            {error}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 p-4 sm:p-5">
        {error ? (
          <button
            type="button"
            onClick={onFallback}
            className="rounded-full border border-[var(--border)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--surface-hover)]"
          >
            Use device camera or choose a file
          </button>
        ) : mode === "photo" ? (
          <button
            type="button"
            disabled={!ready}
            onClick={onCapture}
            className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-50"
          >
            <IconCamera size={20} />
            Capture photo
          </button>
        ) : recording ? (
          <button
            type="button"
            onClick={onFinishRecording}
            className="flex items-center gap-2 rounded-full bg-red-500 px-6 py-3 font-semibold text-white hover:bg-red-600"
          >
            <span className="size-3 rounded-sm bg-white" />
            Stop & send video
          </button>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={onStartRecording}
            className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-50"
          >
            <IconVideo size={20} />
            Start recording
          </button>
        )}
      </div>
    </div>
  </div>
);

export default CameraDialog;

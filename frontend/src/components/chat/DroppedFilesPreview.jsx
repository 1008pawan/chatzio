"use client";

import {
  IconClock,
  IconFile,
  IconMusic,
  IconPlus,
  IconSend,
  IconVideo,
  IconX,
} from "@tabler/icons-react";

const DroppedFilesPreview = ({
  files,
  selectedIndex,
  caption,
  onCaptionChange,
  inputRef,
  onFilesSelected,
  onSelectFile,
  onRemoveFile,
  onClose,
  onToggleViewOnce,
  viewOnce,
  onSend,
  onAddFiles,
  sending,
  uploading,
}) => {
  const activeFile = files[selectedIndex] || files[0];
  const activeFileType = activeFile.file.type || "";
  const busy = sending || uploading;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drop-preview-title"
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/90 text-white"
    >
      <section className="flex h-full w-full max-w-6xl flex-col overflow-hidden bg-[#0b141a] sm:h-[min(92dvh,52rem)] sm:rounded-2xl sm:border sm:border-white/10">
        <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-5 sm:pt-3">
          <button
            type="button"
            aria-label="Cancel file preview"
            disabled={busy}
            onClick={onClose}
            className="rounded-full p-2 text-white/75 transition hover:bg-white/10 disabled:opacity-40"
          >
            <IconX size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <h2 id="drop-preview-title" className="truncate font-semibold">
              {files.length === 1 ? "Preview file" : `Preview ${files.length} files`}
            </h2>
            <p className="truncate text-xs text-white/55">
              {sending ? "Sending files..." : activeFile.file.name}
            </p>
          </div>
        </header>

        <main className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3 sm:p-6">
          {activeFileType.startsWith("image/") && activeFile.previewUrl ? (
            <img
              src={activeFile.previewUrl}
              alt={activeFile.file.name}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
          ) : activeFileType.startsWith("video/") && activeFile.previewUrl ? (
            <video
              src={activeFile.previewUrl}
              controls
              playsInline
              className="max-h-full max-w-full rounded-lg"
            />
          ) : activeFileType.startsWith("audio/") && activeFile.previewUrl ? (
            <div className="flex w-full max-w-lg flex-col items-center gap-5 text-center">
              <IconMusic size={64} className="text-white/70" />
              <p className="max-w-full break-all text-sm">
                {activeFile.file.name}
              </p>
              <audio
                src={activeFile.previewUrl}
                controls
                className="w-full"
              />
            </div>
          ) : (
            <div className="flex max-w-lg flex-col items-center gap-4 text-center">
              <IconFile size={72} className="text-white/70" />
              <p className="max-w-full break-all font-medium">
                {activeFile.file.name}
              </p>
              <p className="text-sm text-white/55">
                {(activeFile.file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          )}
        </main>

        <div className="shrink-0 px-3 pb-3 sm:px-6">
          <input
            value={caption}
            onChange={(event) => onCaptionChange(event.target.value)}
            maxLength={2000}
            placeholder="Add a caption"
            aria-label="Add a caption"
            disabled={busy}
            className="h-11 w-full rounded-full bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/45 focus:ring-2 focus:ring-white/20 disabled:opacity-60"
          />
        </div>

        <footer className="flex shrink-0 items-center gap-3 border-t border-white/10 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-4">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1">
            {files.map((attachment, index) => (
              <div key={attachment.id} className="relative shrink-0">
                <button
                  type="button"
                  aria-label={`Preview ${attachment.file.name}`}
                  aria-pressed={index === selectedIndex}
                  disabled={busy}
                  onClick={() => onSelectFile(index)}
                  className={`flex size-12 items-center justify-center overflow-hidden rounded-lg border-2 bg-white/10 transition ${
                    index === selectedIndex
                      ? "border-white"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  {attachment.previewUrl &&
                  attachment.file.type.startsWith("image/") ? (
                    <img
                      src={attachment.previewUrl}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : attachment.file.type.startsWith("video/") ? (
                    <IconVideo size={21} />
                  ) : attachment.file.type.startsWith("audio/") ? (
                    <IconMusic size={21} />
                  ) : (
                    <IconFile size={21} />
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${attachment.file.name}`}
                  disabled={busy}
                  onClick={() => onRemoveFile(attachment.id)}
                  className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-[#34434b] text-white hover:bg-red-600 disabled:opacity-40"
                >
                  <IconX size={13} />
                </button>
              </div>
            ))}
            <button
              type="button"
              aria-label="Add more files"
              disabled={busy}
              onClick={onAddFiles}
              className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/35 text-white/75 transition hover:bg-white/10 disabled:opacity-40"
            >
              <IconPlus size={22} />
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={onFilesSelected}
            />
          </div>

          {files[0]?.file.type.match(/^(image|video)\//) && (
            <button
              type="button"
              aria-pressed={viewOnce}
              aria-label="Toggle view-once for the first file"
              title="View once for the first file"
              disabled={busy}
              onClick={onToggleViewOnce}
              className={`flex size-11 shrink-0 items-center justify-center rounded-full transition ${
                viewOnce
                  ? "bg-white text-[#0b141a]"
                  : "bg-white/10 text-white/80 hover:bg-white/20"
              } disabled:opacity-40`}
            >
              <IconClock size={20} />
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={onSend}
            className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#00a884] px-4 font-semibold text-white transition hover:bg-[#06cf9c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? (
              <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <IconSend size={19} />
            )}
            <span className="hidden sm:inline">
              {sending
                ? "Sending..."
                : `Send${files.length > 1 ? ` (${files.length})` : ""}`}
            </span>
          </button>
        </footer>
      </section>
    </div>
  );
};

export default DroppedFilesPreview;

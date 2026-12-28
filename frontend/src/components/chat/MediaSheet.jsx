"use client";

import { useEffect, useState } from "react";
import { IconPhoto, IconX } from "@tabler/icons-react";
import { api } from "@/lib/api";

const MediaSheet = ({ open, onClose, onOpenChat }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError("");
    api
      .get("/message/media")
      .then(({ data }) => {
        if (active) setItems(data);
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError.response?.data?.message || "Media could not be loaded",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-black/50"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Shared media"
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between border-b border-[var(--border)] px-5 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            <IconPhoto size={20} className="text-[var(--accent)]" />
            <h2 className="font-semibold">Shared media</h2>
          </div>
          <button
            type="button"
            aria-label="Close shared media"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          >
            <IconX size={19} />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {loading ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              Loading media…
            </p>
          ) : error ? (
            <p role="alert" className="py-12 text-center text-sm text-red-500">
              {error}
            </p>
          ) : items.length ? (
            <div className="grid grid-cols-3 gap-2">
              {items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => onOpenChat(item.chatId)}
                  aria-label={`Open conversation with ${item.groupId?.groupsName || item.senderId?.fullName || "contact"}`}
                  className="aspect-square overflow-hidden rounded-lg bg-[var(--surface)]"
                >
                  {item.mediaType === "video" ? (
                    <video
                      src={item.mediaUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span
                      role="img"
                      aria-label={item.mediaName || "Shared photo"}
                      className="block size-full bg-cover bg-center"
                      style={{ backgroundImage: `url("${item.mediaUrl}")` }}
                    />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[var(--muted)]">
              No shared photos or videos yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default MediaSheet;

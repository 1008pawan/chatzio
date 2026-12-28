"use client";

import { IconX } from "@tabler/icons-react";

const ViewOnceDialog = ({ media, onClose }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="View-once media"
    onClick={onClose}
    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
  >
    <div
      onClick={(event) => event.stopPropagation()}
      className="relative flex max-h-full max-w-full flex-col items-center"
    >
      <button
        type="button"
        aria-label="Close view-once media"
        onClick={onClose}
        className="absolute -right-2 -top-12 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
      >
        <IconX size={22} />
      </button>
      {media.mediaType === "image" ? (
        <img
          src={media.mediaUrl}
          alt="View-once photo"
          className="max-h-[82dvh] max-w-[92vw] rounded-xl object-contain"
        />
      ) : (
        <video
          src={media.mediaUrl}
          controls
          playsInline
          autoPlay
          onEnded={onClose}
          className="max-h-[82dvh] max-w-[92vw] rounded-xl"
        />
      )}
      <p className="mt-3 text-sm text-white/75">
        This photo or video can only be opened once.
      </p>
    </div>
  </div>
);

export default ViewOnceDialog;

"use client";

import { IconClock } from "@tabler/icons-react";

const DisappearingRequestDialog = ({
  requesterName,
  updating,
  onRespond,
}) => (
  <div
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="disappearing-request-title"
    aria-describedby="disappearing-request-description"
    className="fixed inset-0 z-[105] flex items-center justify-center bg-black/70 p-4"
  >
    <section className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] p-5 text-[var(--text)] shadow-2xl sm:p-6">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
        <IconClock size={24} />
      </div>
      <h2 id="disappearing-request-title" className="text-lg font-semibold">
        Disappearing messages request
      </h2>
      <p
        id="disappearing-request-description"
        className="mt-2 text-sm leading-6 text-[var(--muted)]"
      >
        {requesterName} wants to enable disappearing messages. If you accept,
        messages sent after activation will disappear 2 minutes after they are
        seen. Declining keeps this chat unchanged.
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={updating}
          onClick={() => onRespond(false)}
          className="h-10 rounded-xl border border-[var(--border)] px-4 text-sm font-semibold transition hover:bg-[var(--surface-hover)] disabled:opacity-50"
        >
          Decline
        </button>
        <button
          type="button"
          disabled={updating}
          onClick={() => onRespond(true)}
          className="h-10 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
        >
          {updating ? "Updating..." : "Turn on for both"}
        </button>
      </div>
    </section>
  </div>
);

export default DisappearingRequestDialog;

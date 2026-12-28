"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconArrowDownLeft,
  IconArrowLeft,
  IconArrowUpRight,
  IconDotsVertical,
  IconMessageCircle,
  IconPhone,
  IconPhoneCall,
  IconSearch,
  IconTrash,
  IconVideo,
  IconX,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { api, getChatList, getSocket } from "@/lib/api";
import { useCalls } from "../chat/CallProvider";
import Avatar from "../chat/Avatar";

const callName = (call) =>
  call?.isGroup
    ? call.groupId?.groupsName || "Group call"
    : call.peerId?.fullName || "Unknown contact";

const callPhoto = (call) =>
  call?.isGroup ? call.groupId?.profilePhoto : call.peerId?.profilePhoto;

const dateLabel = (dateValue) => {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const daysAgo = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) /
      86_400_000,
  );
  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return date.toLocaleDateString(undefined, { weekday: "long" });
  return date.toLocaleDateString();
};

const timeLabel = (dateValue) =>
  new Date(dateValue).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

const durationLabel = (seconds, status) => {
  if (status !== "completed") return "Not answered";
  if (!seconds) return "0 sec";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    return `${hours} hr ${minutes % 60} min`;
  }
  if (!minutes) return `${remainingSeconds} sec`;
  return `${minutes} min ${remainingSeconds} sec`;
};

const callSummary = (call) => {
  if (call.status === "missed" || call.status === "declined") return "Missed";
  const direction = call.direction === "outgoing" ? "Outgoing" : "Incoming";
  return `${direction} ${call.mode} call`;
};

export default function CallHistory() {
  const router = useRouter();
  const { startCall } = useCalls();
  const [history, setHistory] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [contactSearch, setContactSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [error, setError] = useState("");
  const [menuId, setMenuId] = useState(null);
  const [newCallOpen, setNewCallOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuId && !newCallOpen) return;

    const closeOnOutsideClick = (event) => {
      if (menuId && !menuRef.current?.contains(event.target))
        setMenuId(null);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setMenuId(null);
      setNewCallOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuId, newCallOpen]);

  const loadHistory = useCallback(async () => {
    try {
      const { data } = await api.get("/call");
      setHistory(data);
      setSelectedId((current) => {
        if (data.some((call) => call._id === current)) return current;
        return window.matchMedia("(min-width: 768px)").matches
          ? data[0]?._id || null
          : null;
      });
      setError("");
    } catch (loadError) {
      console.error("Could not load call history:", loadError);
      setError("Call history could not be loaded.");
      toast.error(
        loadError.response?.data?.message || "Call history could not be loaded",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
    const socket = getSocket();
    socket.on("call:ended", loadHistory);
    return () => socket.off("call:ended", loadHistory);
  }, [loadHistory]);

  const selectedCall = history.find((call) => call._id === selectedId) || null;
  const filteredHistory = useMemo(
    () =>
      history.filter((call) =>
        callName(call).toLowerCase().includes(search.toLowerCase()),
      ),
    [history, search],
  );
  const detailCalls = useMemo(
    () =>
      selectedCall
        ? history.filter(
            (call) =>
              String(call.chatId) === String(selectedCall.chatId) &&
              call.isGroup === selectedCall.isGroup,
          )
        : [],
    [history, selectedCall],
  );
  const filteredContacts = useMemo(
    () =>
      contacts.filter((contact) =>
        contact.name?.toLowerCase().includes(contactSearch.toLowerCase()),
      ),
    [contacts, contactSearch],
  );

  const openNewCall = async () => {
    setNewCallOpen(true);
    setContactSearch("");
    setLoadingContacts(true);
    try {
      const { data } = await getChatList();
      setContacts(data);
    } catch (loadError) {
      console.error("Could not load contacts for a call:", loadError);
      setNewCallOpen(false);
      toast.error(
        loadError.response?.data?.message || "Contacts could not be loaded",
      );
    } finally {
      setLoadingContacts(false);
    }
  };

  const deleteCall = async (call) => {
    try {
      await api.delete(`/call/${call._id}`);
      const remaining = history.filter((item) => item._id !== call._id);
      setHistory(remaining);
      if (selectedId === call._id)
        setSelectedId(remaining[0]?._id || null);
      setMenuId(null);
      toast.success("Call removed from history");
    } catch (deleteError) {
      toast.error(
        deleteError.response?.data?.message ||
          "Call history entry could not be deleted",
      );
    }
  };

  const startContactCall = (contact, mode) => {
    setNewCallOpen(false);
    void startCall({
      chatId: contact._id,
      chatName: contact.name,
      mode,
    });
  };

  const startHistoryCall = (call, mode) => {
    setMenuId(null);
    void startCall({
      chatId: call.chatId,
      chatName: callName(call),
      mode,
    });
  };

  const sendMessage = (call) => router.push(`/message/${call.chatId}`);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 bg-[var(--background)] text-[var(--text)]">
      <aside
        className={`${selectedCall ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sidebar)] md:w-[410px]`}
      >
        <header className="flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between px-5 pt-[env(safe-area-inset-top)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/home")}
              aria-label="Back to chats"
              className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] md:hidden"
            >
              <IconArrowLeft size={20} />
            </button>
            <h1 className="text-xl font-semibold">Calls</h1>
          </div>
          <button
            type="button"
            onClick={openNewCall}
            aria-label="Start a new call"
            title="Start a new call"
            className="flex size-10 items-center justify-center rounded-full bg-emerald-500 text-white transition hover:bg-emerald-400"
          >
            <IconPhoneCall size={21} />
          </button>
        </header>
        <label className="mx-5 mb-3 flex h-10 shrink-0 items-center gap-2 rounded-full bg-[var(--surface)] px-3">
          <IconSearch size={18} className="text-[var(--muted)]" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search calls"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
          />
        </label>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {loading ? (
            <div className="flex justify-center py-12">
              <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
            </div>
          ) : error ? (
            <div className="p-5 text-center text-sm text-[var(--muted)]">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadHistory();
                }}
                className="mt-3 font-semibold text-[var(--accent)]"
              >
                Try again
              </button>
            </div>
          ) : filteredHistory.length ? (
            filteredHistory.map((call) => {
              const missed =
                call.status === "missed" || call.status === "declined";
              const active = call._id === selectedId;
              return (
                <div
                  key={call._id}
                  ref={menuId === call._id ? menuRef : null}
                  className={`group relative mb-1 flex items-center rounded-2xl transition ${active ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface)]"}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(call._id);
                      setMenuId(null);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left"
                  >
                    <Avatar src={callPhoto(call)} isGroup={call.isGroup} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {callName(call)}
                      </span>
                      <span
                        className={`mt-1 flex items-center gap-1 text-xs ${missed ? "text-red-500" : "text-[var(--muted)]"}`}
                      >
                        {call.direction === "outgoing" ? (
                          <IconArrowUpRight size={14} />
                        ) : (
                          <IconArrowDownLeft size={14} />
                        )}
                        {call.mode === "video" ? (
                          <IconVideo size={14} />
                        ) : (
                          <IconPhone size={14} />
                        )}
                        {callSummary(call)}
                      </span>
                    </span>
                    <span className="self-start whitespace-nowrap pt-1 text-[10px] text-[var(--muted)]">
                      {dateLabel(call.startedAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`More actions for ${callName(call)}`}
                    aria-expanded={menuId === call._id}
                    onClick={() =>
                      setMenuId((current) =>
                        current === call._id ? null : call._id,
                      )
                    }
                    className={`absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--muted)] shadow-sm hover:bg-[var(--surface-hover)] ${menuId === call._id ? "flex" : "hidden group-hover:flex"}`}
                  >
                    <IconDotsVertical size={18} />
                  </button>
                  {menuId === call._id && (
                    <div className="absolute right-2 top-12 z-20 w-44 rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-1.5 shadow-2xl">
                      <button
                        type="button"
                        onClick={() => sendMessage(call)}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <IconMessageCircle size={17} /> Message
                      </button>
                      <button
                        type="button"
                        onClick={() => startHistoryCall(call, "video")}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <IconVideo size={17} /> Video call
                      </button>
                      <button
                        type="button"
                        onClick={() => startHistoryCall(call, "voice")}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                      >
                        <IconPhone size={17} /> Voice call
                      </button>
                      <div className="my-1 border-t border-[var(--border)]" />
                      <button
                        type="button"
                        onClick={() => void deleteCall(call)}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-500 hover:bg-red-500/10"
                      >
                        <IconTrash size={17} /> Delete
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <p className="px-5 py-12 text-center text-sm text-[var(--muted)]">
              {search ? "No calls match your search." : "Your calls will appear here."}
            </p>
          )}
        </div>
      </aside>

      <main
        className={`${selectedCall ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col bg-[var(--background)]`}
      >
        {selectedCall ? (
          <>
            <header className="flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between border-b border-[var(--border)] px-4 pt-[env(safe-area-inset-top)] sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Back to calls"
                  className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] md:hidden"
                >
                  <IconArrowLeft size={20} />
                </button>
                <h2 className="truncate text-lg font-semibold">Call info</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="Close call info"
                className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              >
                <IconX size={20} />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-6 sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              <section className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)]">
                <header className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-6">
                  <Avatar
                    src={callPhoto(selectedCall)}
                    isGroup={selectedCall.isGroup}
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">
                    {callName(selectedCall)}
                  </span>
                  <button
                    type="button"
                    onClick={() => sendMessage(selectedCall)}
                    aria-label="Message"
                    title="Message"
                    className="flex size-10 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  >
                    <IconMessageCircle size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => startHistoryCall(selectedCall, "video")}
                    aria-label="Start video call"
                    title="Video call"
                    className="flex size-10 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  >
                    <IconVideo size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => startHistoryCall(selectedCall, "voice")}
                    aria-label="Start voice call"
                    title="Voice call"
                    className="flex size-10 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  >
                    <IconPhone size={20} />
                  </button>
                </header>
                <div className="p-4 sm:p-6">
                  {detailCalls.map((call, index) => {
                    const missed =
                      call.status === "missed" || call.status === "declined";
                    return (
                      <div key={call._id}>
                        {(index === 0 ||
                          dateLabel(detailCalls[index - 1].startedAt) !==
                            dateLabel(call.startedAt)) && (
                          <p className="mb-2 mt-3 text-xs text-[var(--muted)]">
                            {dateLabel(call.startedAt)}
                          </p>
                        )}
                        <div className="flex items-center gap-3 border-b border-[var(--border)]/70 py-4 last:border-b-0">
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-full ${missed ? "bg-red-500/10 text-red-500" : "bg-[var(--surface)] text-[var(--muted)]"}`}
                          >
                            {call.mode === "video" ? (
                              <IconVideo size={18} />
                            ) : (
                              <IconPhone size={18} />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-sm font-semibold ${missed ? "text-red-500" : ""}`}
                            >
                              {callSummary(call)}
                            </span>
                            <span className="mt-1 block text-xs text-[var(--muted)]">
                              {timeLabel(call.startedAt)}
                            </span>
                          </span>
                          <span className="text-right text-xs text-[var(--muted)]">
                            {durationLabel(call.durationSeconds, call.status)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="hidden flex-1 items-center justify-center text-sm text-[var(--muted)] md:flex">
            Select a call to see its details
          </div>
        )}
      </main>

      {newCallOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-call-title"
          onClick={() => setNewCallOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
        >
          <section
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[min(80dvh,38rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h2 id="new-call-title" className="font-semibold">
                New call
              </h2>
              <button
                type="button"
                aria-label="Close new call"
                onClick={() => setNewCallOpen(false)}
                className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
              >
                <IconX size={19} />
              </button>
            </header>
            <label className="m-3 flex h-10 items-center gap-2 rounded-full bg-[var(--surface)] px-3">
              <IconSearch size={17} className="text-[var(--muted)]" />
              <input
                type="search"
                value={contactSearch}
                onChange={(event) => setContactSearch(event.target.value)}
                placeholder="Search name"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
              />
            </label>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {loadingContacts ? (
                <div className="flex justify-center py-8">
                  <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
                </div>
              ) : filteredContacts.length ? (
                filteredContacts.map((contact) => (
                  <div
                    key={contact._id}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface)]"
                  >
                    <Avatar src={contact.photo} isGroup={contact.isGroup} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">
                      {contact.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Voice call ${contact.name}`}
                      title="Voice call"
                      onClick={() => startContactCall(contact, "voice")}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent)]"
                    >
                      <IconPhone size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Video call ${contact.name}`}
                      title="Video call"
                      onClick={() => startContactCall(contact, "video")}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--accent)]"
                    >
                      <IconVideo size={18} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="px-3 py-8 text-center text-sm text-[var(--muted)]">
                  No contacts found.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

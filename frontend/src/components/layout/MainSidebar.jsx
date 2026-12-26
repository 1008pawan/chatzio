"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  IconDotsVertical,
  IconMessageCircle,
  IconCircleDashed,
  IconUsers,
  IconPhoto,
  IconSearch,
  IconVolume,
  IconVolumeOff,
  IconPhoneCall,
} from "@tabler/icons-react";
import { api, getSocket, getUserId, logout } from "@/lib/api";
import UserList from "../chat/UserList";
import StatusSheet from "../status/StatusSheet";
import { ThemeToggle } from "../theme/ThemeProvider";

let messageSoundContext;

const playMessageSound = async () => {
  const AudioContextClass = window.AudioContext;
  if (!AudioContextClass) return;
  messageSoundContext ??= new AudioContextClass();
  if (messageSoundContext.state === "suspended")
    await messageSoundContext.resume();

  const start = messageSoundContext.currentTime;
  [880, 1174].forEach((frequency, index) => {
    const oscillator = messageSoundContext.createOscillator();
    const volume = messageSoundContext.createGain();
    const noteStart = start + index * 0.12;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.0001, noteStart);
    volume.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.16);
    oscillator.connect(volume);
    volume.connect(messageSoundContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + 0.17);
  });
};

const MainSidebar = ({ hideOnMobile = false, railOnly = false }) => {
  const router = useRouter();
  const pathname = usePathname();
  const callsOpen = pathname.startsWith("/calls");
  const openId = pathname.split("/message/")[1];
  const openRef = useRef(openId);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);
  const [search, setSearch] = useState("");
  const [chats, setChats] = useState([]);
  const [unread, setUnread] = useState([]);
  const [filter, setFilter] = useState("All");
  const [statusOpen, setStatusOpen] = useState(false);
  const [messageSounds, setMessageSounds] = useState(true);
  const messageSoundsRef = useRef(true);

  useEffect(() => {
    if (!menu) return;

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenu(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenu(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menu]);

  const load = useCallback(
    () =>
      api
        .get("/message/chats")
        .then((r) => {
          const me = getUserId();
          setChats(
            r.data.filter(
              (chat) => chat.isGroup || String(chat._id) !== String(me),
            ),
          );
        })
        .catch(console.error),
    [],
  );

  useEffect(() => {
    const enabled = localStorage.getItem("chatzio-message-sound") !== "off";
    setMessageSounds(enabled);
    messageSoundsRef.current = enabled;
  }, []);

  useEffect(() => {
    openRef.current = openId;
    setUnread((u) => u.filter((x) => x !== openId));
  }, [openId]);

  useEffect(() => {
    const me = getUserId();
    if (!me) return logout();
    load();
    const socket = getSocket();
    const onMessage = (m) => {
      const senderId = String(m.senderId?._id || m.senderId);
      const chatId =
        m.groupId || (senderId === String(me) ? m.receiverId : senderId);
      if (senderId !== String(me) && messageSoundsRef.current) {
        playMessageSound().catch((error) =>
          console.error("Message sound could not play:", error),
        );
      }
      if (senderId !== String(me) && chatId !== openRef.current)
        setUnread((u) => [...new Set([...u, chatId])]);
      load();
    };
    const onPresence = (presence) => {
      setChats((current) =>
        current.map((chat) =>
          chat._id === presence.userId
            ? {
                ...chat,
                isOnline: presence.isOnline,
                lastSeen: presence.lastSeen,
              }
            : chat,
        ),
      );
    };
    socket
      .on("receiveMessage", onMessage)
      .on("groupCreated", load)
      .on("groupUpdated", load)
      .on("messageDeleted", load)
      .on("presenceChanged", onPresence)
      .on("statusCreated", load)
      .on("statusDeleted", load);
    return () => {
      socket
        .off("receiveMessage", onMessage)
        .off("groupCreated", load)
        .off("groupUpdated", load)
        .off("messageDeleted", load)
        .off("presenceChanged", onPresence)
        .off("statusCreated", load)
        .off("statusDeleted", load);
    };
  }, [load]);

  const toggleMessageSounds = () => {
    const enabled = !messageSoundsRef.current;
    messageSoundsRef.current = enabled;
    setMessageSounds(enabled);
    localStorage.setItem("chatzio-message-sound", enabled ? "on" : "off");
    if (enabled) {
      playMessageSound().catch((error) =>
        console.error("Message sound could not play:", error),
      );
    }
  };

  const shown = chats.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) &&
      (filter !== "Unread" || unread.includes(c._id)) &&
      (filter !== "Groups" || c.isGroup),
  );

  return (
    <div
      className={`h-dvh shrink-0 bg-[var(--sidebar)] text-[var(--text)] border-r border-[var(--border)] ${railOnly ? "hidden md:flex md:w-16" : `w-full md:w-[424px] ${openId || hideOnMobile ? "hidden md:flex" : "flex"}`}`}
    >
      <nav
        className={`${railOnly ? "flex" : "hidden md:flex"} w-16 shrink-0 h-full border-r border-[var(--border)] bg-[var(--surface)] flex-col items-center py-3 gap-2`}
      >
        <button
          onClick={() => router.push("/home")}
          aria-label="Chats"
          className={`size-11 cursor-pointer rounded-xl flex items-center justify-center ${callsOpen ? "text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)]" : "text-[var(--accent)] bg-[var(--accent)]/10"}`}
        >
          <IconMessageCircle size={22} />
        </button>
        <button
          onClick={() => router.push("/calls")}
          aria-label="Calls"
          className={`size-11 cursor-pointer rounded-xl flex items-center justify-center ${callsOpen ? "text-[var(--accent)] bg-[var(--accent)]/10" : "text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)]"}`}
        >
          <IconPhoneCall size={22} />
        </button>
        <button
          onClick={() => setStatusOpen(true)}
          aria-label="Status"
          className="size-11 cursor-pointer rounded-xl text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
        >
          <IconCircleDashed size={22} />
        </button>
        <button
          onClick={() => router.push("/creategroup")}
          aria-label="Groups"
          className="size-11 cursor-pointer rounded-xl text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
        >
          <IconUsers size={22} />
        </button>
        <button
          onClick={() => setStatusOpen(true)}
          aria-label="Media"
          className="size-11 cursor-pointer rounded-xl text-[var(--muted)] hover:text-[var(--accent)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
        >
          <IconPhoto size={21} />
        </button>
        <div className="flex-1" />
        <ThemeToggle placement="right" />
        <button
          type="button"
          aria-label={
            messageSounds ? "Turn message sounds off" : "Turn message sounds on"
          }
          title={`Message sounds ${messageSounds ? "on" : "off"}`}
          onClick={toggleMessageSounds}
          className={`size-11 cursor-pointer rounded-xl hover:bg-[var(--surface-hover)] flex items-center justify-center ${messageSounds ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
        >
          {messageSounds ? (
            <IconVolume size={21} />
          ) : (
            <IconVolumeOff size={21} />
          )}
        </button>
      </nav>
      {!railOnly && (
        <div className="min-w-0 flex-1 flex flex-col px-3">
        <div
          ref={menuRef}
          className="h-16 md:h-20 shrink-0 flex justify-between items-center relative"
        >
          <div>
            <p className="hidden md:block text-[10px] uppercase tracking-[0.28em] text-[var(--accent)] font-bold">
              Stay close, share more
            </p>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Chatzio
            </h1>
          </div>
          <div className="flex items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={() => router.push("/calls")}
              aria-label="Calls"
              className="md:hidden size-10 cursor-pointer rounded-full flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            >
              <IconPhoneCall size={20} />
            </button>
            <button
              type="button"
              onClick={() => setStatusOpen(true)}
              aria-label="Open status"
              className="md:hidden size-10 cursor-pointer rounded-full flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-hover)]"
            >
              <IconCircleDashed size={20} />
            </button>
            <div className="md:hidden">
              <ThemeToggle placement="below" />
            </div>
            <button
              type="button"
              aria-label={
                messageSounds
                  ? "Turn message sounds off"
                  : "Turn message sounds on"
              }
              title={`Message sounds ${messageSounds ? "on" : "off"}`}
              onClick={toggleMessageSounds}
              className={`md:hidden size-10 cursor-pointer rounded-full flex items-center justify-center hover:bg-[var(--surface-hover)] ${messageSounds ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
            >
              {messageSounds ? (
                <IconVolume size={20} />
              ) : (
                <IconVolumeOff size={20} />
              )}
            </button>
            <div ref={menuRef}>
              <button
                onClick={() => setMenu(!menu)}
                className="size-10 cursor-pointer rounded-full flex justify-center items-center bg-[var(--surface)] hover:bg-[var(--surface-hover)]"
              >
                <IconDotsVertical />
              </button>
              {menu && (
                <div className="absolute right-0 top-16 w-52 bg-[var(--surface)] border border-[var(--border)] rounded-xl shadow-xl p-2 z-50">
                  <button
                    className="block w-full text-left p-2.5 rounded-lg hover:bg-[var(--surface-hover)]"
                    onClick={() => router.push("/creategroup")}
                  >
                    New group
                  </button>
                  <button
                    className="block w-full text-left p-2.5 rounded-lg text-red-500 hover:bg-red-500/10"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="mt-2 md:mt-0 p-2.5 bg-[var(--surface)] border border-[var(--border)] rounded-full flex items-center gap-2">
          <IconSearch className="text-[var(--muted)]" />
          <input
            type="search"
            placeholder="Search or start new chat"
            className="focus:outline-none w-full bg-transparent"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 mt-3 text-[var(--muted)]">
          {["All", "Unread", "Groups"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`border border-[var(--border)] rounded-full px-3 py-1.5 text-sm ${filter === f ? "bg-[var(--accent)] text-white border-[var(--accent)]" : "hover:bg-[var(--surface-hover)]"}`}
            >
              {f}
            </button>
          ))}
        </div>
        <UserList chats={shown} unread={unread} selected={openId} />
        <StatusSheet open={statusOpen} onClose={() => setStatusOpen(false)} />
        </div>
      )}
    </div>
  );
};
export default MainSidebar;

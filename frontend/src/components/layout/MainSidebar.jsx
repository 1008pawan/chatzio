"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  IconArchive,
  IconCircleDashed,
  IconSearch,
  IconPhoneCall,
} from "@tabler/icons-react";
import {
  api,
  getChatList,
  getChatUnlockToken,
  getSocket,
  getUserId,
} from "@/lib/api";
import UserList from "../chat/UserList";
import MediaSheet from "../chat/MediaSheet";
import StatusSheet from "../status/StatusSheet";
import { ThemeToggle } from "../theme/ThemeProvider";
import SidebarMenu from "./SidebarMenu";
import SidebarRail from "./SidebarRail";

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

const sortChats = (items) =>
  [...items].sort(
    (a, b) =>
      Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
      new Date(b.last?.createdAt || 0).getTime() -
        new Date(a.last?.createdAt || 0).getTime(),
  );

const MainSidebar = ({ hideOnMobile = false, railOnly = false }) => {
  const router = useRouter();
  const pathname = usePathname();
  const callsOpen = pathname.startsWith("/calls");
  const chatsOpen =
    pathname === "/home" || pathname.startsWith("/message/");
  const groupsOpen = pathname.startsWith("/creategroup");
  const openId = pathname.split("/message/")[1];
  const openRef = useRef(openId);
  const [search, setSearch] = useState("");
  const [chats, setChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [chatLoadError, setChatLoadError] = useState("");
  const [chatLists, setChatLists] = useState([]);
  const [unread, setUnread] = useState([]);
  const [filter, setFilter] = useState("All");
  const [statusOpen, setStatusOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [messageSounds, setMessageSounds] = useState(true);
  const messageSoundsRef = useRef(true);
  const mutedChatsRef = useRef(new Set());

  const load = useCallback(() => {
    const chatsRequest = getChatList()
      .then((response) => {
        const me = getUserId();
        const visibleChats = response.data.filter(
          (chat) => chat.isGroup || String(chat._id) !== String(me),
        );
        setChats(sortChats(visibleChats));
        setUnread((current) => [
          ...new Set([
            ...current,
            ...visibleChats
              .filter((chat) => chat.isUnread)
              .map((chat) => String(chat._id)),
          ]),
        ]);
        setChatLoadError("");
      })
      .catch((error) => {
        console.error("Could not load chats:", error);
        setChatLoadError("Chats could not be loaded. Check your connection.");
      })
      .finally(() => setLoadingChats(false));
    const listsRequest = api
      .get("/message/lists")
      .then(({ data }) => setChatLists(data))
      .catch((error) =>
        console.error("Could not load chat lists:", error),
      );
    return Promise.all([chatsRequest, listsRequest]);
  }, []);

  const updateChatPreference = async (chat, key, enabled, listName) => {
    try {
      await api.patch(`/message/${chat._id}/preferences`, {
        key,
        enabled,
        listName,
      });
      const property = {
        pin: "isPinned",
        favorite: "isFavorite",
        mute: "isMuted",
        unread: "isUnread",
      }[key];
      setChats((current) =>
        sortChats(
          current.map((item) => {
            if (String(item._id) !== String(chat._id)) return item;
            if (key !== "list") return { ...item, [property]: enabled };
            const names = item.listNames || [];
            return {
              ...item,
              listNames: enabled
                ? [...new Set([...names, listName])]
                : names.filter((name) => name !== listName),
            };
          }),
        ),
      );
      if (key === "unread")
        setUnread((current) =>
          enabled
            ? [...new Set([...current, String(chat._id)])]
            : current.filter((id) => String(id) !== String(chat._id)),
        );
      if (
        key === "unread" &&
        enabled &&
        String(openId) === String(chat._id)
      )
        router.push("/home");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Chat preference could not be updated",
      );
    }
  };

  const createChatList = async (chat) => {
    const name = window.prompt("Enter a name for this list")?.trim();
    if (!name) return;
    try {
      const { data } = await api.post("/message/lists", {
        name,
        chatId: chat._id,
      });
      setChatLists((current) =>
        current.some(
          (list) => list.name.toLowerCase() === data.name.toLowerCase(),
        )
          ? current.map((list) =>
              list.name.toLowerCase() === data.name.toLowerCase()
                ? data
                : list,
            )
          : [...current, data],
      );
      setChats((current) =>
        current.map((item) =>
          String(item._id) === String(chat._id)
            ? {
                ...item,
                listNames: [...new Set([...(item.listNames || []), data.name])],
              }
            : item,
        ),
      );
      toast.success("List created");
    } catch (error) {
      toast.error(error.response?.data?.message || "List could not be created");
    }
  };

  const lockChat = async (chat) => {
    try {
      if (!chat.hasChatLockPin) {
        const pin = window.prompt("Set a 4-8 digit chat PIN");
        if (pin === null) return;
        const confirmation = window.prompt("Confirm your chat PIN");
        if (confirmation === null) return;
        if (pin !== confirmation) {
          toast.error("PINs do not match");
          return;
        }
        await api.put("/user/chat-lock-pin", { pin });
      }
      await api.post(`/message/${chat._id}/lock`, { locked: true });
      sessionStorage.removeItem(`chatzio-chat-unlock-${chat._id}`);
      setChats((current) =>
        current.map((item) =>
          String(item._id) === String(chat._id)
            ? {
                ...item,
                isLocked: true,
                hasChatLockPin: true,
                last: null,
              }
            : { ...item, hasChatLockPin: true },
        ),
      );
      toast.success("Chat locked");
      if (String(openId) === String(chat._id)) router.push("/home");
    } catch (error) {
      toast.error(error.response?.data?.message || "Chat could not be locked");
    }
  };

  const unlockChat = async (chat, { open = false, permanent = false } = {}) => {
    if (!permanent && open && getChatUnlockToken(chat._id)) {
      router.push(`/message/${chat._id}`);
      return true;
    }
    const pin = window.prompt("Enter your chat PIN");
    if (pin === null) return false;
    try {
      const { data } = await api.post(`/message/${chat._id}/unlock`, {
        pin,
        permanent,
      });
      if (permanent) {
        sessionStorage.removeItem(`chatzio-chat-unlock-${chat._id}`);
        setChats((current) =>
          current.map((item) =>
            String(item._id) === String(chat._id)
              ? { ...item, isLocked: false }
              : item,
          ),
        );
      } else {
        sessionStorage.setItem(
          `chatzio-chat-unlock-${chat._id}`,
          data.token,
        );
      }
      if (open) router.push(`/message/${chat._id}`);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "Chat could not be unlocked");
      return false;
    }
  };

  const clearChat = async (chat) => {
    if (!window.confirm(`Clear the chat history with ${chat.name}?`)) return;
    if (
      chat.isLocked &&
      !getChatUnlockToken(chat._id) &&
      !(await unlockChat(chat))
    )
      return;
    try {
      await api.delete(`/message/${chat._id}/history`);
      setChats((current) =>
        current.map((item) =>
          String(item._id) === String(chat._id) ? { ...item, last: null } : item,
        ),
      );
      setUnread((current) =>
        current.filter((id) => String(id) !== String(chat._id)),
      );
      toast.success("Chat history cleared");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Chat history could not be cleared",
      );
    }
  };

  const exitGroup = async (chat) => {
    if (!window.confirm(`Exit the group ${chat.name}?`)) return;
    try {
      await api.post(`/group/${chat._id}/leave`);
      setChats((current) =>
        current.filter((item) => String(item._id) !== String(chat._id)),
      );
      toast.success("You left the group");
      if (String(openId) === String(chat._id)) router.push("/home");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not leave the group");
    }
  };

  const toggleChatArchive = async (chat) => {
    const archived = !chat.isArchived;
    try {
      await api.patch(`/message/${chat._id}/archive`, { archived });
      setChats((current) =>
        current.map((item) =>
          item._id === chat._id ? { ...item, isArchived: archived } : item,
        ),
      );
      if (archived) {
        setUnread((current) => current.filter((id) => id !== chat._id));
        toast.success("Chat archived");
        if (String(openId) === String(chat._id)) router.push("/home");
      } else {
        toast.success("Chat unarchived");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Chat list could not be updated",
      );
    }
  };

  useEffect(() => {
    const enabled = localStorage.getItem("chatzio-message-sound") !== "off";
    setMessageSounds(enabled);
    messageSoundsRef.current = enabled;
  }, []);

  useEffect(() => {
    const savedFilter = sessionStorage.getItem("chatzio-chat-list-filter");
    if (savedFilter) setFilter(savedFilter);
  }, []);

  const selectFilter = (nextFilter) => {
    setFilter(nextFilter);
    sessionStorage.setItem("chatzio-chat-list-filter", nextFilter);
  };

  useEffect(() => {
    openRef.current = openId;
    setUnread((u) => u.filter((x) => x !== openId));
    if (openId)
      api
        .patch(`/message/${openId}/preferences`, {
          key: "unread",
          enabled: false,
        })
        .catch((error) =>
          console.error("Could not mark chat as read:", error),
        );
  }, [openId]);

  useEffect(() => {
    mutedChatsRef.current = new Set(
      chats.filter((chat) => chat.isMuted).map((chat) => String(chat._id)),
    );
  }, [chats]);

  useEffect(() => {
    const me = getUserId();
    if (!me) return logout();
    load();
    const socket = getSocket();
    const onMessage = (m) => {
      const senderId = String(m.senderId?._id || m.senderId);
      const chatId = String(
        m.groupId || (senderId === String(me) ? m.receiverId : senderId),
      );
      if (
        senderId !== String(me) &&
        !m.groupId &&
        m._id &&
        !m.deliveredAt
      ) {
        api
          .post(`/message/${chatId}/delivered`, { messageIds: [m._id] })
          .catch((error) =>
            console.error("Could not acknowledge message delivery:", error),
          );
      }
      if (
        senderId !== String(me) &&
        messageSoundsRef.current &&
        !mutedChatsRef.current.has(chatId)
      ) {
        playMessageSound().catch((error) =>
          console.error("Message sound could not play:", error),
        );
      }
      if (senderId !== String(me) && chatId !== openRef.current) {
        setUnread((current) => [...new Set([...current, chatId])]);
        api
          .patch(`/message/${chatId}/preferences`, {
            key: "unread",
            enabled: true,
          })
          .catch((error) =>
            console.error("Could not mark incoming chat as unread:", error),
          );
      }
      const last = {
        _id: m._id,
        message: m.deletedAt ? "This message was deleted" : m.message,
        mediaType: m.deletedAt ? "text" : m.mediaType,
        mediaName: m.deletedAt ? undefined : m.mediaName,
        viewOnce: m.deletedAt ? false : m.viewOnce,
        createdAt: m.createdAt,
      };
      setChats((current) =>
        sortChats(
          current.map((chat) =>
            String(chat._id) === chatId ? { ...chat, last } : chat,
          ),
        ),
      );
    };
    const onChatArchiveUpdated = ({ chatId, isArchived } = {}) => {
      setChats((current) =>
        current.map((chat) =>
          String(chat._id) === String(chatId)
            ? { ...chat, isArchived }
            : chat,
        ),
      );
    };
    const onChatDisappearingUpdated = ({ chatId, enabled } = {}) => {
      setChats((current) =>
        current.map((chat) =>
          String(chat._id) === String(chatId)
            ? { ...chat, disappearingEnabled: enabled }
            : chat,
        ),
      );
    };
    const onChatDisappearingRequestUpdated = ({
      chatId,
      disappearingRequestBy,
    } = {}) => {
      setChats((current) =>
        current.map((chat) =>
          String(chat._id) === String(chatId)
            ? { ...chat, disappearingRequestBy: disappearingRequestBy || null }
            : chat,
        ),
      );
    };
    const onChatPreferenceUpdated = ({ chatId, key, enabled, listName } = {}) => {
      const property = {
        pin: "isPinned",
        favorite: "isFavorite",
        mute: "isMuted",
        unread: "isUnread",
      }[key];
      if (key === "unread")
        setUnread((current) =>
          enabled
            ? [...new Set([...current, String(chatId)])]
            : current.filter((id) => String(id) !== String(chatId)),
        );
      setChats((current) =>
        sortChats(
          current.map((chat) => {
            if (String(chat._id) !== String(chatId)) return chat;
            if (key === "list") {
              const names = chat.listNames || [];
              return {
                ...chat,
                listNames: enabled
                  ? [...new Set([...names, listName])]
                  : names.filter((name) => name !== listName),
              };
            }
            return property ? { ...chat, [property]: enabled } : chat;
          }),
        ),
      );
    };
    const onChatLockUpdated = ({ chatId, isLocked } = {}) => {
      setChats((current) =>
        current.map((chat) =>
          String(chat._id) === String(chatId)
            ? { ...chat, isLocked, last: isLocked ? null : chat.last }
            : chat,
        ),
      );
      if (!isLocked) load();
    };
    const onChatListUpdated = (list) => {
      setChatLists((current) =>
        current.some(
          (item) => item.name.toLowerCase() === list.name.toLowerCase(),
        )
          ? current.map((item) =>
              item.name.toLowerCase() === list.name.toLowerCase()
                ? list
                : item,
            )
          : [...current, list],
      );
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
      .on("messageExpired", load)
      .on("chatDisappearingUpdated", onChatDisappearingUpdated)
      .on(
        "chatDisappearingRequestUpdated",
        onChatDisappearingRequestUpdated,
      )
      .on("chatArchiveUpdated", onChatArchiveUpdated)
      .on("chatPreferenceUpdated", onChatPreferenceUpdated)
      .on("chatLockUpdated", onChatLockUpdated)
      .on("chatListUpdated", onChatListUpdated)
      .on("groupRemoved", load)
      .on("presenceChanged", onPresence);
    return () => {
      socket
        .off("receiveMessage", onMessage)
        .off("groupCreated", load)
        .off("groupUpdated", load)
        .off("messageDeleted", load)
        .off("messageExpired", load)
        .off("chatDisappearingUpdated", onChatDisappearingUpdated)
        .off(
          "chatDisappearingRequestUpdated",
          onChatDisappearingRequestUpdated,
        )
        .off("chatArchiveUpdated", onChatArchiveUpdated)
        .off("chatPreferenceUpdated", onChatPreferenceUpdated)
        .off("chatLockUpdated", onChatLockUpdated)
        .off("chatListUpdated", onChatListUpdated)
        .off("groupRemoved", load)
        .off("presenceChanged", onPresence);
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

  const shown = sortChats(
    chats.filter((chat) => {
      const isCustomList = filter.startsWith("list:");
      const matchesMainFilter =
        filter === "Archived"
          ? chat.isArchived
          : filter === "Locked"
            ? chat.isLocked
            : !chat.isArchived && !chat.isLocked;
      return (
        chat.name?.toLowerCase().includes(search.toLowerCase()) &&
        matchesMainFilter &&
        (filter !== "Unread" || unread.includes(String(chat._id))) &&
        (filter !== "Groups" || chat.isGroup) &&
        (filter !== "Favorites" || chat.isFavorite) &&
        (!isCustomList ||
          (chat.listNames || []).includes(filter.slice("list:".length)))
      );
    }),
  );

  return (
    <div
      className={`relative z-20 h-dvh shrink-0 bg-[var(--sidebar)] text-[var(--text)] border-r border-[var(--border)] ${railOnly ? `${hideOnMobile ? "hidden md:flex" : "flex"} w-16` : `w-full md:w-[424px] ${openId || hideOnMobile ? "hidden md:flex" : "flex"}`}`}
    >
      <SidebarRail
        railOnly={railOnly}
        hideOnMobile={hideOnMobile}
        chatsOpen={chatsOpen}
        callsOpen={callsOpen}
        groupsOpen={groupsOpen}
        messageSounds={messageSounds}
        onOpenStatus={() => setStatusOpen(true)}
        onOpenMedia={() => setMediaOpen(true)}
        onToggleMessageSounds={toggleMessageSounds}
      />
      {!railOnly && (
        <div className="min-w-0 flex-1 flex flex-col px-3">
        <div className="h-16 md:h-20 shrink-0 flex justify-between items-center relative">
          <div>
            <p className="hidden md:block text-[10px] uppercase tracking-[0.28em] text-[var(--accent)] font-bold">
              Stay close, share more
            </p>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Chatzio
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1 md:gap-2">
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
            <SidebarMenu
              chatLists={chatLists}
              messageSounds={messageSounds}
              onToggleMessageSounds={toggleMessageSounds}
              onSelectFilter={(nextFilter) => {
                selectFilter(nextFilter);
                if (pathname !== "/home") router.push("/home");
              }}
              onOpenMedia={() => setMediaOpen(true)}
            />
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
        <div className="mt-3 flex gap-2 overflow-x-auto text-[var(--muted)] scrollbar-hide">
          {["All", "Unread", "Groups"].map((f) => (
            <button
              key={f}
              onClick={() => selectFilter(f)}
              className={`shrink-0 border border-[var(--border)] rounded-full px-3 py-1.5 text-sm ${filter === f ? "bg-[var(--accent)] text-white border-[var(--accent)]" : "hover:bg-[var(--surface-hover)]"}`}
            >
              {f}
            </button>
          ))}
        </div>
        {filter !== "Archived" && chats.some((chat) => chat.isArchived) && (
          <button
            type="button"
            onClick={() => selectFilter("Archived")}
            className="mt-3 flex w-full shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
          >
            <IconArchive size={19} />
            <span className="flex-1 font-medium">Archived</span>
            <span className="text-xs">
              {chats.filter((chat) => chat.isArchived).length}
            </span>
          </button>
        )}
        <UserList
          chats={shown}
          chatLists={chatLists}
          unread={unread}
          selected={openId}
          loading={loadingChats}
          loadError={chatLoadError}
          onRetry={() => {
            setLoadingChats(true);
            setChatLoadError("");
            void load();
          }}
          onToggleArchive={toggleChatArchive}
          onTogglePreference={updateChatPreference}
          onLockChat={lockChat}
          onUnlockChat={unlockChat}
          onClearChat={clearChat}
          onExitGroup={exitGroup}
          onCreateList={createChatList}
        />
        </div>
      )}
      <StatusSheet open={statusOpen} onClose={() => setStatusOpen(false)} />
      <MediaSheet
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onOpenChat={(chatId) => {
          setMediaOpen(false);
          router.push(`/message/${chatId}`);
        }}
      />
    </div>
  );
};
export default MainSidebar;

"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  IconArrowLeft,
  IconPhoto,
  IconVideo,
  IconX,
  IconUsersGroup,
  IconUserPlus,
  IconSearch,
  IconCheck,
  IconDotsVertical,
  IconTrash,
  IconArchive,
  IconBan,
  IconClock,
  IconPhone,
} from "@tabler/icons-react";
import { api, getChatList, getSocket, getUserId } from "@/lib/api";
import { formatLastSeen } from "@/lib/formatLastSeen";
import { useCalls } from "./CallProvider";
import Avatar from "./Avatar";
import CameraDialog from "./CameraDialog";
import ChatMessage from "./ChatMessage";
import DisappearingRequestDialog from "./DisappearingRequestDialog";
import DroppedFilesPreview from "./DroppedFilesPreview";
import ForwardMessageDialog from "./ForwardMessageDialog";
import MessageComposer from "./MessageComposer";
import ViewOnceDialog from "./ViewOnceDialog";

const add = (list, m) =>
  list.some((x) => x._id === m._id) ? list : [...list, m];
const mergeReceipt = (message, status) => ({
  ...message,
  ...status,
  deliveredAt: status.deliveredAt || message.deliveredAt || null,
  seenAt: status.seenAt || message.seenAt || null,
  deleteAt: status.deleteAt || message.deleteAt || null,
});

const MAX_CHAT_FILE_SIZE = 25 * 1024 * 1024;

const ChatWindow = () => {
  const { id } = useParams();
  const router = useRouter();
  const { startCall } = useCalls();
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatWallpaper, setChatWallpaper] = useState(null);
  const [text, setText] = useState("");
  const [me, setMe] = useState(null);
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [viewOnceNext, setViewOnceNext] = useState(false);
  const [viewingOnce, setViewingOnce] = useState(null);
  const [draggingFiles, setDraggingFiles] = useState(false);
  const [droppedFiles, setDroppedFiles] = useState([]);
  const [dropPreviewIndex, setDropPreviewIndex] = useState(0);
  const [dropCaption, setDropCaption] = useState("");
  const [sendingDroppedFiles, setSendingDroppedFiles] = useState(false);
  const [openingOnceId, setOpeningOnceId] = useState(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState(null);
  const [reactionPickerMessageId, setReactionPickerMessageId] = useState(null);
  const [expandedReactionPickerId, setExpandedReactionPickerId] =
    useState(null);
  const [replyToMessage, setReplyToMessage] = useState(null);
  const [forwardingMessage, setForwardingMessage] = useState(null);
  const [forwardChats, setForwardChats] = useState([]);
  const [loadingForwardChats, setLoadingForwardChats] = useState(false);
  const [forwardingToId, setForwardingToId] = useState(null);
  const [deletingMessageId, setDeletingMessageId] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState("photo");
  const [cameraFacing, setCameraFacing] = useState("environment");
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [updatingBlock, setUpdatingBlock] = useState(false);
  const [updatingDisappearing, setUpdatingDisappearing] = useState(false);
  const [updatingArchive, setUpdatingArchive] = useState(false);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [addingMembers, setAddingMembers] = useState(false);
  const imageInput = useRef(null);
  const videoInput = useRef(null);
  const audioInput = useRef(null);
  const fileInput = useRef(null);
  const cameraPhotoInput = useRef(null);
  const cameraVideoInput = useRef(null);
  const wallpaperInput = useRef(null);
  const cameraPreview = useRef(null);
  const cameraStream = useRef(null);
  const recorder = useRef(null);
  const recordingChunks = useRef([]);
  const recordingCancelled = useRef(false);
  const bottom = useRef(null);
  const messageInput = useRef(null);
  const attachmentPicker = useRef(null);
  const emojiPicker = useRef(null);
  const messageMenuRef = useRef(null);
  const chatMenuRef = useRef(null);
  const reactionPickerRef = useRef(null);
  const seenMessageIds = useRef(new Set());
  const messagesRef = useRef([]);
  const receiptByMessageId = useRef(new Map());
  const dragDepth = useRef(0);
  const droppedFilesRef = useRef([]);
  const dropFilesInput = useRef(null);
  const activeChatId = useRef(id);
  activeChatId.current = id;
  messagesRef.current = messages;

  useEffect(() => {
    setChatWallpaper(null);
    if (!id) return;

    try {
      setChatWallpaper(localStorage.getItem(`chatzio-chat-wallpaper-${id}`));
    } catch (error) {
      console.error("Could not load chat background:", error);
      toast.error("Chat background could not be loaded");
    }
  }, [id]);

  useEffect(() => {
    const myId = getUserId();
    setMe(myId);
    setChat(null);
    setMessages([]);
    messagesRef.current = [];
    seenMessageIds.current.clear();
    receiptByMessageId.current.clear();
    setText("");
    setShowMembers(false);
    setShowAddMembers(false);
    setAttachmentMenu(false);
    setEmojiOpen(false);
    setViewOnceNext(false);
    setViewingOnce(null);
    droppedFilesRef.current.forEach((attachment) => {
      if (attachment.previewUrl)
        URL.revokeObjectURL(attachment.previewUrl);
    });
    droppedFilesRef.current = [];
    setDroppedFiles([]);
    setDropPreviewIndex(0);
    setDropCaption("");
    setSendingDroppedFiles(false);
    setOpeningOnceId(null);
    setOpenMessageMenuId(null);
    setReactionPickerMessageId(null);
    setExpandedReactionPickerId(null);
    setReplyToMessage(null);
    setForwardingMessage(null);
    setCameraOpen(false);
    setIsRecording(false);
    let active = true;
    const socket = getSocket();
    const onMessage = (m) => {
      const senderId = String(m.senderId?._id || m.senderId);
      const chatId = String(
        m.groupId || (senderId === String(myId) ? m.receiverId : senderId),
      );
      if (chatId !== String(id)) return;
      const receipt = receiptByMessageId.current.get(String(m._id));
      if (receipt) receiptByMessageId.current.delete(String(m._id));
      setMessages((current) =>
        add(current, receipt ? mergeReceipt(m, receipt) : m),
      );
    };
    const onPresence = (presence) => {
      setChat((current) =>
        current?._id === presence.userId
          ? {
              ...current,
              isOnline: presence.isOnline,
              lastSeen: presence.lastSeen,
            }
          : current,
      );
    };
    const onGroupUpdated = ({ groupId } = {}) => {
      if (String(groupId) !== String(id)) return;
      getChatList()
        .then(({ data }) => {
          if (active) setChat(data.find((item) => item._id === id) || null);
        })
        .catch((error) =>
          console.error("Could not refresh group members:", error),
        );
    };
    const onGroupRemoved = ({ groupId } = {}) => {
      if (String(groupId) !== String(id)) return;
      toast("You are no longer a member of this group");
      router.push("/home");
    };
    const onViewOnceOpened = ({ chatId, messageId } = {}) => {
      if (String(chatId) !== String(id)) return;
      setMessages((current) =>
        current.map((message) =>
          message._id === messageId
            ? { ...message, viewOnceOpened: true }
            : message,
        ),
      );
    };
    const onMessageDeleted = ({ chatId, messageId, scope, userId } = {}) => {
      if (String(chatId) !== String(id)) return;
      if (scope === "everyone") {
        setMessages((current) =>
          current.map((message) =>
            message._id === messageId
              ? {
                  ...message,
                  deletedAt: new Date().toISOString(),
                  message: "",
                  mediaUrl: "",
                  mediaName: "",
                  mediaType: "text",
                }
              : message,
          ),
        );
        setViewingOnce((current) =>
          current?.messageId === messageId ? null : current,
        );
      } else if (String(userId) === String(myId)) {
        setMessages((current) =>
          current.filter((message) => message._id !== messageId),
        );
      }
    };
    const onChatHistoryCleared = ({ chatId } = {}) => {
      if (String(chatId) !== String(id)) return;
      setMessages([]);
      setViewingOnce(null);
      setReplyToMessage(null);
    };
    const onMessagesSeen = ({ chatId, messages: seenMessages = [] } = {}) => {
      if (String(chatId) !== String(id)) return;
      const seenById = new Map(
        seenMessages.map((message) => [String(message.messageId), message]),
      );
      seenMessages.forEach((message) => {
        const messageId = String(message.messageId);
        if (
          !messagesRef.current.some(
            (current) => String(current._id) === messageId,
          )
        ) {
          const previous = receiptByMessageId.current.get(messageId);
          receiptByMessageId.current.set(messageId, {
            ...previous,
            deliveredAt: message.deliveredAt || previous?.deliveredAt,
            seenAt: message.seenAt,
            deleteAt: message.deleteAt,
          });
        }
      });
      setMessages((current) =>
        current.map((message) => {
          const seen = seenById.get(String(message._id));
          return seen
            ? {
                ...message,
                deliveredAt: seen.deliveredAt || message.deliveredAt,
                seenAt: seen.seenAt,
                deleteAt: seen.deleteAt,
              }
            : message;
        }),
      );
    };
    const onMessagesDelivered = ({
      chatId,
      messages: deliveredMessages = [],
    } = {}) => {
      if (String(chatId) !== String(id)) return;
      const deliveredById = new Map(
        deliveredMessages.map((message) => [
          String(message.messageId),
          message,
        ]),
      );
      deliveredMessages.forEach((message) => {
        const messageId = String(message.messageId);
        if (
          !messagesRef.current.some(
            (current) => String(current._id) === messageId,
          )
        ) {
          const previous = receiptByMessageId.current.get(messageId);
          receiptByMessageId.current.set(messageId, {
            ...previous,
            deliveredAt: message.deliveredAt,
          });
        }
      });
      setMessages((current) =>
        current.map((message) => {
          const delivered = deliveredById.get(String(message._id));
          return delivered
            ? { ...message, deliveredAt: delivered.deliveredAt }
            : message;
        }),
      );
    };
    const onMessageExpired = ({ chatId, messageId } = {}) => {
      if (String(chatId) !== String(id)) return;
      setMessages((current) =>
        current.filter((message) => message._id !== messageId),
      );
      setViewingOnce((current) =>
        current?.messageId === messageId ? null : current,
      );
    };
    const onDisappearingUpdated = ({ chatId, enabled } = {}) => {
      if (String(chatId) !== String(id)) return;
      setChat((current) =>
        current
          ? {
              ...current,
              disappearingEnabled: enabled,
              disappearingRequestBy: null,
            }
          : current,
      );
    };
    const onDisappearingRequestUpdated = ({
      chatId,
      disappearingRequestBy,
    } = {}) => {
      if (String(chatId) !== String(id)) return;
      setChat((current) =>
        current
          ? {
              ...current,
              disappearingRequestBy: disappearingRequestBy || null,
            }
          : current,
      );
    };
    const onMessageReactionsUpdated = ({
      chatId,
      messageId,
      reactions,
    } = {}) => {
      if (String(chatId) !== String(id)) return;
      setMessages((current) =>
        current.map((message) =>
          message._id === messageId ? { ...message, reactions } : message,
        ),
      );
    };
    const onMessageFlagUpdated = ({
      chatId,
      messageId,
      userId,
      flag,
      enabled,
    } = {}) => {
      if (
        String(chatId) !== String(id) ||
        String(userId) !== String(myId)
      )
        return;
      setMessages((current) =>
        current.map((message) =>
          message._id === messageId
            ? {
                ...message,
                ...(flag === "pin"
                  ? { isPinned: enabled }
                  : { isStarred: enabled }),
              }
            : message,
        ),
      );
    };
    socket
      .on("receiveMessage", onMessage)
      .on("presenceChanged", onPresence)
      .on("groupUpdated", onGroupUpdated)
      .on("groupRemoved", onGroupRemoved)
      .on("viewOnceOpened", onViewOnceOpened)
      .on("messageDeleted", onMessageDeleted)
      .on("chatHistoryCleared", onChatHistoryCleared)
      .on("messagesSeen", onMessagesSeen)
      .on("messagesDelivered", onMessagesDelivered)
      .on("messageExpired", onMessageExpired)
      .on("chatDisappearingUpdated", onDisappearingUpdated)
      .on("chatDisappearingRequestUpdated", onDisappearingRequestUpdated)
      .on("messageReactionsUpdated", onMessageReactionsUpdated)
      .on("messageFlagUpdated", onMessageFlagUpdated);
    Promise.all([getChatList(), api.get(`/message/${id}`)])
      .then(([list, res]) => {
        if (!active) return;
        const loadedChat = list.data.find((c) => c._id === id);
        setChat(loadedChat);
        const loadedMessages = res.data.messages.map((message) => {
          const receipt = receiptByMessageId.current.get(String(message._id));
          if (!receipt) return message;
          receiptByMessageId.current.delete(String(message._id));
          return mergeReceipt(message, receipt);
        });
        const loadedMessageIds = new Set(
          loadedMessages.map((message) => String(message._id)),
        );
        setMessages((current) => {
          const currentById = new Map(
            current.map((message) => [String(message._id), message]),
          );
          return [
            ...loadedMessages.map((message) =>
              currentById.has(String(message._id))
                ? mergeReceipt(
                    message,
                    currentById.get(String(message._id)),
                  )
                : message,
            ),
            ...current.filter(
              (message) => !loadedMessageIds.has(String(message._id)),
            ),
          ];
        });

        if (loadedChat && !loadedChat.isGroup) {
          const undeliveredIds = loadedMessages
            .filter(
              (message) =>
                String(message.senderId?._id || message.senderId) !==
                  String(myId) && !message.deliveredAt,
            )
            .map((message) => message._id);
          if (undeliveredIds.length) {
            api
              .post(`/message/${id}/delivered`, {
                messageIds: undeliveredIds,
              })
              .then(({ data }) => {
                if (!active) return;
                const deliveredById = new Map(
                  data.messages.map((message) => [
                    String(message.messageId),
                    message,
                  ]),
                );
                setMessages((current) =>
                  current.map((message) => {
                    const delivered = deliveredById.get(String(message._id));
                    return delivered
                      ? {
                          ...message,
                          deliveredAt: delivered.deliveredAt,
                        }
                      : message;
                  }),
                );
              })
              .catch((error) => {
                if (active)
                  toast.error(
                    error.response?.data?.message ||
                      "Message delivery status could not be saved",
                  );
              });
          }
        }
      })
      .catch(() => active && toast.error("Could not load chat"));
    return () => {
      active = false;
      socket
        .off("receiveMessage", onMessage)
        .off("presenceChanged", onPresence)
        .off("groupUpdated", onGroupUpdated)
        .off("groupRemoved", onGroupRemoved)
        .off("viewOnceOpened", onViewOnceOpened)
        .off("messageDeleted", onMessageDeleted)
        .off("chatHistoryCleared", onChatHistoryCleared)
        .off("messagesSeen", onMessagesSeen)
        .off("messagesDelivered", onMessagesDelivered)
        .off("messageExpired", onMessageExpired)
        .off("chatDisappearingUpdated", onDisappearingUpdated)
        .off("chatDisappearingRequestUpdated", onDisappearingRequestUpdated)
        .off("messageReactionsUpdated", onMessageReactionsUpdated)
        .off("messageFlagUpdated", onMessageFlagUpdated);
    };
  }, [id, router]);

  useEffect(
    () => () => {
      droppedFilesRef.current.forEach((attachment) => {
        if (attachment.previewUrl)
          URL.revokeObjectURL(attachment.previewUrl);
      });
    },
    [],
  );

  useEffect(() => {
    if (
      !chat ||
      chat.isGroup ||
      String(chat._id) !== String(id) ||
      !me ||
      !id
    )
      return;

    const markChatSeen = async () => {
      if (
        document.visibilityState !== "visible" ||
        !document.hasFocus()
      )
        return;
      const messageIds = messages
        .filter((message) => {
          const senderId = String(
            message.senderId?._id || message.senderId,
          );
          return (
            senderId !== String(me) &&
            !message.seenAt &&
            !message.deletedAt &&
            !message.isSystemMessage
          );
        })
        .map((message) => String(message._id))
        .filter((messageId) => !seenMessageIds.current.has(messageId));
      if (!messageIds.length) return;
      const batches = [];
      for (let index = 0; index < messageIds.length; index += 100)
        batches.push(messageIds.slice(index, index + 100));

      for (const batch of batches) {
        batch.forEach((messageId) => seenMessageIds.current.add(messageId));
        try {
          const { data } = await api.post(`/message/${id}/seen`, {
            messageIds: batch,
          });
          if (String(activeChatId.current) !== String(id)) return;
          const seenById = new Map(
            data.messages.map((message) => [
              String(message.messageId),
              message,
            ]),
          );
          setMessages((current) =>
            current.map((message) => {
              const seen = seenById.get(String(message._id));
              return seen
                ? {
                    ...message,
                    deliveredAt: seen.deliveredAt || message.deliveredAt,
                    seenAt: seen.seenAt,
                    deleteAt: seen.deleteAt,
                  }
                : message;
            }),
          );
        } catch (error) {
          batch.forEach((messageId) =>
            seenMessageIds.current.delete(messageId),
          );
          if (String(activeChatId.current) === String(id))
            toast.error(
              error.response?.data?.message ||
                "Message read status could not be saved",
            );
          return;
        }
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void markChatSeen();
    };
    void markChatSeen();
    window.addEventListener("focus", onVisibilityChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("focus", onVisibilityChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [chat, id, me, messages]);

  useEffect(() => {
    if (!chatMenuOpen) return;
    const closeOnOutsideClick = (event) => {
      if (!chatMenuRef.current?.contains(event.target))
        setChatMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setChatMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [chatMenuOpen]);

  useEffect(() => {
    bottom.current?.scrollIntoView();
  }, [messages]);

  useEffect(() => {
    if (!attachmentMenu && !emojiOpen) return;

    const closeOnOutsideClick = (event) => {
      if (
        attachmentMenu &&
        !attachmentPicker.current?.contains(event.target)
      )
        setAttachmentMenu(false);
      if (emojiOpen && !emojiPicker.current?.contains(event.target))
        setEmojiOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [attachmentMenu, emojiOpen]);

  useEffect(() => {
    if (!openMessageMenuId) return;

    const closeOnOutsideClick = (event) => {
      if (!messageMenuRef.current?.contains(event.target))
        setOpenMessageMenuId(null);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpenMessageMenuId(null);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openMessageMenuId]);

  useEffect(() => {
    if (!expandedReactionPickerId) return;

    const closePicker = () => {
      setExpandedReactionPickerId(null);
      setReactionPickerMessageId(null);
    };
    const closeOnOutsideClick = (event) => {
      if (!reactionPickerRef.current?.contains(event.target)) closePicker();
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") closePicker();
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expandedReactionPickerId]);

  useEffect(() => {
    if (!viewingOnce) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setViewingOnce(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [viewingOnce]);

  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;
    setCameraReady(false);

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError(
            "Live camera is unavailable here. Allow camera access or use the file picker.",
          );
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: cameraFacing } },
          audio: cameraMode === "video",
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        cameraStream.current = stream;
        if (cameraPreview.current)
          cameraPreview.current.srcObject = stream;
        setCameraError("");
        setCameraReady(true);
      } catch (error) {
        console.error("Could not open camera:", error);
        if (cancelled) return;
        setCameraError(
          error.name === "NotAllowedError" || error.name === "SecurityError"
            ? "Camera permission was denied. Allow camera access in your browser settings."
            : error.name === "NotFoundError"
              ? "No camera was found on this device."
              : "Camera could not be started. Check browser permissions and try again.",
        );
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      recordingCancelled.current = true;
      if (recorder.current?.state === "recording") recorder.current.stop();
      cameraStream.current?.getTracks().forEach((track) => track.stop());
      cameraStream.current = null;
      setCameraReady(false);
      if (cameraPreview.current) cameraPreview.current.srcObject = null;
    };
  }, [cameraOpen, cameraFacing, cameraMode]);

  const openAddMembers = async () => {
    setShowAddMembers(true);
    setSelectedMembers([]);
    setMemberSearch("");
    setLoadingUsers(true);
    try {
      const { data } = await api.get("/user/getall");
      const currentIds = new Set(
        (chat.members || []).map((member) => String(member._id)),
      );
      setAvailableUsers(
        data
          .filter((user) => !currentIds.has(String(user._id)))
          .sort((a, b) => a.fullName.localeCompare(b.fullName)),
      );
    } catch (error) {
      setShowAddMembers(false);
      toast.error(
        error.response?.data?.message || "People could not be loaded",
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  const addSelectedMembers = async () => {
    if (!selectedMembers.length) return;
    setAddingMembers(true);
    try {
      const { data } = await api.post(`/group/${id}/members`, {
        memberIds: selectedMembers,
      });
      setChat((current) => {
        if (!current) return current;
        const members = new Map(
          (current.members || []).map((member) => [String(member._id), member]),
        );
        data.members.forEach((member) =>
          members.set(String(member._id), member),
        );
        return {
          ...current,
          members: [...members.values()],
          memberCount: data.memberCount,
        };
      });
      setShowAddMembers(false);
      setSelectedMembers([]);
      toast.success(
        data.members.length
          ? "Members added to the group"
          : "Selected people are already in the group",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Members could not be added",
      );
    } finally {
      setAddingMembers(false);
    }
  };

  const shownAvailableUsers = availableUsers.filter(
    (user) =>
      user.fullName?.toLowerCase().includes(memberSearch.toLowerCase()) ||
      user.username?.toLowerCase().includes(memberSearch.toLowerCase()),
  );

  const insertEmoji = (emoji) => {
    const input = messageInput.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    const nextText = `${text.slice(0, start)}${emoji}${text.slice(end)}`;
    if (nextText.length > 2000) return;

    setText(nextText);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const send = async (e) => {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    if (chat?.isBlocked && !chat.isGroup) {
      toast.error("Messaging is unavailable for this chat");
      return;
    }
    const reply = replyToMessage;
    setText("");
    setReplyToMessage(null);
    try {
      const { data } = await api.post(`/message/${id}`, {
        message,
        ...(reply ? { replyTo: reply._id } : {}),
      });
      setMessages((p) => add(p, data));
    } catch (error) {
      setText((current) => current || message);
      setReplyToMessage((current) => current || reply);
      toast.error(error.response?.data?.message || "Message could not be sent");
    }
  };

  const updateReaction = async (message, emoji) => {
    setReactionPickerMessageId(null);
    setExpandedReactionPickerId(null);
    try {
      const { data } = await api.post(
        `/message/${id}/${message._id}/reactions`,
        { emoji },
      );
      setMessages((current) =>
        current.map((item) =>
          item._id === message._id
            ? { ...item, reactions: data.reactions }
            : item,
        ),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Reaction could not be saved");
    }
  };

  const updateMessageFlag = async (message, flag) => {
    const enabled = flag === "pin" ? !message.isPinned : !message.isStarred;
    setOpenMessageMenuId(null);
    try {
      await api.post(`/message/${id}/${message._id}/flags`, {
        flag,
        enabled,
      });
      setMessages((current) =>
        current.map((item) =>
          item._id === message._id
            ? {
                ...item,
                ...(flag === "pin"
                  ? { isPinned: enabled }
                  : { isStarred: enabled }),
              }
            : item,
        ),
      );
      toast.success(
        enabled
          ? flag === "pin"
            ? "Message pinned for you"
            : "Message starred"
          : flag === "pin"
            ? "Message unpinned"
            : "Star removed",
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Message could not be updated");
    }
  };

  const copyMessage = async (message) => {
    setOpenMessageMenuId(null);
    try {
      await navigator.clipboard.writeText(message.message);
      toast.success("Message copied");
    } catch {
      toast.error("Clipboard access is unavailable");
    }
  };

  const openForwardDialog = async (message) => {
    if (message.viewOnce) {
      toast.error("View-once media cannot be forwarded");
      return;
    }
    setOpenMessageMenuId(null);
    setForwardingMessage(message);
    setLoadingForwardChats(true);
    try {
      const { data } = await getChatList();
      setForwardChats(data.filter((item) => String(item._id) !== String(id)));
    } catch (error) {
      setForwardingMessage(null);
      toast.error(error.response?.data?.message || "Chats could not be loaded");
    } finally {
      setLoadingForwardChats(false);
    }
  };

  const forwardMessageTo = async (target) => {
    if (!forwardingMessage) return;
    setForwardingToId(target._id);
    try {
      await api.post(`/message/${target._id}`, {
        message: forwardingMessage.message || "",
        mediaUrl: forwardingMessage.mediaUrl || "",
        mediaType: forwardingMessage.mediaUrl
          ? forwardingMessage.mediaType
          : "text",
        mediaName: forwardingMessage.mediaName || "",
        isForwarded: true,
      });
      toast.success(`Forwarded to ${target.name}`);
      setForwardingMessage(null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Message could not be forwarded");
    } finally {
      setForwardingToId(null);
    }
  };

  const openViewOnce = async (message) => {
    setOpeningOnceId(message._id);
    try {
      const { data } = await api.post(
        `/message/${id}/${message._id}/view-once`,
      );
      setMessages((current) =>
        current.map((item) =>
          item._id === message._id
            ? { ...item, viewOnceOpened: true }
            : item,
        ),
      );
      setViewingOnce({ ...data, messageId: message._id });
    } catch (error) {
      if (error.response?.status === 410) {
        setMessages((current) =>
          current.map((item) =>
            item._id === message._id
              ? { ...item, viewOnceOpened: true }
              : item,
          ),
        );
      }
      toast.error(error.response?.data?.message || "Media could not be opened");
    } finally {
      setOpeningOnceId(null);
    }
  };

  const deleteChatMessage = async (message, scope) => {
    if (
      scope === "everyone" &&
      !window.confirm("Delete this message for everyone? It will remain in the database.")
    )
      return;

    setDeletingMessageId(message._id);
    setOpenMessageMenuId(null);
    try {
      await api.delete(`/message/${id}/${message._id}`, { data: { scope } });
      if (scope === "me") {
        setMessages((current) =>
          current.filter((item) => item._id !== message._id),
        );
      } else {
        setMessages((current) =>
          current.map((item) =>
            item._id === message._id
              ? {
                  ...item,
                  deletedAt: new Date().toISOString(),
                  message: "",
                  mediaUrl: "",
                  mediaName: "",
                  mediaType: "text",
                }
              : item,
          ),
        );
        setViewingOnce((current) =>
          current?.messageId === message._id ? null : current,
        );
      }
      toast.success(
        scope === "me" ? "Message deleted for you" : "Message deleted for everyone",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Message could not be deleted",
      );
    } finally {
      setDeletingMessageId(null);
    }
  };

  const clearChatHistory = async () => {
    if (
      !window.confirm(
        "Clear this chat's history for you? Other participants will still have their messages.",
      )
    )
      return;
    setChatMenuOpen(false);
    try {
      await api.delete(`/message/${id}/history`);
      setMessages([]);
      setViewingOnce(null);
      setReplyToMessage(null);
      toast.success("Chat history cleared");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Chat history could not be cleared",
      );
    }
  };

  const toggleBlock = async () => {
    if (!chat || chat.isGroup || updatingBlock) return;
    const blocked = !chat.isBlockedByMe;
    if (
      blocked &&
      !window.confirm(`Block ${chat.name}? You won't be able to message or call each other.`)
    )
      return;
    setUpdatingBlock(true);
    setChatMenuOpen(false);
    try {
      const { data } = await api.patch(`/user/block/${id}`, { blocked });
      setChat((current) =>
        current
          ? {
              ...current,
              isBlockedByMe: data.blocked,
              isBlocked: data.chatBlocked,
            }
          : current,
      );
      toast.success(blocked ? `${chat.name} blocked` : `${chat.name} unblocked`);
    } catch (error) {
      toast.error(error.response?.data?.message || "Block status could not be changed");
    } finally {
      setUpdatingBlock(false);
    }
  };

  const toggleDisappearingMode = async () => {
    if (!chat || chat.isGroup || updatingDisappearing) return;
    const requestPendingByMe =
      String(chat.disappearingRequestBy || "") === String(me);
    const enabled = chat.disappearingEnabled ? false : !requestPendingByMe;
    setUpdatingDisappearing(true);
    setChatMenuOpen(false);
    try {
      const { data } = await api.patch(`/message/${id}/disappearing`, {
        enabled,
      });
      setChat((current) =>
        current
          ? {
              ...current,
              disappearingEnabled: data.disappearingEnabled,
              disappearingRequestBy: data.disappearingRequestBy || null,
            }
          : current,
      );
      if (data.requestPending) {
        toast.success("Request sent. Waiting for the other person.");
      } else if (data.requestCancelled) {
        toast.success("Disappearing-message request cancelled.");
      } else if (data.changed && !data.disappearingEnabled) {
        toast.success("Disappearing messages turned off.");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Disappearing-message setting could not be changed",
      );
    } finally {
      setUpdatingDisappearing(false);
    }
  };

  const respondToDisappearingRequest = async (accept) => {
    if (
      !chat?.disappearingRequestBy ||
      String(chat.disappearingRequestBy) === String(me) ||
      updatingDisappearing
    )
      return;
    setUpdatingDisappearing(true);
    try {
      const { data } = await api.post(
        `/message/${id}/disappearing/respond`,
        { accept },
      );
      setChat((current) =>
        current
          ? {
              ...current,
              disappearingEnabled: data.disappearingEnabled,
              disappearingRequestBy: data.disappearingRequestBy || null,
            }
          : current,
      );
      toast.success(
        accept
          ? "Disappearing messages are now on for both users."
          : "Request declined. Disappearing messages remain off.",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Disappearing-message request could not be updated",
      );
    } finally {
      setUpdatingDisappearing(false);
    }
  };

  const toggleChatArchive = async () => {
    if (!chat || updatingArchive) return;
    const archived = !chat.isArchived;
    setUpdatingArchive(true);
    setChatMenuOpen(false);
    try {
      await api.patch(`/message/${id}/archive`, { archived });
      setChat((current) =>
        current ? { ...current, isArchived: archived } : current,
      );
      toast.success(
        archived ? "Chat archived" : "Chat unarchived",
      );
      if (archived) router.push("/home");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Chat list could not be updated",
      );
    } finally {
      setUpdatingArchive(false);
    }
  };

  const sendMediaFile = async (file, options = {}) => {
    if (!file) return false;
    if (chat?.isBlocked && !chat.isGroup) {
      toast.error("Messaging is unavailable for this chat");
      return false;
    }
    if (file.size > MAX_CHAT_FILE_SIZE) {
      toast.error("File must be 25 MB or smaller");
      return false;
    }

    const message =
      options.message === undefined ? text.trim() : options.message;
    const reply =
      options.reply === undefined ? replyToMessage : options.reply;
    const sendViewOnce =
      options.viewOnce === undefined ? viewOnceNext : options.viewOnce;
    const mediaType = file.type.startsWith("image/")
      ? "image"
      : file.type.startsWith("video/")
        ? "video"
        : file.type.startsWith("audio/")
          ? "audio"
          : "file";
    if (sendViewOnce && !["image", "video"].includes(mediaType)) {
      toast.error("View once only works with photos and videos");
      return false;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data: uploaded } = await api.post("/upload", form);
      const { data: sentMessage } = await api.post(`/message/${id}`, {
        message,
        mediaUrl: uploaded.secure_url,
        mediaType,
        mediaName: uploaded.mediaName || file.name || "Camera capture",
        viewOnce: sendViewOnce,
        ...(reply ? { replyTo: reply._id } : {}),
      });
      setMessages((current) => add(current, sentMessage));
      if (uploaded.compressed) {
        const savedPercent = Math.round(
          (1 - uploaded.uploadedBytes / uploaded.originalBytes) * 100,
        );
        toast.success(`Media compressed by ${savedPercent}%`);
      }
      setText((current) => (current.trim() === message ? "" : current));
      setReplyToMessage((current) =>
        current?._id === reply?._id ? null : current,
      );
      if (sendViewOnce) setViewOnceNext(false);
      return true;
    } catch (error) {
      toast.error(error.response?.data?.message || "File could not be sent");
      return false;
    } finally {
      setUploading(false);
    }
  };

  const updateDroppedFiles = (nextFiles) => {
    droppedFilesRef.current = nextFiles;
    setDroppedFiles(nextFiles);
  };

  const appendDroppedFiles = (fileList) => {
    if (chat?.isBlocked && !chat.isGroup) {
      toast.error("Messaging is unavailable for this chat");
      return;
    }
    const files = Array.from(fileList);
    const acceptedFiles = files.filter(
      (file) => file.size <= MAX_CHAT_FILE_SIZE,
    );
    if (acceptedFiles.length !== files.length) {
      toast.error("Files must be 25 MB or smaller");
    }
    if (!acceptedFiles.length) return;

    const currentFiles = droppedFilesRef.current;
    const attachments = acceptedFiles.map((file) => {
      const previewUrl = /^(image|video|audio)\//.test(file.type)
        ? URL.createObjectURL(file)
        : "";
      return {
        id: `${Date.now()}-${Math.random()}`,
        file,
        previewUrl,
      };
    });
    updateDroppedFiles([...currentFiles, ...attachments]);
    if (!currentFiles.length) {
      setDropPreviewIndex(0);
      setDropCaption(text.trim());
    }
  };

  const removeDroppedFile = (attachmentId) => {
    const currentFiles = droppedFilesRef.current;
    const removedIndex = currentFiles.findIndex(
      (attachment) => attachment.id === attachmentId,
    );
    if (removedIndex === -1) return;
    const removedFile = currentFiles[removedIndex];
    if (removedFile?.previewUrl) URL.revokeObjectURL(removedFile.previewUrl);
    const nextFiles = currentFiles.filter(
      (attachment) => attachment.id !== attachmentId,
    );
    updateDroppedFiles(nextFiles);
    setDropPreviewIndex((currentIndex) =>
      Math.min(
        currentIndex - (removedIndex < currentIndex ? 1 : 0),
        Math.max(nextFiles.length - 1, 0),
      ),
    );
    if (!nextFiles.length) setDropCaption("");
  };

  const closeDroppedFiles = () => {
    if (sendingDroppedFiles || uploading) return;
    droppedFilesRef.current.forEach((attachment) => {
      if (attachment.previewUrl)
        URL.revokeObjectURL(attachment.previewUrl);
    });
    updateDroppedFiles([]);
    setDropPreviewIndex(0);
    setDropCaption("");
  };

  const handleDropFileSelection = (event) => {
    appendDroppedFiles(event.target.files || []);
    event.target.value = "";
  };

  const sendDroppedFiles = async () => {
    const filesToSend = [...droppedFilesRef.current];
    if (!filesToSend.length || sendingDroppedFiles || uploading) return;
    setSendingDroppedFiles(true);
    try {
      let firstFile = true;
      for (const attachment of filesToSend) {
        const sent = await sendMediaFile(attachment.file, {
          message: firstFile ? dropCaption : "",
          reply: firstFile ? replyToMessage : null,
          viewOnce: firstFile ? viewOnceNext : false,
        });
        if (!sent) break;

        firstFile = false;
        setDropCaption("");
        removeDroppedFile(attachment.id);
      }
    } finally {
      setSendingDroppedFiles(false);
    }
  };

  const uploadAttachment = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    await sendMediaFile(file);
  };

  const handleFileDragEnter = (event) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    dragDepth.current += 1;
    setDraggingFiles(true);
  };

  const handleFileDragLeave = (event) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (!dragDepth.current) setDraggingFiles(false);
  };

  const handleFileDrop = (event) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDraggingFiles(false);
    appendDroppedFiles(event.dataTransfer.files);
  };

  const handleFileDragOver = (event) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  };

  const openCamera = (mode) => {
    setCameraMode(mode);
    setCameraError("");
    setCameraReady(false);
    setCameraOpen(true);
  };

  const closeCamera = () => {
    recordingCancelled.current = true;
    if (recorder.current?.state === "recording") recorder.current.stop();
    setIsRecording(false);
    setCameraReady(false);
    setCameraOpen(false);
  };

  useEffect(() => {
    if (!forwardingMessage && !cameraOpen && !droppedFiles.length) return;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      if (cameraOpen) closeCamera();
      else if (droppedFiles.length) closeDroppedFiles();
      else if (!forwardingToId) setForwardingMessage(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [
    cameraOpen,
    closeCamera,
    closeDroppedFiles,
    droppedFiles.length,
    forwardingMessage,
    forwardingToId,
  ]);

  const capturePhoto = () => {
    const preview = cameraPreview.current;
    if (!preview?.videoWidth || !preview.videoHeight) {
      toast.error("Camera preview is not ready yet");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = preview.videoWidth;
    canvas.height = preview.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      toast.error("Photo capture is not supported by this browser");
      return;
    }
    context.drawImage(preview, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          toast.error("Could not capture photo");
          return;
        }
        const file = new File([blob], `chatzio-photo-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        closeCamera();
        void sendMediaFile(file);
      },
      "image/jpeg",
      0.92,
    );
  };

  const startRecording = () => {
    const stream = cameraStream.current;
    if (!stream) {
      toast.error("Camera preview is not ready yet");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setCameraError("Video recording is not supported by this browser.");
      return;
    }

    try {
      const mimeType =
        typeof MediaRecorder.isTypeSupported === "function" &&
        [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
          "video/mp4",
        ].find((type) => MediaRecorder.isTypeSupported(type));
      const nextRecorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      recordingChunks.current = [];
      recordingCancelled.current = false;
      nextRecorder.ondataavailable = (event) => {
        if (!event.data.size) return;
        recordingChunks.current.push(event.data);
        const totalSize = recordingChunks.current.reduce(
          (size, chunk) => size + chunk.size,
          0,
        );
        if (totalSize > 25 * 1024 * 1024 && nextRecorder.state === "recording") {
          recordingCancelled.current = true;
          nextRecorder.stop();
          toast.error("Video must be 25 MB or smaller");
        }
      };
      nextRecorder.onstop = () => {
        setIsRecording(false);
        recorder.current = null;
        if (recordingCancelled.current) {
          recordingChunks.current = [];
          return;
        }
        const type =
          nextRecorder.mimeType ||
          recordingChunks.current[0]?.type ||
          "video/webm";
        const extension = type.includes("mp4") ? "mp4" : "webm";
        const file = new File(
          recordingChunks.current,
          `chatzio-video.${extension}`,
          { type },
        );
        recordingChunks.current = [];
        closeCamera();
        void sendMediaFile(file);
      };
      nextRecorder.start(1000);
      recorder.current = nextRecorder;
      setIsRecording(true);
    } catch (error) {
      console.error("Could not start video recording:", error);
      setCameraError("Video recording could not start on this device.");
    }
  };

  const finishRecording = () => {
    if (recorder.current?.state === "recording") {
      recordingCancelled.current = false;
      recorder.current.stop();
    }
  };

  const chooseChatWallpaper = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Background image must be 2 MB or smaller");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        toast.error("Background image could not be read");
        return;
      }
      try {
        localStorage.setItem(`chatzio-chat-wallpaper-${id}`, reader.result);
        setChatWallpaper(reader.result);
      } catch (error) {
        console.error("Could not save chat background:", error);
        toast.error("Chat background could not be saved");
      }
    };
    reader.onerror = () => toast.error("Background image could not be read");
    reader.readAsDataURL(file);
  };

  const removeChatWallpaper = () => {
    try {
      localStorage.removeItem(`chatzio-chat-wallpaper-${id}`);
      setChatWallpaper(null);
    } catch (error) {
      console.error("Could not remove chat background:", error);
      toast.error("Chat background could not be removed");
    }
  };

  const incomingDisappearingRequest = Boolean(
    chat?.disappearingRequestBy &&
      String(chat.disappearingRequestBy) !== String(me),
  );
  const outgoingDisappearingRequest = Boolean(
    chat?.disappearingRequestBy &&
      String(chat.disappearingRequestBy) === String(me),
  );

  return (
    <div className="h-dvh min-w-0 flex flex-col bg-[var(--background)]">
      <div className="relative z-20 h-[calc(4rem+env(safe-area-inset-top))] shrink-0 pl-[calc(0.75rem+env(safe-area-inset-left))] pr-[calc(0.75rem+env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] bg-[var(--sidebar)] text-[var(--text)] border-b border-[var(--border)] flex items-center gap-1 sm:gap-3">
        <Link href="/home" className="md:hidden">
          <IconArrowLeft />
        </Link>
        <input
          ref={wallpaperInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={chooseChatWallpaper}
        />
        {chat && (
          <>
            <Avatar
              src={chat.photo}
              isGroup={chat.isGroup}
              isOnline={chat.isOnline}
            />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-semibold">{chat.name}</h1>
              {chat.isGroup ? (
                <p className="text-xs text-[var(--muted)]">
                  Group · {chat.memberCount ?? chat.members?.length ?? 0}{" "}
                  members
                </p>
              ) : (
                <p
                  className={`text-xs ${chat.isOnline ? "text-emerald-500" : "text-[var(--muted)]"}`}
                >
                  {chat.isOnline ? "Online" : formatLastSeen(chat.lastSeen)}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Start voice call"
              title="Start voice call"
              disabled={chat.isBlocked}
              onClick={() =>
                void startCall({ chatId: id, chatName: chat.name, mode: "voice" })
              }
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 sm:size-10"
            >
              <IconPhone size={20} />
            </button>
            <button
              type="button"
              aria-label="Start video call"
              title="Start video call"
              disabled={chat.isBlocked}
              onClick={() =>
                void startCall({ chatId: id, chatName: chat.name, mode: "video" })
              }
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 sm:size-10"
            >
              <IconVideo size={20} />
            </button>
            <div ref={chatMenuRef} className="relative shrink-0">
              <button
                type="button"
                aria-label="Chat options"
                aria-expanded={chatMenuOpen}
                onClick={() => setChatMenuOpen((open) => !open)}
                className="flex size-9 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-hover)] sm:size-10"
              >
                <IconDotsVertical size={20} />
              </button>
              {chatMenuOpen && (
                <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-1.5 text-[var(--text)] shadow-2xl">
                  {!chat.isGroup && (
                    <button
                      type="button"
                      disabled={
                        updatingDisappearing || incomingDisappearingRequest
                      }
                      onClick={() => void toggleDisappearingMode()}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50"
                    >
                      <IconClock
                        size={18}
                        className={
                          chat.disappearingEnabled
                            ? "text-[var(--accent)]"
                            : "text-[var(--muted)]"
                        }
                      />
                      {chat.disappearingEnabled
                        ? "Turn off disappearing messages"
                        : outgoingDisappearingRequest
                          ? "Cancel disappearing-message request"
                          : incomingDisappearingRequest
                            ? "Respond to disappearing-message request"
                        : "Turn on disappearing messages"}
                    </button>
                  )}
                  {chat.isGroup && (
                    <button
                      type="button"
                      onClick={() => {
                        setChatMenuOpen(false);
                        setShowMembers((visible) => !visible);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                    >
                      <IconUsersGroup size={18} />
                      {showMembers ? "Hide group members" : "View group members"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setChatMenuOpen(false);
                      wallpaperInput.current?.click();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                  >
                    <IconPhoto size={18} />
                    Change chat background
                  </button>
                  {chatWallpaper && (
                    <button
                      type="button"
                      onClick={() => {
                        setChatMenuOpen(false);
                        removeChatWallpaper();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                    >
                      <IconX size={18} />
                      Remove chat background
                    </button>
                  )}
                  <div className="my-1 border-t border-[var(--border)]" />
                  {!chat.isGroup && (
                    <button
                      type="button"
                      disabled={updatingBlock}
                      onClick={() => void toggleBlock()}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50"
                    >
                      <IconBan size={18} className="text-[var(--muted)]" />
                      {chat.isBlockedByMe ? "Unblock contact" : "Block contact"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void clearChatHistory()}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-red-500 hover:bg-[var(--surface-hover)]"
                  >
                    <IconTrash size={18} />
                    Clear chat history
                  </button>
                  <button
                    type="button"
                    disabled={updatingArchive}
                    onClick={() => void toggleChatArchive()}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50"
                  >
                    <IconArchive size={18} />
                    {chat.isArchived ? "Unarchive chat" : "Archive chat"}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
        {chat?.isGroup && showMembers && (
          <section
            aria-label="Group members"
            className="absolute right-2 top-full mt-2 w-80 max-w-[calc(100vw-1rem)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                {showAddMembers && (
                  <button
                    type="button"
                    aria-label="Back to group members"
                    onClick={() => setShowAddMembers(false)}
                    className="shrink-0 rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  >
                    <IconArrowLeft size={18} />
                  </button>
                )}
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">
                    {showAddMembers ? "Add members" : "Group members"}
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    {showAddMembers
                      ? `${selectedMembers.length} selected`
                      : `${chat.memberCount ?? chat.members?.length ?? 0} people in this group`}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center">
                {!showAddMembers && (
                  <button
                    type="button"
                    onClick={openAddMembers}
                    className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface-hover)]"
                  >
                    <IconUserPlus size={16} />
                    Add
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close group members"
                  onClick={() => {
                    setShowMembers(false);
                    setShowAddMembers(false);
                  }}
                  className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                >
                  <IconX size={18} />
                </button>
              </div>
            </div>

            {showAddMembers ? (
              <div className="p-2">
                <label className="mb-2 flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3">
                  <IconSearch
                    size={17}
                    className="shrink-0 text-[var(--muted)]"
                  />
                  <input
                    type="search"
                    value={memberSearch}
                    onChange={(event) => setMemberSearch(event.target.value)}
                    placeholder="Search people"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
                  />
                </label>
                <div className="max-h-56 overflow-y-auto">
                  {loadingUsers ? (
                    <div className="flex justify-center py-8">
                      <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
                    </div>
                  ) : shownAvailableUsers.length ? (
                    shownAvailableUsers.map((user) => {
                      const selected = selectedMembers.includes(user._id);
                      return (
                        <button
                          key={user._id}
                          type="button"
                          onClick={() =>
                            setSelectedMembers((current) =>
                              selected
                                ? current.filter((id) => id !== user._id)
                                : [...current, user._id],
                            )
                          }
                          className={`mb-0.5 flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition ${selected ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface)]"}`}
                        >
                          <Avatar src={user.profilePhoto} isGroup={false} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">
                              {user.fullName}
                            </span>
                            <span className="block truncate text-xs text-[var(--muted)]">
                              @{user.username}
                            </span>
                          </span>
                          <span
                            className={`flex size-6 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-transparent"}`}
                          >
                            <IconCheck size={15} />
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-3 py-8 text-center text-sm text-[var(--muted)]">
                      {availableUsers.length
                        ? "No people match your search."
                        : "Everyone is already in this group."}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={
                    !selectedMembers.length || addingMembers || loadingUsers
                  }
                  onClick={addSelectedMembers}
                  className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {addingMembers && (
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {addingMembers
                    ? "Adding members..."
                    : `Add ${selectedMembers.length || ""} ${selectedMembers.length === 1 ? "member" : "members"}`}
                </button>
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto p-2">
                {(chat.members || []).map((member) => {
                  const isMe = String(member._id) === String(me);
                  return (
                    <div
                      key={member._id}
                      className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-[var(--surface)]"
                    >
                      <Avatar src={member.photo} isGroup={false} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {member.fullName}
                          {isMe && (
                            <span className="ml-1.5 text-xs font-normal text-[var(--muted)]">
                              (You)
                            </span>
                          )}
                        </p>
                        {member.username && (
                          <p className="truncate text-xs text-[var(--muted)]">
                            @{member.username}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {!chat.members?.length && (
                  <p className="px-3 py-5 text-center text-sm text-[var(--muted)]">
                    Group member details are not available.
                  </p>
                )}
              </div>
            )}
          </section>
        )}
      </div>
      <div
        onDragEnter={handleFileDragEnter}
        onDragLeave={handleFileDragLeave}
        onDragOver={handleFileDragOver}
        onDrop={handleFileDrop}
        className="chat-wallpaper relative min-w-0 flex-1 overflow-y-auto scrollbar-hide space-y-3 p-3 sm:p-4 md:px-10"
        style={
          chatWallpaper
            ? {
                backgroundImage: `linear-gradient(color-mix(in srgb, var(--chat-canvas) 72%, transparent), color-mix(in srgb, var(--chat-canvas) 72%, transparent)), url("${chatWallpaper}")`,
                backgroundPosition: "center",
                backgroundSize: "cover",
                backgroundRepeat: "no-repeat",
              }
            : undefined
        }
      >
        {draggingFiles && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-[var(--accent)] bg-[var(--chat-canvas)]/90 text-center text-sm font-semibold text-[var(--accent)]"
          >
            Drop files to preview before sending
            <br />
            Photos, videos, audio, or documents
          </div>
        )}
        {messages.map((message) => (
          <ChatMessage
            key={message._id}
            message={message}
            mine={message.senderId._id === me}
            me={me}
            isGroup={Boolean(chat?.isGroup)}
            reactionPickerMessageId={reactionPickerMessageId}
            setReactionPickerMessageId={setReactionPickerMessageId}
            expandedReactionPickerId={expandedReactionPickerId}
            setExpandedReactionPickerId={setExpandedReactionPickerId}
            reactionPickerRef={reactionPickerRef}
            updateReaction={updateReaction}
            openingOnceId={openingOnceId}
            openViewOnce={openViewOnce}
            openMessageMenuId={openMessageMenuId}
            setOpenMessageMenuId={setOpenMessageMenuId}
            messageMenuRef={messageMenuRef}
            deletingMessageId={deletingMessageId}
            setReplyToMessage={setReplyToMessage}
            messageInput={messageInput}
            copyMessage={copyMessage}
            openForwardDialog={openForwardDialog}
            updateMessageFlag={updateMessageFlag}
            deleteChatMessage={deleteChatMessage}
          />
        ))}
        <div ref={bottom} />
      </div>
      <MessageComposer
        chat={chat}
        replyToMessage={replyToMessage}
        setReplyToMessage={setReplyToMessage}
        send={send}
        imageInput={imageInput}
        videoInput={videoInput}
        audioInput={audioInput}
        fileInput={fileInput}
        cameraPhotoInput={cameraPhotoInput}
        cameraVideoInput={cameraVideoInput}
        uploadAttachment={uploadAttachment}
        attachmentPicker={attachmentPicker}
        attachmentMenu={attachmentMenu}
        setAttachmentMenu={setAttachmentMenu}
        emojiOpen={emojiOpen}
        setEmojiOpen={setEmojiOpen}
        openCamera={openCamera}
        viewOnceNext={viewOnceNext}
        setViewOnceNext={setViewOnceNext}
        emojiPicker={emojiPicker}
        insertEmoji={insertEmoji}
        messageInput={messageInput}
        text={text}
        setText={setText}
        uploading={uploading}
      />
      {incomingDisappearingRequest && (
        <DisappearingRequestDialog
          requesterName={chat.name}
          updating={updatingDisappearing}
          onRespond={respondToDisappearingRequest}
        />
      )}
      {droppedFiles.length > 0 && (
        <DroppedFilesPreview
          files={droppedFiles}
          selectedIndex={dropPreviewIndex}
          caption={dropCaption}
          onCaptionChange={setDropCaption}
          inputRef={dropFilesInput}
          onFilesSelected={handleDropFileSelection}
          onSelectFile={setDropPreviewIndex}
          onRemoveFile={removeDroppedFile}
          onClose={closeDroppedFiles}
          onToggleViewOnce={() => setViewOnceNext((enabled) => !enabled)}
          viewOnce={viewOnceNext}
          onSend={sendDroppedFiles}
          onAddFiles={() => dropFilesInput.current?.click()}
          sending={sendingDroppedFiles}
          uploading={uploading}
        />
      )}
      {forwardingMessage && (
        <ForwardMessageDialog
          message={forwardingMessage}
          chats={forwardChats}
          loading={loadingForwardChats}
          forwardingToId={forwardingToId}
          onSelectChat={forwardMessageTo}
          onClose={() => setForwardingMessage(null)}
        />
      )}
      {cameraOpen && (
        <CameraDialog
          mode={cameraMode}
          facing={cameraFacing}
          setFacing={setCameraFacing}
          ready={cameraReady}
          recording={isRecording}
          error={cameraError}
          previewRef={cameraPreview}
          onClose={closeCamera}
          onFallback={() => {
            const input =
              cameraMode === "photo" ? cameraPhotoInput : cameraVideoInput;
            closeCamera();
            input.current?.click();
          }}
          onCapture={capturePhoto}
          onStartRecording={startRecording}
          onFinishRecording={finishRecording}
        />
      )}
      {viewingOnce && (
        <ViewOnceDialog
          media={viewingOnce}
          onClose={() => setViewingOnce(null)}
        />
      )}
    </div>
  );
};
export default ChatWindow;

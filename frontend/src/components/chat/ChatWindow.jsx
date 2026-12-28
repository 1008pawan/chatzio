"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import axios from "axios";
import {
  IconArrowLeft,
  IconSend,
  IconPlus,
  IconPhoto,
  IconVideo,
  IconMusic,
  IconFile,
  IconX,
  IconUsersGroup,
  IconUserPlus,
  IconSearch,
  IconCheck,
  IconMoodSmile,
  IconCamera,
  IconEye,
  IconEyeOff,
  IconSwitchHorizontal,
  IconDotsVertical,
  IconTrash,
  IconBan,
  IconArrowBackUp,
  IconCopy,
  IconShare3,
  IconPin,
  IconStar,
  IconMoodPlus,
  IconDownload,
  IconPhone,
} from "@tabler/icons-react";
import { api, getSocket, getUserId } from "@/lib/api";
import { formatLastSeen } from "@/lib/formatLastSeen";
import { useCalls } from "./CallProvider";
import Avatar from "./Avatar";

const add = (list, m) =>
  list.some((x) => x._id === m._id) ? list : [...list, m];

const EMOJIS = [
  "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣",
  "😊", "😇", "🙂", "🙃", "😉", "😍", "🥰",
  "😘", "😗", "😙", "😚", "😋", "😛", "😜", "🤪",
  "😎", "🥳", "🤔", "🤗", "🤩", "🥺", "😭",
  "😢", "😡", "🤬", "😮", "😱", "😴", "🤒", "🤧",
  "🙏", "👏", "🙌", "🤝", "👋", "👍", "👎", "💪",
  "❤️", "🧡", "💛", "💚", "💙", "💜", "🤍", "💔",
  "🔥", "✨", "🎉", "💯", "✅", "💖", "🌟", "🤷",
];
const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const messagePreview = (message) => {
  if (!message) return "";
  if (message.deletedAt) return "This message was deleted";
  if (message.viewOnce) return "View-once media";
  if (message.message) return message.message;
  if (message.mediaType === "image") return "Photo";
  if (message.mediaType === "video") return "Video";
  if (message.mediaType === "audio") return "Audio";
  if (message.mediaType === "file") return message.mediaName || "File";
  return "";
};
const getDownloadUrl = (mediaUrl) => {
  try {
    const url = new URL(mediaUrl);
    if (
      url.hostname === "res.cloudinary.com" &&
      url.pathname.includes("/upload/")
    )
      url.pathname = url.pathname.replace("/upload/", "/upload/fl_attachment/");
    return url.toString();
  } catch {
    return mediaUrl;
  }
};

const ChatWindow = () => {
  const { id } = useParams();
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
  const dragDepth = useRef(0);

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
    setText("");
    setShowMembers(false);
    setShowAddMembers(false);
    setAttachmentMenu(false);
    setEmojiOpen(false);
    setViewOnceNext(false);
    setViewingOnce(null);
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
      const chatId =
        m.groupId || (m.senderId._id === myId ? m.receiverId : m.senderId._id);
      if (chatId === id) setMessages((p) => add(p, m));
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
      api
        .get("/message/chats")
        .then(({ data }) => {
          if (active) setChat(data.find((item) => item._id === id) || null);
        })
        .catch((error) =>
          console.error("Could not refresh group members:", error),
        );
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
      .on("viewOnceOpened", onViewOnceOpened)
      .on("messageDeleted", onMessageDeleted)
      .on("chatHistoryCleared", onChatHistoryCleared)
      .on("messageReactionsUpdated", onMessageReactionsUpdated)
      .on("messageFlagUpdated", onMessageFlagUpdated);
    Promise.all([api.get("/message/chats"), api.get(`/message/${id}`)])
      .then(([list, res]) => {
        if (!active) return;
        setChat(list.data.find((c) => c._id === id));
        setMessages((live) => live.reduce(add, res.data.messages));
      })
      .catch(() => active && toast.error("Could not load chat"));
    return () => {
      active = false;
      socket
        .off("receiveMessage", onMessage)
        .off("presenceChanged", onPresence)
        .off("groupUpdated", onGroupUpdated)
        .off("viewOnceOpened", onViewOnceOpened)
        .off("messageDeleted", onMessageDeleted)
        .off("chatHistoryCleared", onChatHistoryCleared)
        .off("messageReactionsUpdated", onMessageReactionsUpdated)
        .off("messageFlagUpdated", onMessageFlagUpdated);
    };
  }, [id]);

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
      const { data } = await api.get("/message/chats");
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

  const sendMediaFile = async (file, options = {}) => {
    if (!file) return;
    if (chat?.isBlocked && !chat.isGroup) {
      toast.error("Messaging is unavailable for this chat");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast.error("File must be 25 MB or smaller");
      return;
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
      return;
    }
    const resourceType =
      mediaType === "image" ? "image" : mediaType === "file" ? "raw" : "video";
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("upload_preset", "MERN_2:00");
      form.append("cloud_name", "db6fbsnho");
      const { data: uploaded } = await axios.post(
        `https://api.cloudinary.com/v1_1/db6fbsnho/${resourceType}/upload`,
        form,
      );
      const { data: sentMessage } = await api.post(`/message/${id}`, {
        message,
        mediaUrl: uploaded.secure_url,
        mediaType,
        mediaName: file.name || "Camera capture",
        viewOnce: sendViewOnce,
        ...(reply ? { replyTo: reply._id } : {}),
      });
      setMessages((current) => add(current, sentMessage));
      setText((current) => (current.trim() === message ? "" : current));
      setReplyToMessage((current) =>
        current?._id === reply?._id ? null : current,
      );
      if (sendViewOnce) setViewOnceNext(false);
    } catch (error) {
      toast.error(error.response?.data?.message || "File could not be sent");
    } finally {
      setUploading(false);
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

  const handleFileDrop = async (event) => {
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    event.preventDefault();
    dragDepth.current = 0;
    setDraggingFiles(false);
    const files = Array.from(event.dataTransfer.files);
    const firstFileOptions = {
      message: text.trim(),
      reply: replyToMessage,
      viewOnce: viewOnceNext,
    };

    for (const [index, file] of files.entries()) {
      await sendMediaFile(
        file,
        index === 0
          ? firstFileOptions
          : { message: "", reply: null, viewOnce: false },
      );
    }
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
    if (!forwardingMessage && !cameraOpen) return;
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      if (cameraOpen) closeCamera();
      else if (!forwardingToId) setForwardingMessage(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [cameraOpen, closeCamera, forwardingMessage, forwardingToId]);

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

  return (
    <div className="h-dvh flex flex-col bg-[var(--background)]">
      <div className="relative z-20 h-16 shrink-0 px-3 bg-[var(--sidebar)] text-[var(--text)] border-b border-[var(--border)] flex items-center gap-1 sm:gap-3">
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
            {chat.isGroup && (
              <button
                type="button"
                aria-label="View group members"
                aria-expanded={showMembers}
                onClick={() => setShowMembers((visible) => !visible)}
                className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium transition hover:bg-[var(--surface-hover)] ${showMembers ? "bg-[var(--surface-hover)] text-[var(--accent)]" : "text-[var(--muted)]"}`}
              >
                <IconUsersGroup size={20} />
                <span className="hidden sm:inline">
                  {chat.memberCount ?? chat.members?.length ?? 0}
                </span>
              </button>
            )}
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
            <button
              type="button"
              aria-label="Change chat background"
              title="Change chat background"
              onClick={() => wallpaperInput.current?.click()}
              className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--accent)] sm:size-10"
            >
              <IconPhoto size={20} />
            </button>
            {chatWallpaper && (
              <button
                type="button"
                aria-label="Remove chat background image"
                title="Remove chat background image"
                onClick={removeChatWallpaper}
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--accent)] sm:size-10"
              >
                <IconX size={19} />
              </button>
            )}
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
        className="chat-wallpaper relative flex-1 overflow-y-auto scrollbar-hide space-y-3 p-3 sm:p-4 md:px-10"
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
            Drop files to send
            <br />
            Photos, videos, audio, or documents
          </div>
        )}
        {messages.map((m) => {
          const mine = m.senderId._id === me;
          const reactionCounts = (m.reactions || []).reduce(
            (counts, reaction) =>
              counts.set(
                reaction.emoji,
                (counts.get(reaction.emoji) || 0) + 1,
              ),
            new Map(),
          );
          return (
            <div
              key={m._id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`group relative flex items-start gap-1 ${mine ? "flex-row-reverse" : ""}`}
              >
                {!m.deletedAt && (
                  <div
                    className={`absolute -top-10 z-20 items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--sidebar)] px-1 py-1 shadow-lg ${reactionPickerMessageId === m._id ? "flex" : "hidden group-hover:flex group-focus-within:flex"} ${mine ? "right-0" : "left-0"}`}
                  >
                    {QUICK_REACTIONS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        aria-label={`React with ${emoji}`}
                        title={emoji}
                        onClick={() => updateReaction(m, emoji)}
                        className="flex size-8 items-center justify-center rounded-full text-lg transition hover:scale-125 hover:bg-[var(--surface-hover)]"
                      >
                        {emoji}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-label="More reaction emojis"
                      title="More emojis"
                      aria-expanded={expandedReactionPickerId === m._id}
                      onClick={() =>
                        setExpandedReactionPickerId((current) =>
                          current === m._id ? null : m._id,
                        )
                      }
                      className="flex h-8 items-center gap-1 rounded-full px-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-hover)]"
                    >
                      <IconMoodSmile size={17} />
                      <span>More</span>
                    </button>
                  </div>
                )}
                {expandedReactionPickerId === m._id && !m.deletedAt && (
                  <div
                    ref={reactionPickerRef}
                    className={`absolute bottom-full z-30 mb-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-3 text-[var(--text)] shadow-2xl ${mine ? "right-0" : "left-0"}`}
                  >
                    <div className="mb-2 flex items-center justify-between px-1">
                      <p className="text-xs font-semibold text-[var(--muted)]">
                        Choose a reaction
                      </p>
                      <button
                        type="button"
                        aria-label="Close emoji picker"
                        onClick={() => {
                          setExpandedReactionPickerId(null);
                          setReactionPickerMessageId(null);
                        }}
                        className="rounded-full p-1 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                      >
                        <IconX size={15} />
                      </button>
                    </div>
                    <div className="grid max-h-40 grid-cols-8 gap-1 overflow-y-auto">
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          aria-label={`React with ${emoji}`}
                          title={emoji}
                          onClick={() => updateReaction(m, emoji)}
                          className="flex size-8 items-center justify-center rounded-lg text-xl hover:bg-[var(--surface-hover)]"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div
                  className={`max-w-[88%] sm:max-w-lg break-words rounded-2xl px-4 py-2 text-[var(--text)] ${mine ? "bg-[var(--bubble-me)]" : "bg-[var(--bubble-other)]"}`}
                >
                  {m.isForwarded && !m.deletedAt && (
                    <p className="mb-1 flex items-center gap-1 text-[11px] italic text-[var(--muted)]">
                      <IconShare3 size={13} />
                      Forwarded
                    </p>
                  )}
                  {m.replyTo && !m.deletedAt && (
                    <div className="mb-2 rounded-lg border-l-2 border-[var(--accent)] bg-black/5 px-2.5 py-1.5 dark:bg-white/5">
                      <p className="truncate text-xs font-semibold text-[var(--accent)]">
                        {m.replyTo.senderId?.fullName || "Message"}
                      </p>
                      <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {messagePreview(m.replyTo)}
                      </p>
                    </div>
                  )}
                  {chat?.isGroup && !mine && (
                    <p className="text-xs font-semibold text-[var(--accent)]">
                      {m.senderId.fullName}
                    </p>
                  )}
                  {m.deletedAt ? (
                    <p className="py-1 text-sm italic text-[var(--muted)]">
                      {mine
                        ? "You deleted this message"
                        : "This message was deleted"}
                    </p>
                  ) : m.viewOnce ? (
                    <div className="mb-2 flex min-w-52 items-center gap-3 rounded-xl bg-black/10 p-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
                        {m.mediaType === "image" ? (
                          <IconPhoto size={21} />
                        ) : (
                          <IconVideo size={21} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">
                          {m.mediaType === "image" ? "Photo" : "Video"} · View once
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {m.viewOnceOpened
                            ? "Opened"
                            : mine
                              ? "Waiting to be opened"
                              : "Only you can open this once"}
                        </p>
                      </div>
                      {!mine && !m.viewOnceOpened && (
                        <button
                          type="button"
                          disabled={openingOnceId === m._id}
                          onClick={() => openViewOnce(m)}
                          className="shrink-0 rounded-full bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-60"
                        >
                          {openingOnceId === m._id
                            ? "Opening..."
                            : "Tap to view"}
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {m.mediaType === "image" && m.mediaUrl && (
                        <div className="mb-2">
                          <a
                            href={m.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <img
                              src={m.mediaUrl}
                              alt={m.mediaName || "Shared photo"}
                              className="max-h-80 max-w-full rounded-xl object-contain"
                            />
                          </a>
                          <a
                            href={getDownloadUrl(m.mediaUrl)}
                            download={m.mediaName || "chatzio-photo"}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                          >
                            <IconDownload size={15} />
                            Download photo
                          </a>
                        </div>
                      )}
                      {m.mediaType === "video" && m.mediaUrl && (
                        <div className="mb-2">
                          <video
                            src={m.mediaUrl}
                            controls
                            playsInline
                            className="max-h-80 max-w-full rounded-xl"
                          />
                          <a
                            href={getDownloadUrl(m.mediaUrl)}
                            download={m.mediaName || "chatzio-video"}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                          >
                            <IconDownload size={15} />
                            Download video
                          </a>
                        </div>
                      )}
                      {m.mediaType === "audio" && m.mediaUrl && (
                        <div className="mb-2 min-w-56">
                          <p className="mb-1 flex items-center gap-2 text-xs">
                            <IconMusic size={15} />
                            {m.mediaName || "Audio"}
                          </p>
                          <audio src={m.mediaUrl} controls className="max-w-full" />
                          <a
                            href={getDownloadUrl(m.mediaUrl)}
                            download={m.mediaName || "chatzio-audio"}
                            className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent)] hover:bg-black/5"
                          >
                            <IconDownload size={15} />
                            Download audio
                          </a>
                        </div>
                      )}
                      {m.mediaType === "file" && m.mediaUrl && (
                        <div className="mb-2 flex items-center gap-2 rounded-xl bg-black/10 p-3">
                          <IconFile size={22} />
                          <a
                            href={m.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="min-w-0 flex-1 truncate text-sm underline"
                          >
                            {m.mediaName || "Shared file"}
                          </a>
                          <a
                            href={getDownloadUrl(m.mediaUrl)}
                            download={m.mediaName || "chatzio-file"}
                            aria-label={`Download ${m.mediaName || "file"}`}
                            title="Download file"
                            className="shrink-0 rounded-lg p-2 text-[var(--accent)] hover:bg-black/10"
                          >
                            <IconDownload size={18} />
                          </a>
                        </div>
                      )}
                      {m.message && (
                        <p className="whitespace-pre-wrap">{m.message}</p>
                      )}
                    </>
                  )}
                  <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] text-[var(--muted)]">
                    {m.isPinned && <IconPin size={12} aria-label="Pinned" />}
                    {m.isStarred && <IconStar size={12} aria-label="Starred" />}
                    <span>{new Date(m.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                {reactionCounts.size > 0 && !m.deletedAt && (
                  <div
                    className={`absolute -bottom-8 z-10 flex gap-1 ${mine ? "right-0" : "left-0"}`}
                  >
                    {[...reactionCounts].map(([emoji, count]) => {
                      const selected = (m.reactions || []).some(
                        (reaction) =>
                          String(reaction.userId) === String(me) &&
                          reaction.emoji === emoji,
                      );
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() =>
                            updateReaction(m, selected ? null : emoji)
                          }
                          aria-label={`${emoji} reaction, ${count} ${count === 1 ? "person" : "people"}`}
                          className={`flex h-7 items-center gap-1 rounded-full border px-2 text-xs shadow-sm ${selected ? "border-[var(--accent)] bg-[var(--accent)]/15" : "border-[var(--border)] bg-[var(--sidebar)]"}`}
                        >
                          <span>{emoji}</span>
                          <span className="text-[var(--muted)]">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {!m.deletedAt && (
                  <div
                    ref={openMessageMenuId === m._id ? messageMenuRef : null}
                    className="relative mt-1"
                  >
                    <button
                      type="button"
                      aria-label="Message options"
                      aria-expanded={openMessageMenuId === m._id}
                      disabled={deletingMessageId === m._id}
                      onClick={() =>
                        setOpenMessageMenuId((current) =>
                          current === m._id ? null : m._id,
                        )
                      }
                      className={`rounded-full p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-50 ${openMessageMenuId === m._id ? "opacity-100" : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"}`}
                    >
                      <IconDotsVertical size={18} />
                    </button>
                    {openMessageMenuId === m._id && (
                      <div
                        className={`absolute top-0 z-40 w-52 rounded-xl border border-[var(--border)] bg-[var(--sidebar)] p-1.5 text-[var(--text)] shadow-xl ${mine ? "right-full mr-1" : "left-full ml-1"}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setReplyToMessage(m);
                            setOpenMessageMenuId(null);
                            messageInput.current?.focus();
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                        >
                          <IconArrowBackUp size={16} />
                          Reply
                        </button>
                        {m.message && (
                          <button
                            type="button"
                            onClick={() => copyMessage(m)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                          >
                            <IconCopy size={16} />
                            Copy
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReactionPickerMessageId((current) =>
                              current === m._id ? null : m._id,
                            );
                            setExpandedReactionPickerId(m._id);
                            setOpenMessageMenuId(null);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                        >
                          <IconMoodPlus size={16} />
                          React
                        </button>
                        <button
                          type="button"
                          disabled={m.viewOnce}
                          onClick={() => openForwardDialog(m)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <IconShare3 size={16} />
                          Forward
                        </button>
                        <button
                          type="button"
                          onClick={() => updateMessageFlag(m, "pin")}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                        >
                          <IconPin size={16} />
                          {m.isPinned ? "Unpin for me" : "Pin for me"}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateMessageFlag(m, "star")}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)]"
                        >
                          <IconStar size={16} />
                          {m.isStarred ? "Remove star" : "Star"}
                        </button>
                        <div className="my-1 border-t border-[var(--border)]" />
                        <button
                          type="button"
                          disabled={deletingMessageId === m._id}
                          onClick={() => deleteChatMessage(m, "me")}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] disabled:opacity-50"
                        >
                          <IconTrash size={16} />
                          Delete for me
                        </button>
                        {mine && (
                          <button
                            type="button"
                            disabled={deletingMessageId === m._id}
                            onClick={() => deleteChatMessage(m, "everyone")}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                          >
                            <IconTrash size={16} />
                            Delete for everyone
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      {replyToMessage && (
        <div className="mx-2 mt-2 flex items-center gap-3 rounded-2xl border-l-4 border-[var(--accent)] bg-[var(--surface)] px-3 py-2 sm:mx-4">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-[var(--accent)]">
              Replying to {replyToMessage.senderId?.fullName || "message"}
            </span>
            <span className="block truncate text-sm text-[var(--muted)]">
              {messagePreview(replyToMessage)}
            </span>
          </span>
          <button
            type="button"
            aria-label="Cancel reply"
            onClick={() => setReplyToMessage(null)}
            className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
          >
            <IconX size={18} />
          </button>
        </div>
      )}
      {chat?.isBlocked && !chat.isGroup ? (
        <div className="border-t border-[var(--border)] bg-[var(--sidebar)] px-4 py-4 text-center text-sm text-[var(--muted)]">
          Messaging and calling are unavailable for this chat.
        </div>
      ) : (
      <form
        onSubmit={send}
        className="px-2 py-3 sm:p-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex gap-1.5 sm:gap-2 items-center"
      >
        <input
          ref={imageInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={uploadAttachment}
        />
        <input
          ref={videoInput}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={uploadAttachment}
        />
        <input
          ref={audioInput}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={uploadAttachment}
        />
        <input
          ref={fileInput}
          type="file"
          className="hidden"
          onChange={uploadAttachment}
        />
        <input
          ref={cameraPhotoInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={uploadAttachment}
        />
        <input
          ref={cameraVideoInput}
          type="file"
          accept="video/*"
          capture="environment"
          className="hidden"
          onChange={uploadAttachment}
        />
        <div ref={attachmentPicker} className="relative">
          <button
            type="button"
            aria-label="Attach a file"
            onClick={() => {
              setEmojiOpen(false);
              setAttachmentMenu((open) => !open);
            }}
            className="size-11 shrink-0 rounded-full text-[var(--muted)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
          >
            {attachmentMenu ? <IconX size={22} /> : <IconPlus size={23} />}
          </button>
          {attachmentMenu && (
            <div className="absolute bottom-14 left-0 z-30 w-52 rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-2 shadow-2xl">
              {[
                { label: "Photos", icon: IconPhoto, input: imageInput },
                { label: "Videos", icon: IconVideo, input: videoInput },
                {
                  label: "Take a photo",
                  icon: IconCamera,
                  action: () => openCamera("photo"),
                },
                {
                  label: "Record a video",
                  icon: IconVideo,
                  action: () => openCamera("video"),
                },
                { label: "Music & audio", icon: IconMusic, input: audioInput },
                {
                  label: "Documents & other files",
                  icon: IconFile,
                  input: fileInput,
                },
              ].map(({ label, icon: Icon, input, action }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setAttachmentMenu(false);
                    if (action) action();
                    else input.current?.click();
                  }}
                  className="w-full rounded-xl px-3 py-2.5 text-left text-sm text-[var(--text)] hover:bg-[var(--surface-hover)] flex items-center gap-3"
                >
                  <Icon size={19} className="text-[var(--accent)]" />
                  {label}
                </button>
              ))}
              <div className="mt-1 border-t border-[var(--border)] pt-1">
                <button
                  type="button"
                  aria-pressed={viewOnceNext}
                  onClick={() => setViewOnceNext((enabled) => !enabled)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-hover)] ${viewOnceNext ? "text-[var(--accent)]" : "text-[var(--text)]"}`}
                >
                  {viewOnceNext ? <IconEye size={19} /> : <IconEyeOff size={19} />}
                  <span className="flex-1">View once</span>
                  <span className={`flex size-5 items-center justify-center rounded-full border text-[10px] font-bold ${viewOnceNext ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-[var(--muted)]"}`}>
                    1
                  </span>
                </button>
                <p className="px-3 pb-1 text-[10px] text-[var(--muted)]">
                  Applies to the next photo or video
                </p>
              </div>
            </div>
          )}
        </div>
        <div ref={emojiPicker} className="relative">
          <button
            type="button"
            aria-label="Choose an emoji"
            aria-expanded={emojiOpen}
            onClick={() => {
              setAttachmentMenu(false);
              setEmojiOpen((open) => !open);
            }}
            className={`size-11 shrink-0 rounded-full flex items-center justify-center hover:bg-[var(--surface-hover)] ${emojiOpen ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}
          >
            <IconMoodSmile size={23} />
          </button>
          {emojiOpen && (
            <div className="absolute bottom-14 right-0 z-30 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[var(--border)] bg-[var(--sidebar)] p-3 shadow-2xl">
              <p className="mb-2 px-1 text-xs font-semibold text-[var(--muted)]">
                Choose an emoji
              </p>
              <div className="grid grid-cols-8 gap-1">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`Insert emoji ${emoji}`}
                    title={emoji}
                    onClick={() => insertEmoji(emoji)}
                    className="flex size-8 items-center justify-center rounded-lg text-xl hover:bg-[var(--surface-hover)]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <input
          ref={messageInput}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          placeholder="Type a message..."
          className="flex-1 min-w-0 px-4 py-3 rounded-full bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
        />
        <button
          aria-label="Send"
          disabled={uploading || !text.trim()}
          className="size-11 shrink-0 rounded-full bg-[var(--accent)] text-white flex justify-center items-center disabled:opacity-50"
        >
          {uploading ? (
            <span className="size-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
          ) : (
            <IconSend />
          )}
        </button>
      </form>
      )}
      {forwardingMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forward-title"
          onClick={() =>
            !forwardingToId && setForwardingMessage(null)
          }
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4"
        >
          <section
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[min(80dvh,36rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 id="forward-title" className="font-semibold">
                  Forward message
                </h2>
                <p className="max-w-64 truncate text-xs text-[var(--muted)]">
                  {messagePreview(forwardingMessage)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close forwarding dialog"
                disabled={Boolean(forwardingToId)}
                onClick={() => setForwardingMessage(null)}
                className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-50"
              >
                <IconX size={19} />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {loadingForwardChats ? (
                <div className="flex justify-center py-10">
                  <span className="size-5 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
                </div>
              ) : forwardChats.length ? (
                forwardChats.map((target) => (
                  <button
                    key={target._id}
                    type="button"
                    disabled={Boolean(forwardingToId)}
                    onClick={() => forwardMessageTo(target)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[var(--surface-hover)] disabled:opacity-60"
                  >
                    <Avatar src={target.photo} isGroup={target.isGroup} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {target.name}
                      </span>
                      <span className="block text-xs text-[var(--muted)]">
                        {target.isGroup ? "Group" : "Chat"}
                      </span>
                    </span>
                    {forwardingToId === target._id ? (
                      <span className="size-4 animate-spin rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)]" />
                    ) : (
                      <IconShare3
                        size={18}
                        className="text-[var(--accent)]"
                      />
                    )}
                  </button>
                ))
              ) : (
                <p className="px-4 py-10 text-center text-sm text-[var(--muted)]">
                  No other chats are available to forward to.
                </p>
              )}
            </div>
          </section>
        </div>
      )}
      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-title"
          onClick={closeCamera}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--sidebar)] text-[var(--text)] shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <div>
                <h2 id="camera-title" className="font-semibold">
                  {cameraMode === "photo" ? "Take a photo" : "Record a video"}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {cameraMode === "photo"
                    ? "Capture a photo to send in this chat"
                    : "Record a video to send in this chat"}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={
                    cameraFacing === "environment"
                      ? "Switch to front camera"
                      : "Switch to back camera"
                  }
                  title={
                    cameraFacing === "environment"
                      ? "Switch to front camera"
                      : "Switch to back camera"
                  }
                  disabled={!cameraReady || isRecording}
                  onClick={() =>
                    setCameraFacing((facing) =>
                      facing === "environment" ? "user" : "environment",
                    )
                  }
                  className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)] disabled:opacity-40"
                >
                  <IconSwitchHorizontal size={20} />
                </button>
                <button
                  type="button"
                  aria-label="Close camera"
                  onClick={closeCamera}
                  className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                >
                  <IconX size={20} />
                </button>
              </div>
            </div>
            <div className="relative aspect-video bg-black">
              <video
                ref={cameraPreview}
                autoPlay
                muted
                playsInline
                className="size-full object-contain"
              />
              {isRecording && (
                <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold text-white">
                  <span className="size-2 rounded-full bg-red-500" />
                  Recording
                </span>
              )}
              {cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/75 p-6 text-center text-sm text-white">
                  {cameraError}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 p-4 sm:p-5">
              {cameraError ? (
                <button
                  type="button"
                  onClick={() => {
                    const input =
                      cameraMode === "photo"
                        ? cameraPhotoInput
                        : cameraVideoInput;
                    closeCamera();
                    input.current?.click();
                  }}
                  className="rounded-full border border-[var(--border)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Use device camera or choose a file
                </button>
              ) : cameraMode === "photo" ? (
                <button
                  type="button"
                  disabled={!cameraReady}
                  onClick={capturePhoto}
                  className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-50"
                >
                  <IconCamera size={20} />
                  Capture photo
                </button>
              ) : isRecording ? (
                <button
                  type="button"
                  onClick={finishRecording}
                  className="flex items-center gap-2 rounded-full bg-red-500 px-6 py-3 font-semibold text-white hover:bg-red-600"
                >
                  <span className="size-3 rounded-sm bg-white" />
                  Stop & send video
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!cameraReady}
                  onClick={startRecording}
                  className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-white hover:bg-[var(--accent-strong)] disabled:opacity-50"
                >
                  <IconVideo size={20} />
                  Start recording
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {viewingOnce && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="View-once media"
          onClick={() => setViewingOnce(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex max-h-full max-w-full flex-col items-center"
          >
            <button
              type="button"
              aria-label="Close view-once media"
              onClick={() => setViewingOnce(null)}
              className="absolute -right-2 -top-12 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <IconX size={22} />
            </button>
            {viewingOnce.mediaType === "image" ? (
              <img
                src={viewingOnce.mediaUrl}
                alt="View-once photo"
                className="max-h-[82dvh] max-w-[92vw] rounded-xl object-contain"
              />
            ) : (
              <video
                src={viewingOnce.mediaUrl}
                controls
                playsInline
                autoPlay
                onEnded={() => setViewingOnce(null)}
                className="max-h-[82dvh] max-w-[92vw] rounded-xl"
              />
            )}
            <p className="mt-3 text-sm text-white/75">
              This photo or video can only be opened once.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
export default ChatWindow;

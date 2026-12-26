"use client";

import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  IconPencil,
  IconPhoto,
  IconPlus,
  IconTrash,
  IconX,
  IconMusic,
  IconPlayerPlay,
  IconCrop,
  IconMoodSmile,
  IconSend,
  IconArrowLeft,
  IconDotsVertical,
  IconCircleDashed,
  IconMessageCircle,
  IconUsers,
} from "@tabler/icons-react";
import { api } from "@/lib/api";
import Avatar from "../chat/Avatar";

export default function StatusSheet({ open, onClose }) {
  const router = useRouter();
  const [statuses, setStatuses] = useState([]);
  const [mine, setMine] = useState([]);
  const [text, setText] = useState("");
  const [composer, setComposer] = useState(null);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState(null);
  const [draftCaption, setDraftCaption] = useState("");
  const [overlayText, setOverlayText] = useState("");
  const [sticker, setSticker] = useState("");
  const [editorTool, setEditorTool] = useState(null);
  const [cropToFill, setCropToFill] = useState(true);
  const [draftMusic, setDraftMusic] = useState(null);
  const fileRef = useRef(null);
  const musicRef = useRef(null);
  const draftMusicRef = useRef(null);
  const createMenuRef = useRef(null);
  const [musicTitle, setMusicTitle] = useState("");
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  useEffect(() => {
    if (!createMenuOpen) return;

    const closeOnOutsideClick = (event) => {
      if (!createMenuRef.current?.contains(event.target))
        setCreateMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setCreateMenuOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [createMenuOpen]);

  const load = async () => {
    try {
      const { data } = await api.get("/status");
      setStatuses(data.statuses || []);
      setMine(data.mine || []);
    } catch {
      toast.error("Statuses couldn't be loaded");
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

  useEffect(
    () => () => {
      if (draftMusic?.preview) URL.revokeObjectURL(draftMusic.preview);
    },
    [draftMusic?.preview],
  );

  const createStatus = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setCreating(true);
    try {
      await api.post("/status", { text });
      setText("");
      setComposer(null);
      await load();
      toast.success("Status shared");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't share status");
    } finally {
      setCreating(false);
    }
  };

  const uploadStatus = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      setDraft({
        kind: file.type.startsWith("video/") ? "video" : "image",
        file,
        preview: reader.result,
      });
    reader.readAsDataURL(file);
    setDraftCaption(text);
    setOverlayText("");
    setSticker("");
    setDraftMusic(null);
    setCropToFill(true);
    event.target.value = "";
  };

  const selectDraftMusic = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setDraftMusic({
      file,
      preview: URL.createObjectURL(file),
      title: file.name.replace(/\.[^.]+$/, ""),
    });
    event.target.value = "";
    setEditorTool(null);
  };

  const publishDraft = async () => {
    if (!draft?.file) return;
    setCreating(true);
    try {
      const form = new FormData();
      form.append("file", draft.file);
      form.append("upload_preset", "MERN_2:00");
      form.append("cloud_name", "db6fbsnho");
      const endpoint =
        draft.kind === "video"
          ? "https://api.cloudinary.com/v1_1/db6fbsnho/video/upload"
          : "https://api.cloudinary.com/v1_1/db6fbsnho/image/upload";
      const { data } = await axios.post(endpoint, form);
      let musicUrl = "";
      if (draftMusic) {
        const musicForm = new FormData();
        musicForm.append("file", draftMusic.file);
        musicForm.append("upload_preset", "MERN_2:00");
        musicForm.append("cloud_name", "db6fbsnho");
        const musicResult = await axios.post(
          "https://api.cloudinary.com/v1_1/db6fbsnho/video/upload",
          musicForm,
        );
        musicUrl = musicResult.data.secure_url;
      }
      await api.post("/status", {
        text:
          draftCaption.trim() ||
          (draft.kind === "video" ? "Shared a video" : "Shared a photo"),
        mediaUrl: data.secure_url,
        mediaType: draft.kind,
        overlayText,
        sticker,
        musicUrl,
        musicTitle: draftMusic?.title || "",
      });
      setText("");
      setDraftCaption("");
      setDraft(null);
      setOverlayText("");
      setSticker("");
      setDraftMusic(null);
      setEditorTool(null);
      setComposer(null);
      await load();
      toast.success("Status shared");
    } catch {
      toast.error("Couldn't upload status");
    } finally {
      setCreating(false);
    }
  };

  const uploadMusic = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCreating(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("upload_preset", "MERN_2:00");
      form.append("cloud_name", "db6fbsnho");
      const { data } = await axios.post(
        "https://api.cloudinary.com/v1_1/db6fbsnho/video/upload",
        form,
      );
      await api.post("/status", {
        text: text.trim() || "Listening to music",
        musicUrl: data.secure_url,
        musicTitle: musicTitle.trim() || file.name.replace(/\.[^.]+$/, ""),
      });
      setText("");
      setMusicTitle("");
      setComposer(null);
      await load();
      toast.success("Music status shared");
    } catch {
      toast.error("Couldn't upload music");
    } finally {
      setCreating(false);
      event.target.value = "";
    }
  };

  const removeStatus = async (statusId) => {
    try {
      await api.delete(`/status/${statusId}`);
      setSelected(null);
      await load();
    } catch {
      toast.error("Couldn't delete status");
    }
  };

  if (!open) return null;

  const grouped = statuses.reduce((result, status) => {
    const id = status.userId?._id || status.userId;
    if (!result[id]) result[id] = { user: status.userId, items: [] };
    result[id].items.push(status);
    return result;
  }, {});

  if (draft) {
    return (
      <div className="fixed inset-0 z-[90] bg-[#090d10] text-white">
        <div className="h-16 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDraft(null)}
              aria-label="Close editor"
              className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <IconX size={22} />
            </button>
            <button
              onClick={() => setDraft(null)}
              aria-label="Reset image"
              className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <span className="text-xl">↶</span>
            </button>
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label="Crop"
              onClick={() => setCropToFill((value) => !value)}
              className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 ${cropToFill ? "bg-white/15" : ""}`}
            >
              <IconCrop size={20} />
            </button>
            <button
              aria-label="Add text overlay"
              onClick={() =>
                setEditorTool(editorTool === "text" ? null : "text")
              }
              className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 font-serif text-xl ${editorTool === "text" ? "bg-white/15" : ""}`}
            >
              Aa
            </button>
            <button
              aria-label="Sticker"
              onClick={() =>
                setEditorTool(editorTool === "stickers" ? null : "stickers")
              }
              className={`size-10 rounded-full flex items-center justify-center hover:bg-white/10 ${editorTool === "stickers" ? "bg-white/15" : ""}`}
            >
              <span className="size-5 rounded-full border-2 border-white flex items-center justify-center text-xs">
                :)
              </span>
            </button>
            <button
              aria-label="Music"
              onClick={() => draftMusicRef.current?.click()}
              className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <IconMusic size={20} />
            </button>
            <button
              aria-label="Emoji"
              onClick={() =>
                setEditorTool(editorTool === "stickers" ? null : "stickers")
              }
              className="size-10 rounded-full flex items-center justify-center hover:bg-white/10"
            >
              <IconMoodSmile size={20} />
            </button>
          </div>
        </div>

        <div className="h-[calc(100%-160px)] flex items-center justify-center px-5">
          <div className="relative h-full max-h-[70vh] aspect-[9/16] max-w-[70vw] overflow-hidden rounded-sm bg-black shadow-2xl">
            {draft.kind === "video" ? (
              <video
                src={draft.preview}
                controls
                muted
                autoPlay
                playsInline
                className={`absolute inset-0 w-full h-full ${cropToFill ? "object-cover" : "object-contain"}`}
              />
            ) : (
              <img
                src={draft.preview}
                alt="Status preview"
                className={`absolute inset-0 w-full h-full ${cropToFill ? "object-cover" : "object-contain"}`}
              />
            )}
            {overlayText && (
              <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 z-10 text-center pointer-events-none">
                <span className="inline-block max-w-full whitespace-pre-wrap break-words bg-black/45 px-3 py-1.5 text-2xl font-bold text-white shadow [text-shadow:0_2px_8px_rgba(0,0,0,0.8)]">
                  {overlayText}
                </span>
              </div>
            )}
            {sticker && (
              <div className="absolute bottom-20 left-0 right-0 z-10 text-center text-6xl drop-shadow-lg pointer-events-none">
                {sticker}
              </div>
            )}
            {editorTool === "text" && (
              <div className="absolute inset-x-3 top-3 z-20 rounded-xl bg-black/75 p-3 backdrop-blur">
                <input
                  autoFocus
                  value={overlayText}
                  onChange={(event) =>
                    setOverlayText(event.target.value.slice(0, 200))
                  }
                  placeholder="Type text on your photo"
                  className="w-full bg-transparent text-center text-white outline-none placeholder:text-white/60"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    onClick={() => setEditorTool(null)}
                    className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
            {editorTool === "stickers" && (
              <div className="absolute inset-x-3 top-3 z-20 flex flex-wrap justify-center gap-2 rounded-xl bg-black/75 p-3 backdrop-blur">
                {[
                  "❤️",
                  "😂",
                  "🔥",
                  "😍",
                  "👍",
                  "🎉",
                  "✨",
                  "🥰",
                  "🙌",
                  "☀️",
                ].map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => {
                      setSticker(emoji);
                      setEditorTool(null);
                    }}
                    className="size-10 rounded-lg text-2xl hover:bg-white/15"
                  >
                    {emoji}
                  </button>
                ))}
                {sticker && (
                  <button
                    onClick={() => setSticker("")}
                    className="basis-full text-xs text-white/70 hover:text-white"
                  >
                    Remove sticker
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <input
          ref={draftMusicRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={selectDraftMusic}
        />
        <div className="h-[96px] px-5 md:px-8 flex items-center gap-3">
          <div className="relative size-12 shrink-0 rounded-lg border-2 border-emerald-500 p-0.5">
            {draft.kind === "video" ? (
              <video
                src={draft.preview}
                muted
                className="w-full h-full rounded object-cover"
              />
            ) : (
              <img
                src={draft.preview}
                alt=""
                className="w-full h-full rounded object-cover"
              />
            )}
          </div>
          <input
            value={draftCaption}
            onChange={(event) => setDraftCaption(event.target.value)}
            maxLength={500}
            placeholder="Add a caption"
            className="h-12 min-w-0 flex-1 rounded-full bg-white/10 px-5 text-white placeholder:text-white/60 outline-none border border-white/5"
          />
          {draftMusic && (
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs text-white max-w-52">
              <span className="truncate max-w-20">{draftMusic.title}</span>
              <audio src={draftMusic.preview} controls className="h-8 w-28" />
              <button
                onClick={() => setDraftMusic(null)}
                aria-label="Remove music"
                className="text-white/70 hover:text-white"
              >
                <IconX size={14} />
              </button>
            </div>
          )}
          <button
            onClick={publishDraft}
            disabled={creating}
            aria-label="Share status"
            className="size-14 shrink-0 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white flex items-center justify-center"
          >
            {creating ? (
              <span className="size-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              <IconSend size={23} fill="currentColor" />
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex bg-[var(--background)]">
      <nav className="hidden md:flex w-14 shrink-0 h-full border-r border-[var(--border)] bg-[var(--surface)] flex-col items-center py-3 gap-2">
        <button
          onClick={() => {
            onClose();
            router.push("/home");
          }}
          aria-label="Open chats"
          className="size-10 rounded-xl text-[var(--muted)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
        >
          <IconMessageCircle size={21} />
        </button>
        <button
          onClick={onClose}
          aria-label="Close status view"
          className="size-10 rounded-xl text-[var(--accent)] bg-[var(--accent)]/10 flex items-center justify-center"
        >
          <IconCircleDashed size={21} />
        </button>
        <button
          onClick={() => {
            onClose();
            router.push("/creategroup");
          }}
          aria-label="Create group"
          className="size-10 rounded-xl text-[var(--muted)] hover:bg-[var(--surface-hover)] flex items-center justify-center"
        >
          <IconUsers size={21} />
        </button>
      </nav>
      <aside
        className={`w-full md:w-[390px] md:max-w-[42vw] h-full shrink-0 border-r border-[var(--border)] bg-[var(--sidebar)] px-3 overflow-y-auto ${selected ? "hidden md:block" : "block"}`}
      >
        <div className="h-16 flex items-center justify-between px-2 relative">
          <h2 className="text-xl font-bold text-[var(--text)]">Status</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCreateMenuOpen((value) => !value)}
              aria-label="Create a status"
              aria-expanded={createMenuOpen}
              className="size-9 rounded-full bg-[var(--surface)] text-[var(--text)] flex items-center justify-center hover:bg-[var(--surface-hover)]"
            >
              <IconPlus size={21} />
            </button>
            <button
              onClick={() => setCreateMenuOpen((value) => !value)}
              aria-label="More status options"
              className="size-10 rounded-full bg-[var(--surface)] text-[var(--text)] flex items-center justify-center hover:bg-[var(--surface-hover)]"
            >
              <IconDotsVertical size={20} />
            </button>
            <button
              onClick={onClose}
              aria-label="Close status"
              className="md:hidden size-9 rounded-full bg-[var(--surface)] text-[var(--text)] flex items-center justify-center"
            >
              <IconX size={20} />
            </button>
          </div>
        </div>

        {composer && (
          <form
            onSubmit={createStatus}
            className="mx-1 mb-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3"
          >
            {composer === "music" && (
              <input
                value={musicTitle}
                onChange={(event) => setMusicTitle(event.target.value)}
                maxLength={120}
                placeholder="Song name"
                className="w-full mb-2 px-2 py-2 bg-transparent border-b border-[var(--border)] outline-none text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            )}
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder={
                composer === "photo"
                  ? "Add a caption..."
                  : composer === "music"
                    ? "What do you think about this song?"
                    : "Share a thought..."
              }
              className="w-full resize-none bg-transparent px-2 py-1 outline-none text-[var(--text)] placeholder:text-[var(--muted)]"
            />
            <div className="flex justify-between items-center px-2">
              <span className="text-xs text-[var(--muted)]">
                {text.length}/500
              </span>
              {composer === "photo" ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={creating}
                  className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  <IconPhoto size={16} /> Choose photo
                </button>
              ) : composer === "music" ? (
                <button
                  type="button"
                  onClick={() => musicRef.current?.click()}
                  disabled={creating}
                  className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  <IconMusic size={16} /> Choose music
                </button>
              ) : (
                <button
                  disabled={creating || !text.trim()}
                  className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  <IconPlus size={16} /> Share
                </button>
              )}
            </div>
          </form>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={uploadStatus}
        />
        <input
          ref={draftMusicRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={selectDraftMusic}
        />
        <input
          ref={musicRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={uploadMusic}
        />

        <div ref={createMenuRef} className="relative mb-3">
          <button
            onClick={() => setCreateMenuOpen((value) => !value)}
            className="w-full flex items-center gap-3 rounded-xl bg-[var(--surface-hover)] px-3 py-3 text-left"
          >
            <div className="relative">
              <Avatar />
              <span className="absolute -bottom-1 -right-1 size-5 rounded-full bg-[var(--accent)] border-2 border-[var(--sidebar)] text-white flex items-center justify-center">
                <IconPlus size={12} />
              </span>
            </div>
            <div>
              <p className="font-bold text-[var(--text)]">My status</p>
              <p className="text-xs text-[var(--muted)]">
                {mine.length
                  ? `${mine.length} updates`
                  : "Click to add status update"}
              </p>
            </div>
          </button>
          {createMenuOpen && (
            <div className="absolute left-10 top-full z-40 mt-1 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-2xl">
              <button
                onClick={() => {
                  setCreateMenuOpen(false);
                  fileRef.current?.click();
                }}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text)] hover:bg-[var(--surface-hover)] flex items-center gap-3"
              >
                <IconPhoto size={18} className="text-[var(--accent)]" /> Photos
                & videos
              </button>
              <button
                onClick={() => {
                  setCreateMenuOpen(false);
                  setComposer("text");
                  setText("");
                }}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text)] hover:bg-[var(--surface-hover)] flex items-center gap-3"
              >
                <IconPencil size={18} className="text-[var(--accent)]" /> Text
              </button>
              <button
                onClick={() => {
                  setCreateMenuOpen(false);
                  setComposer("music");
                }}
                className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-[var(--text)] hover:bg-[var(--surface-hover)] flex items-center gap-3"
              >
                <IconMusic size={18} className="text-[var(--accent)]" /> Music
              </button>
            </div>
          )}
        </div>

        {mine.length > 0 && (
          <section className="mb-4">
            <h3 className="text-xs uppercase tracking-wider text-[var(--muted)] px-2 py-2">
              Your updates
            </h3>
            {mine.map((status) => (
              <button
                key={status._id}
                onClick={() => setSelected({ status, mine: true })}
                className="w-full rounded-xl p-2 flex items-center gap-3 hover:bg-[var(--surface)] text-left"
              >
                <div className="size-11 overflow-hidden rounded-full ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--sidebar)] bg-[var(--surface)]">
                  {status.mediaUrl ? (
                    status.mediaType === "video" ? (
                      <video
                        src={status.mediaUrl}
                        className="size-full object-cover"
                      />
                    ) : (
                      <img
                        src={status.mediaUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    )
                  ) : (
                    <span className="size-full flex items-center justify-center text-xs text-[var(--muted)]">
                      Aa
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--text)]">Today</p>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {status.text}
                  </p>
                </div>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(event) => {
                    event.stopPropagation();
                    removeStatus(status._id);
                  }}
                  className="p-2 text-[var(--muted)] hover:text-red-500"
                >
                  <IconTrash size={16} />
                </span>
              </button>
            ))}
          </section>
        )}

        <section>
          <h3 className="text-xs text-[var(--muted)] px-2 py-3">Recent</h3>
          {Object.values(grouped).length === 0 ? (
            <p className="mx-2 rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted)]">
              No friend updates yet
            </p>
          ) : (
            Object.values(grouped).map(({ user, items }) => (
              <button
                key={user?._id}
                onClick={() => setSelected({ status: items[0], mine: false })}
                className="w-full rounded-xl p-2 flex items-center gap-3 hover:bg-[var(--surface)] text-left"
              >
                <div className="size-10 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500 ring-offset-2 ring-offset-[var(--sidebar)]">
                  {items[0]?.mediaUrl ? (
                    items[0].mediaType === "video" ? (
                      <video
                        src={items[0].mediaUrl}
                        className="size-full object-cover"
                      />
                    ) : (
                      <img
                        src={items[0].mediaUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    )
                  ) : (
                    <Avatar src={user?.profilePhoto} />
                  )}
                </div>
                <div>
                  <p className="font-bold text-[var(--text)]">
                    {user?.fullName}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {new Date(items[0]?.createdAt).toLocaleString([], {
                      weekday: "long",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </button>
            ))
          )}
        </section>
      </aside>

      <main
        onClick={() => selected && setSelected(null)}
        className={`relative flex-1 items-center justify-center overflow-hidden bg-[#111b21] ${selected ? "flex" : "hidden md:flex"}`}
      >
        {selected ? (
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full h-full max-w-xl p-6 flex items-center justify-center"
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Back to status list"
              className="absolute left-4 top-4 z-30 size-10 rounded-full bg-black/40 text-white flex items-center justify-center md:hidden"
            >
              <IconArrowLeft size={20} />
            </button>
            <div className="relative w-full aspect-[9/16] max-h-[calc(100vh-48px)] rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-800 shadow-2xl flex flex-col overflow-hidden">
              {selected.status.mediaUrl &&
                (selected.status.mediaType === "video" ? (
                  <video
                    key={selected.status._id}
                    src={selected.status.mediaUrl}
                    controls
                    autoPlay
                    muted
                    playsInline
                    className="absolute inset-0 z-0 w-full h-full object-cover"
                  />
                ) : (
                  <img
                    key={selected.status._id}
                    src={selected.status.mediaUrl}
                    alt="Status media"
                    className="absolute inset-0 z-0 w-full h-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ))}
              <div className="absolute inset-0 z-[1] bg-gradient-to-b from-black/35 via-transparent to-black/55" />
              <p className="relative z-10 p-4 text-sm font-bold text-white">
                {selected.status.userId?.fullName || "My status"}
              </p>
              {(selected.status.overlayText || selected.status.sticker) && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 pointer-events-none">
                  {selected.status.overlayText && (
                    <span className="max-w-full whitespace-pre-wrap break-words bg-black/45 px-3 py-1.5 text-center text-2xl font-bold text-white shadow [text-shadow:0_2px_8px_rgba(0,0,0,0.8)]">
                      {selected.status.overlayText}
                    </span>
                  )}
                  {selected.status.sticker && (
                    <span className="text-6xl drop-shadow-lg">
                      {selected.status.sticker}
                    </span>
                  )}
                </div>
              )}
              <p
                className={`relative z-10 max-w-md px-10 text-center text-3xl font-bold text-white break-words ${selected.status.mediaUrl ? "mt-auto mb-16 self-center" : "m-auto"}`}
              >
                {selected.status.text}
              </p>
              {selected.status.musicUrl && (
                <div className="relative z-20 mx-5 mb-5 rounded-2xl border border-white/20 bg-black/45 backdrop-blur-md p-3 text-white">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={(event) => {
                        event.preventDefault();
                        const audio =
                          event.currentTarget.parentElement.querySelector(
                            "audio",
                          );
                        audio.paused ? audio.play() : audio.pause();
                      }}
                      className="size-10 shrink-0 rounded-full bg-white text-indigo-700 flex items-center justify-center"
                    >
                      <IconPlayerPlay size={18} fill="currentColor" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">
                        {selected.status.musicTitle || "Music status"}
                      </p>
                      <p className="text-xs text-white/70">Now playing</p>
                    </div>
                    <audio
                      className="hidden"
                      src={selected.status.musicUrl}
                      controls
                      preload="metadata"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center text-white/65 px-5">
            <IconCircleDashed
              size={64}
              stroke={1.7}
              className="mx-auto mb-7 text-white/25"
            />
            <h2 className="text-2xl md:text-3xl font-normal text-white mb-3">
              Share statuses
            </h2>
            <p className="text-sm md:text-base">
              Share photos, videos and text that disappear after 24 hours.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

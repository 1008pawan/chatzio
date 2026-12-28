"use client";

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
  IconDotsVertical,
  IconCircleDashed,
  IconMessageCircle,
  IconUsers,
} from "@tabler/icons-react";
import { api } from "@/lib/api";
import Avatar from "../chat/Avatar";
import StatusDraftEditor from "./StatusDraftEditor";
import StatusViewer from "./StatusViewer";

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
      const { data } = await api.post("/upload", form);
      let musicUrl = "";
      if (draftMusic) {
        const musicForm = new FormData();
        musicForm.append("file", draftMusic.file);
        const musicResult = await api.post("/upload", musicForm);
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
      toast.success(
        data.compressed ? "Media compressed and status shared" : "Status shared",
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Couldn't upload status",
      );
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
      const { data } = await api.post("/upload", form);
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
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't upload music");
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

  if (draft)
    return (
      <StatusDraftEditor
        draft={draft}
        setDraft={setDraft}
        cropToFill={cropToFill}
        setCropToFill={setCropToFill}
        editorTool={editorTool}
        setEditorTool={setEditorTool}
        draftMusicRef={draftMusicRef}
        selectDraftMusic={selectDraftMusic}
        overlayText={overlayText}
        setOverlayText={setOverlayText}
        sticker={sticker}
        setSticker={setSticker}
        draftCaption={draftCaption}
        setDraftCaption={setDraftCaption}
        draftMusic={draftMusic}
        setDraftMusic={setDraftMusic}
        publishDraft={publishDraft}
        creating={creating}
      />
    );

  return (
    <div className="fixed inset-0 z-[80] flex bg-[var(--background)]">
      <nav className="hidden md:flex w-14 shrink-0 h-full border-r border-[var(--border)] bg-[var(--surface)] flex-col items-center gap-2 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3">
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
        className={`w-full md:w-[390px] md:max-w-[42vw] h-full shrink-0 border-r border-[var(--border)] bg-[var(--sidebar)] px-3 pb-[env(safe-area-inset-bottom)] overflow-y-auto ${selected ? "hidden md:block" : "block"}`}
      >
        <div className="h-[calc(4rem+env(safe-area-inset-top))] shrink-0 flex items-center justify-between px-2 pt-[env(safe-area-inset-top)] relative">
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

      <StatusViewer selected={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

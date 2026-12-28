"use client";
import Sidebar from "@/components/layout/MainSidebar";
import Avatar from "@/components/chat/Avatar";
import {
  IconArrowLeft,
  IconCamera,
  IconCheck,
  IconSearch,
  IconUsersGroup,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { api } from "@/lib/api";

const Page = () => {
  const router = useRouter();
  const [userprofile, setUserprofile] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [groupName, setGroupName] = useState("");
  const [groupAvatar, setGroupAvatar] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);

  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);

    api
      .post("/upload", fd)
      .then((result) => {
        toast.success(
          result.data.compressed
            ? "Group photo compressed and uploaded"
            : "Group photo uploaded successfully",
        );
        setGroupAvatar(result.data.secure_url);
        setUploading(false);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to upload file");
        console.error("Upload error:", err);
        setUploading(false);
      });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setCurrentUserId(decoded.id || decoded._id || decoded.userId);
      } catch {
        console.error("Invalid token");
      }
    }
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get("/user/getall");
        setUserprofile(res.data.filter((u) => u._id !== currentUserId));
      } catch (err) {
        console.error(err);
      }
    };
    if (currentUserId) fetchUsers();
  }, [currentUserId]);

  const handleUserClick = (user) => {
    setSelectedUsers((prev) => {
      const alreadySelected = prev.find((u) => u._id === user._id);
      return alreadySelected
        ? prev.filter((u) => u._id !== user._id)
        : [...prev, user];
    });
  };

  const handleCreateGroup = async () => {
    setError("");
    setSuccess("");

    if (!groupName || selectedUsers.length === 0) {
      setError("Group name and at least one member are required.");
      return;
    }

    if (selectedUsers.length > 500) {
      setError("You can only add up to 500 members.");
      return;
    }

    setCreating(true);
    try {
      await api.post("/group/creategroup", {
        name: groupName,
        memberIds: selectedUsers.map((u) => u._id),
        profilePhoto: groupAvatar,
      });

      setSuccess("Group created successfully!");
      setGroupName("");
      setGroupAvatar("");
      setSelectedUsers([]);
      router.push("/home");
    } catch (err) {
      setError(err.response?.data?.message || "Error creating group");
    } finally {
      setCreating(false);
    }
  };

  const shownUsers = userprofile.filter(
    (user) =>
      user.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      user.username?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="w-full h-dvh flex overflow-hidden bg-[var(--background)]">
      <Sidebar hideOnMobile />
      <main className="relative flex-1 min-w-0 flex flex-col bg-[var(--sidebar)]">
        <header className="h-[calc(5rem+env(safe-area-inset-top))] shrink-0 px-5 pt-[env(safe-area-inset-top)] md:px-8 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--sidebar)]">
          <button
            onClick={() => router.push("/home")}
            aria-label="Back"
            className="md:hidden size-10 rounded-full flex items-center justify-center hover:bg-[var(--surface)]"
          >
            <IconArrowLeft size={21} />
          </button>
          <div>
            <p className="text-xs text-[var(--accent)] font-bold tracking-widest uppercase">
              Chatzio community
            </p>
            <h1 className="text-xl md:text-2xl font-bold text-[var(--text)]">
              New group
            </h1>
          </div>
        </header>

        <div className="flex-1 min-h-0 grid md:grid-cols-[320px_minmax(280px,1fr)] overflow-y-auto md:overflow-hidden">
          <section className="border-b md:border-b-0 md:border-r border-[var(--border)] p-5 md:p-7 overflow-y-auto">
            <div className="flex flex-col items-center">
              <label className="relative group cursor-pointer">
                {groupAvatar ? (
                  <img
                    src={groupAvatar}
                    alt="Group avatar"
                    className="size-28 rounded-full object-cover ring-4 ring-[var(--surface)]"
                  />
                ) : (
                  <div className="size-28 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--accent)] flex items-center justify-center">
                    <IconUsersGroup size={48} stroke={1.5} />
                  </div>
                )}
                <span className="absolute bottom-1 right-1 size-9 rounded-full bg-[var(--accent)] text-white border-4 border-[var(--sidebar)] flex items-center justify-center">
                  {uploading ? (
                    <span className="size-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  ) : (
                    <IconCamera size={17} />
                  )}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={upload}
                  disabled={uploading}
                />
              </label>

              <div className="w-full mt-7">
                <label
                  htmlFor="groupName"
                  className="text-sm font-semibold text-[var(--text)]"
                >
                  Group name
                </label>
                <input
                  id="groupName"
                  type="text"
                  maxLength={50}
                  placeholder="e.g. Weekend team"
                  value={groupName}
                  onChange={(event) => setGroupName(event.target.value)}
                  className="mt-2 w-full h-12 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--muted)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                <p className="mt-1 text-right text-xs text-[var(--muted)]">
                  {groupName.length}/50
                </p>
              </div>

              {selectedUsers.length > 0 && (
                <div className="w-full mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-[var(--text)]">
                      Selected
                    </span>
                    <button
                      onClick={() => setSelectedUsers([])}
                      className="text-xs text-[var(--accent)] hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {selectedUsers.map((user) => (
                      <button
                        key={user._id}
                        onClick={() => handleUserClick(user)}
                        title={`Remove ${user.fullName}`}
                        className="relative shrink-0"
                      >
                        <Avatar
                          src={user.profilePhoto}
                          isOnline={user.isOnline}
                        />
                        <span className="absolute -right-1 -top-1 size-4 rounded-full bg-[var(--surface-hover)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center">
                          <IconX size={10} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="w-full mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">
                  {error}
                </p>
              )}
              {success && (
                <p className="w-full mt-4 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">
                  {success}
                </p>
              )}
            </div>
          </section>

          <section className="min-h-0 flex flex-col p-5 md:p-7">
            <div className="flex items-end justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[var(--text)]">
                  Add members
                </h2>
                <p className="text-sm text-[var(--muted)]">
                  {selectedUsers.length} selected
                </p>
              </div>
            </div>

            <div className="h-11 shrink-0 mb-3 px-3 rounded-full border border-[var(--border)] bg-[var(--surface)] flex items-center gap-2">
              <IconSearch size={18} className="text-[var(--muted)]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search people"
                className="w-full bg-transparent outline-none text-sm text-[var(--text)] placeholder:text-[var(--muted)]"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="text-[var(--muted)]"
                >
                  <IconX size={16} />
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide pr-1">
              {shownUsers.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[var(--muted)]">
                  No people found
                </div>
              ) : (
                shownUsers.map((user) => {
                  const selected = selectedUsers.some(
                    (item) => item._id === user._id,
                  );
                  return (
                    <button
                      key={user._id}
                      onClick={() => handleUserClick(user)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 mb-1 text-left transition ${selected ? "bg-[var(--surface-hover)]" : "hover:bg-[var(--surface)]"}`}
                    >
                      <Avatar
                        src={user.profilePhoto}
                        isOnline={user.isOnline}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--text)] truncate">
                          {user.fullName}
                        </p>
                        <p className="text-xs text-[var(--muted)] truncate">
                          @{user.username}
                        </p>
                      </div>
                      <span
                        className={`size-6 rounded-full border flex items-center justify-center ${selected ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--border)] text-transparent"}`}
                      >
                        <IconCheck size={15} />
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <footer className="h-[calc(5rem+env(safe-area-inset-bottom))] shrink-0 px-5 pb-[env(safe-area-inset-bottom)] md:px-8 border-t border-[var(--border)] bg-[var(--sidebar)] flex items-center justify-end">
          <button
            onClick={handleCreateGroup}
            disabled={creating || uploading}
            className="h-12 px-7 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-strong)] disabled:opacity-50 text-white font-bold flex items-center gap-2 shadow-lg shadow-[var(--accent)]/20"
          >
            {creating && (
              <span className="size-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            )}
            {creating ? "Creating..." : "Create group"}
          </button>
        </footer>
      </main>
    </div>
  );
};

export default Page;

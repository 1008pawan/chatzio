import { IconUserFilled, IconUsersGroup } from "@tabler/icons-react";

export default function Avatar({ src, isGroup, isOnline }) {
  const Icon = isGroup ? IconUsersGroup : IconUserFilled;
  return (
    <div className="relative size-10 shrink-0">
      {src ? (
        <img src={src} alt="" className="size-10 rounded-full object-cover" />
      ) : (
        <div className="size-10 rounded-full bg-[var(--accent)] text-white flex justify-center items-center">
          <Icon />
        </div>
      )}
      {isOnline && (
        <span className="absolute bottom-0 right-0 size-3 rounded-full bg-emerald-500 ring-2 ring-[var(--sidebar)]" />
      )}
    </div>
  );
}

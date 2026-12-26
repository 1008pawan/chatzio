export const formatLastSeen = (value) => {
  if (!value) return "Offline";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Offline";

  const today = new Date();
  const localDay = (day) =>
    Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  const daysAgo = Math.floor(
    (localDay(today) - localDay(date)) / (24 * 60 * 60 * 1000),
  );
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  if (daysAgo === 0) return `Last seen today at ${time}`;
  if (daysAgo === 1) return `Last seen yesterday at ${time}`;

  const dateLabel = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== today.getFullYear() && { year: "numeric" }),
  });
  return `Last seen ${dateLabel} at ${time}`;
};

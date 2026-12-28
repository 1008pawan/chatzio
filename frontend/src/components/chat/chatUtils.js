export const EMOJIS = [
  "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣",
  "😊", "😇", "🙂", "🙃", "😉", "😍", "🥰",
  "😘", "😗", "😙", "😚", "😋", "😛", "😜", "🤪",
  "😎", "🥳", "🤔", "🤗", "🤩", "🥺", "😭",
  "😢", "😡", "🤬", "😮", "😱", "😴", "🤒", "🤧",
  "🙏", "👏", "🙌", "🤝", "👋", "👍", "👎", "💪",
  "❤️", "🧡", "💛", "💚", "💙", "💜", "🤍", "💔",
  "🔥", "✨", "🎉", "💯", "✅", "💖", "🌟", "🤷",
];

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export const messagePreview = (message) => {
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

export const getDownloadUrl = (mediaUrl) => {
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

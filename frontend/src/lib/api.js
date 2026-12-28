import axios from "axios";
import { io } from "socket.io-client";
import { jwtDecode } from "jwt-decode";

export const URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const api = axios.create({ baseURL: URL });
let chatListRequest;
const chatListRetryDelays = [300, 600, 1200, 2400, 4800];

const fetchChatList = async () => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await api.get("/message/chats");
    } catch (error) {
      const retryable =
        !error.response || error.response.status >= 500;
      if (!retryable || attempt >= chatListRetryDelays.length) throw error;
      await new Promise((resolve) =>
        setTimeout(resolve, chatListRetryDelays[attempt]),
      );
    }
  }
};

export const getChatList = () => {
  if (!chatListRequest) {
    chatListRequest = fetchChatList().finally(() => {
      chatListRequest = null;
    });
  }
  return chatListRequest;
};
const token = () => localStorage.getItem("token");

export const getUserId = () => {
  try {
    const d = jwtDecode(token());
    return d.exp * 1000 > Date.now() ? d._id : null;
  } catch {
    return null;
  }
};

export const getChatUnlockToken = (chatId) => {
  const key = `chatzio-chat-unlock-${chatId}`;
  const token = sessionStorage.getItem(key);
  if (!token) return null;
  try {
    if (jwtDecode(token).exp * 1000 > Date.now()) return token;
  } catch (error) {
    console.warn("Stored chat unlock token is invalid:", error);
  }
  sessionStorage.removeItem(key);
  return null;
};

let socket;
export const getSocket = () =>
  (socket ||= io(URL, { auth: (cb) => cb({ token: token() }) }));

export const logout = () => {
  localStorage.removeItem("token");
  for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
    const key = sessionStorage.key(index);
    if (key?.startsWith("chatzio-chat-unlock-")) sessionStorage.removeItem(key);
  }
  socket?.disconnect();
  socket = null;
  window.location.href = "/login";
};

api.interceptors.request.use((c) => {
  if (token()) c.headers.Authorization = `Bearer ${token()}`;
  const chatId = c.url?.match(/\/message\/([^/?]+)/)?.[1];
  const unlockToken = chatId && getChatUnlockToken(chatId);
  if (unlockToken) c.headers["x-chat-unlock-token"] = unlockToken;
  return c;
});
api.interceptors.response.use(null, (err) => {
  if (err.response?.status === 401 && !err.config.url.includes("authenticate"))
    logout();
  return Promise.reject(err);
});

import axios from "axios";
import { io } from "socket.io-client";
import { jwtDecode } from "jwt-decode";

export const URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const api = axios.create({ baseURL: URL });
const token = () => localStorage.getItem("token");

export const getUserId = () => {
  try {
    const d = jwtDecode(token());
    return d.exp * 1000 > Date.now() ? d._id : null;
  } catch {
    return null;
  }
};

let socket;
export const getSocket = () =>
  (socket ||= io(URL, { auth: (cb) => cb({ token: token() }) }));

export const logout = () => {
  localStorage.removeItem("token");
  socket?.disconnect();
  socket = null;
  window.location.href = "/login";
};

api.interceptors.request.use((c) => {
  if (token()) c.headers.Authorization = `Bearer ${token()}`;
  return c;
});
api.interceptors.response.use(null, (err) => {
  if (err.response?.status === 401 && !err.config.url.includes("authenticate"))
    logout();
  return Promise.reject(err);
});

"use client";
import ChatWindow from "@/components/chat/ChatWindow";
import Sidebar from "@/components/layout/MainSidebar";

const Message = () => (
  <div className="bg-[var(--background)] w-full flex">
    <Sidebar />
    <div className="flex-1 min-w-0">
      <ChatWindow />
    </div>
  </div>
);
export default Message;

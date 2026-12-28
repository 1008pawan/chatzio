"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  IconMicrophone,
  IconMicrophoneOff,
  IconPhone,
  IconPhoneOff,
  IconVideo,
  IconVideoOff,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import toast from "react-hot-toast";
import { getSocket, getUserId } from "@/lib/api";

const CallContext = createContext(null);

const request = (socket, event, payload) =>
  new Promise((resolve, reject) => {
    socket.timeout(10_000).emit(event, payload, (error, response) => {
      if (error) {
        reject(new Error("The call server did not respond"));
      } else if (!response?.ok) {
        reject(new Error(response?.error || "Call request failed"));
      } else {
        resolve(response);
      }
    });
  });

const readIceServers = () => {
  const configured = process.env.NEXT_PUBLIC_WEBRTC_ICE_SERVERS;
  if (!configured) return [];
  const servers = JSON.parse(configured);
  if (!Array.isArray(servers))
    throw new Error("ICE server configuration must be a JSON array");
  return servers;
};

export function CallProvider({ children }) {
  const pathname = usePathname();
  const [call, setCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState({});
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const callRef = useRef(null);
  const localStreamRef = useRef(null);
  const peerConnections = useRef(new Map());
  const pendingCandidates = useRef(new Map());
  const socketRef = useRef(null);
  const ringtoneRef = useRef(null);
  const startingCall = useRef(false);
  const acceptingCall = useRef(false);

  const stopIncomingRingtone = useCallback(() => {
    const ringtone = ringtoneRef.current;
    if (!ringtone) return;
    ringtoneRef.current = null;
    window.clearInterval(ringtone.interval);
    if (ringtone.context.state !== "closed")
      ringtone.context.close().catch((error) =>
        console.warn("Incoming-call ringtone could not stop:", error),
      );
  }, []);

  const startIncomingRingtone = useCallback(() => {
    if (typeof window === "undefined" || ringtoneRef.current) return;
    if (!window.AudioContext) {
      console.warn("Incoming-call ringtone is unavailable in this browser");
      return;
    }

    const context = new window.AudioContext();
    const playTone = () => {
      if (context.state !== "running") return;
      const startAt = context.currentTime;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.14, startAt + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.55);
      gain.connect(context.destination);
      [440, 480].forEach((frequency) => {
        const oscillator = context.createOscillator();
        oscillator.frequency.value = frequency;
        oscillator.connect(gain);
        oscillator.start(startAt);
        oscillator.stop(startAt + 0.56);
      });
    };

    ringtoneRef.current = { context, interval: null };
    context
      .resume()
      .then(() => {
        if (
          ringtoneRef.current?.context !== context ||
          context.state === "closed"
        )
          return;
        playTone();
        ringtoneRef.current.interval = window.setInterval(playTone, 1500);
      })
      .catch((error) => {
        console.warn("Incoming-call ringtone could not play:", error);
        if (ringtoneRef.current?.context === context) stopIncomingRingtone();
      });
  }, [stopIncomingRingtone]);

  const replaceCall = useCallback((next) => {
    callRef.current = next;
    setCall(next);
  }, []);

  const updateCall = useCallback((changes) => {
    const current = callRef.current;
    if (!current) return;
    replaceCall({ ...current, ...changes });
  }, [replaceCall]);

  const closePeer = useCallback((peerId) => {
    peerConnections.current.get(peerId)?.close();
    peerConnections.current.delete(peerId);
    pendingCandidates.current.delete(peerId);
    setRemoteStreams((streams) => {
      const next = { ...streams };
      delete next[peerId];
      return next;
    });
  }, []);

  const resetCall = useCallback(() => {
    stopIncomingRingtone();
    for (const peer of peerConnections.current.values()) peer.close();
    peerConnections.current.clear();
    pendingCandidates.current.clear();
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
    setMuted(false);
    setCameraOff(false);
    setSpeakerMuted(false);
    replaceCall(null);
  }, [replaceCall, stopIncomingRingtone]);

  const sendSignal = useCallback((callId, targetId, signal) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit(
      "call:signal",
      { callId, targetId, signal },
      (response) => {
        if (response?.ok) return;
        const error = new Error(response?.error || "Call signal was rejected");
        console.error("Could not send call signal:", error);
        toast.error("Call connection could not be established");
      },
    );
  }, []);

  const getPeerConnection = useCallback((peerId) => {
    let connection = peerConnections.current.get(peerId);
    if (connection) return connection;

    const activeCall = callRef.current;
    const stream = localStreamRef.current;
    if (!activeCall || !stream) return null;

    connection = new RTCPeerConnection({ iceServers: readIceServers() });
    peerConnections.current.set(peerId, connection);
    stream.getTracks().forEach((track) => connection.addTrack(track, stream));
    connection.onicecandidate = (event) => {
      if (event.candidate)
        sendSignal(activeCall.callId, peerId, {
          type: "ice",
          candidate: event.candidate,
        });
    };
    connection.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream)
        setRemoteStreams((current) => ({
          ...current,
          [peerId]: remoteStream,
        }));
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "connected") {
        const current = callRef.current;
        updateCall({
          status: "connected",
          connectedAt: current?.connectedAt || Date.now(),
        });
      }
      if (connection.connectionState === "failed") {
        updateCall({ status: "failed" });
        toast.error("Call connection failed. Check your network and ICE settings.");
      }
    };
    return connection;
  }, [sendSignal, updateCall]);

  const flushCandidates = useCallback(async (peerId, connection) => {
    const candidates = pendingCandidates.current.get(peerId) || [];
    pendingCandidates.current.delete(peerId);
    for (const candidate of candidates)
      await connection.addIceCandidate(candidate);
  }, []);

  const handleSignal = useCallback(async ({ callId, fromId, signal } = {}) => {
    const activeCall = callRef.current;
    if (!activeCall || activeCall.callId !== callId) return;
    try {
      const connection = getPeerConnection(fromId);
      if (!connection) return;

      if (signal.type === "ice") {
        if (connection.remoteDescription)
          await connection.addIceCandidate(signal.candidate);
        else
          pendingCandidates.current.set(fromId, [
            ...(pendingCandidates.current.get(fromId) || []),
            signal.candidate,
          ]);
        return;
      }

      if (signal.type === "offer") {
        await connection.setRemoteDescription(signal.description);
        await flushCandidates(fromId, connection);
        const answer = await connection.createAnswer();
        await connection.setLocalDescription(answer);
        sendSignal(callId, fromId, {
          type: "answer",
          description: connection.localDescription,
        });
      } else if (signal.type === "answer") {
        await connection.setRemoteDescription(signal.description);
        await flushCandidates(fromId, connection);
      }
    } catch (error) {
      console.error("Could not process call signal:", error);
      toast.error("Call connection failed");
    }
  }, [flushCandidates, getPeerConnection, sendSignal]);

  const createOffer = useCallback(async (peerId) => {
    const activeCall = callRef.current;
    if (!activeCall) return;
    try {
      const connection = getPeerConnection(peerId);
      if (!connection) return;
      const offer = await connection.createOffer();
      await connection.setLocalDescription(offer);
      sendSignal(activeCall.callId, peerId, {
        type: "offer",
        description: connection.localDescription,
      });
    } catch (error) {
      console.error("Could not start peer call:", error);
      toast.error("Could not connect to a call participant");
    }
  }, [getPeerConnection, sendSignal]);

  const startCall = useCallback(async ({ chatId, chatName, mode }) => {
    if (callRef.current || startingCall.current) {
      toast.error("You are already in a call");
      return;
    }

    startingCall.current = true;
    let stream;
    try {
      readIceServers();
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Microphone and camera are not available in this browser");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "video",
      });
      const socket = getSocket();
      socketRef.current = socket;
      const response = await request(socket, "call:start", { chatId, mode });
      localStreamRef.current = stream;
      setLocalStream(stream);
      replaceCall({
        callId: response.callId,
        chatId,
        chatName,
        callerId: getUserId(),
        isCaller: true,
        mode,
        status: "calling",
        participants: response.participants,
      });
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      console.error("Could not start call:", error);
      toast.error(error.message || "Call could not be started");
    } finally {
      startingCall.current = false;
    }
  }, [replaceCall]);

  const acceptCall = useCallback(async () => {
    const invitation = callRef.current;
    if (
      !invitation ||
      invitation.status !== "ringing" ||
      acceptingCall.current
    )
      return;

    stopIncomingRingtone();
    acceptingCall.current = true;
    let stream;
    try {
      readIceServers();
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error("Microphone and camera are not available in this browser");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: invitation.mode === "video",
      });
      if (callRef.current?.callId !== invitation.callId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      localStreamRef.current = stream;
      setLocalStream(stream);
      updateCall({ status: "connecting" });
      const response = await request(
        socketRef.current,
        "call:join",
        { callId: invitation.callId },
      );
      updateCall({
        status: "connecting",
        participants: response.participants,
      });
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (callRef.current?.callId === invitation.callId) {
        socketRef.current?.emit("call:decline", {
          callId: invitation.callId,
          reason: "busy",
        });
        resetCall();
      }
      console.error("Could not join call:", error);
      toast.error(error.message || "Could not join the call");
    } finally {
      acceptingCall.current = false;
    }
  }, [resetCall, stopIncomingRingtone, updateCall]);

  const leaveCall = useCallback(async () => {
    const activeCall = callRef.current;
    if (!activeCall) return;
    stopIncomingRingtone();
    const socket = socketRef.current;
    try {
      if (activeCall.status === "ringing")
        await request(socket, "call:decline", { callId: activeCall.callId });
      else
        await request(
          socket,
          activeCall.isCaller ? "call:end" : "call:leave",
          { callId: activeCall.callId },
        );
    } catch (error) {
      console.error("Could not leave call:", error);
      toast.error(error.message || "Call could not be ended");
    } finally {
      resetCall();
    }
  }, [resetCall, stopIncomingRingtone]);

  const toggleMicrophone = useCallback(() => {
    const nextMuted = !muted;
    localStreamRef.current
      ?.getAudioTracks()
      .forEach((track) => (track.enabled = !nextMuted));
    setMuted(nextMuted);
  }, [muted]);

  const toggleCamera = useCallback(() => {
    const nextCameraOff = !cameraOff;
    localStreamRef.current
      ?.getVideoTracks()
      .forEach((track) => (track.enabled = !nextCameraOff));
    setCameraOff(nextCameraOff);
  }, [cameraOff]);

  const toggleSpeaker = useCallback(() => {
    setSpeakerMuted((muted) => !muted);
  }, []);

  useEffect(() => {
    if (!getUserId()) return;
    const socket = getSocket();
    socketRef.current = socket;
    const onIncoming = (invitation) => {
      if (callRef.current) {
        socket.emit("call:decline", {
          callId: invitation.callId,
          reason: "busy",
        });
        return;
      }
      startIncomingRingtone();
      replaceCall({
        ...invitation,
        isCaller: false,
        status: "ringing",
        participants: [
          { userId: invitation.callerId, name: invitation.callerName },
        ],
      });
    };
    const onPeerJoined = ({ callId, userId, name } = {}) => {
      const current = callRef.current;
      if (!current || current.callId !== callId) return;
      updateCall({
        participants: [
          ...current.participants.filter(
            (participant) => participant.userId !== userId,
          ),
          { userId, name },
        ],
      });
      void createOffer(userId);
    };
    const onPeerLeft = ({ callId, userId } = {}) => {
      if (callRef.current?.callId !== callId) return;
      closePeer(userId);
      const current = callRef.current;
      updateCall({
        participants: current.participants.filter(
          (participant) => participant.userId !== userId,
        ),
      });
    };
    const onCallEnded = ({ callId, reason, historySaved } = {}) => {
      if (callRef.current?.callId !== callId) return;
      if (historySaved === false)
        toast.error("Call ended, but its history could not be saved");
      else if (reason) toast(reason);
      resetCall();
    };
    const onDeclined = ({ callId, name, reason } = {}) => {
      if (callRef.current?.callId !== callId) return;
      toast(`${name || "Someone"} ${reason === "busy" ? "is busy" : "declined the call"}`);
    };
    const onSignal = (payload) => {
      void handleSignal(payload);
    };
    const onDisconnect = () => {
      if (!callRef.current) return;
      resetCall();
      toast.error("Call disconnected");
    };

    socket
      .on("call:incoming", onIncoming)
      .on("call:peer-joined", onPeerJoined)
      .on("call:peer-left", onPeerLeft)
      .on("call:ended", onCallEnded)
      .on("call:declined", onDeclined)
      .on("call:signal", onSignal)
      .on("disconnect", onDisconnect);
    return () => {
      socket
        .off("call:incoming", onIncoming)
        .off("call:peer-joined", onPeerJoined)
        .off("call:peer-left", onPeerLeft)
        .off("call:ended", onCallEnded)
        .off("call:declined", onDeclined)
        .off("call:signal", onSignal)
        .off("disconnect", onDisconnect);
    };
  }, [
    closePeer,
    createOffer,
    handleSignal,
    pathname,
    replaceCall,
    resetCall,
    startIncomingRingtone,
    updateCall,
  ]);

  useEffect(
    () => () => {
      const activeCall = callRef.current;
      if (activeCall?.callId)
        socketRef.current?.emit(
          activeCall.isCaller ? "call:end" : "call:leave",
          { callId: activeCall.callId },
        );
      resetCall();
    },
    [resetCall],
  );

  useEffect(() => {
    if (!call) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") void leaveCall();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [call?.callId, leaveCall]);

  useEffect(() => {
    if (!call?.connectedAt) {
      setCallSeconds(0);
      return;
    }
    const updateDuration = () =>
      setCallSeconds(Math.floor((Date.now() - call.connectedAt) / 1000));
    updateDuration();
    const interval = window.setInterval(updateDuration, 1000);
    return () => window.clearInterval(interval);
  }, [call?.callId, call?.connectedAt]);

  const remoteParticipants =
    call?.participants?.filter(
      (participant) => participant.userId !== String(getUserId()),
    ) || [];

  return (
    <CallContext.Provider value={{ startCall }}>
      {children}
      {call && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={call.status === "ringing" ? "Incoming call" : "Call"}
          className="fixed inset-0 z-[120] flex h-dvh flex-col overflow-hidden bg-[#081116] text-white"
        >
          <section
            className="flex min-h-0 flex-1 flex-col"
          >
            <header className="z-10 flex min-h-16 items-center justify-center px-16 py-3 text-center">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold">
                  {call.chatName || call.callerName || "Chatzio call"}
                </h2>
                <p className="mt-0.5 text-xs text-white/65">
                  {call.status === "ringing"
                    ? `Incoming ${call.mode} call`
                    : call.status === "connected"
                      ? `${String(Math.floor(callSeconds / 60)).padStart(2, "0")}:${String(callSeconds % 60).padStart(2, "0")}`
                      : call.status === "failed"
                        ? "Connection failed"
                        : call.isCaller
                          ? "Calling..."
                          : "Connecting..."}
                </p>
              </div>
            </header>

            {call.status === "ringing" ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
                <div className="flex size-36 items-center justify-center rounded-full bg-[#dce3e8] text-5xl font-semibold text-[#56636d] shadow-xl">
                  {(call.callerName || call.chatName || "?")
                    .slice(0, 1)
                    .toUpperCase()}
                </div>
                <div className="text-white">
                  <p className="text-xl font-semibold">
                    {call.callerName || "Someone"} is calling
                  </p>
                  <p className="mt-1 text-sm text-white/60">
                    {call.mode === "video" ? "Video call" : "Voice call"}
                  </p>
                </div>
                <div className="flex items-center gap-8">
                  <button
                    type="button"
                    onClick={() => void leaveCall()}
                    aria-label="Decline call"
                    className="flex size-14 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700"
                  >
                    <IconPhoneOff size={23} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void acceptCall()}
                    aria-label="Accept call"
                    className="flex size-14 items-center justify-center rounded-full bg-emerald-500 text-white transition hover:bg-emerald-600"
                  >
                    {call.mode === "video" ? (
                      <IconVideo size={23} />
                    ) : (
                      <IconPhone size={23} />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#0b151a]">
                  {remoteParticipants.length ? (
                    <div className={`grid size-full gap-1 ${remoteParticipants.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                      {remoteParticipants.map((participant) => {
                        const stream = remoteStreams[participant.userId];
                        return (
                          <div
                            key={participant.userId}
                            className="relative flex min-h-0 items-center justify-center overflow-hidden bg-[#172329]"
                          >
                            {call.mode === "video" && stream ? (
                              <video
                                autoPlay
                                playsInline
                                muted={speakerMuted}
                                ref={(element) => {
                                  if (element && element.srcObject !== stream)
                                    element.srcObject = stream;
                                }}
                                className="absolute inset-0 size-full object-cover"
                              />
                            ) : call.mode === "voice" && stream ? (
                              <audio
                                autoPlay
                                muted={speakerMuted}
                                ref={(element) => {
                                  if (element && element.srcObject !== stream)
                                    element.srcObject = stream;
                                }}
                              />
                            ) : null}
                            {(call.mode !== "video" || !stream) && (
                              <div className="flex size-36 items-center justify-center rounded-full bg-[#dce3e8] text-5xl font-semibold text-[#56636d]">
                                {(participant.name || "?")
                                  .slice(0, 1)
                                  .toUpperCase()}
                              </div>
                            )}
                            <span className="absolute bottom-4 left-4 rounded-full bg-black/55 px-3 py-1.5 text-sm text-white">
                              {participant.name || "Participant"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4 text-center">
                      <div className="flex size-40 items-center justify-center rounded-full bg-[#dce3e8] text-6xl font-semibold text-[#56636d] shadow-xl">
                        {(call.chatName || call.callerName || "?")
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                      <p className="text-sm text-white/65">
                        Waiting for someone to join...
                      </p>
                    </div>
                  )}
                  {call.mode === "video" && localStream && (
                    <div className="absolute right-4 top-4 h-32 w-24 overflow-hidden rounded-2xl border border-white/20 bg-[#172329] shadow-xl sm:right-6 sm:top-6 sm:h-44 sm:w-32">
                      {!cameraOff ? (
                        <video
                          autoPlay
                          muted
                          playsInline
                          ref={(element) => {
                            if (element && element.srcObject !== localStream)
                              element.srcObject = localStream;
                          }}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-xs text-white/70">
                          Camera off
                        </div>
                      )}
                      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white">
                        You{muted ? " · muted" : ""}
                      </span>
                    </div>
                  )}
                </main>
                <footer className="flex min-h-24 flex-wrap items-center justify-center gap-4 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:gap-6">
                  {call.mode === "video" && (
                    <button
                      type="button"
                      onClick={toggleCamera}
                      aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                      aria-pressed={cameraOff}
                      className={`flex size-12 items-center justify-center rounded-full transition sm:size-14 ${cameraOff ? "bg-red-500 text-white" : "bg-white text-[#172329] hover:bg-white/85"}`}
                    >
                      {cameraOff ? (
                        <IconVideoOff size={22} />
                      ) : (
                        <IconVideo size={22} />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={toggleSpeaker}
                    aria-label={speakerMuted ? "Turn speaker on" : "Mute speaker"}
                    aria-pressed={speakerMuted}
                    className={`flex size-12 items-center justify-center rounded-full transition sm:size-14 ${speakerMuted ? "bg-red-500 text-white" : "bg-white text-[#172329] hover:bg-white/85"}`}
                  >
                    {speakerMuted ? (
                      <IconVolumeOff size={22} />
                    ) : (
                      <IconVolume size={22} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMicrophone}
                    aria-label={muted ? "Turn microphone on" : "Mute microphone"}
                    aria-pressed={muted}
                    className={`flex size-12 items-center justify-center rounded-full transition sm:size-14 ${muted ? "bg-red-500 text-white" : "bg-white/15 text-white hover:bg-white/25"}`}
                  >
                    {muted ? (
                      <IconMicrophoneOff size={22} />
                    ) : (
                      <IconMicrophone size={22} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void leaveCall()}
                    aria-label={call.isCaller ? "End call for everyone" : "Leave call"}
                    title={call.isCaller ? "End call for everyone" : "Leave call"}
                    className="flex size-14 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700 sm:size-16"
                  >
                    <IconPhoneOff size={24} />
                  </button>
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </CallContext.Provider>
  );
}

export const useCalls = () => {
  const context = useContext(CallContext);
  if (!context) throw new Error("useCalls must be used within CallProvider");
  return context;
};

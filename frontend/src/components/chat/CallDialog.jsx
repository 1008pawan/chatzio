"use client";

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

export default function CallDialog({
  call,
  callSeconds,
  remoteParticipants,
  remoteStreams,
  localStream,
  muted,
  cameraOff,
  speakerMuted,
  onAccept,
  onLeave,
  onToggleCamera,
  onToggleSpeaker,
  onToggleMicrophone,
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={call.status === "ringing" ? "Incoming call" : "Call"}
      className="fixed inset-0 z-[120] flex h-dvh flex-col overflow-hidden bg-[#081116] text-white"
    >
      <section className="flex min-h-0 flex-1 flex-col">
        <header className="z-10 flex min-h-[calc(4rem+env(safe-area-inset-top))] items-center justify-center px-16 pt-[env(safe-area-inset-top)] pb-3 text-center">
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
                onClick={() => void onLeave()}
                aria-label="Decline call"
                className="flex size-14 items-center justify-center rounded-full bg-red-600 text-white transition hover:bg-red-700"
              >
                <IconPhoneOff size={23} />
              </button>
              <button
                type="button"
                onClick={() => void onAccept()}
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
                <div
                  className={`grid size-full gap-1 ${remoteParticipants.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
                >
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
                  onClick={onToggleCamera}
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
                onClick={onToggleSpeaker}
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
                onClick={onToggleMicrophone}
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
                onClick={() => void onLeave()}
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
  );
}

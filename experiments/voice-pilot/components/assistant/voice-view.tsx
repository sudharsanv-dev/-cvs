"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";

interface VoiceViewProps {
  onSwitchToChat: () => void;
}

type CallState = "idle" | "requesting_mic" | "connecting" | "listening" | "speaking" | "error" | "ended";

interface VoiceCall {
  controller: AbortController;
  audio?: AudioContext;
  stream?: MediaStream;
  socket?: WebSocket;
  input?: MediaStreamAudioSourceNode;
  processor?: ScriptProcessorNode;
  sources: Set<AudioBufferSourceNode>;
  nextPlaybackTime: number;
  ready: boolean;
  muted: boolean;
  timer?: number;
}

interface LiveMessage {
  setupComplete?: object;
  error?: { code?: number; status?: string };
  serverContent?: {
    interrupted?: boolean;
    modelTurn?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] };
  };
}

// Preserve the server's cooldown if the visitor switches tabs in the widget.
let nextVoiceAttemptAt = 0;
const secondsUntilRetry = () => Math.max(0, Math.ceil((nextVoiceAttemptAt - Date.now()) / 1000));

function rememberRetryAfter(value: string | null) {
  if (!value) return;
  const until = /^\d+$/.test(value) ? Date.now() + Number(value) * 1000 : Date.parse(value);
  if (Number.isFinite(until)) nextVoiceAttemptAt = Math.max(nextVoiceAttemptAt, until);
}

function stopPlayback(call: VoiceCall) {
  for (const source of call.sources) {
    source.onended = null;
    source.stop();
    source.disconnect();
  }
  call.sources.clear();
  call.nextPlaybackTime = call.audio?.currentTime ?? 0;
}

function disposeCall(call: VoiceCall) {
  call.controller.abort();
  window.clearTimeout(call.timer);
  if (call.socket) {
    call.socket.onopen = call.socket.onmessage = call.socket.onclose = call.socket.onerror = null;
    call.socket.close();
  }
  if (call.processor) {
    call.processor.onaudioprocess = null;
    call.processor.disconnect();
  }
  call.input?.disconnect();
  for (const track of call.stream?.getTracks() ?? []) {
    track.onended = null;
    track.stop();
  }
  stopPlayback(call);
  if (call.audio && call.audio.state !== "closed") void call.audio.close().catch(() => {});
}

// Capture at the device's native rate. Convert mono input to signed little-endian 16 kHz PCM.
function encodeMicrophoneFrame(input: Float32Array, sampleRate: number) {
  const ratio = sampleRate / 16000;
  const count = Math.round(input.length / ratio);
  const pcm = new DataView(new ArrayBuffer(count * 2));
  for (let i = 0; i < count; i++) {
    const start = Math.min(input.length - 1, Math.floor(i * ratio));
    const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    const sample = Math.max(-1, Math.min(1, sum / (end - start)));
    pcm.setInt16(i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return btoa(String.fromCharCode(...new Uint8Array(pcm.buffer)));
}

function playFrame(call: VoiceCall, data: string, sampleRate: number, onDrained: () => void) {
  const audio = call.audio!;
  const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
  if (!bytes.length || bytes.length % 2 !== 0) throw new Error("Invalid PCM frame");
  const pcm = new DataView(bytes.buffer);
  const buffer = audio.createBuffer(1, bytes.length / 2, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = pcm.getInt16(i * 2, true) / 32768;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  const when = Math.max(audio.currentTime, call.nextPlaybackTime);
  source.start(when);
  call.nextPlaybackTime = when + buffer.duration;
  call.sources.add(source);
  source.onended = () => {
    source.disconnect();
    call.sources.delete(source);
    if (call.sources.size === 0) onDrained();
  };
}

function liveFailure(code?: number, reason = "") {
  if (code === 429 || code === 1013 || /RESOURCE_EXHAUSTED|quota|rate.limit/i.test(reason)) {
    return "Gemini voice capacity is currently limited. Please try again later or switch to text chat.";
  }
  if (code === 1008 || /model|permission|not.found|authentication|unauthorized/i.test(reason)) {
    return "Gemini could not start this voice session with the configured model or access. Please use text chat or contact us.";
  }
  return "The voice connection was interrupted. Please check your connection and try again, or switch to text chat.";
}

export function VoiceView({ onSwitchToChat }: VoiceViewProps) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(secondsUntilRetry);
  const current = useRef<VoiceCall | null>(null);

  // Independent of rendering and status updates. Only release the current attempt on unmount.
  useEffect(() => () => {
    const call = current.current;
    current.current = null;
    if (call) disposeCall(call);
  }, []);

  const coolingDown = retrySeconds > 0;
  useEffect(() => {
    if (!coolingDown) return;
    const timer = window.setInterval(() => setRetrySeconds(secondsUntilRetry()), 250);
    return () => window.clearInterval(timer);
  }, [coolingDown]);

  function finish(call: VoiceCall, message?: string) {
    if (current.current !== call) return;
    current.current = null;
    disposeCall(call);
    setIsMuted(false);
    setErrorMessage(message ?? null);
    setCallState(message ? "error" : "ended");
  }

  async function startVoiceCall() {
    if (current.current || secondsUntilRetry() > 0) return;
    setErrorMessage(null);
    setIsMuted(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage("Microphone access requires HTTPS or localhost and a supported browser. You can still use text chat.");
      setCallState("error");
      return;
    }
    const call: VoiceCall = {
      controller: new AbortController(), sources: new Set(), nextPlaybackTime: 0, ready: false, muted: false,
    };
    current.current = call;
    setCallState("requesting_mic");

    let audio: AudioContext;
    let playbackReady: Promise<boolean>;
    try {
      const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      audio = new Audio();
      call.audio = audio;
      // Activate sound from the button gesture, before the permission/token round trips.
      playbackReady = audio.state === "running" ? Promise.resolve(true) : audio.resume().then(() => true, () => false);
    } catch {
      finish(call, "This browser could not start audio playback. Please switch to text chat.");
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      finish(call, denied ? "Microphone access was denied. Allow microphone access or switch to text chat."
        : "The microphone is unavailable. Check your input device or switch to text chat.");
      return;
    }
    if (current.current !== call) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    call.stream = stream;
    for (const track of stream.getAudioTracks()) {
      track.onended = () => finish(call, "The microphone disconnected. Reconnect it or switch to text chat.");
    }
    setCallState("connecting");
    call.timer = window.setTimeout(() => finish(call, "Voice setup timed out. Please retry or switch to text chat."), 30000);

    try {
      if (!await playbackReady) {
        finish(call, "Audio playback could not start. Check your browser audio permissions and retry.");
        return;
      }
      if (current.current !== call) return;
      const response = await fetch("/api/assistant/live-token", { method: "POST", signal: call.controller.signal, cache: "no-store" });
      if (current.current !== call) return;
      if (response.status === 429) {
        rememberRetryAfter(response.headers.get("Retry-After"));
        setRetrySeconds(secondsUntilRetry());
      }
      const result = await response.json();
      if (current.current !== call) return;
      if (!response.ok) {
        finish(call, typeof result.message === "string" ? result.message : "Voice is temporarily unavailable. Please use text chat.");
        return;
      }
      if (typeof result.token !== "string" || !result.token || typeof result.model !== "string" || !result.model) {
        finish(call, "The server could not authorize a voice session. Please try again or switch to text chat.");
        return;
      }

      const version = result.apiVersion ?? "v1beta";
      if (version !== "v1beta" && version !== "v1alpha") {
        finish(call, "The voice service version is unsupported. Please switch to text chat.");
        return;
      }
      const url = new URL(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.${version}.GenerativeService.BidiGenerateContentConstrained`);
      url.searchParams.set("access_token", result.token);
      const socket = new WebSocket(url.toString());
      call.socket = socket;
      socket.binaryType = "arraybuffer";

      socket.onopen = () => {
        if (current.current !== call) return;
        const model = result.model.startsWith("models/") ? result.model : `models/${result.model}`;
        socket.send(JSON.stringify({ setup: { model, generationConfig: { responseModalities: ["AUDIO"] } } }));
      };

      // Blob decoding may be asynchronous. Preserve frame order, including interruption messages.
      let received = Promise.resolve();
      socket.onmessage = event => {
        received = received.then(async () => {
          if (current.current !== call) return;
          const raw = typeof event.data === "string" ? event.data : event.data instanceof Blob
            ? await event.data.text() : new TextDecoder().decode(event.data);
          if (current.current !== call) return;
          const message: LiveMessage = JSON.parse(raw);
          if (message.error) {
            finish(call, liveFailure(message.error.code, message.error.status));
            return;
          }
          if (message.setupComplete && !call.ready) {
            call.input = audio.createMediaStreamSource(stream);
            call.processor = audio.createScriptProcessor(2048, 1, 1);
            call.processor.onaudioprocess = ({ inputBuffer }) => {
              if (current.current !== call || call.muted || socket.readyState !== WebSocket.OPEN) return;
              const data = encodeMicrophoneFrame(inputBuffer.getChannelData(0), inputBuffer.sampleRate);
              socket.send(JSON.stringify({ realtimeInput: { audio: { mimeType: "audio/pcm;rate=16000", data } } }));
            };
            call.input.connect(call.processor);
            call.processor.connect(audio.destination);
            call.ready = true;
            window.clearTimeout(call.timer);
            setCallState("listening");
          }
          if (!call.ready) return;
          if (message.serverContent?.interrupted) {
            stopPlayback(call);
            setCallState("listening");
            return;
          }
          for (const part of message.serverContent?.modelTurn?.parts ?? []) {
            const frame = part.inlineData;
            if (!frame?.mimeType?.startsWith("audio/pcm") || !frame.data) continue;
            const rate = Number(/;\s*rate=(\d+)/i.exec(frame.mimeType)?.[1] ?? 24000);
            playFrame(call, frame.data, rate, () => {
              if (current.current === call) setCallState("listening");
            });
            setCallState("speaking");
          }
        }).catch(() => finish(call, "The voice audio stream could not be processed. Please retry or switch to text chat."));
      };
      socket.onerror = () => finish(call, "Could not connect to Gemini voice. Check your network or switch to text chat.");
      socket.onclose = ({ code, reason }) => finish(call, code === 1000 && call.ready ? undefined : liveFailure(code, reason));
    } catch {
      finish(call, "Could not reach the voice service. Please retry or switch to text chat.");
    }
  }

  function endCall() {
    if (current.current) finish(current.current);
  }

  function toggleMute() {
    const call = current.current;
    if (!call?.ready || !call.stream) return;
    call.muted = !call.muted;
    call.stream.getAudioTracks().forEach(track => { track.enabled = !call.muted; });
    if (call.muted && call.socket?.readyState === WebSocket.OPEN) {
      call.socket.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } }));
    }
    setIsMuted(call.muted);
  }

  return (
    <div className="flex flex-col h-full justify-between p-6 overflow-y-auto">
      {/* Top status info */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-chrome border border-hairline text-xs font-semibold text-ink-2">
          <span
            className={`size-2 rounded-full ${
              callState === "listening"
                ? "bg-emerald-400 animate-pulse"
                : callState === "speaking"
                ? "bg-blue-400 animate-ping"
                : callState === "connecting" || callState === "requesting_mic"
                ? "bg-amber-400 animate-spin"
                : "bg-slate-400"
            }`}
          />
          <span className="capitalize" role="status">
            {callState === "idle"
              ? "Voice Chat (Gemini Live)"
              : callState === "requesting_mic"
              ? "Requesting Mic..."
              : callState === "connecting"
              ? "Connecting..."
              : callState === "listening"
              ? isMuted
                ? "Muted"
                : "Listening to you..."
              : callState === "speaking"
              ? "Speaking..."
              : callState === "ended"
              ? "Call Ended"
              : "Connection Error"}
          </span>
        </div>

        <p className="text-xs text-ink-3 max-w-[34ch] mx-auto">
          {callState === "idle"
            ? "Speak directly with Cloud Vantage's AI Assistant in English, Tamil, or Tanglish."
            : callState === "listening"
            ? isMuted
              ? "Your microphone is muted. Click Unmute to speak."
              : "Speak naturally. You can interrupt the assistant at any time."
            : callState === "speaking"
            ? "Playing response... Speak to interrupt."
            : ""}
        </p>
      </div>

      {/* Center dynamic visualizer / orb */}
      <div className="flex flex-col items-center justify-center my-6">
        <div
          className={`relative size-28 sm:size-32 rounded-full flex items-center justify-center transition-all duration-500 ${
            callState === "speaking"
              ? "scale-110 shadow-[0_0_50px_rgba(59,130,246,0.5)] bg-blue-600/30 border-2 border-blue-400"
              : callState === "listening"
              ? "scale-100 shadow-[0_0_35px_rgba(16,185,129,0.3)] bg-emerald-600/20 border-2 border-emerald-400"
              : callState === "connecting" || callState === "requesting_mic"
              ? "scale-95 animate-pulse bg-amber-500/20 border-2 border-amber-400"
              : "scale-95 bg-chrome border border-hairline"
          }`}
        >
          {/* Waves / Pulse rings */}
          {(callState === "speaking" || callState === "listening") && (
            <span
              className={`absolute inset-0 rounded-full animate-ping opacity-25 ${
                callState === "speaking" ? "bg-blue-400" : "bg-emerald-400"
              }`}
            />
          )}

          <svg
            className={`size-10 ${
              callState === "speaking"
                ? "text-blue-300"
                : callState === "listening"
                ? isMuted
                  ? "text-slate-400"
                  : "text-emerald-300"
                : "text-ink-3"
            }`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {isMuted ? (
              <>
                <line x1="2" y1="2" x2="22" y2="22" />
                <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
                <path d="M5 10v2a7 7 0 0 0 12 5" />
                <path d="M15 9.34V5a3 3 0 0 0-5.68-1.33" />
                <path d="M9 9v3a3 3 0 0 0 5.12 2.12" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </>
            ) : (
              <>
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Error display */}
      {errorMessage && (
        <div className="bg-red-950/40 border border-red-500/40 rounded-xl p-3 text-xs text-red-200 text-center mb-4 space-y-2">
          <p>{errorMessage}</p>
          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={onSwitchToChat}
              className="text-xs font-semibold text-white underline underline-offset-2 hover:text-red-100"
            >
              Switch to Text Chat
            </button>
            <span className="text-red-400">|</span>
            <Link
              href="/contact"
              className="text-xs font-semibold text-white underline underline-offset-2 hover:text-red-100"
            >
              Contact Us
            </Link>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="space-y-3 shrink-0">
        {callState === "idle" || callState === "ended" || callState === "error" ? (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={startVoiceCall}
              disabled={coolingDown}
              className="w-full py-3 rounded-xl bg-action hover:bg-action-hover text-white font-semibold text-sm transition-all shadow-action cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
              <span>{callState === "ended" ? "Start New Voice Call" : "Start Voice Chat"}</span>
            </button>
            {coolingDown && <p className="text-center text-xs text-ink-2">Try again in {retrySeconds}s.</p>}
            <button
              type="button"
              onClick={onSwitchToChat}
              className="w-full py-2.5 rounded-xl bg-chrome hover:bg-chrome/80 text-ink-2 text-xs font-semibold transition-all border border-hairline cursor-pointer"
            >
              Prefer typing? Switch to Text Chat
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={toggleMute}
              disabled={callState === "requesting_mic" || callState === "connecting"}
              aria-pressed={isMuted}
              className={`size-12 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                isMuted
                  ? "bg-amber-600/30 border-amber-500 text-amber-200"
                  : "bg-chrome border-hairline text-ink hover:bg-chrome/80"
              }`}
              aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
            >
              <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {isMuted ? (
                  <>
                    <line x1="2" y1="2" x2="22" y2="22" />
                    <path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2" />
                    <path d="M5 10v2a7 7 0 0 0 12 5" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                  </>
                ) : (
                  <>
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                  </>
                )}
              </svg>
            </button>

            <button
              type="button"
              onClick={endCall}
              className="px-5 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-semibold text-sm flex items-center gap-2 transition-all shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span>End Call</span>
            </button>
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            href="/contact"
            className="text-[11px] text-ink-3 hover:text-ink underline underline-offset-2 transition-colors"
          >
            Or speak with a human consultant →
          </Link>
        </div>
      </div>
    </div>
  );
}

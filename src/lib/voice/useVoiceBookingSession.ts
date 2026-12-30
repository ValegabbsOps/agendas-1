"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { formatDateShort, formatTime24h } from "@/lib/i18n/formatters";
import { formatTemplate } from "@/lib/onboarding/helpers";
import {
  getDataMode,
  getRepository,
  RepositoryError,
} from "@/lib/repositories";
import { syncLocalDemoBooking } from "@/lib/repositories/localMockRepository";
import {
  computeAvailableSlots,
  getEffectiveDayRule,
  timeToMinutes,
} from "@/lib/scheduling/engine";
import {
  filterFutureSlotsForDate,
  formatIsoDateInTimezone,
  toOccupiedWindows,
} from "@/lib/scheduling/publicAvailability";
import {
  detectChangeTarget,
  isPaymentQuestion,
  parseConfirmationIntent,
  parseDateFromUtterance,
  parseEmailFromUtterance,
  parseNameFromUtterance,
  parseServiceFromUtterance,
  parseTimeFromUtterance,
  type PublicVoiceService,
} from "@/lib/voice/demoParser";
import {
  buildVoiceGreeting,
  resolveVoiceAgentLocale,
} from "@/lib/voice/localeResolver";
import type { BookingRecord, Locale, PartnerProfile, ServiceItem } from "@/types/domain";

export type VoiceSessionStatus =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export type VoiceSessionMode = "gemini-live" | "local-demo";

export interface VoiceTranscriptEntry {
  id: string;
  role: "assistant" | "user";
  text: string;
  timestamp: string;
}

export interface VoiceDraftSummary {
  serviceId?: string;
  serviceName?: string;
  date?: string;
  startTime?: string;
  clientName?: string;
  clientEmail?: string;
}

type DemoStage =
  | "awaiting_service"
  | "awaiting_date"
  | "awaiting_time"
  | "awaiting_name"
  | "awaiting_email"
  | "awaiting_confirm"
  | "awaiting_change_target"
  | "completed";

interface SessionApiResponse {
  mode: VoiceSessionMode;
  effectiveLocale: Locale;
  isSyncedWithUiLocale: boolean;
  todayIso: string;
  timezone: string;
  greeting: string;
  services: PublicVoiceService[];
  systemInstruction: string;
  sessionConfig?: {
    wsUrl: string;
    ephemeralToken: string;
    model: string;
    expiresAt: string;
  };
}

interface ListServicesToolResult {
  ok: boolean;
  services?: PublicVoiceService[];
  error?: string;
}

interface CheckAvailabilityToolResult {
  ok: boolean;
  date?: string;
  timezone?: string;
  isDayOff?: boolean;
  availableSlots?: string[];
  error?: string;
}

interface CreateBookingToolResult {
  ok: boolean;
  booking?: BookingRecord;
  error?: string;
  suggestedSlots?: string[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function getAudioContextCtor(): (typeof AudioContext) | null {
  if (typeof window === "undefined") {
    return null;
  }
  const win = window as Window & {
    webkitAudioContext?: typeof AudioContext;
  };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

function float32ToPcm16Base64(samples: Float32Array): string {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    pcm[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  const bytes = new Uint8Array(pcm.buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return window.btoa(binary);
}

function base64Pcm24ToFloat32(base64: string): Float32Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const pcm16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(pcm16.length);
  for (let i = 0; i < pcm16.length; i += 1) {
    float32[i] = (pcm16[i] ?? 0) / 0x8000;
  }
  return float32;
}

function downsampleBuffer(
  input: Float32Array,
  inputRate: number,
  targetRate: number,
): Float32Array {
  if (inputRate <= targetRate || targetRate <= 0) {
    return input;
  }
  const ratio = inputRate / targetRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i += 1) {
    const pos = i * ratio;
    const low = Math.floor(pos);
    const high = Math.min(input.length - 1, low + 1);
    const frac = pos - low;
    output[i] = (input[low] ?? 0) * (1 - frac) + (input[high] ?? 0) * frac;
  }
  return output;
}

function formatSlotPreviewList(slots: ReadonlyArray<string>, limit = 5): string {
  return slots.slice(0, limit).map(formatTime24h).join(", ");
}

function makeTranscriptEntry(
  role: "assistant" | "user",
  text: string,
): VoiceTranscriptEntry {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role,
    text,
    timestamp: new Date().toISOString(),
  };
}

async function invokeLocalDemoToolFallback(
  tool: "list_services" | "check_availability" | "create_booking",
  args: Record<string, unknown>,
): Promise<
  ListServicesToolResult | CheckAvailabilityToolResult | CreateBookingToolResult
> {
  const repo = getRepository();
  const slug = String(args.slug ?? "");
  const localPartner = await repo.getPartnerBySlug(slug);
  if (!localPartner) {
    return { ok: false, error: "PARTNER_NOT_FOUND" };
  }

  if (tool === "list_services") {
    const list = await repo.listServices(localPartner.id);
    return {
      ok: true,
      services: list
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          durationMinutes: s.durationMinutes,
          priceAmount: s.priceAmount,
          currency: s.currency,
        })),
    };
  }

  if (tool === "check_availability") {
    const serviceId = String(args.serviceId ?? "");
    const date = String(args.date ?? "");
    const [list, schedule, overrides, bookings] = await Promise.all([
      repo.listServices(localPartner.id),
      repo.getWeeklySchedule(localPartner.id),
      repo.listDateOverrides(localPartner.id, date, date),
      repo.listBookingsByDateRange(localPartner.id, date, date),
    ]);
    const service = list.find((s) => s.id === serviceId && s.active);
    if (!service) {
      return { ok: false, error: "SERVICE_NOT_FOUND" };
    }
    const effective = getEffectiveDayRule(date, schedule, overrides);
    const isDayOff = effective.isDayOff || effective.blocks.length === 0;
    const occupied = toOccupiedWindows(bookings);
    const slots = isDayOff
      ? []
      : filterFutureSlotsForDate(
          date,
          computeAvailableSlots(date, service, schedule, overrides, occupied),
          localPartner.timezone,
        );
    return {
      ok: true,
      date,
      timezone: localPartner.timezone,
      isDayOff,
      availableSlots: slots,
    };
  }

  try {
    const created = await repo.createBookingAtomic({
      partnerId: localPartner.id,
      slug: localPartner.slug,
      serviceId: String(args.serviceId ?? ""),
      date: String(args.date ?? ""),
      startTime: String(args.startTime ?? ""),
      clientName: String(args.clientName ?? ""),
      clientEmail: String(args.clientEmail ?? ""),
      ...(typeof args.clientNotes === "string" && args.clientNotes.trim()
        ? { clientNotes: args.clientNotes.trim() }
        : {}),
      source: "voice",
    });
    return { ok: true, booking: created };
  } catch (err) {
    if (err instanceof RepositoryError && err.code === "SLOT_CONFLICT") {
      const date = String(args.date ?? "");
      const serviceId = String(args.serviceId ?? "");
      const [list, schedule, overrides, bookings] = await Promise.all([
        repo.listServices(localPartner.id),
        repo.getWeeklySchedule(localPartner.id),
        repo.listDateOverrides(localPartner.id, date, date),
        repo.listBookingsByDateRange(localPartner.id, date, date),
      ]);
      const service = list.find((s) => s.id === serviceId && s.active);
      const startTime = String(args.startTime ?? "09:00");
      const free = service
        ? filterFutureSlotsForDate(
            date,
            computeAvailableSlots(
              date,
              service,
              schedule,
              overrides,
              toOccupiedWindows(bookings),
            ),
            localPartner.timezone,
          )
        : [];
      const target = timeToMinutes(startTime);
      const suggestedSlots = [...free]
        .sort(
          (a, b) =>
            Math.abs(timeToMinutes(a) - target) -
            Math.abs(timeToMinutes(b) - target),
        )
        .slice(0, 6)
        .sort((a, b) => a.localeCompare(b));
      return { ok: false, error: "SLOT_CONFLICT", suggestedSlots };
    }
    if (err instanceof RepositoryError) {
      return { ok: false, error: err.code };
    }
    return { ok: false, error: "INTERNAL_ERROR" };
  }
}

export interface UseVoiceBookingSessionOptions {
  partner: PartnerProfile;
  services: ReadonlyArray<ServiceItem>;
}

export interface UseVoiceBookingSessionReturn {
  status: VoiceSessionStatus;
  mode: VoiceSessionMode;
  effectiveLocale: Locale;
  isSyncedWithUiLocale: boolean;
  isMuted: boolean;
  isSessionActive: boolean;
  speechSupported: boolean;
  errorMessage: string | null;
  mediaStream: MediaStream | null;
  audioLevel: number;
  transcript: VoiceTranscriptEntry[];
  draftSummary: VoiceDraftSummary;
  availableSlots: string[];
  confirmedBooking: BookingRecord | null;
  startSession: () => Promise<void>;
  stopSession: () => void;
  toggleMute: () => void;
  sendTextUtterance: (rawText: string) => Promise<void>;
}

export function useVoiceBookingSession({
  partner,
  services: initialServices,
}: UseVoiceBookingSessionOptions): UseVoiceBookingSessionReturn {
  const { locale: uiLocale, t } = useLocale();
  const effectiveLocale = useMemo(
    () => resolveVoiceAgentLocale(partner, uiLocale),
    [partner, uiLocale],
  );
  const isSyncedWithUiLocale = partner.voiceSettings.syncVoiceWithUiLocale;
  const speechSupported = useMemo(
    () => getSpeechRecognitionCtor() !== null,
    [],
  );

  const [status, setStatus] = useState<VoiceSessionStatus>("idle");
  const [mode, setMode] = useState<VoiceSessionMode>("local-demo");
  const [isMuted, setIsMuted] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [transcript, setTranscript] = useState<VoiceTranscriptEntry[]>([]);
  const [draftSummary, setDraftSummary] = useState<VoiceDraftSummary>({});
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);

  // Refs kept fresh for async WebSocket / SpeechRecognition / RAF callbacks.
  const tRef = useRef(t);
  const effectiveLocaleRef = useRef(effectiveLocale);
  const partnerRef = useRef(partner);
  const isMutedRef = useRef(false);
  const isSessionActiveRef = useRef(false);
  const modeRef = useRef<VoiceSessionMode>("local-demo");
  const servicesRef = useRef<PublicVoiceService[]>(
    initialServices
      .filter((s) => s.active)
      .map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        durationMinutes: s.durationMinutes,
        bufferMinutes: s.bufferMinutes,
        priceAmount: s.priceAmount,
        currency: s.currency,
      })),
  );
  const todayIsoRef = useRef(
    formatIsoDateInTimezone(new Date(), partner.timezone),
  );
  const draftRef = useRef<VoiceDraftSummary>({});
  const availableSlotsRef = useRef<string[]>([]);
  const demoStageRef = useRef<DemoStage>("awaiting_service");
  const processingRef = useRef(false);
  const mountedRef = useRef(true);
  const sessionTokenRef = useRef(0);

  // Media / Audio / Network handles for guaranteed cleanup.
  const streamRef = useRef<MediaStream | null>(null);
  const meterAudioCtxRef = useRef<AudioContext | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const captureAudioCtxRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const playbackAudioCtxRef = useRef<AudioContext | null>(null);
  const nextPlaybackTimeRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const lastLevelEmitRef = useRef(0);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    effectiveLocaleRef.current = effectiveLocale;
  }, [effectiveLocale]);

  useEffect(() => {
    partnerRef.current = partner;
  }, [partner]);

  useEffect(() => {
    servicesRef.current = initialServices
      .filter((s) => s.active)
      .map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        durationMinutes: s.durationMinutes,
        bufferMinutes: s.bufferMinutes,
        priceAmount: s.priceAmount,
        currency: s.currency,
      }));
  }, [initialServices]);

  const appendMessage = useCallback(
    (role: "assistant" | "user", text: string) => {
      const cleaned = text.trim();
      if (!cleaned || !mountedRef.current) {
        return;
      }
      setTranscript((prev) => [...prev, makeTranscriptEntry(role, cleaned)]);
    },
    [],
  );

  const updateDraft = useCallback((next: VoiceDraftSummary) => {
    draftRef.current = next;
    if (mountedRef.current) {
      setDraftSummary(next);
    }
  }, []);

  const updateSlots = useCallback((next: string[]) => {
    availableSlotsRef.current = next;
    if (mountedRef.current) {
      setAvailableSlots(next);
    }
  }, []);

  const stopRecognition = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // Ignore teardown errors.
      }
    }
  }, []);

  const cleanupMediaAndSockets = useCallback(() => {
    stopRecognition();

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel issues.
      }
    }

    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      try {
        ws.close();
      } catch {
        // Ignore socket close issues.
      }
    }

    if (workletNodeRef.current) {
      try {
        workletNodeRef.current.disconnect();
      } catch {
        // Ignore disconnect issues.
      }
      workletNodeRef.current = null;
    }

    if (scriptNodeRef.current) {
      try {
        scriptNodeRef.current.onaudioprocess = null;
        scriptNodeRef.current.disconnect();
      } catch {
        // Ignore disconnect issues.
      }
      scriptNodeRef.current = null;
    }

    if (captureAudioCtxRef.current) {
      void captureAudioCtxRef.current.close().catch(() => {});
      captureAudioCtxRef.current = null;
    }

    if (playbackAudioCtxRef.current) {
      void playbackAudioCtxRef.current.close().catch(() => {});
      playbackAudioCtxRef.current = null;
      nextPlaybackTimeRef.current = 0;
    }

    if (meterAudioCtxRef.current) {
      void meterAudioCtxRef.current.close().catch(() => {});
      meterAudioCtxRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop issues.
        }
      });
      streamRef.current = null;
    }

    if (mountedRef.current) {
      setMediaStream(null);
      setAudioLevel(0);
    }
  }, [stopRecognition]);

  const stopSession = useCallback(() => {
    sessionTokenRef.current += 1;
    isSessionActiveRef.current = false;
    cleanupMediaAndSockets();
    if (mountedRef.current) {
      setIsSessionActive(false);
      setIsMuted(false);
      isMutedRef.current = false;
      setStatus("idle");
    }
  }, [cleanupMediaAndSockets]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionTokenRef.current += 1;
      isSessionActiveRef.current = false;
      cleanupMediaAndSockets();
    };
  }, [cleanupMediaAndSockets]);

  const startLevelMetering = useCallback((stream: MediaStream) => {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx || stream.getAudioTracks().length === 0) {
      return;
    }
    try {
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      meterAudioCtxRef.current = ctx;

      const data = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      let smoothed = 0;

      const sample = (now: number) => {
        if (!mountedRef.current || !streamRef.current) {
          return;
        }
        analyser.getByteTimeDomainData(data);
        let sumSquares = 0;
        for (let i = 0; i < data.length; i += 1) {
          const centred = ((data[i] ?? 128) - 128) / 128;
          sumSquares += centred * centred;
        }
        const rms = Math.sqrt(sumSquares / Math.max(1, data.length));
        const target = isMutedRef.current ? 0 : Math.min(1, rms * 3.8);
        smoothed = smoothed * 0.72 + target * 0.28;

        if (now - lastLevelEmitRef.current > 55) {
          lastLevelEmitRef.current = now;
          setAudioLevel(smoothed);
        }
        rafIdRef.current = window.requestAnimationFrame(sample);
      };

      rafIdRef.current = window.requestAnimationFrame(sample);
    } catch {
      // Metering is progressive enhancement; never crash voice booking.
    }
  }, []);

  // Executes real tool calls against `/api/voice/tools`, with seamless browser
  // localMockRepository fallback for studios created solely in browser localStorage.
  const invokeVoiceTool = useCallback(
    async <T extends ListServicesToolResult | CheckAvailabilityToolResult | CreateBookingToolResult>(
      tool: "list_services" | "check_availability" | "create_booking",
      args: Record<string, unknown>,
    ): Promise<T> => {
      try {
        const response = await fetch("/api/voice/tools", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tool, args }),
          cache: "no-store",
        });
        const data = (await response.json()) as T;

        if (
          response.status === 404 &&
          data.error === "PARTNER_NOT_FOUND" &&
          getDataMode() === "local-demo"
        ) {
          return (await invokeLocalDemoToolFallback(tool, args)) as T;
        }

        if (
          tool === "create_booking" &&
          data.ok &&
          "booking" in data &&
          data.booking &&
          getDataMode() === "local-demo"
        ) {
          syncLocalDemoBooking(data.booking);
        }

        return data;
      } catch {
        if (getDataMode() === "local-demo") {
          return (await invokeLocalDemoToolFallback(tool, args)) as T;
        }
        return { ok: false, error: "NETWORK_ERROR" } as T;
      }
    },
    [],
  );

  // Forward ref so speakAssistantText can resume SpeechRecognition cleanly.
  const startRecognitionRef = useRef<(() => void) | null>(null);

  const speakAssistantText = useCallback(
    async (text: string, token: number): Promise<void> => {
      appendMessage("assistant", text);
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !isSessionActiveRef.current
      ) {
        if (mountedRef.current && token === sessionTokenRef.current) {
          setStatus(isSessionActiveRef.current ? "listening" : "idle");
        }
        return;
      }

      stopRecognition();
      if (mountedRef.current) {
        setStatus("speaking");
      }

      await new Promise<void>((resolve) => {
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(text);
          const lang = effectiveLocaleRef.current;
          utterance.lang = lang;
          utterance.rate = 1.02;

          const voices = window.speechSynthesis.getVoices();
          const exactVoice = voices.find(
            (v) => v.lang.toLowerCase() === lang.toLowerCase(),
          );
          const prefixVoice = voices.find((v) =>
            v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()),
          );
          if (exactVoice ?? prefixVoice) {
            utterance.voice = exactVoice ?? prefixVoice ?? null;
          }

          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };

          const safetyTimer = window.setTimeout(
            finish,
            Math.max(2500, Math.min(12000, text.length * 95)),
          );
          utterance.onend = () => {
            window.clearTimeout(safetyTimer);
            finish();
          };
          utterance.onerror = () => {
            window.clearTimeout(safetyTimer);
            finish();
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          resolve();
        }
      });

      if (
        !mountedRef.current ||
        token !== sessionTokenRef.current ||
        !isSessionActiveRef.current
      ) {
        return;
      }

      if (demoStageRef.current === "completed") {
        setStatus("idle");
        return;
      }

      if (streamRef.current && !isMutedRef.current) {
        setStatus("listening");
        restartTimerRef.current = window.setTimeout(() => {
          if (
            mountedRef.current &&
            token === sessionTokenRef.current &&
            isSessionActiveRef.current &&
            !isMutedRef.current
          ) {
            startRecognitionRef.current?.();
          }
        }, 180);
      } else {
        setStatus("idle");
      }
    },
    [appendMessage, stopRecognition],
  );

  const ensureServicesLoaded = useCallback(async (): Promise<
    PublicVoiceService[]
  > => {
    const result = await invokeVoiceTool<ListServicesToolResult>(
      "list_services",
      { slug: partnerRef.current.slug },
    );
    if (result.ok && result.services && result.services.length > 0) {
      servicesRef.current = result.services;
    }
    return servicesRef.current;
  }, [invokeVoiceTool]);

  const handleDemoUtterance = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || processingRef.current) {
        return;
      }

      const token = sessionTokenRef.current;
      processingRef.current = true;
      stopRecognition();
      appendMessage("user", text);

      if (mountedRef.current) {
        setStatus("thinking");
      }

      try {
        const dict = tRef.current;
        const activeLocale = effectiveLocaleRef.current;
        const currentPartner = partnerRef.current;

        if (demoStageRef.current === "completed") {
          return;
        }

        // Handle payment questions gracefully at any point without losing draft state.
        if (isPaymentQuestion(text)) {
          await speakAssistantText(dict.voice.demoPaymentPolicyReply, token);
          return;
        }

        // Ensure real catalogue is loaded from /api/voice/tools.
        const catalogue = await ensureServicesLoaded();
        if (token !== sessionTokenRef.current || !mountedRef.current) {
          return;
        }

        const serviceNames = catalogue.map((s) => s.name).join(", ");
        const draft: VoiceDraftSummary = { ...draftRef.current };
        let stage = demoStageRef.current;

        const maybeEmail = parseEmailFromUtterance(text);
        const maybeDate = parseDateFromUtterance(
          text,
          todayIsoRef.current,
          activeLocale,
        );
        const maybeService = parseServiceFromUtterance(text, catalogue);

        // If user was explicitly asked what to change, route straight to that field.
        if (stage === "awaiting_change_target") {
          const target = detectChangeTarget(text);
          if (target === "service") {
            updateDraft({
              ...draft,
              serviceId: undefined,
              serviceName: undefined,
              startTime: undefined,
            });
            updateSlots([]);
            demoStageRef.current = "awaiting_service";
            await speakAssistantText(
              formatTemplate(dict.voice.demoAskServiceTemplate, {
                services: serviceNames,
              }),
              token,
            );
            return;
          }
          if (target === "date") {
            updateDraft({ ...draft, date: undefined, startTime: undefined });
            updateSlots([]);
            demoStageRef.current = "awaiting_date";
            await speakAssistantText(dict.voice.demoAskDatePrompt, token);
            return;
          }
          if (target === "time") {
            updateDraft({ ...draft, startTime: undefined });
            demoStageRef.current = "awaiting_time";
            const preview = formatSlotPreviewList(availableSlotsRef.current);
            await speakAssistantText(
              formatTemplate(dict.voice.demoAskTimeTemplate, {
                date: draft.date
                  ? formatDateShort(draft.date, activeLocale)
                  : "",
                slots: preview,
              }),
              token,
            );
            return;
          }
          if (target === "name") {
            updateDraft({ ...draft, clientName: undefined });
            demoStageRef.current = "awaiting_name";
            await speakAssistantText(dict.voice.demoAskNamePrompt, token);
            return;
          }
          if (target === "email") {
            updateDraft({ ...draft, clientEmail: undefined });
            demoStageRef.current = "awaiting_email";
            await speakAssistantText(
              formatTemplate(dict.voice.demoAskEmailTemplate, {
                name: draft.clientName ?? "",
              }),
              token,
            );
            return;
          }
          // Fall through if user directly gave the replacement value (e.g. a new date or email).
        }

        // Confirmation step: explicitly execute create_booking or route to edits.
        if (stage === "awaiting_confirm") {
          const intent = parseConfirmationIntent(text);
          if (intent === "confirm") {
            if (
              !draft.serviceId ||
              !draft.date ||
              !draft.startTime ||
              !draft.clientName ||
              !draft.clientEmail
            ) {
              demoStageRef.current = "awaiting_service";
              await speakAssistantText(dict.voice.demoAskWhatToChange, token);
              return;
            }

            const result = await invokeVoiceTool<CreateBookingToolResult>(
              "create_booking",
              {
                slug: currentPartner.slug,
                serviceId: draft.serviceId,
                date: draft.date,
                startTime: draft.startTime,
                clientName: draft.clientName,
                clientEmail: draft.clientEmail,
              },
            );
            if (token !== sessionTokenRef.current || !mountedRef.current) {
              return;
            }

            if (result.ok && result.booking) {
              demoStageRef.current = "completed";
              setConfirmedBooking(result.booking);
              await speakAssistantText(
                formatTemplate(dict.voice.demoBookedSuccessTemplate, {
                  code: result.booking.referenceCode,
                  business: currentPartner.businessName,
                }),
                token,
              );
              return;
            }

            if (result.error === "SLOT_CONFLICT") {
              const alternatives = result.suggestedSlots ?? [];
              updateSlots(alternatives);
              updateDraft({ ...draft, startTime: undefined });
              demoStageRef.current =
                alternatives.length > 0 ? "awaiting_time" : "awaiting_date";
              if (alternatives.length > 0) {
                await speakAssistantText(
                  formatTemplate(dict.voice.demoSlotConflictTemplate, {
                    date: formatDateShort(draft.date, activeLocale),
                    slots: formatSlotPreviewList(alternatives),
                  }),
                  token,
                );
              } else {
                await speakAssistantText(
                  formatTemplate(dict.voice.demoNoSlotsTemplate, {
                    date: formatDateShort(draft.date, activeLocale),
                  }),
                  token,
                );
              }
              return;
            }

            if (result.error === "DAY_OFF") {
              updateDraft({ ...draft, date: undefined, startTime: undefined });
              updateSlots([]);
              demoStageRef.current = "awaiting_date";
              await speakAssistantText(
                formatTemplate(dict.voice.demoDayOffTemplate, {
                  date: formatDateShort(draft.date, activeLocale),
                }),
                token,
              );
              return;
            }

            await speakAssistantText(dict.voice.demoBookingFailedPrompt, token);
            return;
          }

          if (intent === "change") {
            const target = detectChangeTarget(text);
            if (target === "date") {
              updateDraft({ ...draft, date: undefined, startTime: undefined });
              updateSlots([]);
              demoStageRef.current = "awaiting_date";
              await speakAssistantText(dict.voice.demoAskDatePrompt, token);
              return;
            }
            if (target === "time") {
              updateDraft({ ...draft, startTime: undefined });
              demoStageRef.current = "awaiting_time";
              await speakAssistantText(
                formatTemplate(dict.voice.demoAskTimeTemplate, {
                  date: draft.date
                    ? formatDateShort(draft.date, activeLocale)
                    : "",
                  slots: formatSlotPreviewList(availableSlotsRef.current),
                }),
                token,
              );
              return;
            }
            if (target === "service") {
              updateDraft({
                ...draft,
                serviceId: undefined,
                serviceName: undefined,
                startTime: undefined,
              });
              updateSlots([]);
              demoStageRef.current = "awaiting_service";
              await speakAssistantText(
                formatTemplate(dict.voice.demoAskServiceTemplate, {
                  services: serviceNames,
                }),
                token,
              );
              return;
            }
            if (target === "name") {
              updateDraft({ ...draft, clientName: undefined });
              demoStageRef.current = "awaiting_name";
              await speakAssistantText(dict.voice.demoAskNamePrompt, token);
              return;
            }
            if (target === "email") {
              updateDraft({ ...draft, clientEmail: undefined });
              demoStageRef.current = "awaiting_email";
              await speakAssistantText(
                formatTemplate(dict.voice.demoAskEmailTemplate, {
                  name: draft.clientName ?? "",
                }),
                token,
              );
              return;
            }

            demoStageRef.current = "awaiting_change_target";
            await speakAssistantText(dict.voice.demoAskWhatToChange, token);
            return;
          }
        }

        // Capture multiple fields seamlessly in one utterance (e.g. "Classic haircut tomorrow at 10:00").
        let dateChanged = false;
        let serviceChanged = false;

        if ((!draft.serviceId || stage === "awaiting_service") && maybeService) {
          draft.serviceId = maybeService.id;
          draft.serviceName = maybeService.name;
          serviceChanged = true;
        }

        if ((!draft.date || stage === "awaiting_date") && maybeDate) {
          draft.date = maybeDate;
          draft.startTime = undefined;
          dateChanged = true;
        }

        if (
          (!draft.clientEmail || stage === "awaiting_email") &&
          maybeEmail
        ) {
          draft.clientEmail = maybeEmail;
        }

        if (stage === "awaiting_name" && !draft.clientName) {
          const parsedName = parseNameFromUtterance(text);
          if (parsedName) {
            draft.clientName = parsedName;
          }
        }

        // Fetch live slots whenever service + date are known and need refreshing.
        let currentSlots = availableSlotsRef.current;
        if (
          draft.serviceId &&
          draft.date &&
          (dateChanged || serviceChanged || currentSlots.length === 0)
        ) {
          const avail = await invokeVoiceTool<CheckAvailabilityToolResult>(
            "check_availability",
            {
              slug: currentPartner.slug,
              serviceId: draft.serviceId,
              date: draft.date,
            },
          );
          if (token !== sessionTokenRef.current || !mountedRef.current) {
            return;
          }

          if (!avail.ok) {
            await speakAssistantText(dict.voice.demoBookingFailedPrompt, token);
            return;
          }

          if (avail.isDayOff) {
            const badDate = draft.date;
            draft.date = undefined;
            draft.startTime = undefined;
            updateDraft(draft);
            updateSlots([]);
            demoStageRef.current = "awaiting_date";
            await speakAssistantText(
              formatTemplate(dict.voice.demoDayOffTemplate, {
                date: formatDateShort(badDate, activeLocale),
              }),
              token,
            );
            return;
          }

          currentSlots = avail.availableSlots ?? [];
          updateSlots(currentSlots);

          if (currentSlots.length === 0) {
            const fullDate = draft.date;
            draft.date = undefined;
            draft.startTime = undefined;
            updateDraft(draft);
            demoStageRef.current = "awaiting_date";
            await speakAssistantText(
              formatTemplate(dict.voice.demoNoSlotsTemplate, {
                date: formatDateShort(fullDate, activeLocale),
              }),
              token,
            );
            return;
          }
        }

        // Parse requested time against real live availability.
        let requestedUnavailableTime: string | null = null;
        if (
          draft.serviceId &&
          draft.date &&
          (!draft.startTime || stage === "awaiting_time")
        ) {
          const maybeTime = parseTimeFromUtterance(text, currentSlots);
          if (maybeTime) {
            if (currentSlots.includes(maybeTime)) {
              draft.startTime = maybeTime;
            } else {
              requestedUnavailableTime = maybeTime;
            }
          }
        }

        updateDraft(draft);

        // Determine next conversational prompt based on missing fields.
        if (!draft.serviceId) {
          demoStageRef.current = "awaiting_service";
          const template =
            stage === "awaiting_service"
              ? dict.voice.demoDidNotCatchServiceTemplate
              : dict.voice.demoAskServiceTemplate;
          await speakAssistantText(
            formatTemplate(template, { services: serviceNames }),
            token,
          );
          return;
        }

        if (!draft.date) {
          demoStageRef.current = "awaiting_date";
          const selectedSvc = catalogue.find((s) => s.id === draft.serviceId);
          if (serviceChanged && selectedSvc) {
            const intro = formatTemplate(dict.voice.demoServiceSelectedTemplate, {
              service: selectedSvc.name,
              duration: selectedSvc.durationMinutes,
            });
            await speakAssistantText(
              `${intro} ${dict.voice.demoAskDatePrompt}`,
              token,
            );
          } else {
            const prompt =
              stage === "awaiting_date"
                ? dict.voice.demoDidNotCatchDatePrompt
                : dict.voice.demoAskDatePrompt;
            await speakAssistantText(prompt, token);
          }
          return;
        }

        if (!draft.startTime) {
          demoStageRef.current = "awaiting_time";
          const dateLabel = formatDateShort(draft.date, activeLocale);
          const preview = formatSlotPreviewList(currentSlots);
          if (requestedUnavailableTime) {
            await speakAssistantText(
              formatTemplate(dict.voice.demoTimeUnavailableTemplate, {
                date: dateLabel,
                slots: preview,
              }),
              token,
            );
          } else {
            await speakAssistantText(
              formatTemplate(dict.voice.demoAskTimeTemplate, {
                date: dateLabel,
                slots: preview,
              }),
              token,
            );
          }
          return;
        }

        if (!draft.clientName) {
          demoStageRef.current = "awaiting_name";
          const prompt =
            stage === "awaiting_name"
              ? dict.voice.demoDidNotCatchNamePrompt
              : dict.voice.demoAskNamePrompt;
          await speakAssistantText(prompt, token);
          return;
        }

        if (!draft.clientEmail) {
          demoStageRef.current = "awaiting_email";
          if (stage === "awaiting_email") {
            await speakAssistantText(dict.voice.demoInvalidEmailPrompt, token);
          } else {
            await speakAssistantText(
              formatTemplate(dict.voice.demoAskEmailTemplate, {
                name: draft.clientName,
              }),
              token,
            );
          }
          return;
        }

        // All 5 fields captured -> mandatory explicit confirmation before create_booking.
        stage = "awaiting_confirm";
        demoStageRef.current = stage;
        await speakAssistantText(
          formatTemplate(dict.voice.demoConfirmSummaryTemplate, {
            service: draft.serviceName ?? "",
            date: formatDateShort(draft.date, activeLocale),
            time: formatTime24h(draft.startTime),
            name: draft.clientName,
            email: draft.clientEmail,
          }),
          token,
        );
      } finally {
        processingRef.current = false;
      }
    },
    [
      appendMessage,
      ensureServicesLoaded,
      invokeVoiceTool,
      speakAssistantText,
      stopRecognition,
      updateDraft,
      updateSlots,
    ],
  );

  const startRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !isSessionActiveRef.current || isMutedRef.current) {
      return;
    }
    if (modeRef.current !== "local-demo" || demoStageRef.current === "completed") {
      return;
    }

    stopRecognition();
    try {
      const rec = new Ctor();
      rec.lang = effectiveLocaleRef.current;
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result?.isFinal && result[0]?.transcript) {
            finalText += ` ${result[0].transcript}`;
          }
        }
        const trimmed = finalText.trim();
        if (trimmed) {
          void handleDemoUtterance(trimmed);
        }
      };

      rec.onerror = (event) => {
        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          if (mountedRef.current) {
            setErrorMessage(tRef.current.voice.microphonePermissionDenied);
          }
          stopRecognition();
        }
      };

      rec.onend = () => {
        if (
          recognitionRef.current === rec &&
          mountedRef.current &&
          isSessionActiveRef.current &&
          !isMutedRef.current &&
          !processingRef.current &&
          modeRef.current === "local-demo" &&
          demoStageRef.current !== "completed"
        ) {
          restartTimerRef.current = window.setTimeout(() => {
            startRecognitionRef.current?.();
          }, 300);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      // Browser blocked automatic restart; text bar remains usable.
    }
  }, [handleDemoUtterance, stopRecognition]);

  useEffect(() => {
    startRecognitionRef.current = startRecognition;
  }, [startRecognition]);

  // Plays 24 kHz Int16 PCM response chunks from Gemini Live WebSocket.
  const queuePcm24Playback = useCallback((base64Data: string) => {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) {
      return;
    }
    try {
      if (!playbackAudioCtxRef.current) {
        playbackAudioCtxRef.current = new AudioCtx({ sampleRate: 24000 });
        nextPlaybackTimeRef.current = playbackAudioCtxRef.current.currentTime;
      }
      const ctx = playbackAudioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }
      const floatSamples = base64Pcm24ToFloat32(base64Data);
      const buffer = ctx.createBuffer(1, floatSamples.length, 24000);
      buffer.getChannelData(0).set(floatSamples);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const startAt = Math.max(ctx.currentTime, nextPlaybackTimeRef.current);
      source.start(startAt);
      nextPlaybackTimeRef.current = startAt + buffer.duration;

      if (mountedRef.current) {
        setStatus("speaking");
        setAudioLevel(0.62);
      }
      source.onended = () => {
        if (
          mountedRef.current &&
          playbackAudioCtxRef.current &&
          playbackAudioCtxRef.current.currentTime >= nextPlaybackTimeRef.current - 0.05 &&
          isSessionActiveRef.current
        ) {
          setStatus("listening");
          setAudioLevel(0.08);
        }
      };
    } catch {
      // Keep session alive if audio playback glitches.
    }
  }, []);

  const connectGeminiLive = useCallback(
    async (
      sessionData: SessionApiResponse,
      stream: MediaStream,
      token: number,
    ): Promise<boolean> => {
      const cfg = sessionData.sessionConfig;
      if (!cfg) {
        return false;
      }

      const wsEndpoint = `${cfg.wsUrl}?access_token=${encodeURIComponent(cfg.ephemeralToken)}`;

      return new Promise<boolean>((resolve) => {
        let resolved = false;
        const finish = (ok: boolean) => {
          if (resolved) return;
          resolved = true;
          resolve(ok);
        };

        try {
          const ws = new WebSocket(wsEndpoint);
          wsRef.current = ws;

          const openTimer = window.setTimeout(() => {
            if (!resolved) {
              try {
                ws.close();
              } catch {
                // ignore
              }
              finish(false);
            }
          }, 6000);

          ws.onopen = async () => {
            window.clearTimeout(openTimer);
            if (token !== sessionTokenRef.current || !mountedRef.current) {
              ws.close();
              finish(false);
              return;
            }

            // Stream 16 kHz Int16 PCM microphone audio chunks via AudioWorklet with fallback.
            const AudioCtx = getAudioContextCtor();
            if (AudioCtx && stream.getAudioTracks().length > 0) {
              try {
                const captureCtx = new AudioCtx({ sampleRate: 16000 });
                captureAudioCtxRef.current = captureCtx;
                const source = captureCtx.createMediaStreamSource(stream);

                const sendChunk = (samples: Float32Array) => {
                  if (
                    isMutedRef.current ||
                    ws.readyState !== WebSocket.OPEN
                  ) {
                    return;
                  }
                  const resampled = downsampleBuffer(
                    samples,
                    captureCtx.sampleRate,
                    16000,
                  );
                  const base64 = float32ToPcm16Base64(resampled);
                  ws.send(
                    JSON.stringify({
                      realtimeInput: {
                        mediaChunks: [
                          {
                            mimeType: "audio/pcm;rate=16000",
                            data: base64,
                          },
                        ],
                      },
                    }),
                  );
                };

                if (typeof captureCtx.audioWorklet?.addModule === "function") {
                  const processorCode = `
                    class PcmCaptureProcessor extends AudioWorkletProcessor {
                      process(inputs) {
                        const input = inputs[0];
                        if (input && input[0] && input[0].length > 0) {
                          this.port.postMessage(input[0].slice());
                        }
                        return true;
                      }
                    }
                    registerProcessor("pcm-capture-processor", PcmCaptureProcessor);
                  `;
                  const blob = new Blob([processorCode], {
                    type: "application/javascript",
                  });
                  const blobUrl = URL.createObjectURL(blob);
                  try {
                    await captureCtx.audioWorklet.addModule(blobUrl);
                    const worklet = new AudioWorkletNode(
                      captureCtx,
                      "pcm-capture-processor",
                    );
                    worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
                      if (event.data instanceof Float32Array) {
                        sendChunk(event.data);
                      }
                    };
                    source.connect(worklet);
                    workletNodeRef.current = worklet;
                  } finally {
                    URL.revokeObjectURL(blobUrl);
                  }
                } else {
                  const processor = captureCtx.createScriptProcessor(2048, 1, 1);
                  processor.onaudioprocess = (audioEvent: AudioProcessingEvent) => {
                    const inputData = audioEvent.inputBuffer.getChannelData(0);
                    sendChunk(inputData);
                  };
                  source.connect(processor);
                  processor.connect(captureCtx.destination);
                  scriptNodeRef.current = processor;
                }
              } catch {
                // Keep WebSocket open for text utterances even if audio worklet fails.
              }
            }

            if (mountedRef.current) {
              setStatus("listening");
            }
            finish(true);
          };

          ws.onmessage = async (event: MessageEvent<unknown>) => {
            if (token !== sessionTokenRef.current || !mountedRef.current) {
              return;
            }
            try {
              const rawText =
                typeof event.data === "string"
                  ? event.data
                  : event.data instanceof Blob
                    ? await event.data.text()
                    : "";
              if (!rawText) return;
              const message = JSON.parse(rawText) as {
                serverContent?: {
                  inputTranscription?: { text?: string };
                  outputTranscription?: { text?: string };
                  modelTurn?: {
                    parts?: Array<{
                      text?: string;
                      inlineData?: { mimeType?: string; data?: string };
                    }>;
                  };
                };
                toolCall?: {
                  functionCalls?: Array<{
                    id: string;
                    name: string;
                    args?: Record<string, unknown>;
                  }>;
                };
              };

              const userText = message.serverContent?.inputTranscription?.text;
              if (userText?.trim()) {
                appendMessage("user", userText);
              }
              const assistantText =
                message.serverContent?.outputTranscription?.text;
              if (assistantText?.trim()) {
                appendMessage("assistant", assistantText);
              }

              const parts = message.serverContent?.modelTurn?.parts ?? [];
              for (const part of parts) {
                if (
                  part.inlineData?.data &&
                  part.inlineData.mimeType?.startsWith("audio/pcm")
                ) {
                  queuePcm24Playback(part.inlineData.data);
                }
              }

              const calls = message.toolCall?.functionCalls ?? [];
              if (calls.length > 0) {
                setStatus("thinking");
                const functionResponses: Array<{
                  id: string;
                  name: string;
                  response: Record<string, unknown>;
                }> = [];

                for (const call of calls) {
                  if (
                    call.name !== "list_services" &&
                    call.name !== "check_availability" &&
                    call.name !== "create_booking"
                  ) {
                    continue;
                  }
                  const args = call.args ?? {};
                  const result = await invokeVoiceTool<
                    | ListServicesToolResult
                    | CheckAvailabilityToolResult
                    | CreateBookingToolResult
                  >(call.name, args);

                  if (call.name === "check_availability") {
                    const avail = result as CheckAvailabilityToolResult;
                    if (avail.ok && avail.availableSlots) {
                      updateSlots(avail.availableSlots);
                      if (typeof args.date === "string") {
                        const svc = servicesRef.current.find(
                          (s) => s.id === args.serviceId,
                        );
                        updateDraft({
                          ...draftRef.current,
                          ...(svc
                            ? { serviceId: svc.id, serviceName: svc.name }
                            : {}),
                          date: args.date,
                        });
                      }
                    }
                  } else if (call.name === "create_booking") {
                    const booked = result as CreateBookingToolResult;
                    if (booked.ok && booked.booking) {
                      updateDraft({
                        serviceId: booked.booking.serviceId,
                        serviceName: booked.booking.serviceNameSnapshot,
                        date: booked.booking.date,
                        startTime: booked.booking.startTime,
                        clientName: booked.booking.clientName,
                        clientEmail: booked.booking.clientEmail,
                      });
                      demoStageRef.current = "completed";
                      setConfirmedBooking(booked.booking);
                    }
                  }

                  functionResponses.push({
                    id: call.id,
                    name: call.name,
                    response: result as unknown as Record<string, unknown>,
                  });
                }

                if (
                  functionResponses.length > 0 &&
                  ws.readyState === WebSocket.OPEN
                ) {
                  ws.send(
                    JSON.stringify({
                      toolResponse: { functionResponses },
                    }),
                  );
                }
              }
            } catch {
              // Ignore malformed frames safely.
            }
          };

          ws.onerror = () => {
            window.clearTimeout(openTimer);
            finish(false);
          };

          ws.onclose = () => {
            window.clearTimeout(openTimer);
            if (!resolved) {
              finish(false);
            } else if (
              mountedRef.current &&
              token === sessionTokenRef.current &&
              isSessionActiveRef.current &&
              demoStageRef.current !== "completed"
            ) {
              setStatus("idle");
              setIsSessionActive(false);
              isSessionActiveRef.current = false;
            }
          };
        } catch {
          finish(false);
        }
      });
    },
    [appendMessage, invokeVoiceTool, queuePcm24Playback, updateDraft, updateSlots],
  );

  const initSessionPayload =
    useCallback(async (): Promise<SessionApiResponse | null> => {
      try {
        const res = await fetch("/api/voice/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: partnerRef.current.slug,
            uiLocale: effectiveLocaleRef.current,
          }),
          cache: "no-store",
        });

        if (res.status === 404 && getDataMode() === "local-demo") {
          const fallbackGreeting = buildVoiceGreeting(
            partnerRef.current,
            effectiveLocaleRef.current,
          );
          return {
            mode: "local-demo",
            effectiveLocale: effectiveLocaleRef.current,
            isSyncedWithUiLocale:
              partnerRef.current.voiceSettings.syncVoiceWithUiLocale,
            todayIso: formatIsoDateInTimezone(
              new Date(),
              partnerRef.current.timezone,
            ),
            timezone: partnerRef.current.timezone,
            greeting: fallbackGreeting,
            services: servicesRef.current,
            systemInstruction: "",
          };
        }

        if (!res.ok) {
          return null;
        }
        return (await res.json()) as SessionApiResponse;
      } catch {
        return null;
      }
    }, []);

  const startSession = useCallback(async () => {
    cleanupMediaAndSockets();
    const token = sessionTokenRef.current + 1;
    sessionTokenRef.current = token;

    setErrorMessage(null);
    setConfirmedBooking(null);
    setTranscript([]);
    updateDraft({});
    updateSlots([]);
    demoStageRef.current = "awaiting_service";
    setIsMuted(false);
    isMutedRef.current = false;
    setStatus("connecting");
    setIsSessionActive(true);
    isSessionActiveRef.current = true;

    // Request microphone strictly on explicit user gesture, handling denied/missing gracefully.
    let acquiredStream: MediaStream | null = null;
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setErrorMessage(tRef.current.voice.microphoneUnsupported);
    } else {
      try {
        acquiredStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
          },
        });
        if (token !== sessionTokenRef.current || !mountedRef.current) {
          acquiredStream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = acquiredStream;
        setMediaStream(acquiredStream);
        startLevelMetering(acquiredStream);
      } catch (err) {
        if (token !== sessionTokenRef.current || !mountedRef.current) {
          return;
        }
        const errorName = err instanceof DOMException ? err.name : "";
        if (
          errorName === "NotAllowedError" ||
          errorName === "PermissionDeniedError"
        ) {
          setErrorMessage(tRef.current.voice.microphonePermissionDenied);
        } else if (
          errorName === "NotFoundError" ||
          errorName === "DevicesNotFoundError"
        ) {
          setErrorMessage(tRef.current.voice.microphoneNotFound);
        } else {
          setErrorMessage(tRef.current.voice.microphoneUnsupported);
        }
      }
    }

    const sessionData = await initSessionPayload();
    if (token !== sessionTokenRef.current || !mountedRef.current) {
      return;
    }

    if (!sessionData) {
      setErrorMessage(tRef.current.voice.sessionError);
      setStatus("error");
      setIsSessionActive(false);
      isSessionActiveRef.current = false;
      return;
    }

    todayIsoRef.current = sessionData.todayIso;
    if (sessionData.services.length > 0) {
      servicesRef.current = sessionData.services;
    }

    // Attempt Gemini Live WebSocket when server minted an ephemeral token and mic exists.
    if (
      sessionData.mode === "gemini-live" &&
      sessionData.sessionConfig &&
      acquiredStream
    ) {
      modeRef.current = "gemini-live";
      setMode("gemini-live");
      const connected = await connectGeminiLive(
        sessionData,
        acquiredStream,
        token,
      );
      if (connected) {
        return;
      }
    }

    // Seamless fallback to Demo Voice Mode (calling real /api/voice/tools!).
    modeRef.current = "local-demo";
    setMode("local-demo");

    if (!acquiredStream) {
      // Keep text input fallback fully active even without a microphone.
      setStatus("idle");
    } else if (!getSpeechRecognitionCtor()) {
      setErrorMessage((prev) => prev ?? tRef.current.voice.speechRecognitionUnsupported);
    }

    const dict = tRef.current;
    const serviceList = await ensureServicesLoaded();
    if (token !== sessionTokenRef.current || !mountedRef.current) {
      return;
    }

    const greeting =
      sessionData.greeting ||
      formatTemplate(dict.voice.demoGreetingTemplate, {
        business: partnerRef.current.businessName,
      });
    const serviceNames = serviceList.map((s) => s.name).join(", ");
    const openingLine = `${greeting} ${formatTemplate(
      dict.voice.demoAskServiceTemplate,
      { services: serviceNames },
    )}`;

    await speakAssistantText(openingLine, token);
  }, [
    cleanupMediaAndSockets,
    connectGeminiLive,
    ensureServicesLoaded,
    initSessionPayload,
    speakAssistantText,
    startLevelMetering,
    updateDraft,
    updateSlots,
  ]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    const stream = streamRef.current;
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !nextMuted;
      });
    }

    if (nextMuted) {
      setAudioLevel(0);
      stopRecognition();
    } else if (
      isSessionActiveRef.current &&
      modeRef.current === "local-demo" &&
      demoStageRef.current !== "completed"
    ) {
      startRecognitionRef.current?.();
    }
  }, [stopRecognition]);

  const sendTextUtterance = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) {
        return;
      }

      // If connected to Gemini Live WebSocket, send real clientContent text turn.
      if (
        modeRef.current === "gemini-live" &&
        wsRef.current?.readyState === WebSocket.OPEN
      ) {
        appendMessage("user", text);
        setStatus("thinking");
        wsRef.current.send(
          JSON.stringify({
            clientContent: {
              turns: [{ role: "user", parts: [{ text }] }],
              turnComplete: true,
            },
          }),
        );
        return;
      }

      // Ensure session is initialised lazily when user prefers typing directly.
      if (!isSessionActiveRef.current) {
        isSessionActiveRef.current = true;
        setIsSessionActive(true);
        modeRef.current = "local-demo";
        setMode("local-demo");
        const sessionData = await initSessionPayload();
        if (sessionData?.todayIso) {
          todayIsoRef.current = sessionData.todayIso;
        }
        if (sessionData?.services && sessionData.services.length > 0) {
          servicesRef.current = sessionData.services;
        }
      }

      await handleDemoUtterance(text);
    },
    [appendMessage, handleDemoUtterance, initSessionPayload],
  );

  return {
    status,
    mode,
    effectiveLocale,
    isSyncedWithUiLocale,
    isMuted,
    isSessionActive,
    speechSupported,
    errorMessage,
    mediaStream,
    audioLevel,
    transcript,
    draftSummary,
    availableSlots,
    confirmedBooking,
    startSession,
    stopSession,
    toggleMute,
    sendTextUtterance,
  };
}

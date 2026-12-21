import { apiUrl } from '../services/apiConfig';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Languages,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  PhoneCall,
  RotateCcw,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  WifiOff,
  ShieldAlert,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
} from 'lucide-react';
import type {
  AirQualityData,
  AppPage,
  ChatMessage,
  EmergencyContact,
  HazardReport,
  LanguageCode,
  UserLocation,
  WeatherData,
} from '../types/suraksha';
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  speakText,
  stopSpeaking,
} from '../services/languages';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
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
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface AIAssistantPageProps {
  location: UserLocation;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  hazards: HazardReport[];
  emergencyContacts: EmergencyContact[];
  isOffline: boolean;
  onOpenLocationPicker: () => void;
  onNavigate: (page: AppPage) => void;
}

export const AIAssistantPage: React.FC<AIAssistantPageProps> = ({
  location,
  weather,
  airQuality,
  hazards,
  emergencyContacts,
  isOffline,
  onOpenLocationPicker,
  onNavigate,
}) => {
  const [responseLang, setResponseLang] = useState<LanguageCode>('en');
  const [spokenLang, setSpokenLang] = useState<LanguageCode>('en');
  const [autoSpeak, setAutoSpeak] = useState(true);

  const initialLangOpt = getLanguageOption('en');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'initial-greeting',
      role: 'assistant',
      text: initialLangOpt.greeting,
      spokenText: initialLangOpt.greeting,
      language: 'en',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsWarning, setTtsWarning] = useState<string | null>(null);
  const [answerLength, setAnswerLength] = useState<'short' | 'detailed'>('short');
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const maxRecordTimerRef = useRef<number | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const currentLangOption = useMemo(() => getLanguageOption(responseLang), [responseLang]);

  const stopMediaStream = () => {
    if (maxRecordTimerRef.current !== null) {
      window.clearTimeout(maxRecordTimerRef.current);
      maxRecordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      stopMediaStream();
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore teardown errors
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  // Update initial greeting nicely when switching response language on a fresh chat
  const handleChangeResponseLanguage = (nextLang: LanguageCode) => {
    setResponseLang(nextLang);
    stopActiveAudio();
    setSpeakingMessageId(null);
    const opt = getLanguageOption(nextLang);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'initial-greeting') {
        return [
          {
            ...prev[0],
            text: opt.greeting,
            spokenText: opt.greeting,
            language: nextLang,
          },
        ];
      }
      return prev;
    });
  };

  const stopActiveAudio = () => {
    stopSpeaking();
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
  };

  const playBrowserSpeechFallback = (msg: ChatMessage) => {
    const ok = speakText(msg.spokenText || msg.text, msg.language, {
      onStart: () => setSpeakingMessageId(msg.id),
      onEnd: () => setSpeakingMessageId(null),
      onError: () => {
        setSpeakingMessageId(null);
        setTtsWarning(
          'Audio playback is unavailable in this browser or for the selected voice. Written guidance remains available.'
        );
      },
    });
    if (!ok) {
      setSpeakingMessageId(null);
      setTtsWarning('Text-to-speech is not supported in this browser.');
    }
  };

  const handlePlayMessage = async (msg: ChatMessage) => {
    setTtsWarning(null);
    stopActiveAudio();

    if (isOffline) {
      playBrowserSpeechFallback(msg);
      return;
    }

    const cachedSrc = ttsCacheRef.current.get(msg.id);
    if (cachedSrc) {
      const audio = new Audio(cachedSrc);
      activeAudioRef.current = audio;
      setSpeakingMessageId(msg.id);
      audio.onended = () => {
        activeAudioRef.current = null;
        setSpeakingMessageId(null);
      };
      audio.onerror = () => {
        activeAudioRef.current = null;
        playBrowserSpeechFallback(msg);
      };
      audio.play().catch(() => {
        activeAudioRef.current = null;
        playBrowserSpeechFallback(msg);
      });
      return;
    }

    setSpeakingMessageId(msg.id);
    try {
      const res = await fetch(apiUrl('/api/assistant/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: msg.spokenText || msg.text,
          language: msg.language,
        }),
      });
      if (!res.ok) {
        playBrowserSpeechFallback(msg);
        return;
      }
      const data = await res.json();
      if (!data?.audioBase64) {
        playBrowserSpeechFallback(msg);
        return;
      }
      const src = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
      ttsCacheRef.current.set(msg.id, src);

      const audio = new Audio(src);
      activeAudioRef.current = audio;
      audio.onended = () => {
        activeAudioRef.current = null;
        setSpeakingMessageId(null);
      };
      audio.onerror = () => {
        activeAudioRef.current = null;
        playBrowserSpeechFallback(msg);
      };
      await audio.play();
    } catch {
      activeAudioRef.current = null;
      playBrowserSpeechFallback(msg);
    }
  };

  const handleStopSpeaking = () => {
    stopActiveAudio();
    setSpeakingMessageId(null);
  };

  const sendMessage = async (rawMessage: string, inputLangOverride?: LanguageCode) => {
    const text = rawMessage.trim();
    if (!text || isSending) return;

    if (isOffline) {
      const offlineReply: ChatMessage = {
        id: `offline-${Date.now()}`,
        role: 'assistant',
        text: 'You are currently offline, so live AI responses are temporarily unavailable. Please open Emergency Help to view your saved emergency contacts, saved safe locations, and offline preparedness guides. If you are in immediate danger, call 112.',
        language: responseLang,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          text,
          language: inputLangOverride || spokenLang,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        offlineReply,
      ]);
      setInputText('');
      return;
    }

    const activeInputLang = inputLangOverride || spokenLang;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      language: activeInputLang,
      spokenInputLanguage: activeInputLang,
      timestamp: nowTime,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText('');
    setVoiceError(null);
    setIsSending(true);

    const locationContext = `${location.name}${location.region ? `, ${location.region}` : ''} (${location.lat.toFixed(3)}, ${location.lng.toFixed(3)})`;
    const weatherContext = weather
      ? `${weather.temperatureC}°C, ${weather.description}, humidity ${weather.humidityPct}%, wind ${weather.windKmh} km/h (${weather.isLive ? `Live ${weather.sourceName}` : 'DEMO DATA'}). AQI: ${
          airQuality ? `${airQuality.aqi} (${airQuality.category}, ${airQuality.isLive ? `Live ${airQuality.sourceName}` : 'DEMO DATA'})` : 'unavailable'
        }.`
      : 'Weather data not currently loaded.';
    const hazardsContext = hazards
      .slice(0, 4)
      .map((h) => `${h.riskLevel.toUpperCase()} (${h.type}): ${h.shortLabel} at ${h.areaName}, ${h.distanceKm} km away [${h.sourceName}]`)
      .join(' | ');

    try {
      const response = await fetch(apiUrl('/api/assistant'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          responseLanguage: responseLang,
          spokenLanguage: activeInputLang,
          locationContext,
          weatherContext,
          hazardsContext,
          emergencyContactsCount: emergencyContacts.length,
          answerLength,
          accessibilityMode,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Assistant service unavailable.');
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        spokenText: data.spokenText || data.reply,
        language: responseLang,
        translatedUserText: data.translatedUserText || undefined,
        isUrgentEmergency: Boolean(data.isUrgentEmergency),
        emergencyActionTip: data.emergencyActionTip || undefined,
        answerMode: typeof data.answerMode === 'string' ? data.answerMode : undefined,
        sourceCitations: Array.isArray(data.sourceCitations) ? data.sourceCitations : undefined,
        knowledgeConfidence:
          data.knowledgeConfidence === 'grounded-official' ? 'grounded-official' : 'general-ai',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);

      if (autoSpeak) {
        handlePlayMessage(aiMsg);
      }
    } catch (err) {
      const msgText =
        err instanceof Error
          ? err.message
          : 'Could not reach the assistant right now. For emergencies, call 112.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: msgText,
          language: responseLang,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Could not read recorded audio.'));
      reader.readAsDataURL(blob);
    });

  const startWebSpeechFallback = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        'Voice input is not supported in this browser. Please type your message or try Chrome/Edge.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      const spokenOpt = getLanguageOption(spokenLang);
      recognition.lang = spokenOpt.bcp47;
      recognition.continuous = false;
      recognition.interimResults = true;

      let finalTranscript = '';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += `${piece} `;
          } else {
            interim += piece;
          }
        }
        setInputText((finalTranscript + interim).trim());
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'permission-denied') {
          setVoiceError(
            'Microphone permission was declined. Please allow microphone access in your browser site settings and tap the microphone again.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech was detected. Tap the microphone and speak calmly.');
        } else {
          setVoiceError('Voice recognition paused. You can try again or type your message.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const trimmed = finalTranscript.trim();
        if (trimmed) {
          void sendMessage(trimmed, spokenLang);
        }
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Could not start the microphone. Please check permissions and try again.');
    }
  };

  const handleToggleVoice = async () => {
    setVoiceError(null);
    if (isTranscribing) return;

    if (isListening) {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore stop errors
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setIsListening(false);
      return;
    }

    stopActiveAudio();
    setSpeakingMessageId(null);

    // Primary path: explicit getUserMedia + MediaRecorder + Gemini transcription (works across browsers & Indian languages)
    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setVoiceError(
            'Microphone permission is blocked. Click the lock/camera icon in your browser address bar, set Microphone to Allow, and try again.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setVoiceError('No microphone was found on this device. Please connect a microphone or type your question.');
        } else {
          setVoiceError('Could not access the microphone. Please check browser permissions and try again.');
        }
        return;
      }

      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const chosenMime = mimeCandidates.find((m) =>
        typeof MediaRecorder.isTypeSupported === 'function' ? MediaRecorder.isTypeSupported(m) : false
      );

      try {
        const recorder = chosenMime
          ? new MediaRecorder(stream, { mimeType: chosenMime })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (event: BlobEvent) => {
          if (event.data && event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = async () => {
          const capturedMime = recorder.mimeType || chosenMime || 'audio/webm';
          const blob = new Blob(audioChunksRef.current, { type: capturedMime });
          audioChunksRef.current = [];
          stopMediaStream();
          setIsListening(false);

          if (blob.size < 400) {
            setVoiceError('No speech was captured. Tap the microphone, speak calmly, then tap again to stop.');
            return;
          }

          setIsTranscribing(true);
          try {
            const audioBase64 = await blobToBase64(blob);
            const res = await fetch(apiUrl('/api/assistant/transcribe'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64,
                mimeType: capturedMime,
                spokenLanguage: spokenLang,
              }),
            });

            if (res.status === 503) {
              setVoiceError('Server transcription key is not configured yet. Please type your message or use Chrome speech input.');
              return;
            }

            const data = await res.json();
            if (!res.ok) {
              throw new Error(data?.error || 'Could not transcribe voice clip.');
            }

            const transcript = typeof data?.transcript === 'string' ? data.transcript.trim() : '';
            if (!transcript) {
              setVoiceError('No clear speech was detected. Please try speaking closer to the microphone.');
              return;
            }

            setInputText(transcript);
            void sendMessage(transcript, spokenLang);
          } catch (err) {
            setVoiceError(
              err instanceof Error
                ? err.message
                : 'Could not transcribe audio right now. Please try again or type your message.'
            );
          } finally {
            setIsTranscribing(false);
          }
        };

        mediaRecorderRef.current = recorder;
        setIsListening(true);
        recorder.start(250);

        // Safety cap at 45 seconds so recordings stay small and responsive
        maxRecordTimerRef.current = window.setTimeout(() => {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        }, 45_000);
        return;
      } catch {
        stopMediaStream();
        setIsListening(false);
      }
    }

    // Fallback path: browser Web Speech API
    startWebSpeechFallback();
  };

  const handleClearChat = () => {
    stopActiveAudio();
    setSpeakingMessageId(null);
    setVoiceError(null);
    setMessages([
      {
        id: 'initial-greeting',
        role: 'assistant',
        text: currentLangOption.greeting,
        spokenText: currentLangOption.greeting,
        language: responseLang,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-[#7F416F]">
            Action to Precaution · Your Intelligent Disaster Preparedness Companion
          </p>
          <h1 className="font-display mt-1.5 text-3xl sm:text-[34px] font-bold tracking-[-0.025em] text-[#3A2859]">
            SURAKSHA AI Assistant
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            India-focused preparedness assistant grounded in NDMA, IMD, CWC, INCOIS &amp; MoHFW
            reference guidance. Speak or type in any supported Indian language.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAnswerLength((v) => (v === 'short' ? 'detailed' : 'short'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E7CFE0] text-[#3A2859] font-medium hover:bg-[#F7EBF3] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#7652BA]" />
            {answerLength === 'short' ? 'Short answers' : 'Detailed answers'}
          </button>

          <button
            type="button"
            onClick={() => setAccessibilityMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-medium transition-colors cursor-pointer ${
              accessibilityMode
                ? 'bg-[#F3EEFC] border-[#DED1F6] text-[#7652BA]'
                : 'bg-white border-[#E7CFE0] text-slate-600 hover:bg-[#F7EBF3]'
            }`}
          >
            Elderly / Simple Mode {accessibilityMode ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onOpenLocationPicker}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E7CFE0] text-[#3A2859] font-medium hover:bg-[#F7EBF3] cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#7652BA]" />
            {location.name}
          </button>

          <button
            type="button"
            onClick={() => {
              if (autoSpeak) handleStopSpeaking();
              setAutoSpeak((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-medium transition-colors cursor-pointer ${
              autoSpeak
                ? 'bg-[#FDF0F7] border-[#ECC7DC] text-[#7F416F]'
                : 'bg-white border-[#E7CFE0] text-slate-600 hover:bg-[#F7EBF3]'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            Auto-speak {autoSpeak ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E7CFE0] text-slate-600 hover:text-[#B91C1C] hover:border-[#FECACA] font-medium transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear chat
          </button>
        </div>
      </div>

      {/* Language Bar */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="spoken-lang-select"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5"
          >
            <Mic className="w-3.5 h-3.5 text-[#7652BA]" />
            Language you speak / type
          </label>
          <select
            id="spoken-lang-select"
            value={spokenLang}
            onChange={(e) => setSpokenLang(e.target.value as LanguageCode)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F7EBF3] text-sm font-medium text-[#3A2859] focus:border-[#7652BA] focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} — {lang.nativeName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="response-lang-select"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5"
          >
            <Languages className="w-3.5 h-3.5 text-[#7F416F]" />
            Language for AI reply &amp; voice playback
          </label>
          <select
            id="response-lang-select"
            value={responseLang}
            onChange={(e) => handleChangeResponseLanguage(e.target.value as LanguageCode)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-[#F7EBF3] text-sm font-medium text-[#3A2859] focus:border-[#7652BA] focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name} — {lang.nativeName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isOffline && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 flex items-center justify-between gap-4 text-sm text-[#92400E]">
          <span className="inline-flex items-center gap-2 font-medium">
            <WifiOff className="w-4 h-4 shrink-0" />
            Live AI replies need internet connectivity. Saved emergency contacts and guides stay ready.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('emergency-help')}
            className="text-xs font-semibold underline shrink-0 cursor-pointer"
          >
            Emergency Help
          </button>
        </div>
      )}

      {/* Main Conversational Panel */}
      <div className="rounded-3xl bg-white border border-slate-200 shadow-elevated flex flex-col overflow-hidden min-h-[500px]">
        {/* Chat Messages */}
        <div className="flex-1 p-5 sm:p-7 space-y-5 overflow-y-auto max-h-[520px] bg-[#FEF8FB]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isSpeakingThis = speakingMessageId === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-[#7652BA] text-white rounded-br-md'
                      : msg.isError
                      ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] rounded-bl-md'
                      : 'bg-white border border-slate-200 text-[#0F172A] shadow-sm rounded-bl-md'
                  }`}
                >
                  {msg.isUrgentEmergency && !isUser && (
                    <div className="mb-3 pb-3 border-b border-[#FECACA] bg-[#FEF2F2] -mx-5 -mt-3.5 px-5 pt-3.5 rounded-t-2xl text-[#991B1B]">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <ShieldAlert className="w-4 h-4" />
                        Immediate Safety First
                      </div>
                      {msg.emergencyActionTip && (
                        <p className="text-xs mt-1">{msg.emergencyActionTip}</p>
                      )}
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <a
                          href="tel:112"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
                        >
                          <PhoneCall className="w-3 h-3" />
                          Call 112
                        </a>
                        <button
                          type="button"
                          onClick={() => onNavigate('emergency-help')}
                          className="px-3 py-1.5 rounded-lg bg-white border border-[#FECACA] text-[#991B1B] text-xs font-semibold cursor-pointer"
                        >
                          Open SOS Help
                        </button>
                      </div>
                    </div>
                  )}

                  {msg.answerMode && msg.answerMode !== 'GENERAL' && (
                    <div className="mb-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#F3EEFC] border border-[#DED1F6] text-[10px] font-bold tracking-wide text-[#573691]">
                      {msg.answerMode}
                    </div>
                  )}

                  {msg.translatedUserText && (
                    <p className="text-xs text-slate-500 mb-2 pb-2 border-b border-slate-100">
                      Understood as: &ldquo;{msg.translatedUserText}&rdquo;
                    </p>
                  )}

                  <p className="whitespace-pre-line">{msg.text}</p>

                  {!isUser && !msg.isError && msg.sourceCitations && msg.sourceCitations.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#7F416F]">
                        Grounded Official Reference Sources
                      </p>
                      <div className="grid grid-cols-1 gap-1.5">
                        {msg.sourceCitations.map((cite) => (
                          <a
                            key={cite.id}
                            href={cite.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-start justify-between gap-2 rounded-lg bg-[#FDF2F6] border border-[#E7CFE0] px-2.5 py-1.5 hover:border-[#7652BA]/50 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-[#3A2859] truncate">
                                {cite.title}
                              </p>
                              <p className="text-[10px] text-slate-600 truncate">
                                {cite.publisher} · {cite.section}
                              </p>
                            </div>
                            <ExternalLink className="w-3 h-3 text-[#7652BA] shrink-0 mt-0.5" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-1.5 px-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span className="tabular-nums">{msg.timestamp}</span>
                  {!isUser && !msg.isError && (
                    <>
                      <span aria-hidden="true">·</span>
                      {isSpeakingThis ? (
                        <button
                          type="button"
                          onClick={handleStopSpeaking}
                          className="inline-flex items-center gap-1 text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                        >
                          <Square className="w-3 h-3 fill-current" />
                          Stop speaking
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            void handlePlayMessage(msg);
                          }}
                          className="inline-flex items-center gap-1 text-[#7652BA] font-semibold hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Listen / Replay
                        </button>
                      )}
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(msg.text);
                          setCopiedId(msg.id);
                          window.setTimeout(() => setCopiedId(null), 1800);
                        }}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-[#3A2859] font-medium cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-[#7F416F]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy
                          </>
                        )}
                      </button>
                      {msg.knowledgeConfidence === 'grounded-official' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7F416F] font-medium">Official Reference</span>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl rounded-bl-md bg-white border border-slate-200 px-5 py-3.5 text-sm text-slate-600 inline-flex items-center gap-2.5 shadow-sm">
                <Loader2 className="w-4 h-4 text-[#7652BA] animate-spin" />
                <span>Preparing calm safety guidance...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Helpful Quick Prompts */}
        <div className="px-5 sm:px-6 pt-3 pb-2 bg-white border-t border-slate-100">
          <div className="flex flex-wrap gap-2">
            {currentLangOption.quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSending}
                onClick={() => {
                  void sendMessage(prompt, responseLang);
                }}
                className="text-left px-3 py-1.5 rounded-lg bg-[#EFE0EC] hover:bg-[#F3EEFC] hover:text-[#7652BA] text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Voice / TTS Notices */}
        {(voiceError || ttsWarning) && (
          <div className="px-5 sm:px-6 py-2 bg-[#FFFBEB] border-t border-[#FDE68A] text-xs text-[#92400E]">
            {voiceError || ttsWarning}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(inputText, spokenLang);
          }}
          className="p-4 sm:p-5 bg-white border-t border-slate-200 flex items-center gap-2.5 sm:gap-3"
        >
          <button
            type="button"
            disabled={isTranscribing}
            onClick={() => {
              void handleToggleVoice();
            }}
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-70 ${
              isListening
                ? 'bg-[#DC2626] text-white shadow-[0_0_0_6px_rgba(220,38,38,0.16)] animate-pulse'
                : isTranscribing
                ? 'bg-[#7652BA] text-white'
                : 'bg-[#3A2859] text-white hover:bg-[#4C3572]'
            }`}
            aria-label={
              isTranscribing
                ? 'Transcribing voice'
                : isListening
                ? 'Stop recording and send'
                : 'Tap to speak'
            }
            title={
              isTranscribing
                ? 'Transcribing your voice...'
                : isListening
                ? 'Recording... tap to stop & send'
                : `Speak in ${getLanguageOption(spokenLang).name}`
            }
          >
            {isTranscribing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isListening ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5 text-[#F4CBE0]" />
            )}
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isTranscribing
                ? 'Transcribing your voice...'
                : isListening
                ? `Recording in ${getLanguageOption(spokenLang).name} — tap red mic to stop & send`
                : `Type your question or press the microphone (${getLanguageOption(spokenLang).nativeName})`
            }
            className="flex-1 min-w-0 px-4 py-3.5 rounded-2xl border border-slate-200 bg-[#F7EBF3] text-[15px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#7652BA] focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={isSending || !inputText.trim()}
            className="h-12 px-5 rounded-2xl bg-[#7652BA] text-white font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#6340A3] disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

      <p className="text-xs text-slate-500 text-center leading-relaxed">
        The assistant separates live weather/AQI from DEMO DATA hazard zones. Always follow
        verified official instructions during active emergencies.
      </p>
    </div>
  );
};

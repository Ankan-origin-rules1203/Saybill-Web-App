import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import {
  SpeechRecognitionLike,
  speechOutputService,
  storageService,
  voiceInputService,
} from '../services/integrations';
import { AppLang, SpeechRecognitionLocale } from '../types/saybill';
import { TRANSLATIONS } from '../i18n/translations';

export interface QuickVoiceSample {
  label: string;
  text: string;
  confidence?: number;
  tag: string;
}

export const FEATURED_TEST_CHIPS: QuickVoiceSample[] = [
  {
    label: 'Hinglish Bill',
    tag: 'Hinglish',
    text: 'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
  },
  {
    label: 'Bengali Bill',
    tag: 'Bengali',
    text: 'Ramesh kaku, dui kilo chini ar ek litre shorsher tel, baki te lekho',
  },
  {
    label: 'Direct Udhaar',
    tag: 'Udhaar',
    text: 'Ankan ka khata mein 140 rupaye udhaar',
  },
  {
    label: 'Bengali Baaki',
    tag: 'Balance',
    text: 'Ramesh kaku r baki koto?',
  },
];

export const QUICK_VOICE_SAMPLES: QuickVoiceSample[] = [
  {
    label: 'Ramesh Udhaar Bill + Restock',
    tag: 'Billing',
    text: 'Ramesh uncle, 2 kg sugar, 1 litre mustard oil and 2 packets Parle-G. Add it to udhaar, and note mustard oil is running low.',
  },
  {
    label: 'Bengali Billing (Shorsher Tel)',
    tag: 'Bengali',
    text: 'Ramesh kaku, dui kilo chini ar ek litre shorsher tel, baki te lekho',
  },
  {
    label: 'Bengali Balance Check',
    tag: 'Balance',
    text: 'Ramesh kaku r baki koto?',
  },
  {
    label: 'Check Udhaar (Hinglish)',
    tag: 'Udhaar',
    text: 'Ramesh uncle ka baaki kitna hai?',
  },
  {
    label: 'Log Cash Repayment',
    tag: 'Pay',
    text: 'Ramesh uncle paid 300 rupees cash',
  },
  {
    label: 'Stock Check (Chini)',
    tag: 'Stock',
    text: 'Chini kitna bacha hai?',
  },
  {
    label: 'Add to Restock List',
    tag: 'Restock',
    text: 'Add 5 kg loose dal to restock',
  },
  {
    label: 'Bengali Direct Khata (₹200)',
    tag: 'Udhaar',
    text: 'Ramesh kaku er khata te 200 taka baki',
  },
  {
    label: 'Similar Products ("Tata")',
    tag: 'Clarify',
    text: 'Ramesh uncle, 1 tata',
  },
  {
    label: 'Missing Qty ("sugar")',
    tag: 'Clarify',
    text: 'Ramesh uncle, sugar',
  },
  {
    label: 'Unknown Item ("Kurkure")',
    tag: 'New Item',
    text: '2 packet kurkure',
  },
  {
    label: 'Direct Khata Entry (₹140)',
    tag: 'Udhaar',
    text: 'Ankan ka khata mein 140 rupaye udhaar',
  },
  {
    label: 'Khata + Tata Ti (Hinglish)',
    tag: 'Billing',
    text: 'Ankan Khate Mein Tata Ti Rupayee',
  },
  {
    label: 'Simulate Shop Noise',
    tag: 'Noise',
    text: 'uhh mumble noise',
    confidence: 0.35,
  },
];

interface VoiceCommandBarProps {
  lang: AppLang;
  onSubmitCommand: (
    text: string,
    source: 'mic' | 'wispr_or_text' | 'quick_sample',
    confidence?: number
  ) => void;
  clarificationHint?: string | null;
  lastSpokenTranscript?: string;
  recognitionLocale: SpeechRecognitionLocale;
  isParsing?: boolean;
  autoListenTrigger?: number;
}

export const VoiceCommandBar: React.FC<VoiceCommandBarProps> = ({
  lang,
  onSubmitCommand,
  clarificationHint,
  lastSpokenTranscript,
  recognitionLocale,
  isParsing = false,
  autoListenTrigger = 0,
}) => {
  const t = TRANSLATIONS[lang].voiceBar;
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [showSamples, setShowSamples] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const [, setVoicesVersion] = useState(0);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const isListeningRef = useRef(false);

  const webSpeechSupported = voiceInputService.isWebSpeechSupported();
  const isMicDisabled = !webSpeechSupported || micPermissionDenied;

  useEffect(() => {
    return speechOutputService.onVoicesChanged(() => setVoicesVersion((v) => v + 1));
  }, []);

  const hasGeminiTts = Boolean(storageService.getGeminiApiKey());
  const missingNativeTtsNotice =
    !hasGeminiTts && recognitionLocale === 'bn-IN' && !speechOutputService.hasNativeVoice('bn-IN')
      ? t.noNativeBn
      : !hasGeminiTts && recognitionLocale === 'hi-IN' && !speechOutputService.hasNativeVoice('hi-IN')
      ? t.noNativeHi
      : null;

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    isListeningRef.current = false;
    setIsListening(false);
    setInterimText('');
  };

  const startListening = (silentOnFailure = false) => {
    if (isListeningRef.current) return;
    setMicError(null);

    const rec = voiceInputService.createRecognition(recognitionLocale);
    if (!rec) {
      if (!silentOnFailure) {
        setMicError(t.micUnavailable);
        setShowSamples(true);
        inputRef.current?.focus();
      }
      return;
    }

    recognitionRef.current = rec;
    let finalTranscript = '';
    let finalConfidence = 0.92;

    rec.onresult = (event) => {
      let liveTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i][0];
        if (res) {
          liveTranscript += (liveTranscript ? ' ' : '') + res.transcript;
          if (typeof res.confidence === 'number' && res.confidence > 0) {
            finalConfidence = res.confidence;
          }
        }
      }
      finalTranscript = liveTranscript;
      setInterimText(liveTranscript);
      setInputText(liveTranscript);
    };

    rec.onerror = (event) => {
      isListeningRef.current = false;
      setIsListening(false);
      setInterimText('');
      if (event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setMicPermissionDenied(true);
        setMicError(t.micBlocked);
      } else if (event.error === 'no-speech') {
        if (!silentOnFailure) {
          onSubmitCommand('', 'mic', 0.25);
        }
      } else if (!silentOnFailure) {
        setMicError(`Voice capture error (${event.error}). Try Quick-Test Samples or type below.`);
      }
    };

    rec.onend = () => {
      isListeningRef.current = false;
      setIsListening(false);
      setInterimText('');
      if (finalTranscript.trim()) {
        onSubmitCommand(finalTranscript.trim(), 'mic', finalConfidence);
        setInputText('');
      }
    };

    try {
      isListeningRef.current = true;
      setIsListening(true);
      rec.start();
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
      if (!silentOnFailure) {
        setMicError('Could not start microphone. Type a command or use Quick-Test Samples.');
      }
    }
  };

  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;

  // Automatically switch on mic when confirmation/clarification prompt finishes speaking
  useEffect(() => {
    if (autoListenTrigger > 0 && !isListeningRef.current && !isMicDisabled) {
      startListeningRef.current(true);
    }
  }, [autoListenTrigger, isMicDisabled]);

  const toggleMic = () => {
    if (isListening) {
      stopListening();
      return;
    }
    startListening(false);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) return;
    onSubmitCommand(trimmed, 'wispr_or_text', 0.95);
    setInputText('');
    setMicError(null);
  };

  return (
    <div className="bg-white/95 backdrop-blur-md border-t border-[#E6DFD1] px-3 pt-2.5 pb-2 shadow-[0_-6px_20px_rgba(20,83,45,0.08)]">
      {/* Quick-Test Voice Samples Drawer */}
      {showSamples && (
        <div className="mb-2.5 rounded-2xl border border-[#DCE7DD] bg-[#F7FAF7] p-2.5 max-h-56 overflow-y-auto">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#14532D] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {t.samplesHeading}
            </span>
            <button
              type="button"
              onClick={() => setShowSamples(false)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 px-2 py-0.5"
            >
              {t.hide}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_VOICE_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setShowSamples(false);
                  setMicError(null);
                  onSubmitCommand(sample.text, 'quick_sample', sample.confidence ?? 0.95);
                }}
                className={`text-left rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition active:scale-95 ${
                  sample.tag === 'Noise' || sample.tag === 'Clarify' || sample.tag === 'New Item'
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : 'bg-white border-[#CFE0D2] text-[#14532D] hover:bg-emerald-50'
                }`}
              >
                <span className="opacity-70 mr-1">[{sample.tag}]</span>
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clarification Hint Banner */}
      {clarificationHint && (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900">
          <Volume2 className="w-4 h-4 shrink-0 text-amber-700" />
          <span>{clarificationHint}</span>
        </div>
      )}

      {/* Graceful No-Mic / Non-Chrome Fallback Banner */}
      {isMicDisabled ? (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{!webSpeechSupported ? t.micUnavailable : t.micBlocked}</span>
        </div>
      ) : (
        micError && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs text-amber-900">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              {micError}
            </span>
            <button
              type="button"
              onClick={() => setMicError(null)}
              className="font-bold underline shrink-0"
            >
              OK
            </button>
          </div>
        )
      )}

      {/* 4 Featured Quick-Test Chips (localized to active language) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-1 no-scrollbar">
        {t.chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => {
              setShowSamples(false);
              setMicError(null);
              onSubmitCommand(chip.text, 'quick_sample', 0.95);
            }}
            className="shrink-0 rounded-full border border-[#CFE0D2] bg-[#F4FAF5] px-2.5 py-1 text-[11px] font-bold text-[#14532D] hover:bg-[#E2F2E5] active:scale-95"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Status strip + Voice Ready + Quick Samples */}
      <div className="flex items-center justify-between gap-1.5 mb-1.5 px-0.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span
            title={t.voiceTooltip}
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-stone-100 border border-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-700 cursor-help"
          >
            <Mic className="w-3 h-3 text-[#15803D]" />
            {t.voiceReady}
          </span>
          <span className="truncate text-[11px] font-medium text-stone-500">
            {isParsing
              ? t.parsing
              : isListening
              ? interimText
                ? `${t.hearing}: "${interimText}"`
                : `${t.listening} (${recognitionLocale})...`
              : lastSpokenTranscript
              ? `"${lastSpokenTranscript}"`
              : t.pressEnter}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowSamples((s) => !s)}
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#E8F3EB] px-2.5 py-1 text-[11px] font-bold text-[#14532D] hover:bg-[#D4EBD9]"
          >
            <Sparkles className="w-3 h-3" />
            {t.allSamples}
            {showSamples ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Live Command Bar + Prominent Oversized Mic Button */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                const trimmed = inputText.trim();
                if (trimmed) {
                  onSubmitCommand(trimmed, 'wispr_or_text', 0.95);
                  setInputText('');
                  setMicError(null);
                }
              }
            }}
            placeholder={clarificationHint ? t.clarifyPlaceholder : t.placeholder}
            aria-label="Voice or text command input"
            className="w-full rounded-2xl border-2 border-[#D4DDD6] bg-[#FAF8F4] pl-3.5 pr-11 py-2.5 text-base text-[#1A241E] placeholder:text-stone-400 focus:border-[#15803D] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            aria-label="Submit command"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl bg-[#14532D] p-2 text-white disabled:opacity-30 active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Oversized Prominent Mic Button */}
        <div className="relative shrink-0">
          {isListening && !isMicDisabled && (
            <span className="absolute inset-0 rounded-full bg-red-500 animate-mic-pulse" />
          )}
          <button
            type="button"
            onClick={toggleMic}
            disabled={isMicDisabled}
            aria-label={
              isMicDisabled
                ? 'Microphone unavailable'
                : isListening
                ? 'Stop listening'
                : 'Start voice command'
            }
            title={
              isMicDisabled
                ? !webSpeechSupported
                  ? t.micUnavailable
                  : t.micBlocked
                : 'Tap to speak (Web Speech API)'
            }
            className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition ${
              isMicDisabled
                ? 'bg-stone-300 text-stone-500 ring-2 ring-stone-200 cursor-not-allowed opacity-80'
                : isListening
                ? 'bg-red-600 text-white ring-4 ring-red-200 active:scale-95'
                : 'bg-[#14532D] text-white hover:bg-[#166534] ring-4 ring-emerald-100 active:scale-95'
            }`}
          >
            {isMicDisabled || isListening ? (
              <MicOff className="w-6 h-6" />
            ) : (
              <Mic className="w-6 h-6" />
            )}
          </button>
        </div>
      </form>
      {/* Muted notice when browser lacks native bn-IN / hi-IN TTS voice */}
      {missingNativeTtsNotice && (
        <p className="mt-1 px-1 text-[10px] font-medium text-stone-500">
          {missingNativeTtsNotice}
        </p>
      )}
    </div>
  );
};

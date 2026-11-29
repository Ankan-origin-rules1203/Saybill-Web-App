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
  onSelectLanguage: (lang: AppLang) => void;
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
  onSelectLanguage,
  onSubmitCommand,
  clarificationHint,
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

  const activeLangShort = lang === 'hi' ? 'HI' : lang === 'bn' ? 'BN' : 'EN';
  const hasTypedText = Boolean(inputText.trim());

  return (
    <div className="bg-white/95 backdrop-blur-md border-t border-[#E6DFD1] px-3 pt-2.5 pb-3 shadow-[0_-6px_20px_rgba(20,83,45,0.08)]">
      {/* Clarification Hint Banner */}
      {clarificationHint && (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900">
          <Volume2 className="w-4 h-4 shrink-0 text-amber-700" />
          <span>{clarificationHint}</span>
        </div>
      )}

      {/* Conditional Status Strip: ONLY when actively listening/parsing OR mic unsupported/blocked */}
      {isMicDisabled ? (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs font-semibold text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{!webSpeechSupported ? t.micUnavailable : t.micBlocked}</span>
        </div>
      ) : micError ? (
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
      ) : (isListening || isParsing) ? (
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-emerald-50/90 border border-[#CFE0D2] px-3 py-1.5 text-xs font-semibold text-[#14532D]">
          <span
            className={`h-2.5 w-2.5 rounded-full shrink-0 ${
              isListening ? 'bg-red-500 animate-pulse' : 'bg-[#15803D] animate-pulse'
            }`}
          />
          <span className="truncate">
            {isParsing
              ? t.parsing
              : interimText
              ? `"${interimText}"`
              : `${t.listening} (${activeLangShort})...`}
          </span>
        </div>
      ) : null}

      {/* Top Compact Bar: 1-Tap Quick Language Switcher (EN / हिं / বাং) + ✨ Samples Toggle */}
      <div className="flex items-center justify-between gap-2 mb-2 px-0.5">
        <div
          className="inline-flex items-center rounded-full border border-[#CFE0D2] bg-[#F7FAF7] p-0.5"
          role="group"
          aria-label="Quick language switcher"
        >
          {(
            [
              { id: 'en' as AppLang, label: 'EN' },
              { id: 'hi' as AppLang, label: 'हिं' },
              { id: 'bn' as AppLang, label: 'বাং' },
            ] as const
          ).map((opt) => {
            const active = lang === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectLanguage(opt.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold transition ${
                  active
                    ? 'bg-[#14532D] text-white shadow-sm'
                    : 'text-stone-600 hover:text-[#14532D]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowSamples((s) => !s)}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
            showSamples
              ? 'bg-[#14532D] text-white'
              : 'bg-[#E8F3EB] text-[#14532D] hover:bg-[#D4EBD9]'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          <span>{t.allSamples}</span>
          {showSamples ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
        </button>
      </div>

      {/* Collapsible Horizontal Row of Sample Chips */}
      {showSamples && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 mb-2 no-scrollbar">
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
          {QUICK_VOICE_SAMPLES.slice(4).map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setShowSamples(false);
                setMicError(null);
                onSubmitCommand(sample.text, 'quick_sample', sample.confidence ?? 0.95);
              }}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold active:scale-95 ${
                sample.tag === 'Noise' || sample.tag === 'Clarify' || sample.tag === 'New Item'
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-[#CFE0D2] bg-white text-[#14532D] hover:bg-[#E2F2E5]'
              }`}
            >
              {sample.label}
            </button>
          ))}
        </div>
      )}

      {/* Live Command Bar + Prominent Oversized Mic Button */}
      <form onSubmit={handleFormSubmit} className="flex items-center gap-2.5 py-0.5">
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
            disabled={!hasTypedText}
            aria-label="Submit command"
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl p-2 transition ${
              hasTypedText
                ? 'bg-[#14532D] text-white hover:bg-[#166534] active:scale-95'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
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

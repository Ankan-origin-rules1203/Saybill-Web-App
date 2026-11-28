import React from 'react';
import { Store } from 'lucide-react';
import { AppLang } from '../types/saybill';
import { TRANSLATIONS } from '../i18n/translations';

interface LanguageOnboardingModalProps {
  onSelectLanguage: (lang: AppLang) => void;
}

export const LanguageOnboardingModal: React.FC<LanguageOnboardingModalProps> = ({
  onSelectLanguage,
}) => {
  const t = TRANSLATIONS.en.onboarding;

  const options: Array<{
    lang: AppLang;
    badge: string;
    title: string;
    desc: string;
  }> = [
    {
      lang: 'en',
      badge: 'EN',
      title: t.englishTitle,
      desc: t.englishDesc,
    },
    {
      lang: 'hi',
      badge: 'हि',
      title: t.hindiTitle,
      desc: t.hindiDesc,
    },
    {
      lang: 'bn',
      badge: 'বাং',
      title: t.bengaliTitle,
      desc: t.bengaliDesc,
    },
  ];

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-center bg-[#F6F2EA] p-5 overflow-y-auto">
      <div className="mx-auto w-full max-w-sm space-y-6">
        {/* SayBill Brand Header */}
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#14532D] text-white shadow-lg">
            <Store className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#14532D]">SayBill</h1>
            <p className="mt-2 text-sm font-semibold text-stone-600 leading-relaxed">
              {t.subtitle}
            </p>
          </div>
        </div>

        {/* 3 Large High-Contrast Language Cards */}
        <div className="space-y-3">
          {options.map((opt) => (
            <button
              key={opt.lang}
              type="button"
              onClick={() => onSelectLanguage(opt.lang)}
              className="w-full flex items-center gap-4 rounded-3xl border-2 border-[#D4DDD6] bg-white p-4 text-left shadow-sm hover:border-[#14532D] hover:bg-[#F3FAF5] active:scale-[0.98] transition"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#14532D] text-lg font-extrabold text-white shadow-sm">
                {opt.badge}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-extrabold text-[#1A241E] leading-snug">{opt.title}</p>
                <p className="text-sm font-medium text-stone-600 mt-0.5 leading-snug">
                  {opt.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface LoadingScreenProps {
  isError?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  hasOfflineFallback?: boolean;
  onUseOfflineCache?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  isError = false,
  errorMessage = null,
  onRetry,
  hasOfflineFallback = false,
  onUseOfflineCache,
}) => {
  const { isRTL, logoUrl } = useLanguage();

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className="fixed inset-0 z-[100] bg-[#0b0b0b] text-white flex flex-col items-center justify-center px-6 select-none overflow-hidden"
    >
      {/* Subtle ambient crimson glow matching site identity */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] bg-[#E50914]/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
        {/* Brand Logo Mark */}
        <div className="relative mb-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#121212] border border-neutral-800 shadow-[0_0_40px_rgba(229,9,20,0.18)] flex items-center justify-center p-3">
            <img
              src={logoUrl}
              alt={isRTL ? 'كوتش عمر العطار' : 'Coach Omar Elattar'}
              className={`w-full h-full object-contain ${!isError ? 'animate-pulse' : ''}`}
            />
          </div>
          {!isError && (
            <div className="absolute -inset-1.5 rounded-[1.15rem] border border-[#E50914]/35 animate-ping pointer-events-none [animation-duration:2.2s]" />
          )}
        </div>

        {/* Brand Name */}
        <div className="flex items-center justify-center gap-2.5 mb-2">
          <span className="w-2 h-6 rounded-sm bg-[#E50914] shadow-[0_0_12px_rgba(229,9,20,0.65)] shrink-0" />
          <h1 className="font-heading font-black text-2xl sm:text-3xl tracking-wider uppercase text-white">
            {isRTL ? 'كوتش عمر العطار' : 'COACH OMAR ELATTAR'}
          </h1>
        </div>

        {isError ? (
          <div className="mt-5 w-full bg-[#121212]/95 border border-[#E50914]/40 rounded-xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#E50914]/15 border border-[#E50914]/40 mx-auto">
              <AlertTriangle className="w-5 h-5 text-[#E50914]" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-heading font-black text-lg sm:text-xl text-white uppercase tracking-wide">
                {isRTL ? 'تعذر تحميل أحدث البيانات' : 'Unable to Load Latest Data'}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {isRTL
                  ? 'حدث مشكلة أثناء الاتصال بقاعدة البيانات. تأكد من اتصالك بالإنترنت ثم أعد المحاولة لعرض أحدث نسخة محفوظة.'
                  : 'We could not connect to the database to fetch the latest saved content. Please check your connection and try again.'}
              </p>
              {errorMessage && (
                <p className="text-[11px] text-neutral-500 font-mono break-words pt-1" dir="ltr">
                  {errorMessage}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#FF1F2D] active:scale-95 text-white font-heading font-black text-sm sm:text-base tracking-wider uppercase px-6 py-3 rounded-sm transition-all shadow-[0_0_20px_rgba(229,9,20,0.4)] cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{isRTL ? 'إعادة المحاولة' : 'Retry'}</span>
                </button>
              )}

              {hasOfflineFallback && onUseOfflineCache && (
                <button
                  type="button"
                  onClick={onUseOfflineCache}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 font-heading font-bold text-xs sm:text-sm tracking-wider uppercase px-5 py-3 rounded-sm transition-colors cursor-pointer"
                >
                  <span>{isRTL ? 'عرض النسخة المحفوظة محلياً' : 'View Saved Offline Copy'}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 w-56 sm:w-64 space-y-3">
            {/* Sleek Progress Track */}
            <div className="w-full h-1 bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full w-1/2 bg-gradient-to-r from-[#B91C1C] via-[#E50914] to-[#FF4D57] rounded-full animate-loading-bar" />
            </div>

            <p className="text-[11px] sm:text-xs font-semibold tracking-widest uppercase text-neutral-400">
              {isRTL ? 'جارٍ تحميل أحدث البيانات...' : 'Loading latest content...'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

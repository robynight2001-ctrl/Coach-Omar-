import React from 'react';
import { ChevronDown, ShieldCheck, Award } from 'lucide-react';
import { HeroData } from '../types/fitness';
import { useLanguage } from '../context/LanguageContext';
import { replaceLegacyBrandText } from '../lib/whatsapp';

interface HeroSectionProps {
  data: HeroData;
  onJoinClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ data, onJoinClick }) => {
  const { t, isRTL } = useLanguage();

  const scrollToNext = () => {
    const target = document.querySelector('#about-coach') || document.querySelector('#membership-plans');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const rawMainTitle = data.mainTitle || t.hero.mainTitle;
  const heroCoachName = replaceLegacyBrandText(rawMainTitle);

  const rawBadge = (data.badge || t.hero.badge || '').trim();
  const displayBadge =
    /^elite\s+online\s*&\s*in-person\s+coaching$/i.test(rawBadge) ||
    rawBadge === 'تدريب احترافي أونلاين وحضوري' ||
    rawBadge === 'تدريب أونلاين وحضوري احترافي'
      ? ''
      : rawBadge;

  const currentOverlayDarkness = data.overlayDarkness ?? 0;

  return (
    <section className="relative min-h-[90vh] sm:min-h-screen w-full flex items-center justify-center overflow-hidden bg-black pt-24 pb-16 sm:pt-28 sm:pb-20">
      {/* Background Media (Image or Video) with Dark Atmosphere */}
      <div className="absolute inset-0 z-0">
        {data.mediaUrl ? (
          data.mediaType === 'video' ? (
            <video
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover object-center"
              src={data.mediaUrl}
            />
          ) : (
            <img
              src={data.mediaUrl}
              alt="Coach Omar Elattar Fitness"
              className="w-full h-full object-cover object-center sm:object-top transform scale-105 transition-transform duration-1000 ease-out"
            />
          )
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-neutral-950 via-[#0b0b0b] to-[#0b0b0b]" />
        )}

        {/* Dynamic Dark Overlay for Background Image/Video Controlled via Admin */}
        <div
          className="absolute inset-0 bg-black transition-opacity duration-200"
          style={{ opacity: Math.max(0.35, currentOverlayDarkness / 100) }}
        />
        {/* Subtle Vignette & Gradient */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-transparent to-black/75 pointer-events-none transition-opacity duration-200"
          style={{ opacity: Math.max(0.65, Math.min(1, currentOverlayDarkness / 60)) }}
        />
        {currentOverlayDarkness > 0 && (
          <div
            className="absolute inset-0 bg-radial from-transparent via-black/40 to-black/90 pointer-events-none transition-opacity duration-200"
            style={{ opacity: Math.min(1, currentOverlayDarkness / 60) }}
          />
        )}

        {/* Subtle dynamic grid pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />
      </div>

      {/* Main Content Box */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center justify-center w-full">
        {/* Badge (hidden when empty) */}
        {displayBadge && (
          <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-neutral-900/90 border border-[#E50914]/45 text-[#FF4D57] text-[11px] sm:text-sm font-bold tracking-wider sm:tracking-widest uppercase mb-5 sm:mb-8 shadow-[0_0_15px_rgba(229,9,20,0.2)] max-w-full">
            <span className="w-2 h-2 rounded-full bg-[#E50914] animate-ping shrink-0" />
            <span className="truncate">{displayBadge}</span>
          </div>
        )}

        {/* Coach Name Subheading */}
        <p className="font-heading font-bold text-lg sm:text-2xl md:text-3xl text-neutral-200 tracking-widest uppercase mb-2 px-2">
          {heroCoachName}
        </p>

        {/* Core Main Highlight Text */}
        <h1 className="font-heading font-black text-4xl xs:text-5xl sm:text-7xl md:text-8xl lg:text-9xl text-white tracking-tight uppercase leading-[0.95] sm:leading-[0.88] my-2 sm:my-3 select-none break-words max-w-full">
          <span className="text-[#E50914] drop-shadow-[0_0_28px_rgba(229,9,20,0.5)]">
            {data.highlightText || t.hero.highlightText}
          </span>
        </h1>

        {/* Subtitle / Ethos Statement */}
        <p className="max-w-2xl mx-auto text-xs sm:text-sm md:text-base font-semibold text-neutral-200 tracking-wider uppercase mt-4 mb-8 sm:mb-10 px-2 leading-relaxed">
          {data.subheadline || t.hero.subheadline}
        </p>

        {/* Large Prominent Red CTA Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-sm sm:max-w-none">
          <button
            onClick={onJoinClick}
            className="w-full sm:w-auto sm:min-w-[280px] bg-[#E50914] hover:bg-[#FF1F2D] active:scale-[0.98] text-white font-heading font-black text-xl sm:text-2xl md:text-3xl py-3.5 sm:py-5 px-7 sm:px-12 rounded-sm uppercase tracking-widest transition-all duration-200 shadow-[0_0_25px_rgba(229,9,20,0.5)] hover:shadow-[0_0_40px_rgba(229,9,20,0.75)] cursor-pointer group flex items-center justify-center gap-3"
          >
            <span>{data.buttonText || t.hero.buttonText}</span>
            <span className={`text-xl sm:text-2xl transform transition-transform duration-200 ${isRTL ? 'group-hover:-translate-x-1.5' : 'group-hover:translate-x-1.5'}`}>
              {isRTL ? '←' : '→'}
            </span>
          </button>
        </div>

        {/* Trust Badges */}
        <div className="mt-9 sm:mt-14 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-10 text-neutral-300 text-xs sm:text-sm font-medium tracking-wide">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#E50914] shrink-0" />
            <span className="uppercase tracking-wider font-semibold">{t.hero.tailoredBadge}</span>
          </div>
          <div className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-neutral-700" />
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#E50914] shrink-0" />
            <span className="uppercase tracking-wider font-semibold">{t.hero.guaranteedBadge}</span>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Down Indicator */}
      <button
        onClick={scrollToNext}
        className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 text-neutral-400 hover:text-[#E50914] transition-colors p-2 cursor-pointer animate-bounce"
        aria-label="Scroll to next section"
      >
        <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7" />
      </button>
    </section>
  );
};

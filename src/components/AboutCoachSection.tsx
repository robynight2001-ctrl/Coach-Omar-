import React from 'react';
import { CheckCircle2, Award, Zap, Flame } from 'lucide-react';
import { AboutCoachData } from '../types/fitness';
import { useLanguage } from '../context/LanguageContext';
import { replaceLegacyBrandText } from '../lib/whatsapp';

interface AboutCoachSectionProps {
  data: AboutCoachData;
  onJoinClick: () => void;
}

export const AboutCoachSection: React.FC<AboutCoachSectionProps> = ({ data, onJoinClick }) => {
  const { t, isRTL } = useLanguage();

  const coachPhotoSrc =
    data.primaryPhoto ||
    data.primaryImage ||
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1200&auto=format&fit=crop';

  const secondaryPhotoSrc = data.secondaryPhoto || data.secondaryImage;
  const rawCoachName = data.coachName || t.about.coachName;
  const coachDisplayName = replaceLegacyBrandText(rawCoachName);

  const rawParagraphs =
    data.paragraphs && data.paragraphs.length > 0
      ? data.paragraphs
      : data.bioParagraph1 || data.bioParagraph2
      ? ([data.bioParagraph1, data.bioParagraph2].filter(Boolean) as string[])
      : t.about.paragraphs;

  const displayParagraphs = rawParagraphs.map((p) => replaceLegacyBrandText(p));

  const displayCredentials =
    data.credentials && data.credentials.length > 0 ? data.credentials : t.about.credentials;

  const displayStats = data.stats && data.stats.length > 0 ? data.stats : t.about.stats;

  return (
    <section id="about-coach" className="relative py-16 sm:py-24 lg:py-28 bg-[#0e0e0e] border-t border-b border-neutral-800/80 overflow-hidden scroll-mt-16">
      {/* Subtle background decoration */}
      <div className="absolute top-0 right-0 w-72 sm:w-96 h-72 sm:h-96 bg-[#E50914]/6 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-72 sm:w-96 h-72 sm:h-96 bg-[#E50914]/6 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 lg:mb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-neutral-900 border border-neutral-800 text-[#E50914] text-xs font-bold tracking-widest uppercase mb-3 rounded-full">
            <Flame className="w-3.5 h-3.5 text-[#E50914]" />
            <span>{t.about.badge}</span>
          </div>
          <h2 className="font-heading font-black text-3xl sm:text-5xl md:text-6xl text-white tracking-tight uppercase leading-tight">
            {replaceLegacyBrandText(data.sectionTitle || t.about.sectionTitle)}
          </h2>
          <p className="font-heading text-xs sm:text-base md:text-lg text-[#E50914] font-bold tracking-widest uppercase mt-2">
            {data.subtitle || t.about.subtitle}
          </p>
          <div className="w-20 h-1 bg-[#E50914] mx-auto mt-4" />
        </div>

        {/* 2-Column Responsive Layout: Visual + Story/Credentials */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Coach Photo Gallery / Visual Card */}
          <div className="lg:col-span-5 relative px-2 sm:px-4 lg:px-0">
            <div className="relative group mx-auto max-w-sm sm:max-w-md lg:max-w-none">
              {/* Geometric Red Frame Accent */}
              <div className={`absolute -top-2.5 sm:-top-3 ${isRTL ? '-right-2.5 sm:-right-3' : '-left-2.5 sm:-left-3'} w-full h-full border-2 border-[#E50914] rounded-sm pointer-events-none transition-transform duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1`} />

              {/* Primary Image Container */}
              <div className="relative z-10 bg-neutral-900 overflow-hidden rounded-sm shadow-2xl aspect-[4/5]">
                <img
                  src={coachPhotoSrc}
                  alt={coachDisplayName}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (target.src !== 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1200&auto=format&fit=crop') {
                      target.src = 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1200&auto=format&fit=crop';
                    }
                  }}
                  className="w-full h-full object-cover object-center filter grayscale-[15%] contrast-110 group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent pointer-events-none" />

                {/* Bottom Photo Overlay Tag */}
                <div className="absolute bottom-3 sm:bottom-4 left-3 sm:left-4 right-3 sm:right-4 bg-black/85 backdrop-blur-sm border border-neutral-800 p-3 sm:p-3.5 rounded-sm flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-heading font-black text-base sm:text-lg text-white uppercase tracking-wider truncate">
                      {coachDisplayName}
                    </p>
                    <p className="text-[10px] sm:text-[11px] font-bold tracking-widest text-[#E50914] uppercase truncate">
                      {data.coachTitle || t.about.tagCoach}
                    </p>
                  </div>
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-[#E50914] flex items-center justify-center rounded-sm text-white font-black shrink-0">
                    <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                  </div>
                </div>
              </div>

              {/* Secondary floating thumbnail on large screens */}
              {secondaryPhotoSrc && (
                <div className={`hidden xl:block absolute -bottom-6 ${isRTL ? '-left-6' : '-right-6'} z-20 w-36 h-44 bg-black p-1 rounded-sm border-2 border-neutral-700 shadow-2xl overflow-hidden`}>
                  <img
                    src={secondaryPhotoSrc}
                    alt="Coaching session"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (target.src !== 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=800&auto=format&fit=crop') {
                        target.src = 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=800&auto=format&fit=crop';
                      }
                    }}
                    className="w-full h-full object-cover rounded-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Coach Bio, Ethos & Credentials */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            {/* Bio Paragraphs */}
            <div className="space-y-4 text-neutral-300 text-sm sm:text-base leading-relaxed">
              {displayParagraphs.map((p, idx) => (
                <p key={idx} className="font-normal">
                  {p}
                </p>
              ))}
            </div>

            {/* Credentials / Highlights Checklist */}
            <div className="bg-neutral-900/90 border border-neutral-800 p-4 sm:p-6 rounded-sm space-y-3 my-2">
              <p className="font-heading font-bold text-xs sm:text-sm tracking-widest text-[#E50914] uppercase flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E50914] shrink-0" />
                <span>{t.about.qualificationsTitle}</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {displayCredentials.map((cred, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-200 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-[#E50914] shrink-0 mt-0.5" />
                    <span>{cred}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {displayStats.map((stat, idx) => (
                <div
                  key={idx}
                  className="bg-black border border-neutral-800/90 p-3 sm:p-4 rounded-sm text-center hover:border-[#E50914]/60 transition-colors"
                >
                  <p className="font-heading font-black text-2xl sm:text-3xl text-[#E50914] tracking-tight">
                    {stat.value}
                  </p>
                  <p className="text-[10px] sm:text-xs font-semibold text-neutral-400 uppercase tracking-wider mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA action */}
            <div className="pt-3 flex flex-col sm:flex-row items-center gap-4">
              <button
                onClick={onJoinClick}
                className="w-full sm:w-auto bg-[#E50914] hover:bg-[#FF1F2D] active:scale-98 text-white font-heading font-black text-lg sm:text-xl py-3.5 px-8 rounded-sm uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(229,9,20,0.35)] hover:shadow-[0_0_30px_rgba(229,9,20,0.55)] cursor-pointer"
              >
                {t.about.trainBtn}
              </button>
              <a
                href="#calorie-calculator"
                className="text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-white transition-colors text-center"
              >
                {t.about.learnHow}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

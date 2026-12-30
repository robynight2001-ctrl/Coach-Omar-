import React, { useState, useEffect } from 'react';
import { Menu, X, Globe } from 'lucide-react';
import { SiteConfig } from '../types/fitness';
import { useLanguage } from '../context/LanguageContext';

interface NavbarProps {
  config: SiteConfig;
  onOpenCheckout: (planId?: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCheckout }) => {
  const { language, toggleLanguage, t, logoUrl } = useLanguage();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 30);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { label: t.nav.about, href: '#about-coach' },
    { label: t.nav.howTo, href: '#calorie-calculator' },
    { label: t.nav.memberships, href: '#membership-plans' },
    { label: t.nav.transformations || t.nav.whyUs, href: '#transformations' },
    { label: t.nav.contact, href: '#get-in-touch' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#090909]/95 backdrop-blur-md border-b border-[#222222] py-2.5 sm:py-3 shadow-2xl'
          : 'bg-gradient-to-b from-[#000000]/95 via-[#000000]/70 to-transparent py-3.5 sm:py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <a
          href="#"
          className="flex items-center gap-2 sm:gap-2.5 group select-none min-w-0"
          title={language === 'ar' ? 'كوتش عمر العطار' : 'Coach Omar Elattar'}
        >
          <img
            src={logoUrl}
            alt={language === 'ar' ? 'شعار كوتش عمر العطار' : 'Coach Omar Elattar Logo'}
            className="h-9 sm:h-11 md:h-12 w-auto max-w-[110px] sm:max-w-[130px] object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-heading font-black text-base sm:text-xl md:text-2xl xl:text-[26px] text-white tracking-wide uppercase truncate">
            {language === 'ar' ? 'كوتش عمر العطار' : 'Coach Omar Elattar'}
          </span>
        </a>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-5 xl:gap-7 shrink-0">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="text-xs xl:text-sm font-bold tracking-wider text-neutral-300 hover:text-[#E50914] transition-colors uppercase whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Action Zone: Language Switcher Button + Join CTA Button */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Globe Language Switcher Button */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-sm border border-neutral-700 bg-neutral-900/90 text-neutral-200 hover:text-white hover:bg-[#E50914] hover:border-[#E50914] transition-all focus-visible:outline-2 focus-visible:outline-[#E50914] cursor-pointer shadow-md group"
            title={t.nav.switchLangTooltip}
            aria-label={t.nav.switchLangTooltip}
          >
            <Globe className="w-4 h-4 text-[#E50914] group-hover:text-white transition-colors shrink-0" />
            <span className="text-[11px] sm:text-xs font-heading font-black uppercase tracking-wider">
              {t.nav.currentLangDisplay}
            </span>
          </button>

          {/* Join Today Button */}
          <button
            onClick={() => onOpenCheckout()}
            className="hidden sm:inline-flex items-center justify-center bg-[#E50914] hover:bg-[#FF1F2D] active:scale-95 text-white font-heading font-extrabold text-sm md:text-base tracking-wider uppercase px-4 md:px-5 py-2 md:py-2.5 rounded-sm transition-all shadow-[0_0_15px_rgba(229,9,20,0.35)] hover:shadow-[0_0_24px_rgba(229,9,20,0.55)] whitespace-nowrap cursor-pointer"
          >
            {t.nav.joinToday}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-md border border-neutral-800 bg-neutral-900 text-white hover:text-[#E50914] hover:border-[#E50914]/50 transition-colors cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0e0e0e] border-b border-neutral-800 px-4 sm:px-5 pt-3 pb-5 mt-2.5 space-y-3 shadow-2xl">
          <div className="flex items-center gap-2.5 px-2 pb-2.5 border-b border-neutral-800/80">
            <img
              src={logoUrl}
              alt={language === 'ar' ? 'شعار كوتش عمر العطار' : 'Coach Omar Elattar Logo'}
              className="h-9 w-auto object-contain shrink-0"
            />
            <span className="font-heading font-black text-base text-white tracking-wide uppercase truncate">
              {language === 'ar' ? 'كوتش عمر العطار' : 'Coach Omar Elattar'}
            </span>
          </div>
          <div className="flex flex-col space-y-1.5">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="text-sm font-bold tracking-wider text-neutral-200 hover:text-[#E50914] hover:bg-neutral-900/80 px-3 py-2.5 rounded-md transition-colors uppercase"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t border-neutral-800/80 flex flex-col gap-2.5">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCheckout();
              }}
              className="w-full bg-[#E50914] hover:bg-[#FF1F2D] text-white font-heading font-black text-lg py-3 rounded-sm tracking-wider uppercase shadow-[0_0_15px_rgba(229,9,20,0.35)] cursor-pointer"
            >
              {t.nav.joinToday}
            </button>

            <button
              onClick={() => {
                toggleLanguage();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 bg-neutral-900 border border-neutral-700 text-neutral-200 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-wider hover:border-[#E50914] hover:text-[#E50914] cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#E50914]" />
              <span>{language === 'ar' ? 'تغيير اللغة إلى English' : 'Switch Language to العربية'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

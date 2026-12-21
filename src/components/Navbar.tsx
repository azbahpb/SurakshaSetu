import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X, User } from 'lucide-react';
import type { AppPage, UserProfile } from '../types/suraksha';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  userProfile: UserProfile;
  onOpenProfile: () => void;
}

const PRIMARY_NAV_ITEMS: Array<{ id: AppPage; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'risk-map', label: 'Risk Map' },
  { id: 'ai-assistant', label: 'AI Assistant' },
  { id: 'emergency-help', label: 'Emergency' },
  { id: 'family-safety', label: 'Family' },
  { id: 'community', label: 'Community' },
  { id: 'building-preparedness', label: 'Preparedness' },
];

const MORE_NAV_ITEMS: Array<{ id: AppPage; label: string; description: string }> = [
  { id: 'emergency-fund', label: 'My Emergency Fund', description: 'Personal savings tracker & reminders' },
  { id: 'about', label: 'About Us', description: 'Mission, transparency & architecture' },
  { id: 'admin', label: 'Admin Console', description: 'Approval queue & coordinator tools' },
];

const ALL_NAV_ITEMS: Array<{ id: AppPage; label: string }> = [
  ...PRIMARY_NAV_ITEMS.map((item) =>
    item.id === 'building-preparedness'
      ? { id: item.id, label: 'Building Preparedness' }
      : item.id === 'emergency-help'
      ? { id: item.id, label: 'Emergency Help' }
      : item.id === 'family-safety'
      ? { id: item.id, label: 'Family Safety' }
      : item
  ),
  { id: 'emergency-fund', label: 'My Emergency Fund' },
  { id: 'about', label: 'About Us' },
  { id: 'admin', label: 'Admin Console' },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  userProfile,
  onOpenProfile,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = (userProfile.name || 'Guest')
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const isMoreActive = MORE_NAV_ITEMS.some((item) => item.id === currentPage);

  const handleSelect = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
    setMoreOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FFF6FA]/92 backdrop-blur-md border-b border-[#E7CFE0]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-[#7652BA] cursor-pointer"
          aria-label="SurakshaSetu home"
        >
          <BrandMark />
        </button>

        <nav className="hidden xl:flex items-center gap-5" aria-label="Primary navigation">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#3A2859]' : 'text-slate-600 hover:text-[#3A2859]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#7652BA] rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className={`relative inline-flex items-center gap-1 py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isMoreActive ? 'text-[#3A2859]' : 'text-slate-600 hover:text-[#3A2859]'
              }`}
            >
              More
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
              {isMoreActive && (
                <span
                  className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#7652BA] rounded-full"
                  aria-hidden="true"
                />
              )}
            </button>

            {moreOpen && (
              <div className="absolute right-0 mt-3 w-64 rounded-2xl bg-white border border-slate-200 shadow-elevated p-2 z-50">
                {MORE_NAV_ITEMS.map((item) => {
                  const active = currentPage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                        active ? 'bg-[#F3EEFC]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <p className={`text-sm font-semibold ${active ? 'text-[#7652BA]' : 'text-[#3A2859]'}`}>
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.description}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="hidden sm:inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open user profile"
          >
            <span className="w-7 h-7 rounded-full bg-[#3A2859] text-white text-[11px] font-semibold flex items-center justify-center">
              {initials || <User className="w-3.5 h-3.5" />}
            </span>
            <span className="text-[13px] font-medium text-[#0F172A] max-w-[110px] truncate">
              {userProfile.name}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-[#3A2859] hover:bg-slate-50 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden border-t border-slate-200/80 bg-white shadow-elevated">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4">
            <p className="text-xs font-medium text-[#7F416F] mb-3 px-2">
              Action to Precaution.
            </p>
            <nav className="grid grid-cols-1 sm:grid-cols-2 gap-1" aria-label="Mobile navigation">
              {ALL_NAV_ITEMS.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-[15px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F3EEFC] text-[#7652BA]'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-[#3A2859]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 px-2">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenProfile();
                }}
                className="inline-flex items-center gap-2.5 text-sm font-medium text-[#3A2859] hover:text-[#7652BA] cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-[#3A2859] text-white text-xs font-semibold flex items-center justify-center">
                  {initials || <User className="w-4 h-4" />}
                </span>
                <span>{userProfile.name} · Profile &amp; Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

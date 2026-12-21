import React from 'react';
import type { AppPage } from '../types/suraksha';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#0B1B3B] text-slate-300 mt-20">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <BrandMark inverted />
            <p className="mt-3 text-sm font-medium text-[#5EEAD4]">
              Action to Precaution.
            </p>
            <p className="mt-4 text-sm text-slate-300/85 max-w-md leading-relaxed">
              Connecting communities and helping citizens move calmly from environmental awareness
              to timely, practical preparedness.
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase mb-4">
              Platform
            </h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate('home')} className="hover:text-white transition-colors cursor-pointer">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('risk-map')} className="hover:text-white transition-colors cursor-pointer">
                  Risk Map
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('ai-assistant')} className="hover:text-white transition-colors cursor-pointer">
                  AI Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('emergency-help')} className="hover:text-white transition-colors cursor-pointer">
                  Emergency Help
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('family-safety')} className="hover:text-white transition-colors cursor-pointer">
                  Family Safety
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('community')} className="hover:text-white transition-colors cursor-pointer">
                  Community
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('building-preparedness')} className="hover:text-white transition-colors cursor-pointer">
                  Building Preparedness
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('emergency-fund')} className="hover:text-white transition-colors cursor-pointer">
                  My Emergency Fund
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('admin')} className="hover:text-white transition-colors cursor-pointer">
                  Admin Console
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase mb-4">
              Data Transparency
            </h3>
            <p className="text-xs leading-relaxed text-slate-300/80">
              Maps, routes, nearby safe services, geocoding, weather, and air quality use Google
              Maps Platform APIs where enabled (with Open-Meteo fallback if a weather/AQI SKU is
              inactive). Hazard zones, evacuation shelters, building checklists, SMS previews, and
              community seed records are clearly labelled as DEMO DATA.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} SurakshaSetu · Community Safety &amp; Preparedness</p>
          <p>Informational preparedness aid only — call 112 and follow official authorities during active emergencies.</p>
        </div>
      </div>
    </footer>
  );
};

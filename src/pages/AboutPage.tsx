import React from 'react';
import { ArrowRight, Compass, HeartHandshake, Shield, Sparkles, Users } from 'lucide-react';
import type { AppPage } from '../types/suraksha';

interface AboutPageProps {
  onNavigate: (page: AppPage) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="w-full">
      {/* Editorial Hero with generated bridge imagery */}
      <section className="relative bg-[#3A2859] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/about_community_bridge_1797838589467.jpg"
            alt="Illuminated bridge connecting a modern city skyline at dusk"
            className="w-full h-full object-cover opacity-40"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#3A2859] via-[#3A2859]/70 to-[#3A2859]/45" />
        </div>

        <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
          <p className="text-sm font-semibold text-[#F4CBE0] tracking-wide">
            About SurakshaSetu
          </p>
          <h1 className="font-display mt-3 text-[clamp(2.2rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.03em] max-w-3xl [text-wrap:balance]">
            Connecting Communities. Protecting Lives.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
            In Sanskrit and many Indian languages, <em>Setu</em> means a bridge and{' '}
            <em>Suraksha</em> means protection. We built SurakshaSetu to bridge the quiet gap
            between early environmental signals and calm, everyday readiness.
          </p>
        </div>
      </section>

      {/* Central Philosophy Band */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.1em] text-[#7F416F] uppercase">
              Our Central Philosophy
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#3A2859]">
              Action to Precaution
            </h2>
            <p className="text-[16px] leading-[1.72] text-slate-600">
              Most safety tools only speak once a crisis has already arrived. SurakshaSetu reverses
              that habit. Our objective is to help people move calmly from{' '}
              <strong className="text-[#3A2859]">awareness to preparedness</strong>, and from{' '}
              <strong className="text-[#3A2859]">preparedness to appropriate action</strong>.
            </p>
            <p className="text-[15px] leading-[1.72] text-slate-600">
              Whether it is a monsoon underpass beginning to flood, an afternoon heat index peaking
              across a school commute, or particulate pollution drifting through an arterial road,
              quiet timely context protects families far better than alarmist noise.
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden shadow-elevated border border-slate-200 bg-slate-100 aspect-[4/3]">
              <img
                src="/src/assets/images/about_preparedness_team_1797838590799.jpg"
                alt="Community volunteers and planners reviewing a digital city safety map together"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Why It Exists & Problems Addressed */}
      <section className="bg-white border-y border-slate-200/80 py-16 sm:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#3A2859]">
              Built for everyday resilience and major emergencies alike
            </h2>
            <p className="mt-3 text-[15px] text-slate-600 leading-relaxed">
              Environmental risks rarely appear as a single dramatic event. SurakshaSetu unifies
              the signals citizens actually live with every day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {[
              {
                number: '01.',
                icon: Shield,
                title: 'Everyday Environmental Clarity',
                body: 'Flooding, urban waterlogging, extreme heatwaves, prolonged droughts, severe air pollution, and sudden storms are surfaced in plain language without overwhelming charts or panic.',
              },
              {
                number: '02.',
                icon: Compass,
                title: 'Preparedness Over Panic',
                body: 'Every warning pairs clear source attribution with measured, practical precautions—helping households plan routes, hydration, masks, and shelter ahead of time.',
              },
              {
                number: '03.',
                icon: Sparkles,
                title: 'Responsible AI Guidance',
                body: 'AI assists in synthesizing local weather, environmental patterns, and clear preparedness steps. AI assessments are always transparently separated from official warnings.',
              },
              {
                number: '04.',
                icon: Users,
                title: 'Family Coordination',
                body: 'Upcoming phases bring calm check-ins, trusted circle status updates, and offline-ready contact reminders so families know their loved ones are safe.',
              },
              {
                number: '05.',
                icon: HeartHandshake,
                title: 'Neighbour-to-Neighbour Trust',
                body: 'Verified community observations help surface blocked lanes, fallen trees, or waterlogged underpasses faster while distinguishing citizen reports from official alerts.',
              },
              {
                number: '06.',
                icon: Shield,
                title: 'Honest, Transparent Data',
                body: 'SurakshaSetu never invents safety guarantees. Absence of hazard reports is never treated as proof that a location is risk-free, and demonstration data is always clearly marked.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="font-mono text-xs font-semibold text-[#7652BA] tabular-nums">
                      {item.number}
                    </span>
                    <Icon className="w-4 h-4 text-[#7F416F]" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#3A2859]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Calm Action Footer Banner */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="rounded-3xl bg-gradient-to-br from-[#3A2859] to-[#4C3572] text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-elevated">
          <div className="max-w-xl">
            <p className="text-xs font-semibold text-[#F4CBE0]">Explore Phase 1</p>
            <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold tracking-[-0.02em]">
              Check conditions around your neighbourhood today.
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Open the interactive Risk Map or run a quick Location Safety Check before your next
              commute.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('risk-map')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-[#3A2859] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Risk Map
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
};

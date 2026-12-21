import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Droplets,
  Flame,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserPlus,
  Wrench,
} from 'lucide-react';
import type {
  BuildingCheckCategory,
  BuildingCheckItem,
  BuildingInspectionRecord,
  BuildingProfile,
  ChecklistStatus,
} from '../types/suraksha';

interface BuildingPreparednessPageProps {
  building: BuildingProfile;
  onChangeBuilding: (next: BuildingProfile) => void;
  onNotify: (message: string) => void;
  userName: string;
}

const CATEGORIES: BuildingCheckCategory[] = [
  'Fire Safety',
  'Emergency Preparedness',
  'Water & Flood Preparedness',
  'General Safety',
];

const CATEGORY_ICONS: Record<BuildingCheckCategory, React.FC<{ className?: string }>> = {
  'Fire Safety': Flame,
  'Emergency Preparedness': ShieldAlert,
  'Water & Flood Preparedness': Droplets,
  'General Safety': ShieldCheck,
};

const STATUS_META: Record<
  ChecklistStatus,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  functional: {
    label: 'Functional',
    textClass: 'text-[#6F3560]',
    bgClass: 'bg-[#FDECF5]',
    borderClass: 'border-[#EBC3DA]',
  },
  'needs-attention': {
    label: 'Needs Attention',
    textClass: 'text-[#B45309]',
    bgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
  },
  pending: {
    label: 'Pending Review',
    textClass: 'text-[#7652BA]',
    bgClass: 'bg-[#F3EEFC]',
    borderClass: 'border-[#DED1F6]',
  },
  unavailable: {
    label: 'Unavailable / Issue',
    textClass: 'text-[#B91C1C]',
    bgClass: 'bg-[#FEF2F2]',
    borderClass: 'border-[#FECACA]',
  },
};

export const BuildingPreparednessPage: React.FC<BuildingPreparednessPageProps> = ({
  building,
  onChangeBuilding,
  onNotify,
  userName,
}) => {
  const [activeTab, setActiveTab] = useState<'checklist' | 'inspections' | 'registration'>('checklist');
  const [selectedCategory, setSelectedCategory] = useState<'All' | BuildingCheckCategory>('All');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);

  // Registration form state
  const [regForm, setRegForm] = useState({
    name: building.name,
    address: building.address,
    floors: String(building.floors),
    units: String(building.units),
    representativeName: building.representativeName,
    representativeRole: building.representativeRole,
    emergencyContact: building.emergencyContact,
    joinCode: building.joinCode,
  });

  // Inspection scheduling form
  const [schedDate, setSchedDate] = useState(
    building.nextInspectionDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [schedAreas, setSchedAreas] = useState<BuildingCheckCategory[]>([...CATEGORIES]);
  const [schedSummary, setSchedSummary] = useState(
    'Routine review of fire equipment, emergency lighting, drainage readiness, and evacuation signage.'
  );

  const stats = useMemo(() => {
    const functional = building.checklist.filter((c) => c.status === 'functional').length;
    const pending = building.checklist.filter((c) => c.status === 'pending').length;
    const needsAttention = building.checklist.filter((c) => c.status === 'needs-attention').length;
    const issues = building.checklist.filter((c) => c.status === 'unavailable').length;
    const total = building.checklist.length || 1;
    const completionPct = Math.round((functional / total) * 100);
    return { functional, pending, needsAttention, issues, total, completionPct };
  }, [building.checklist]);

  const upcomingInspection = useMemo(
    () => building.inspections.find((i) => i.status === 'Scheduled' || i.status === 'In Progress'),
    [building.inspections]
  );

  const filteredChecklist = useMemo(() => {
    if (selectedCategory === 'All') return building.checklist;
    return building.checklist.filter((item) => item.category === selectedCategory);
  }, [building.checklist, selectedCategory]);

  const toggleManagementAuth = () => {
    const nextAuth = !building.isManagementAuthorised;
    onChangeBuilding({ ...building, isManagementAuthorised: nextAuth });
    onNotify(
      nextAuth
        ? 'Demo management mode enabled. You can now update checklist statuses and schedule inspections.'
        : 'Switched back to resident read-only view.'
    );
  };

  const handleUpdateItem = (id: string, patch: Partial<BuildingCheckItem>) => {
    if (!building.isManagementAuthorised) {
      onNotify('Only authorised building management can modify checklist items.');
      return;
    }
    const updatedChecklist = building.checklist.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    onChangeBuilding({
      ...building,
      checklist: updatedChecklist,
      verificationType: 'Self-reported',
      latestUpdate: `Checklist updated by ${building.representativeName || userName} on ${new Date().toLocaleDateString()}.`,
    });
  };

  const handleToggleSchedArea = (cat: BuildingCheckCategory) => {
    setSchedAreas((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleScheduleInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!building.isManagementAuthorised) {
      onNotify('Please switch to authorised management mode to schedule a building inspection.');
      return;
    }
    if (!schedDate || schedAreas.length === 0) {
      onNotify('Please select an inspection date and at least one safety category.');
      return;
    }

    const newRecord: BuildingInspectionRecord = {
      id: `insp-${Date.now()}`,
      date: schedDate,
      scheduledBy: `${building.representativeName || userName} (${building.representativeRole || 'Management'})`,
      areas: schedAreas,
      status: 'Scheduled',
      verificationType: 'Self-reported',
      summary: schedSummary.trim() || 'Scheduled emergency preparedness checkup for residents.',
      completedChecks: stats.functional,
      pendingChecks: stats.pending,
      issuesCount: stats.needsAttention + stats.issues,
    };

    const noticeText = `BUILDING SAFETY UPDATE — Your building's emergency preparedness checkup is scheduled for ${schedDate}. Our management team is reviewing essential emergency facilities to help ensure residents are better prepared.`;

    onChangeBuilding({
      ...building,
      nextInspectionDate: schedDate,
      latestUpdate: noticeText,
      inspections: [newRecord, ...building.inspections],
    });
    onNotify(noticeText);
  };

  const handleCompleteInspection = (recordId: string) => {
    if (!building.isManagementAuthorised) {
      onNotify('Only authorised building management can mark an inspection completed.');
      return;
    }
    const updatedInspections = building.inspections.map((rec) =>
      rec.id === recordId
        ? {
            ...rec,
            status: 'Completed' as const,
            completedChecks: stats.functional,
            pendingChecks: stats.pending,
            issuesCount: stats.needsAttention + stats.issues,
          }
        : rec
    );
    const updateMsg = `BUILDING SAFETY UPDATE — ${building.name} completed its scheduled preparedness review. ${stats.functional} of ${stats.total} checks are currently marked functional (${stats.needsAttention + stats.issues} need follow-up).`;
    onChangeBuilding({
      ...building,
      inspections: updatedInspections,
      latestUpdate: updateMsg,
    });
    onNotify(updateMsg);
  };

  const handleSaveRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.name.trim() || !regForm.address.trim()) {
      onNotify('Please provide both building name and address.');
      return;
    }
    const parsedFloors = Math.max(1, Number(regForm.floors) || 1);
    const parsedUnits = Math.max(1, Number(regForm.units) || 1);
    onChangeBuilding({
      ...building,
      name: regForm.name.trim(),
      address: regForm.address.trim(),
      floors: parsedFloors,
      units: parsedUnits,
      representativeName: regForm.representativeName.trim() || userName,
      representativeRole: regForm.representativeRole.trim() || 'Building Secretary',
      emergencyContact: regForm.emergencyContact.trim(),
      joinCode: (regForm.joinCode.trim() || 'BLDG-704').toUpperCase(),
      latestUpdate: `Building registration details updated for ${regForm.name.trim()}.`,
    });
    onNotify(`Building profile saved for ${regForm.name.trim()}.`);
  };

  const handleJoinBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) {
      setJoinFeedback('Enter the building join code shared by your society secretary.');
      return;
    }
    if (cleaned === building.joinCode.toUpperCase()) {
      onChangeBuilding({ ...building, joinedAsResident: true });
      setJoinFeedback(`You are joined as a resident of ${building.name}. In-app safety checkup updates are enabled.`);
      onNotify(`Joined ${building.name} as a registered resident.`);
      setJoinCodeInput('');
    } else {
      setJoinFeedback(`No demo building matched code "${cleaned}". Try "${building.joinCode}" for the active sample society.`);
    }
  };

  const improvementsQueue = useMemo(
    () => building.checklist.filter((c) => c.status !== 'functional'),
    [building.checklist]
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7F416F]">
            Building Preparedness
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#3A2859] mt-1.5">
            {building.name}
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Organise regular emergency preparedness checkups, track essential safety facilities, and
            keep every resident calmly informed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="text-xs font-semibold text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1 rounded">
            DEMO DATA · {building.verificationType}
          </span>
          <button
            type="button"
            onClick={toggleManagementAuth}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              building.isManagementAuthorised
                ? 'bg-[#3A2859] text-white border-[#3A2859]'
                : 'bg-white text-[#3A2859] border-slate-300 hover:bg-slate-50'
            }`}
          >
            {building.isManagementAuthorised ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-[#F4CBE0]" />
                Management Mode (Demo)
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                Switch to Management (Demo)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Calm Resident Inspection Notification Banner */}
      {upcomingInspection && (
        <section
          aria-label="Building safety update"
          className="mb-8 rounded-2xl bg-[#FDF0F7] border border-[#ECC7DC] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start gap-4"
        >
          <div className="w-11 h-11 rounded-xl bg-[#7F416F] text-white flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-[#7F416F]">
              BUILDING SAFETY UPDATE
            </p>
            <p className="mt-1 text-[15px] font-medium text-[#3A2859] leading-relaxed">
              Your building&apos;s emergency preparedness checkup is scheduled for{' '}
              <span className="font-semibold tabular-nums">{upcomingInspection.date}</span>. Our
              management team is reviewing essential emergency facilities to help ensure residents
              are better prepared.
            </p>
            <p className="mt-2 text-xs text-slate-600">
              Scheduled by {upcomingInspection.scheduledBy} · Areas:{' '}
              {upcomingInspection.areas.join(', ')}
            </p>
          </div>
        </section>
      )}

      {/* Readiness Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Completed Checks</span>
            <CheckCircle2 className="w-4 h-4 text-[#6F3560]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3A2859] mt-2 tabular-nums">
            {stats.functional}
            <span className="text-base font-medium text-slate-400"> / {stats.total}</span>
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#7F416F] transition-all duration-300"
              style={{ width: `${stats.completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Review</span>
            <Clock3 className="w-4 h-4 text-[#7652BA]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3A2859] mt-2 tabular-nums">
            {stats.pending}
          </p>
          <p className="text-xs text-slate-500 mt-2">Awaiting inspection confirmation</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Needs Attention</span>
            <Wrench className="w-4 h-4 text-[#B45309]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3A2859] mt-2 tabular-nums">
            {stats.needsAttention}
          </p>
          <p className="text-xs text-slate-500 mt-2">Follow-up action noted</p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Unavailable / Issues</span>
            <AlertCircle className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#3A2859] mt-2 tabular-nums">
            {stats.issues}
          </p>
          <p className="text-xs text-slate-500 mt-2">Requires prompt maintenance</p>
        </div>
      </div>

      {/* Honest Disclaimer */}
      <p className="mb-8 text-xs text-slate-600 bg-white border border-slate-200/80 rounded-xl px-4 py-3 leading-relaxed">
        <strong className="text-[#3A2859]">Important transparency note:</strong> All entries here are
        currently <strong className="text-[#3A2859]">{building.verificationType.toLowerCase()}</strong>.
        Completing this checklist helps communities stay organised and spot gaps early, but does not
        constitute an official government safety certification or guarantee that a building is
        completely safe during a disaster. In production, editing access requires verified society
        committee authentication.
      </p>

      {/* Tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-xl w-fit mb-6"
        role="tablist"
        aria-label="Building preparedness sections"
      >
        {[
          { id: 'checklist' as const, label: 'Safety Checkup Checklist' },
          { id: 'inspections' as const, label: 'Schedule & History' },
          { id: 'registration' as const, label: 'Building & Residents' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-white text-[#3A2859] shadow-sm'
                  : 'text-slate-600 hover:text-[#3A2859]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Structured Safety Checklist */}
      {activeTab === 'checklist' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(['All', ...CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#3A2859] text-white border-[#3A2859]'
                      : 'bg-white text-slate-600 border-slate-200 hover:text-[#3A2859]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated divide-y divide-slate-100 overflow-hidden">
            {filteredChecklist.map((item) => {
              const CatIcon = CATEGORY_ICONS[item.category];
              const meta = STATUS_META[item.status];
              return (
                <div
                  key={item.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4 hover:bg-[#FEF8FB] transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <CatIcon className="w-3.5 h-3.5 text-[#7652BA]" />
                      <span className="font-medium text-slate-700">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded border ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-[#3A2859] mt-2">
                      {item.label}
                    </h3>

                    {building.isManagementAuthorised ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <input
                          type="text"
                          value={item.note}
                          onChange={(e) => handleUpdateItem(item.id, { note: e.target.value })}
                          placeholder="Inspection observation note"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-[#7652BA]"
                        />
                        <input
                          type="text"
                          value={item.correctiveAction}
                          onChange={(e) =>
                            handleUpdateItem(item.id, { correctiveAction: e.target.value })
                          }
                          placeholder="Required follow-up action (if any)"
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-[#7652BA]"
                        />
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1 text-sm text-slate-600">
                        <p>{item.note || 'No observation note recorded yet.'}</p>
                        {item.correctiveAction && (
                          <p className="text-xs font-medium text-[#B45309]">
                            Action planned: {item.correctiveAction}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Facility status
                    </label>
                    <select
                      value={item.status}
                      disabled={!building.isManagementAuthorised}
                      onChange={(e) =>
                        handleUpdateItem(item.id, { status: e.target.value as ChecklistStatus })
                      }
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-[#3A2859] disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed focus:outline-none focus:border-[#7652BA]"
                    >
                      <option value="functional">Functional</option>
                      <option value="needs-attention">Needs Attention</option>
                      <option value="pending">Pending Review</option>
                      <option value="unavailable">Unavailable / Issue</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Inspection Scheduling & History */}
      {activeTab === 'inspections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-[#F3EEFC] text-[#7652BA] flex items-center justify-center">
                <CalendarClock className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                  Schedule Safety Checkup
                </h2>
                <p className="text-xs text-slate-500">
                  Sends a calm in-app update to registered residents.
                </p>
              </div>
            </div>

            <form onSubmit={handleScheduleInspection} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Inspection date
                </label>
                <input
                  type="date"
                  value={schedDate}
                  onChange={(e) => setSchedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                  required
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Categories to review
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CATEGORIES.map((cat) => {
                    const checked = schedAreas.includes(cat);
                    return (
                      <label
                        key={cat}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#F3EEFC] border-[#C9B6F0] text-[#3A2859]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleSchedArea(cat)}
                          className="accent-[#7652BA]"
                        />
                        <span>{cat}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Summary for residents
                </label>
                <textarea
                  rows={3}
                  value={schedSummary}
                  onChange={(e) => setSchedSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>

              <button
                type="submit"
                disabled={!building.isManagementAuthorised}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <BellRing className="w-4 h-4" />
                {building.isManagementAuthorised
                  ? 'Schedule & Notify Residents'
                  : 'Enable Management Mode to Schedule'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                  Inspection History
                </h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  {building.inspections.length} records
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {building.inspections.map((rec) => (
                  <article key={rec.id} className="p-5 sm:p-6 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-[#3A2859] tabular-nums">
                          {rec.date}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={`font-semibold ${
                            rec.status === 'Completed'
                              ? 'text-[#6F3560]'
                              : rec.status === 'In Progress'
                              ? 'text-[#B45309]'
                              : 'text-[#7652BA]'
                          }`}
                        >
                          {rec.status}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500">{rec.verificationType}</span>
                      </div>

                      {rec.status !== 'Completed' && building.isManagementAuthorised && (
                        <button
                          type="button"
                          onClick={() => handleCompleteInspection(rec.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7F416F] hover:underline cursor-pointer"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Mark Completed
                        </button>
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">{rec.summary}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Areas: {rec.areas.join(', ')} · Functional: {rec.completedChecks} · Pending:{' '}
                      {rec.pendingChecks} · Follow-ups: {rec.issuesCount}
                    </p>
                  </article>
                ))}
              </div>
            </div>

            {improvementsQueue.length > 0 && (
              <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5 sm:p-6">
                <h3 className="font-display text-base font-semibold text-[#3A2859] mb-3">
                  Open Follow-up Improvements ({improvementsQueue.length})
                </h3>
                <ul className="divide-y divide-slate-100 text-sm">
                  {improvementsQueue.map((item) => (
                    <li key={item.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-[#3A2859]">{item.label}</p>
                        <p className="text-xs text-slate-500">
                          {item.correctiveAction || item.note || 'Pending review by management.'}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold shrink-0 ${STATUS_META[item.status].textClass}`}>
                        {STATUS_META[item.status].label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Building Registration & Resident Join */}
      {activeTab === 'registration' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveRegistration}
            className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-6 space-y-4"
          >
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-xl bg-[#F3EEFC] text-[#7652BA] flex items-center justify-center">
                <Building2 className="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                  Building Registration Details
                </h2>
                <p className="text-xs text-slate-500">
                  Maintained by the building manager, secretary, or society administrator.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Building name</label>
                <input
                  type="text"
                  value={regForm.name}
                  onChange={(e) => setRegForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={regForm.address}
                  onChange={(e) => setRegForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Number of floors</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={regForm.floors}
                  onChange={(e) => setRegForm((p) => ({ ...p, floors: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] tabular-nums focus:outline-none focus:border-[#7652BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Residential units</label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={regForm.units}
                  onChange={(e) => setRegForm((p) => ({ ...p, units: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] tabular-nums focus:outline-none focus:border-[#7652BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Representative name</label>
                <input
                  type="text"
                  value={regForm.representativeName}
                  onChange={(e) => setRegForm((p) => ({ ...p, representativeName: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                <input
                  type="text"
                  value={regForm.representativeRole}
                  onChange={(e) => setRegForm((p) => ({ ...p, representativeRole: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Emergency contact</label>
                <input
                  type="text"
                  value={regForm.emergencyContact}
                  onChange={(e) => setRegForm((p) => ({ ...p, emergencyContact: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Resident join code</label>
                <input
                  type="text"
                  value={regForm.joinCode}
                  onChange={(e) => setRegForm((p) => ({ ...p, joinCode: e.target.value.toUpperCase() }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#3A2859] text-white text-sm font-semibold hover:bg-[#7652BA] transition-colors cursor-pointer"
            >
              Save Building Profile
            </button>
          </form>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#3A2859] text-white shadow-elevated p-6">
              <div className="flex items-center gap-2.5 mb-3">
                <UserPlus className="w-5 h-5 text-[#F4CBE0]" />
                <h3 className="font-display text-lg font-semibold">Join as a Resident</h3>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">
                Enter your society&apos;s join code to receive calm in-app notifications whenever an
                emergency preparedness checkup is scheduled. Active demo code:{' '}
                <span className="font-mono text-[#F4CBE0] font-semibold">{building.joinCode}</span>
              </p>

              <form onSubmit={handleJoinBuilding} className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Enter join code"
                  className="flex-1 min-w-0 rounded-xl bg-white/10 border border-white/20 px-3.5 py-2.5 text-sm font-mono uppercase text-white placeholder:text-slate-400 focus:outline-none focus:border-[#F4CBE0]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#F4CBE0] text-[#3A2859] text-sm font-semibold hover:bg-white transition-colors shrink-0 cursor-pointer"
                >
                  Join
                </button>
              </form>

              {joinFeedback && (
                <p className="mt-3 text-xs text-[#F4CBE0] leading-relaxed">{joinFeedback}</p>
              )}

              <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-300 flex items-center justify-between">
                <span>Resident notification status</span>
                <span className="font-semibold text-[#F4CBE0]">
                  {building.joinedAsResident ? 'Active' : 'Not joined'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-5 text-xs text-slate-600 space-y-2">
              <p className="font-semibold text-[#3A2859]">Latest Building Update</p>
              <p className="leading-relaxed">{building.latestUpdate}</p>
              <p className="pt-2 border-t border-slate-100 text-slate-500">
                Contact: {building.emergencyContact} · {building.floors} floors · {building.units} units
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

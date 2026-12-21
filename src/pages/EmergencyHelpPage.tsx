import { apiUrl } from '../services/apiConfig';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Edit3,
  MapPin,
  MessageSquare,
  PhoneCall,
  Plus,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AirQualityData,
  AppPage,
  CheckInPreference,
  EmergencyContact,
  HazardReport,
  HazardType,
  QueuedOfflineReport,
  SavedSafeLocation,
  SosDispatchResult,
  UserLocation,
  WeatherData,
} from '../types/suraksha';
import { HAZARD_META, RISK_STYLES } from '../services/surakshaData';
import { PREPAREDNESS_GUIDES } from '../services/phase2Storage';
import { buildCalmAlertsForLocation } from '../services/smsAlertService';
import { INDIA_NATIONAL_HELPLINES, OFFLINE_MEDICAL_STORES } from '../data/indiaPreparednessData';

interface EmergencyHelpPageProps {
  location: UserLocation;
  weather: WeatherData | null;
  airQuality: AirQualityData | null;
  hazards: HazardReport[];
  emergencyContacts: EmergencyContact[];
  onChangeContacts: (next: EmergencyContact[]) => void;
  notificationPrefs: CheckInPreference;
  onChangePrefs: (next: CheckInPreference) => void;
  safeLocations: SavedSafeLocation[];
  onChangeSafeLocations: (next: SavedSafeLocation[]) => void;
  queuedReports: QueuedOfflineReport[];
  onChangeQueuedReports: (next: QueuedOfflineReport[]) => void;
  lastSnapshotTime: string | null;
  isOffline: boolean;
  isLowInternet: boolean;
  onRequestGps: () => Promise<void>;
  initialTab?: 'sos' | 'alerts' | 'offline';
  onNavigate?: (page: AppPage) => void;
}

export const EmergencyHelpPage: React.FC<EmergencyHelpPageProps> = ({
  location,
  weather,
  airQuality,
  hazards,
  emergencyContacts,
  onChangeContacts,
  notificationPrefs,
  onChangePrefs,
  safeLocations,
  onChangeSafeLocations,
  queuedReports,
  onChangeQueuedReports,
  lastSnapshotTime,
  isOffline,
  isLowInternet,
  onRequestGps,
  initialTab = 'sos',
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<'sos' | 'alerts' | 'offline'>(initialTab);

  // Contact form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRel, setContactRel] = useState('Family');
  const [contactFormError, setContactFormError] = useState<string | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);

  // SOS workflow state
  const [showSosConfirm, setShowSosConfirm] = useState(false);
  const [sosDispatching, setSosDispatching] = useState(false);
  const [sosResult, setSosResult] = useState<SosDispatchResult | null>(null);
  const [sosError, setSosError] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // SMS Alerts preview state
  const [testAlertBanner, setTestAlertBanner] = useState<string | null>(null);
  const [pushStatusMsg, setPushStatusMsg] = useState<string | null>(null);

  // Offline safe location & report queue state
  const [newSafeName, setNewSafeName] = useState('');
  const [newSafeNote, setNewSafeNote] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportHazard, setReportHazard] = useState<HazardType>('flood');
  const [reportLocationText, setReportLocationText] = useState(location.name);
  const [reportDetails, setReportDetails] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  // SMS live capability check & delivery log
  const [smsStatus, setSmsStatus] = useState<{
    loaded: boolean;
    configured: boolean;
    provider: 'twilio' | 'msg91' | 'exotel' | 'webhook' | 'none';
  }>({ loaded: false, configured: false, provider: 'none' });
  const [sendingAlertId, setSendingAlertId] = useState<string | null>(null);
  const [alertSendFeedback, setAlertSendFeedback] = useState<{ id: string; text: string; ok: boolean } | null>(null);
  const [smsHistory, setSmsHistory] = useState<
    Array<{
      id: string;
      timestamp: string;
      kind: string;
      provider: string;
      mode: string;
      recipientCount: number;
      status: string;
      locationLabel: string;
      summary: string;
    }>
  >([]);

  const refreshSmsHistory = () => {
    fetch(apiUrl('/api/alerts/history'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.records)) setSmsHistory(data.records);
      })
      .catch(() => {
        // Ignore offline history fetch errors
      });
  };

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/health'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setSmsStatus({
          loaded: true,
          configured: Boolean(data.smsConfigured),
          provider: data.smsProvider || 'none',
        });
      })
      .catch(() => {
        if (!active) return;
        setSmsStatus({ loaded: true, configured: false, provider: 'none' });
      });
    refreshSmsHistory();
    return () => {
      active = false;
    };
  }, []);

  const sanitizePhoneUri = (raw: string) => raw.replace(/[^\d+]/g, '');

  const mapLink = `https://www.google.com/maps/search/?api=1&query=${location.lat.toFixed(5)},${location.lng.toFixed(5)}`;
  const sosMessage = `Emergency assistance requested. I may need help. My last shared location is: ${location.name}${
    location.region ? `, ${location.region}` : ''
  } (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}). Map: ${mapLink} Please contact me.`;
  const groupSmsHref =
    emergencyContacts.length > 0
      ? `sms:${emergencyContacts
          .map((c) => sanitizePhoneUri(c.phone))
          .filter(Boolean)
          .join(',')}?body=${encodeURIComponent(sosMessage)}`
      : null;

  const smsAlerts = useMemo(
    () => buildCalmAlertsForLocation(location, weather, airQuality, hazards),
    [location, weather, airQuality, hazards]
  );

  // Contact handlers
  const resetContactForm = () => {
    setEditingId(null);
    setContactName('');
    setContactPhone('');
    setContactRel('Family');
    setContactFormError(null);
    setShowContactForm(false);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const name = contactName.trim();
    const phone = contactPhone.trim().replace(/[^\d+\s()-]/g, '');
    if (!name || phone.replace(/\D/g, '').length < 7) {
      setContactFormError('Please enter a valid contact name and phone number.');
      return;
    }

    if (editingId) {
      onChangeContacts(
        emergencyContacts.map((c) =>
          c.id === editingId ? { ...c, name, phone, relationship: contactRel.trim() || 'Contact' } : c
        )
      );
    } else {
      onChangeContacts([
        ...emergencyContacts,
        {
          id: `ec-${Date.now()}`,
          name,
          phone,
          relationship: contactRel.trim() || 'Contact',
          createdAt: new Date().toLocaleDateString(),
        },
      ]);
    }
    resetContactForm();
  };

  const handleEditContact = (c: EmergencyContact) => {
    setEditingId(c.id);
    setContactName(c.name);
    setContactPhone(c.phone);
    setContactRel(c.relationship);
    setContactFormError(null);
    setShowContactForm(true);
  };

  const handleRemoveContact = (id: string) => {
    onChangeContacts(emergencyContacts.filter((c) => c.id !== id));
  };

  // SOS dispatch handler (never falsely claims live SMS sent without provider)
  const handleTriggerSos = async () => {
    setSosError(null);
    setSosResult(null);

    if (emergencyContacts.length === 0) {
      setShowSosConfirm(false);
      setSosError('Please add at least one emergency contact below before sending an SOS alert.');
      setShowContactForm(true);
      return;
    }

    if (isOffline) {
      setShowSosConfirm(false);
      setSosResult({
        mode: 'demo',
        providerConfigured: false,
        delivered: false,
        locationLabel: `${location.name} (offline cached)`,
        mapUrl: mapLink,
        summary:
          'You are currently offline. Automated messages cannot be transmitted without connectivity—please use the Call or device SMS buttons below directly.',
        results: emergencyContacts.map((c) => ({
          name: c.name,
          phone: c.phone,
          relationship: c.relationship,
          status: 'offline-manual',
          detail: 'Offline — call or send SMS directly via your phone',
        })),
        processedAt: new Date().toISOString(),
      });
      return;
    }

    setSosDispatching(true);
    try {
      const res = await fetch(apiUrl('/api/alerts/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'sos',
          message: sosMessage,
          locationLabel: `${location.name}${location.region ? `, ${location.region}` : ''}`,
          mapUrl: mapLink,
          recipients: emergencyContacts.map((c) => ({
            name: c.name,
            phone: c.phone,
            relationship: c.relationship,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not dispatch emergency alert.');
      setSosResult(data as SosDispatchResult);
    } catch (err) {
      setSosError(
        err instanceof Error
          ? err.message
          : 'Emergency dispatch failed. Please call 112 or your contacts directly.'
      );
    } finally {
      setSosDispatching(false);
      setShowSosConfirm(false);
    }
  };

  const handleCopySos = async () => {
    try {
      await navigator.clipboard.writeText(sosMessage);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      setSosError('Could not copy automatically. You can select the message text manually.');
    }
  };

  const handleShareLocation = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SurakshaSetu Emergency Location',
          text: sosMessage,
          url: mapLink,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopySos();
  };

  const handleEnablePush = async () => {
    setPushStatusMsg(null);
    if (!('Notification' in window)) {
      setPushStatusMsg('Browser notifications are not supported on this device.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onChangePrefs({ ...notificationPrefs, pushNotifications: true });
      setPushStatusMsg('Browser notifications enabled for calm Safety Updates.');
    } else {
      onChangePrefs({ ...notificationPrefs, pushNotifications: false });
      setPushStatusMsg('Notification permission was declined. You can still read alerts inside the website.');
    }
  };

  const handleSendTestAlert = () => {
    const first = smsAlerts[0];
    if (!first) return;
    setTestAlertBanner(`Notification Preview — ${first.message}`);
    if (
      notificationPrefs.pushNotifications &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('SurakshaSetu · Safety Update', { body: first.message });
      } catch {
        // Ignore sandbox notification restrictions
      }
    }
  };

  const handleSendAlertSms = async (alertId: string, text: string) => {
    setAlertSendFeedback(null);
    if (emergencyContacts.length === 0) {
      setAlertSendFeedback({
        id: alertId,
        ok: false,
        text: 'Add at least one emergency contact in the SOS & Contacts tab first.',
      });
      return;
    }
    setSendingAlertId(alertId);
    try {
      const res = await fetch(apiUrl('/api/alerts/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'alert',
          message: text,
          locationLabel: `${location.name}${location.region ? `, ${location.region}` : ''}`,
          mapUrl: mapLink,
          recipients: emergencyContacts.map((c) => ({
            name: c.name,
            phone: c.phone,
            relationship: c.relationship,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send alert SMS.');
      setAlertSendFeedback({
        id: alertId,
        ok: Boolean(data.delivered),
        text: data.summary || (data.delivered ? 'SMS alert sent.' : 'Prepared locally — use Send via Phone SMS.'),
      });
    } catch (err) {
      setAlertSendFeedback({
        id: alertId,
        ok: false,
        text: err instanceof Error ? err.message : 'SMS send failed. Use Phone SMS directly.',
      });
    } finally {
      setSendingAlertId(null);
    }
  };

  const handleAddSafeLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSafeName.trim()) return;
    onChangeSafeLocations([
      {
        id: `safe-${Date.now()}`,
        name: newSafeName.trim(),
        category: 'Personal Saved Location',
        note: newSafeNote.trim() || 'Saved for offline reference.',
        savedAt: new Date().toLocaleDateString(),
      },
      ...safeLocations,
    ]);
    setNewSafeName('');
    setNewSafeNote('');
  };

  const handleQueueReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim()) return;
    const item: QueuedOfflineReport = {
      id: `qr-${Date.now()}`,
      title: reportTitle.trim(),
      hazardType: reportHazard,
      locationText: reportLocationText.trim() || location.name,
      details: reportDetails.trim(),
      createdAt: new Date().toLocaleString(),
      status: isOffline ? 'queued' : 'queued',
    };
    onChangeQueuedReports([item, ...queuedReports]);
    setReportTitle('');
    setReportDetails('');
    setReportNotice(
      isOffline
        ? 'Report saved offline and queued. It will be ready for review & submission once internet returns.'
        : 'Report saved to your local review queue (human approval required before public broadcast).'
    );
  };

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7F416F]">
            Action to Precaution · Emergency Readiness
          </p>
          <h1 className="font-display mt-1.5 text-3xl sm:text-[34px] font-bold tracking-[-0.025em] text-[#3A2859]">
            Emergency Assistant &amp; Safety Alerts
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            Manage trusted contacts, trigger a guided SOS workflow, review calm location-based
            alerts, and access offline emergency information anytime.
          </p>
        </div>

        {/* Always-available national helplines */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {[
            { label: 'Emergency', num: '112' },
            { label: 'Ambulance', num: '108' },
            { label: 'Fire', num: '101' },
            { label: 'NDMA', num: '1078' },
          ].map((h) => (
            <a
              key={h.num}
              href={`tel:${h.num}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-bold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{h.label}</span>
              <span className="font-mono tabular-nums">{h.num}</span>
            </a>
          ))}
        </div>
      </div>

      {/* Mode Tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit"
        role="tablist"
        aria-label="Emergency Help sections"
      >
        {[
          { id: 'sos', label: `SOS & Contacts (${emergencyContacts.length})` },
          { id: 'alerts', label: 'SMS & Safety Alerts' },
          { id: 'offline', label: `Offline & Preparedness${queuedReports.length ? ` (${queuedReports.length})` : ''}` },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id as 'sos' | 'alerts' | 'offline')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active ? 'bg-white text-[#3A2859] shadow-sm' : 'text-slate-600 hover:text-[#3A2859]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SOS & EMERGENCY CONTACTS */}
      {activeTab === 'sos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Prominent SOS Card */}
          <div className="lg:col-span-5 rounded-3xl bg-[#3A2859] text-white p-6 sm:p-8 shadow-elevated space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#FCA5A5]">
                Immediate Personal Assistance
              </p>
              <h2 className="font-display text-2xl font-bold mt-1">SOS Emergency Alert</h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Prepares your location link and alerts your saved emergency contacts. Always asks
                for confirmation before triggering.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowSosConfirm(true)}
              disabled={sosDispatching}
              className="w-full py-5 rounded-2xl bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.99] text-white font-display text-xl font-bold tracking-wide shadow-[0_14px_30px_-8px_rgba(220,38,38,0.55)] transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70"
            >
              <ShieldAlert className="w-6 h-6" />
              {sosDispatching ? 'PREPARING SOS...' : 'PRESS FOR SOS'}
            </button>

            <div className="rounded-xl bg-white/8 p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#F4CBE0]" />
                  Current location attached
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void onRequestGps();
                  }}
                  className="text-[#F4CBE0] font-semibold hover:underline cursor-pointer"
                >
                  Update GPS
                </button>
              </div>
              <p className="font-medium text-white">
                {location.name}
                {location.region ? `, ${location.region}` : ''}
              </p>
              <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void handleShareLocation();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Location
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleCopySos();
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                {copiedMsg ? <ClipboardCheck className="w-3.5 h-3.5 text-[#F4CBE0]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMsg ? 'Copied!' : 'Copy Message'}
              </button>
            </div>

            {groupSmsHref && (
              <a
                href={groupSmsHref}
                className="w-full py-2.5 px-3 rounded-xl bg-[#7F416F] hover:bg-[#A86495] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Send Group SMS via Phone ({emergencyContacts.length} contact{emergencyContacts.length === 1 ? '' : 's'})
              </a>
            )}

            <div className="pt-3 border-t border-white/10">
              <p className="text-[11px] text-slate-400 mb-1">Prepared message preview:</p>
              <p className="text-xs text-slate-200 leading-relaxed">{sosMessage}</p>
            </div>
          </div>

          {/* Emergency Contacts Manager + Status Results */}
          <div className="lg:col-span-7 space-y-6">
            {sosError && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]">
                {sosError}
              </div>
            )}

            {sosResult && (
              <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]">
                      {sosResult.mode === 'demo' ? 'DEMO — NOT SENT' : 'LIVE PROVIDER'}
                    </span>
                    <h3 className="font-display text-base font-bold text-[#3A2859]">
                      SOS Dispatch Status
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSosResult(null)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Close status"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{sosResult.summary}</p>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {sosResult.results.map((r) => (
                    <div key={`${r.name}-${r.phone}`} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FEF8FB]">
                      <div>
                        <p className="font-semibold text-[#3A2859]">
                          {r.name} · <span className="font-normal text-slate-500">{r.relationship}</span>
                        </p>
                        <p className="text-slate-500">{r.detail}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={`tel:${sanitizePhoneUri(r.phone)}`}
                          className="px-2.5 py-1 rounded-lg bg-[#3A2859] text-white font-semibold"
                        >
                          Call
                        </a>
                        <a
                          href={`sms:${sanitizePhoneUri(r.phone)}?body=${encodeURIComponent(sosMessage)}`}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[#3A2859] font-semibold"
                        >
                          Open SMS
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('community')}
                    className="w-full py-2.5 rounded-xl bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4C3572] transition-colors cursor-pointer"
                  >
                    Also queue via Community Connect (Message Relay) →
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#3A2859]">
                    Your Emergency Contacts
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Saved locally on this device so they remain accessible even when offline.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setContactName('');
                    setContactPhone('');
                    setContactRel('Family');
                    setShowContactForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7652BA] text-white text-xs font-semibold hover:bg-[#6340A3] transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Contact
                </button>
              </div>

              {showContactForm && (
                <form
                  onSubmit={handleSaveContact}
                  className="rounded-xl bg-[#F7EBF3] border border-slate-200 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Full name"
                      className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#7652BA] focus:outline-none"
                    />
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Phone number"
                      className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#7652BA] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={contactRel}
                      onChange={(e) => setContactRel(e.target.value)}
                      placeholder="Relationship (e.g., Mother)"
                      className="px-3 py-2.5 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#7652BA] focus:outline-none"
                    />
                  </div>
                  {contactFormError && (
                    <p className="text-xs text-[#B91C1C]">{contactFormError}</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetContactForm}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4C3572] cursor-pointer"
                    >
                      {editingId ? 'Update Contact' : 'Save Contact'}
                    </button>
                  </div>
                </form>
              )}

              {emergencyContacts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                  <Users className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-[#3A2859]">
                    No emergency contacts saved yet
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Add trusted family members, neighbours, or doctors so SOS actions and direct
                    calls are always one tap away.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {emergencyContacts.map((c) => (
                    <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FEF8FB]">
                      <div>
                        <p className="text-sm font-semibold text-[#3A2859]">
                          {c.name}{' '}
                          <span className="text-xs font-normal text-slate-500">· {c.relationship}</span>
                        </p>
                        <p className="font-mono text-xs text-slate-600 mt-0.5 tabular-nums">
                          {c.phone}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`tel:${sanitizePhoneUri(c.phone)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7F416F] text-white text-xs font-semibold hover:bg-[#A86495]"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          Call
                        </a>
                        <a
                          href={`sms:${sanitizePhoneUri(c.phone)}?body=${encodeURIComponent(sosMessage)}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-[#3A2859] text-xs font-semibold hover:bg-slate-50"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          SMS
                        </a>
                        <button
                          type="button"
                          onClick={() => handleEditContact(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          aria-label={`Edit ${c.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveContact(c.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                          aria-label={`Remove ${c.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMS & SAFETY ALERTS */}
      {activeTab === 'alerts' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#3A2859]">
                  Location-Based Safety Alerts
                </h2>
                {smsStatus.configured ? (
                  <span className="text-[11px] font-bold text-[#632C55] bg-[#FDECF5] border border-[#EBC3DA] px-2 py-0.5 rounded uppercase">
                    LIVE SMS ACTIVE · {smsStatus.provider}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-[#7652BA] bg-[#F3EEFC] border border-[#DED1F6] px-2 py-0.5 rounded">
                    PHONE SMS READY
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {smsStatus.configured
                  ? `Connected to ${smsStatus.provider.toUpperCase()} for live server SMS dispatch to your saved contacts. Direct Phone SMS links remain available anytime.`
                  : 'Use "Send via Phone SMS" on any alert to open your messaging app with the text pre-filled immediately. To also enable automated background SMS, add Twilio, MSG91, or webhook credentials in Settings > Secrets.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  void handleEnablePush();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#3A2859] hover:bg-slate-50 cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#7652BA]" />
                {notificationPrefs.pushNotifications ? 'Push Enabled' : 'Enable Browser Push'}
              </button>
              <button
                type="button"
                onClick={handleSendTestAlert}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4C3572] cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-[#F4CBE0]" />
                Preview Test Alert
              </button>
            </div>
          </div>

          {(testAlertBanner || pushStatusMsg) && (
            <div className="rounded-xl bg-[#F3EEFC] border border-[#DED1F6] px-4 py-3 text-xs text-[#573691] flex items-center justify-between gap-4">
              <span>{testAlertBanner || pushStatusMsg}</span>
              <button
                type="button"
                onClick={() => {
                  setTestAlertBanner(null);
                  setPushStatusMsg(null);
                }}
                className="text-[#573691] cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Alert Channel Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                key: 'inWebsiteAlerts' as const,
                label: 'In-Website Alerts',
                desc: 'Show calm Safety Updates inside SurakshaSetu.',
              },
              {
                key: 'pushNotifications' as const,
                label: 'Browser Push Alerts',
                desc: 'Where supported and permitted by your browser.',
              },
              {
                key: 'smsAlerts' as const,
                label: smsStatus.configured ? 'SMS Channel (Live)' : 'SMS Channel (Phone SMS Ready)',
                desc: smsStatus.configured
                  ? `Live delivery via ${smsStatus.provider.toUpperCase()} is enabled.`
                  : 'Direct Phone SMS works now. Add Twilio/MSG91 secrets for server SMS.',
              },
            ].map((item) => {
              const checked = notificationPrefs[item.key];
              return (
                <label
                  key={item.key}
                  className="rounded-2xl bg-white border border-slate-200 p-4 flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#3A2859]">{item.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      onChangePrefs({ ...notificationPrefs, [item.key]: e.target.checked })
                    }
                    className="mt-1 w-4 h-4 accent-[#7652BA]"
                  />
                </label>
              );
            })}
          </div>

          {/* Alerts Feed */}
          <div className="space-y-4">
            {smsAlerts.map((alert) => {
              const style = RISK_STYLES[alert.riskLevel];
              return (
                <article
                  key={alert.id}
                  className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-semibold ${style.textClass}`}>{style.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#3A2859]">
                        {HAZARD_META[alert.hazardType].shortLabel}
                      </span>
                      {alert.isFamilyAlert && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#7F416F] font-semibold">
                            Family Proximity (Shared only)
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>Channel: {alert.channel}</span>
                    </div>
                    <span className="tabular-nums">{alert.timestamp}</span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-[#3A2859]">
                    {alert.title}
                  </h3>

                  <p className="text-sm text-slate-700 leading-relaxed bg-[#F7EBF3] border border-slate-200/70 rounded-xl px-4 py-3">
                    {alert.message}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 pt-1">
                    <div>
                      <strong className="text-[#3A2859]">Affected area:</strong> {alert.affectedLocation}
                      {typeof alert.distanceKm === 'number' ? ` (${alert.distanceKm} km away)` : ''}
                    </div>
                    <div>
                      <strong className="text-[#3A2859]">Timing:</strong> {alert.timing}
                    </div>
                    <div>
                      <strong className="text-[#3A2859]">Nearest safe hub:</strong> {alert.nearestSafeLocation}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                    <div className="space-y-0.5">
                      <p>Precaution: {alert.precaution}</p>
                      <p>{alert.source}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={
                          emergencyContacts.length > 0
                            ? `sms:${emergencyContacts
                                .map((c) => sanitizePhoneUri(c.phone))
                                .filter(Boolean)
                                .join(',')}?body=${encodeURIComponent(alert.message)}`
                            : `sms:?body=${encodeURIComponent(alert.message)}`
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7F416F] text-white text-xs font-semibold hover:bg-[#A86495]"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Send via Phone SMS
                      </a>
                      {smsStatus.configured && (
                        <button
                          type="button"
                          disabled={sendingAlertId === alert.id}
                          onClick={() => {
                            void handleSendAlertSms(alert.id, alert.message);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4C3572] disabled:opacity-60 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5 text-[#F4CBE0]" />
                          {sendingAlertId === alert.id ? 'Sending...' : 'Send Live SMS'}
                        </button>
                      )}
                    </div>
                  </div>
                  {alertSendFeedback?.id === alert.id && (
                    <p
                      className={`text-xs rounded-lg px-3 py-2 ${
                        alertSendFeedback.ok
                          ? 'bg-[#FDECF5] border border-[#EBC3DA] text-[#632C55]'
                          : 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E]'
                      }`}
                    >
                      {alertSendFeedback.text}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {/* SMS Delivery Log */}
          <div className="rounded-2xl bg-white border border-[#E7CFE0] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#3A2859]">
                SMS Delivery Records
              </h3>
              <button
                type="button"
                onClick={refreshSmsHistory}
                className="text-xs font-semibold text-[#7652BA] hover:underline cursor-pointer"
              >
                Refresh log
              </button>
            </div>
            {smsHistory.length === 0 ? (
              <p className="text-xs text-slate-500">
                No server SMS dispatches recorded in this session yet. Use &ldquo;Send via Phone
                SMS&rdquo; on any alert card or trigger an SOS to see delivery records here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-[#E7CFE0] rounded-xl overflow-hidden">
                {smsHistory.slice(0, 6).map((rec) => (
                  <div key={rec.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FEF8FB]">
                    <div>
                      <span className="font-semibold text-[#3A2859] uppercase">{rec.kind}</span>{' '}
                      <span className="text-slate-500">
                        · {rec.recipientCount} contact{rec.recipientCount === 1 ? '' : 's'} · {rec.locationLabel || 'Local'}
                      </span>
                      <p className="text-[11px] text-slate-600 mt-0.5">{rec.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          rec.status === 'submitted'
                            ? 'bg-[#FDECF5] text-[#632C55]'
                            : rec.status === 'failed'
                            ? 'bg-[#FEF2F2] text-[#991B1B]'
                            : 'bg-[#FFFBEB] text-[#92400E]'
                        }`}
                      >
                        {rec.status}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">{rec.timestamp}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Safety governance: Critical public alerts are never automatically broadcast without
            authorised human verification. Family notifications are only shown for members whose
            location is actively shared. Server SMS supports Twilio, MSG91, Exotel, or a public
            HTTPS webhook (configured in Settings &gt; Secrets).
          </p>
        </div>
      )}

      {/* TAB 3: OFFLINE & PREPAREDNESS HUB */}
      {activeTab === 'offline' && (
        <div className="space-y-6">
          <div className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isOffline
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
              : isLowInternet
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
              : 'bg-[#FDECF5] border-[#EBC3DA] text-[#632C55]'
          }`}>
            <div className="flex items-start gap-3">
              {isOffline ? (
                <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-display font-bold text-sm">
                  {isOffline
                    ? 'YOU ARE CURRENTLY OFFLINE.'
                    : isLowInternet
                    ? 'Low Internet Mode Activated.'
                    : 'Connected — Offline data is cached and ready.'}
                </p>
                <p className="text-xs mt-0.5 opacity-90">
                  Last successful environmental update: {lastSnapshotTime || 'No cached reading yet'}
                </p>
              </div>
            </div>
          </div>

          {/* Transparent Available vs Needs Internet */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#6F3560]">
                Available Offline
              </h2>
              <ul className="space-y-2 text-sm text-slate-700">
                {[
                  `Saved emergency contacts (${emergencyContacts.length} saved on this device)`,
                  'India national emergency helpline numbers (112, 108, 101, 1078)',
                  `Saved safe locations (${safeLocations.length} saved)`,
                  'Basic disaster preparedness guides (Flood, Heat, AQI, Storm)',
                  'Preparing & queuing hazard reports to review when online',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#8F4E7E] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#B45309]">
                Requires Internet Access
              </h2>
              <ul className="space-y-2 text-sm text-slate-700">
                {[
                  'Live weather forecasts & real-time AQI updates',
                  'Live multilingual AI Assistant responses',
                  'Sending new automated SMS alerts or real-time tracking',
                  'Live route calculations & fresh interactive map tiles',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Saved Safe Locations + Offline Report Queue */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#3A2859]">
                Saved Safe Locations
              </h2>
              <form onSubmit={handleAddSafeLocation} className="space-y-2.5">
                <input
                  type="text"
                  value={newSafeName}
                  onChange={(e) => setNewSafeName(e.target.value)}
                  placeholder="Save a nearby hospital, school, or shelter..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSafeNote}
                    onChange={(e) => setNewSafeNote(e.target.value)}
                    placeholder="Short landmark or access note (optional)"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#4C3572] shrink-0 cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>

              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {safeLocations.map((loc) => (
                  <div key={loc.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#3A2859]">{loc.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{loc.category} · {loc.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeSafeLocations(safeLocations.filter((i) => i.id !== loc.id))}
                      className="text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      aria-label={`Remove ${loc.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#3A2859]">
                  Offline Report Queue
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Draft a hazard report without internet. Saved submissions stay pending until
                  connectivity returns and verified review occurs.
                </p>
              </div>

              <form onSubmit={handleQueueReport} className="space-y-2.5">
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="Short report title (e.g., Blocked subway lane)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={reportHazard}
                    onChange={(e) => setReportHazard(e.target.value as HazardType)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:border-[#7652BA] focus:outline-none"
                  >
                    {Object.entries(HAZARD_META).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={reportLocationText}
                    onChange={(e) => setReportLocationText(e.target.value)}
                    placeholder="Locality / landmark"
                    className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
                  />
                </div>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Brief factual observation..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm resize-none focus:border-[#7652BA] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#7F416F] text-white text-xs font-semibold hover:bg-[#A86495] cursor-pointer"
                >
                  Save to Offline Queue
                </button>
              </form>

              {reportNotice && (
                <p className="text-xs text-[#7F416F] bg-[#FDF0F7] border border-[#ECC7DC] rounded-lg px-3 py-2">
                  {reportNotice}
                </p>
              )}

              {queuedReports.length > 0 && (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {queuedReports.map((qr) => (
                    <div key={qr.id} className="p-3.5 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#3A2859]">{qr.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {HAZARD_META[qr.hazardType].shortLabel} · {qr.locationText} · Pending ({qr.createdAt})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeQueuedReports(queuedReports.filter((i) => i.id !== qr.id))}
                        className="text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                        aria-label="Remove queued report"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Offline 24/7 Medical Stores & Expanded National Helplines */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-[#E7CFE0] p-6 space-y-4">
              <div>
                <p className="text-[11px] font-semibold text-amber-700 uppercase">
                  Cached Offline · Demonstration directory
                </p>
                <h2 className="font-display text-lg font-bold text-[#3A2859] mt-0.5">
                  24/7 Medical Stores &amp; Pharmacies
                </h2>
              </div>
              <div className="divide-y divide-slate-100 border border-[#E7CFE0] rounded-xl overflow-hidden">
                {OFFLINE_MEDICAL_STORES.map((store) => (
                  <div key={store.id} className="p-3.5 bg-[#FEF8FB] space-y-1.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#3A2859]">{store.name}</p>
                        <p className="text-xs text-slate-500">{store.city} · {store.hours}</p>
                      </div>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#7652BA] hover:underline shrink-0"
                      >
                        Route →
                      </a>
                    </div>
                    <p className="text-xs text-slate-600">{store.address}</p>
                    <p className="text-[11px] text-slate-500">{store.notes}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E7CFE0] p-6 space-y-4">
              <div>
                <p className="text-[11px] font-semibold text-[#7F416F] uppercase">
                  Available Offline · India Nationwide
                </p>
                <h2 className="font-display text-lg font-bold text-[#3A2859] mt-0.5">
                  Essential Emergency Helplines
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {INDIA_NATIONAL_HELPLINES.map((item) => (
                  <a
                    key={item.number}
                    href={`tel:${item.number}`}
                    className="rounded-xl bg-[#FEF8FB] border border-[#E7CFE0] p-3 hover:border-[#7652BA] transition-colors flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#3A2859]">{item.label}</span>
                      <span className="font-mono text-sm font-bold text-[#7652BA] tabular-nums">
                        {item.number}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">{item.desc}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Preparedness Guides */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#3A2859]">
              Essential Preparedness Guides (Available Offline)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PREPAREDNESS_GUIDES.map((guide) => (
                <div key={guide.id} className="rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5">
                  <h3 className="font-display text-base font-semibold text-[#3A2859]">
                    {guide.title}
                  </h3>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600">
                    {guide.steps.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7F416F] mt-1.5 shrink-0" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SOS Confirmation Dialog */}
      {showSosConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#291C3E]/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sos-confirm-title"
          onClick={() => setShowSosConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-[#991B1B]">
              <ShieldAlert className="w-6 h-6" />
              <h2 id="sos-confirm-title" className="font-display text-xl font-bold">
                Confirm SOS Alert
              </h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              This will prepare an emergency message with your location ({location.name}) for{' '}
              <strong>{emergencyContacts.length}</strong> saved contact
              {emergencyContacts.length === 1 ? '' : 's'}. For immediate danger, call{' '}
              <strong>112</strong> directly.
            </p>
            <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSosConfirm(false)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleTriggerSos();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#DC2626] text-white text-sm font-bold hover:bg-[#B91C1C] cursor-pointer"
              >
                Confirm &amp; Prepare SOS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

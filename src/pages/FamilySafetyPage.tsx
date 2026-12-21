import React, { useMemo, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Check,
  Lock,
  MapPin,
  PauseCircle,
  PhoneCall,
  Plus,
  Radio,
  ShieldCheck,
  StopCircle,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  AppPage,
  FamilyCircle,
  FamilyMember,
  HazardReport,
  SharingStatus,
  UserLocation,
} from '../types/suraksha';
import { HAZARD_META, haversineKm } from '../services/surakshaData';
import { getDemoSafePlacesForLocation } from '../services/phase3Data';
import { FitBoundsHelper, MapCircle } from '../components/GoogleMapHelpers';
import { GMP_ATTRIBUTION_IDS, GMP_MAP_ID } from '../services/googleMapsApi';

interface FamilySafetyPageProps {
  location: UserLocation;
  hazards: HazardReport[];
  circle: FamilyCircle;
  onChangeCircle: (next: FamilyCircle) => void;
  userName: string;
  onNavigate: (page: AppPage, options?: { filter?: 'all' | 'low-risk' | 'checker' }) => void;
  onOpenEmergencySheet: () => void;
}

export const FamilySafetyPage: React.FC<FamilySafetyPageProps> = ({
  location,
  hazards,
  circle,
  onChangeCircle,
  userName,
  onNavigate,
  onOpenEmergencySheet,
}) => {
  const [inviteName, setInviteName] = useState('');
  const [inviteRel, setInviteRel] = useState('Family');
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [circleNameDraft, setCircleNameDraft] = useState(circle.name);
  const [editingName, setEditingName] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const safePlaces = useMemo(() => getDemoSafePlacesForLocation(location), [location]);
  const nearestShelter = safePlaces.find((p) => p.isVerifiedEvacuationShelter) || safePlaces[0];

  const acceptedMembers = useMemo(
    () => circle.members.filter((m) => m.inviteStatus === 'accepted'),
    [circle.members]
  );
  const pendingInvites = useMemo(
    () => circle.members.filter((m) => m.inviteStatus !== 'accepted'),
    [circle.members]
  );

  // Compute real disaster proximity ONLY for members who actively share location
  const proximityAlerts = useMemo(() => {
    const items: Array<{
      member: FamilyMember;
      hazard: HazardReport;
      distanceKm: number;
    }> = [];

    for (const m of acceptedMembers) {
      if (m.sharingStatus !== 'live' || typeof m.lat !== 'number' || typeof m.lng !== 'number') {
        continue;
      }
      const riskyHazards = hazards.filter((h) => h.riskLevel === 'high' || h.riskLevel === 'moderate');
      let closest: { h: HazardReport; d: number } | null = null;
      for (const h of riskyHazards) {
        const d = haversineKm(m.lat, m.lng, h.lat, h.lng);
        if (!closest || d < closest.d) {
          closest = { h, d };
        }
      }
      if (closest && closest.d <= 3.5) {
        items.push({ member: m, hazard: closest.h, distanceKm: closest.d });
      }
    }
    return items;
  }, [acceptedMembers, hazards]);

  const mapPoints = useMemo(() => {
    const pts: Array<{ lat: number; lng: number }> = [];
    if (circle.yourSharingStatus === 'live') pts.push({ lat: location.lat, lng: location.lng });
    for (const m of acceptedMembers) {
      if (m.sharingStatus === 'live' && typeof m.lat === 'number' && typeof m.lng === 'number') {
        pts.push({ lat: m.lat, lng: m.lng });
      }
    }
    return pts;
  }, [acceptedMembers, circle.yourSharingStatus, location.lat, location.lng]);
  const mapPointsKey = mapPoints.map((p) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');

  const setMySharing = (status: SharingStatus) => {
    onChangeCircle({ ...circle, yourSharingStatus: status });
    setStatusFeedback(
      status === 'live'
        ? 'Your location sharing is now enabled inside your private circle (demo preview).'
        : status === 'paused'
        ? 'Location sharing paused. Your coordinates are hidden from the shared map.'
        : 'Location sharing stopped.'
    );
  };

  const setMySafety = (safety: 'safe' | 'need-help') => {
    onChangeCircle({ ...circle, yourSafetyStatus: safety });
    setStatusFeedback(
      safety === 'safe'
        ? 'Shared status updated: "I am Safe".'
        : 'Shared status updated: "I Need Help". Opening emergency assistance options.'
    );
    if (safety === 'need-help') onOpenEmergencySheet();
  };

  const handleInviteMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim()) return;
    const next: FamilyMember = {
      id: `fm-${Date.now()}`,
      name: inviteName.trim(),
      relationship: inviteRel.trim() || 'Family',
      inviteStatus: 'pending-sent',
      sharingStatus: 'stopped',
      locationFreshness: 'unavailable',
      safetyStatus: 'unknown',
    };
    onChangeCircle({ ...circle, members: [...circle.members, next] });
    setInviteName('');
    setInviteRel('Family');
    setShowInviteForm(false);
    setStatusFeedback(`Invitation sent to ${next.name} (local demo circle).`);
  };

  const handleAcceptInvite = (id: string) => {
    onChangeCircle({
      ...circle,
      members: circle.members.map((m) =>
        m.id === id
          ? {
              ...m,
              inviteStatus: 'accepted',
              statusNote: 'Joined circle. Location sharing remains off until they opt in.',
            }
          : m
      ),
    });
  };

  const handleRemoveMember = (id: string) => {
    onChangeCircle({
      ...circle,
      members: circle.members.filter((m) => m.id !== id),
    });
  };

  const handleToggleMemberConsentDemo = (id: string) => {
    onChangeCircle({
      ...circle,
      members: circle.members.map((m) => {
        if (m.id !== id) return m;
        const nextSharing: SharingStatus = m.sharingStatus === 'live' ? 'stopped' : 'live';
        return {
          ...m,
          sharingStatus: nextSharing,
          locationFreshness: nextSharing === 'live' ? 'live' : 'unavailable',
          lat: m.lat ?? location.lat + 0.009,
          lng: m.lng ?? location.lng + 0.009,
          areaName: m.areaName || `Nearby ${location.name}`,
          lastUpdated: nextSharing === 'live' ? 'Just now' : undefined,
        };
      }),
    });
  };

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold text-[#7F416F] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            Private, Consent-Based Family Circle · DEMO DATA
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-1.5">
            {editingName ? (
              <div className="flex items-center gap-2">
                <input
                  value={circleNameDraft}
                  onChange={(e) => setCircleNameDraft(e.target.value)}
                  className="font-display text-2xl font-bold text-[#3A2859] border border-slate-300 rounded-xl px-3 py-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    onChangeCircle({ ...circle, name: circleNameDraft.trim() || circle.name });
                    setEditingName(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#7652BA] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            ) : (
              <h1 className="font-display text-3xl sm:text-[34px] font-bold tracking-[-0.025em] text-[#3A2859]">
                {circle.name}
              </h1>
            )}
            {!editingName && (
              <button
                type="button"
                onClick={() => {
                  setCircleNameDraft(circle.name);
                  setEditingName(true);
                }}
                className="text-xs font-medium text-[#7652BA] hover:underline cursor-pointer"
              >
                Rename circle
              </button>
            )}
          </div>
          <p className="text-sm text-slate-600 mt-1.5">
            Invite code: <strong className="font-mono text-[#3A2859]">{circle.inviteCode}</strong>
            <span className="mx-2" aria-hidden="true">·</span>
            No one is ever tracked without explicit consent. Stop sharing at any time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInviteForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] transition-colors shrink-0 self-start lg:self-auto cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Invite Family Member
        </button>
      </div>

      {statusFeedback && (
        <div className="rounded-xl bg-[#F3EEFC] border border-[#DED1F6] px-4 py-3 text-xs text-[#573691] flex items-center justify-between gap-4">
          <span>{statusFeedback}</span>
          <button type="button" onClick={() => setStatusFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Your Shared Status Bar */}
      <div className="rounded-2xl bg-[#3A2859] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-elevated">
        <div>
          <p className="text-xs font-semibold text-[#F4CBE0]">Your Voluntary Status ({userName})</p>
          <p className="text-sm text-slate-200 mt-1">
            Location sharing:{' '}
            <strong className="uppercase">{circle.yourSharingStatus}</strong>
            <span className="mx-2" aria-hidden="true">·</span>
            Safety status:{' '}
            <strong className={circle.yourSafetyStatus === 'safe' ? 'text-[#F2CBE3]' : 'text-[#FCA5A5]'}>
              {circle.yourSafetyStatus === 'safe' ? "I'm Safe" : circle.yourSafetyStatus === 'need-help' ? 'Need Help' : 'Not set'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMySharing('live')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              circle.yourSharingStatus === 'live' ? 'bg-[#A86495] text-white' : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Share location
          </button>
          <button
            type="button"
            onClick={() => setMySharing('paused')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              circle.yourSharingStatus === 'paused' ? 'bg-[#D97706] text-white' : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            <PauseCircle className="w-3.5 h-3.5" />
            Pause
          </button>
          <button
            type="button"
            onClick={() => setMySharing('stopped')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              circle.yourSharingStatus === 'stopped' ? 'bg-slate-600 text-white' : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            <StopCircle className="w-3.5 h-3.5" />
            Stop sharing
          </button>
          <span className="w-px h-6 bg-white/15 hidden sm:inline-block mx-1" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setMySafety('safe')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8F4E7E] hover:bg-[#6F3560] text-white text-xs font-semibold cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            I&rsquo;m Safe
          </button>
          <button
            type="button"
            onClick={() => setMySafety('need-help')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            I Need Help
          </button>
        </div>
      </div>

      {/* Invite Form */}
      {showInviteForm && (
        <form
          onSubmit={handleInviteMember}
          className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Family member name"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
          />
          <input
            type="text"
            value={inviteRel}
            onChange={(e) => setInviteRel(e.target.value)}
            placeholder="Relationship (e.g., Sister)"
            className="sm:w-52 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-[#7652BA] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#3A2859] text-white text-sm font-semibold hover:bg-[#4C3572] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Send Invite
          </button>
        </form>
      )}

      {/* Disaster Proximity Safety Notifications */}
      {proximityAlerts.length > 0 && (
        <div className="space-y-3">
          {proximityAlerts.map(({ member, hazard, distanceKm }) => (
            <div
              key={`${member.id}-${hazard.id}`}
              className="rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
                  <AlertTriangle className="w-4 h-4" />
                  Family Proximity Safety Update (DEMO DATA)
                </div>
                <p className="text-sm font-semibold text-[#3A2859]">
                  Your {member.relationship.toLowerCase()} ({member.name}) is approximately{' '}
                  <span className="tabular-nums">{distanceKm} km</span> from an area with a reported{' '}
                  {HAZARD_META[hazard.type].shortLabel.toLowerCase()} risk.
                </p>
                <p className="text-xs text-slate-600">
                  Consider checking in calmly. Nearest reference safe place:{' '}
                  <strong>{nearestShelter?.name || 'Civic Evacuation Hall'}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('risk-map', { filter: 'low-risk' })}
                className="px-4 py-2 rounded-xl bg-white border border-[#FDE68A] text-[#92400E] text-xs font-semibold hover:bg-[#FEF3C7] whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Safe Places
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Family Map + Member Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 shadow-elevated bg-[#F4EEF9] min-h-[420px]">
          <div className="w-full h-[420px]">
            <GoogleMap
              mapId={GMP_MAP_ID}
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              defaultCenter={{ lat: location.lat, lng: location.lng }}
              defaultZoom={13}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              className="w-full h-full"
            >
              <FitBoundsHelper pointsKey={mapPointsKey} points={mapPoints} padding={55} />

              {hazards
                .filter((h) => h.riskLevel !== 'low')
                .map((h) => (
                  <MapCircle
                    key={h.id}
                    center={{ lat: h.lat, lng: h.lng }}
                    radius={h.radiusMeters}
                    strokeColor={h.riskLevel === 'high' ? '#DC2626' : '#D97706'}
                    fillColor={h.riskLevel === 'high' ? '#DC2626' : '#D97706'}
                    fillOpacity={0.14}
                  />
                ))}

              {circle.yourSharingStatus === 'live' && (
                <AdvancedMarker position={{ lat: location.lat, lng: location.lng }}>
                  <span className="bg-[#7652BA] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border-2 border-white shadow">
                    YOU (Live)
                  </span>
                </AdvancedMarker>
              )}

              {acceptedMembers
                .filter((m) => m.sharingStatus === 'live' && typeof m.lat === 'number' && typeof m.lng === 'number')
                .map((m) => (
                  <AdvancedMarker
                    key={m.id}
                    position={{ lat: m.lat!, lng: m.lng! }}
                    title={`${m.name} · ${m.lastUpdated || ''}`}
                  >
                    <span
                      className="text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border-2 border-white shadow whitespace-nowrap"
                      style={{ backgroundColor: m.locationFreshness === 'live' ? '#7F416F' : '#D97706' }}
                    >
                      {m.locationFreshness === 'live' ? m.relationship : `${m.relationship} (Last known)`}
                    </span>
                  </AdvancedMarker>
                ))}
            </GoogleMap>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          {/* Accepted Members */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-elevated divide-y divide-slate-100 overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F7EBF3] flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Circle Members ({acceptedMembers.length})</span>
              <span>Only consenting live locations appear on map</span>
            </div>

            {acceptedMembers.map((m) => {
              const distFromYou =
                m.sharingStatus === 'live' && typeof m.lat === 'number' && typeof m.lng === 'number'
                  ? haversineKm(location.lat, location.lng, m.lat, m.lng)
                  : null;
              return (
                <div key={m.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#3A2859] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {initials(m.name)}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#3A2859]">
                        {m.name}{' '}
                        <span className="font-normal text-xs text-slate-500">· {m.relationship}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-semibold ${
                            m.safetyStatus === 'safe'
                              ? 'text-[#6F3560]'
                              : m.safetyStatus === 'need-help'
                              ? 'text-[#B91C1C]'
                              : 'text-slate-500'
                          }`}
                        >
                          {m.safetyStatus === 'safe'
                            ? "Marked I'm Safe"
                            : m.safetyStatus === 'need-help'
                            ? 'Needs Help'
                            : 'No recent check-in'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {m.locationFreshness === 'live'
                            ? 'Live location'
                            : m.locationFreshness === 'outdated'
                            ? 'Outdated / last known'
                            : 'Location unavailable'}
                        </span>
                      </p>
                      {m.sharingStatus === 'live' && m.areaName ? (
                        <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#7F416F]" />
                          {m.areaName}
                          {distFromYou !== null ? ` · ${distFromYou} km from you` : ''}
                          {m.lastUpdated ? ` · ${m.lastUpdated}` : ''}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-400 mt-1">
                          Location sharing is turned off by this member.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleMemberConsentDemo(m.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {m.sharingStatus === 'live' ? 'Pause (Demo)' : 'Share (Demo)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#B91C1C] cursor-pointer"
                      aria-label={`Remove ${m.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pending Invitations */}
          {pendingInvites.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
              <h2 className="text-xs font-semibold text-slate-500">Pending Invitations</h2>
              {pendingInvites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#3A2859]">
                      {inv.name} <span className="text-xs font-normal text-slate-500">· {inv.relationship}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {inv.inviteStatus === 'pending-received' ? 'Incoming invitation' : 'Awaiting acceptance'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {inv.inviteStatus === 'pending-received' && (
                      <button
                        type="button"
                        onClick={() => handleAcceptInvite(inv.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7F416F] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(inv.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5 hidden" />
                      {inv.inviteStatus === 'pending-received' ? 'Reject' : 'Cancel'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

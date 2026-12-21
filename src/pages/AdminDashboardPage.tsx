import { apiUrl } from '../services/apiConfig';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardList,
  History,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AdminAlertProposal,
  AdminCoordinator,
  AdminIncidentReport,
  AuditLogEntry,
  BuildingProfile,
  RelayEmergencyRequest,
  ResourceRequest,
} from '../types/suraksha';

interface AdminDashboardPageProps {
  building: BuildingProfile;
  resourceRequests: ResourceRequest[];
  onNotify: (message: string) => void;
  userName: string;
}

interface AdminOverviewResponse {
  summary: {
    activeRiskReports: number;
    incomingSosCount: number;
    pendingRelayCount: number;
    pendingIncidentsCount: number;
    alertsAwaitingApproval: number;
    approvedAlertsCount: number;
    activeCoordinatorsCount: number;
  };
  alertProposals: AdminAlertProposal[];
  incidentReports: AdminIncidentReport[];
  relayRequests: RelayEmergencyRequest[];
  coordinators: AdminCoordinator[];
  auditLogs: AuditLogEntry[];
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  building,
  resourceRequests,
  onNotify,
  userName,
}) => {
  // Admin session token lives strictly in React memory (never persisted in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminActor, setAdminActor] = useState<string>('');

  const [authStatus, setAuthStatus] = useState<{
    loaded: boolean;
    needsSetup: boolean;
    envConfigured: boolean;
  }>({ loaded: false, needsSetup: false, envConfigured: false });

  const [loginName, setLoginName] = useState(userName || 'Emergency Coordinator');
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'approvals' | 'incidents' | 'building' | 'coordinators' | 'audit'
  >('approvals');

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [newCoordName, setNewCoordName] = useState('');
  const [newCoordRole, setNewCoordRole] = useState('Ward Emergency Coordinator');
  const [newCoordArea, setNewCoordArea] = useState('');

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/admin/auth/status'))
      .then((r) => r.json())
      .then((data: { needsSetup?: boolean; envConfigured?: boolean }) => {
        if (!active) return;
        setAuthStatus({
          loaded: true,
          needsSetup: Boolean(data.needsSetup),
          envConfigured: Boolean(data.envConfigured),
        });
      })
      .catch(() => {
        if (!active) return;
        setAuthStatus({ loaded: true, needsSetup: false, envConfigured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(async (token: string) => {
    setLoadingOverview(true);
    try {
      const res = await fetch(apiUrl('/api/admin/overview'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setOverview(null);
        setAuthError('Your admin session expired. Please sign in again.');
        return;
      }
      if (!res.ok) throw new Error('Unable to load overview.');
      const data = (await res.json()) as AdminOverviewResponse;
      setOverview(data);
    } catch {
      setAuthError('Could not load coordinator overview from server.');
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    if (adminToken) {
      void fetchOverview(adminToken);
    }
  }, [adminToken, fetchOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint = authStatus.needsSetup ? '/api/admin/auth/claim' : '/api/admin/auth/login';
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: loginName.trim(), passcode }),
      });
      const data = (await res.json()) as { token?: string; actor?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setAdminToken(data.token);
      setAdminActor(data.actor || loginName.trim());
      setPasscode('');
      setAuthStatus((prev) => ({ ...prev, needsSetup: false }));
      onNotify(`Signed in to Admin Console as ${data.actor || loginName.trim()}.`);
    } catch {
      setAuthError('Network error while connecting to the authentication endpoint.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      try {
        await fetch(apiUrl('/api/admin/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore logout network error
      }
    }
    setAdminToken(null);
    setAdminActor('');
    setOverview(null);
    onNotify('Signed out of the Admin Console.');
  };

  const handleReviewAlert = async (id: string, decision: 'approve' | 'reject') => {
    if (!adminToken) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/alerts/${encodeURIComponent(id)}/review`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          decision,
          reviewNote: reviewNotes[id]?.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error('Review failed');
      onNotify(
        decision === 'approve'
          ? `Alert ${id} approved and published for citizen awareness.`
          : `Alert ${id} held back pending further verification.`
      );
      await fetchOverview(adminToken);
    } catch {
      onNotify('Could not submit alert review. Please try again.');
    }
  };

  const handleUpdateIncident = async (
    id: string,
    status: AdminIncidentReport['status']
  ) => {
    if (!adminToken) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/incidents/${encodeURIComponent(id)}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Update failed');
      onNotify(`Incident ${id} marked as ${status}.`);
      await fetchOverview(adminToken);
    } catch {
      onNotify('Could not update incident status.');
    }
  };

  const handleAddCoordinator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newCoordName.trim()) return;
    try {
      const res = await fetch(apiUrl('/api/admin/coordinators'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: newCoordName.trim(),
          role: newCoordRole.trim(),
          area: newCoordArea.trim() || 'Assigned Ward',
        }),
      });
      if (!res.ok) throw new Error('Failed to add coordinator');
      setNewCoordName('');
      setNewCoordArea('');
      onNotify('Authorised coordinator added and recorded in Audit History.');
      await fetchOverview(adminToken);
    } catch {
      onNotify('Could not add coordinator.');
    }
  };

  const handleToggleCoordinator = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(apiUrl(`/api/admin/coordinators/${encodeURIComponent(id)}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('Toggle failed');
      onNotify('Coordinator access updated and audited.');
      await fetchOverview(adminToken);
    } catch {
      onNotify('Could not update coordinator status.');
    }
  };

  // Unauthenticated View (First-run Claim or Sign In)
  if (!adminToken) {
    return (
      <div className="max-w-[540px] mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-elevated p-7 sm:p-9">
          <div className="w-12 h-12 rounded-2xl bg-[#3A2859] text-[#F4CBE0] flex items-center justify-center mb-5">
            <KeyRound className="w-6 h-6" />
          </div>

          <p className="text-xs font-semibold uppercase tracking-wide text-[#7F416F]">
            Authorised Personnel Only
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3A2859] mt-1">
            {authStatus.needsSetup
              ? 'Set Up Admin Console'
              : 'Admin & Emergency Coordinator Sign In'}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            {authStatus.needsSetup
              ? 'No administrator passcode is configured yet. Create a passcode (6+ characters) to claim this console. It is hashed with scrypt and kept strictly on the server.'
              : 'Sign in with your administrator passcode to review AI-identified alert drafts, verify community reports, and inspect audit history.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Your name / role label
              </label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="e.g., Ward Coordinator"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {authStatus.needsSetup ? 'Choose passcode (min 6 chars)' : 'Administrator passcode'}
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                minLength={authStatus.needsSetup ? 6 : 1}
                placeholder="Enter passcode"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                required
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy || !authStatus.loaded}
              className="w-full py-3 rounded-xl bg-[#3A2859] text-white text-sm font-semibold hover:bg-[#7652BA] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {authBusy
                ? 'Verifying...'
                : authStatus.needsSetup
                ? 'Create Passcode & Enter Console'
                : 'Sign In to Admin Console'}
            </button>
          </form>

          <p className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            Session tokens are stored solely in active memory and cleared when you sign out or
            refresh. For production deployments, set the <span className="font-mono">ADMIN_PASSCODE</span>{' '}
            environment variable on your server.
          </p>
        </div>
      </div>
    );
  }

  const buildingIssuesCount = building.checklist.filter(
    (i) => i.status === 'needs-attention' || i.status === 'unavailable'
  ).length;

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#7F416F]">
            Human-in-the-Loop Governance
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#3A2859] mt-1.5">
            Admin &amp; Emergency Coordinator Console
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            Signed in as <strong className="text-[#3A2859]">{adminActor}</strong> · No AI-identified
            or unverified alert is published without explicit human approval.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              void fetchOverview(adminToken);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#3A2859] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              void handleLogout();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#3A2859] text-white text-xs font-semibold hover:bg-[#7652BA] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Overview Metrics */}
      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
          {[
            { label: 'Risk Reports', value: overview.summary.activeRiskReports, tone: 'text-[#3A2859]' },
            { label: 'Incoming SOS', value: overview.summary.incomingSosCount, tone: 'text-[#B91C1C]' },
            { label: 'Relay Pending', value: overview.summary.pendingRelayCount, tone: 'text-[#B45309]' },
            { label: 'Unverified Inc.', value: overview.summary.pendingIncidentsCount, tone: 'text-[#B45309]' },
            { label: 'Awaiting Appr.', value: overview.summary.alertsAwaitingApproval, tone: 'text-[#7652BA]' },
            { label: 'Bldg Updates', value: buildingIssuesCount, tone: 'text-[#7F416F]' },
            { label: 'Help Requests', value: resourceRequests.length, tone: 'text-[#3A2859]' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-elevated"
            >
              <p className="text-[11px] font-medium text-slate-500">{stat.label}</p>
              <p className={`font-display text-2xl font-bold mt-1 tabular-nums ${stat.tone}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-xl w-fit mb-6"
        role="tablist"
      >
        {[
          { id: 'approvals' as const, label: 'Human Approval Queue', icon: ShieldCheck },
          { id: 'incidents' as const, label: 'Incidents & Relay', icon: AlertTriangle },
          { id: 'building' as const, label: 'Building & Assistance', icon: Building2 },
          { id: 'coordinators' as const, label: 'Coordinators', icon: Users },
          { id: 'audit' as const, label: 'Audit History', icon: History },
        ].map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-white text-[#3A2859] shadow-sm'
                  : 'text-slate-600 hover:text-[#3A2859]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Human Approval Queue */}
      {activeTab === 'approvals' && overview && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated divide-y divide-slate-100 overflow-hidden">
          {overview.alertProposals.map((proposal) => {
            const isPending = proposal.status === 'Pending Approval';
            return (
              <article key={proposal.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-500">
                    <span className="font-mono font-semibold text-[#3A2859]">{proposal.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#7652BA]">{proposal.sourceType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proposal.locationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proposal.createdAt}</span>
                  </div>
                  <span
                    className={`font-semibold px-2.5 py-0.5 rounded border ${
                      proposal.status === 'Approved & Published'
                        ? 'bg-[#FDECF5] text-[#6F3560] border-[#EBC3DA]'
                        : proposal.status === 'Rejected'
                        ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                        : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                    }`}
                  >
                    {proposal.status}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-[#3A2859]">
                  {proposal.title}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{proposal.message}</p>

                {isPending ? (
                  <div className="pt-2 flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={reviewNotes[proposal.id] || ''}
                      onChange={(e) =>
                        setReviewNotes((p) => ({ ...p, [proposal.id]: e.target.value }))
                      }
                      placeholder="Optional reviewer note recorded in audit log"
                      className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          void handleReviewAlert(proposal.id, 'approve');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6F3560] text-white text-xs font-semibold hover:bg-[#632C55] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleReviewAlert(proposal.id, 'reject');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#FECACA] text-[#B91C1C] text-xs font-semibold hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 pt-1">
                    Reviewed by <strong>{proposal.reviewedBy}</strong> at {proposal.reviewedAt}
                    {proposal.reviewNote ? ` · Note: ${proposal.reviewNote}` : ''}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Tab 2: Incidents & Relay Oversight */}
      {activeTab === 'incidents' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Reported Incidents
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {overview.incidentReports.map((inc) => (
                <div key={inc.id} className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-500">{inc.id}</span>
                    <span className="font-semibold text-[#3A2859]">{inc.status}</span>
                  </div>
                  <p className="font-medium text-sm text-[#3A2859]">{inc.title}</p>
                  <p className="text-xs text-slate-500">
                    {inc.category} · {inc.locationLabel} · {inc.source}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(['Verified', 'Rejected', 'Resolved'] as const).map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        onClick={() => {
                          void handleUpdateIncident(inc.id, nextStatus);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          inc.status === nextStatus
                            ? 'bg-[#3A2859] text-white border-[#3A2859]'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {nextStatus}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Community Connect Relay Queue
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {overview.relayRequests.map((req) => (
                <div key={req.id} className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#7652BA]">{req.id}</span>
                    <span className="font-medium text-slate-600">{req.relayStatus}</span>
                  </div>
                  <p className="text-sm font-medium text-[#3A2859]">{req.category}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{req.message}</p>
                  <p className="text-xs text-slate-500">
                    {req.requesterName} · {req.locationLabel} · Hops: {req.hopCount}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Building & Community Assistance Summary */}
      {activeTab === 'building' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#7F416F]" />
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Registered Building Snapshot
              </h2>
            </div>
            <p className="text-sm font-semibold text-[#3A2859]">{building.name}</p>
            <p className="text-xs text-slate-600 leading-relaxed">{building.latestUpdate}</p>
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-slate-500">Floors / Units</p>
                <p className="font-semibold text-[#3A2859] tabular-nums">
                  {building.floors} / {building.units}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Next Checkup</p>
                <p className="font-semibold text-[#3A2859] tabular-nums">
                  {building.nextInspectionDate}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Open Issues</p>
                <p className="font-semibold text-[#B45309] tabular-nums">{buildingIssuesCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated p-6 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#7652BA]" />
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Give &amp; Get Assistance Requests
              </h2>
            </div>
            {resourceRequests.length === 0 ? (
              <p className="text-sm text-slate-500">No active community assistance requests.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-sm">
                {resourceRequests.slice(0, 6).map((rr) => (
                  <li key={rr.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#3A2859] truncate">{rr.category}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {rr.requesterName} · {rr.areaName}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#7F416F] shrink-0">
                      {rr.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Coordinators */}
      {activeTab === 'coordinators' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCoordinator}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-elevated p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <UserPlus className="w-4.5 h-4.5 text-[#7652BA]" />
              <h2 className="font-display text-lg font-semibold text-[#3A2859]">
                Add Coordinator
              </h2>
            </div>
            <input
              type="text"
              value={newCoordName}
              onChange={(e) => setNewCoordName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
              required
            />
            <input
              type="text"
              value={newCoordRole}
              onChange={(e) => setNewCoordRole(e.target.value)}
              placeholder="Role"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
            />
            <input
              type="text"
              value={newCoordArea}
              onChange={(e) => setNewCoordArea(e.target.value)}
              placeholder="Assigned ward / area"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#3A2859] focus:outline-none focus:border-[#7652BA]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] cursor-pointer"
            >
              Grant Coordinator Access
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-elevated divide-y divide-slate-100 overflow-hidden">
            {overview.coordinators.map((coord) => (
              <div
                key={coord.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-[#3A2859]">{coord.name}</p>
                  <p className="text-xs text-slate-500">
                    {coord.role} · {coord.area} · Added {coord.addedAt}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-semibold ${
                      coord.status === 'Active' ? 'text-[#6F3560]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {coord.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void handleToggleCoordinator(coord.id);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#3A2859] hover:bg-slate-50 cursor-pointer"
                  >
                    {coord.status === 'Active' ? 'Revoke' : 'Restore'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Audit History */}
      {activeTab === 'audit' && overview && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <Activity className="w-4.5 h-4.5 text-[#7F416F]" />
            <h2 className="font-display text-lg font-semibold text-[#3A2859]">
              Chronological Audit History
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {overview.auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-[#3A2859]">
                    {log.action}{' '}
                    <span className="font-mono font-normal text-slate-500">({log.target})</span>
                  </p>
                  <p className="text-slate-600 mt-0.5">{log.detail}</p>
                </div>
                <div className="text-slate-500 sm:text-right shrink-0 tabular-nums">
                  <p className="font-medium text-slate-700">{log.actor}</p>
                  <p>{log.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

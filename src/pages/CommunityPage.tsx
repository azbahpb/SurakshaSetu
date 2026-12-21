import { apiUrl } from '../services/apiConfig';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdvancedMarker, Map as GoogleMap } from '@vis.gl/react-google-maps';
import {
  CheckCircle2,
  Flag,
  HeartHandshake,
  Info,
  MapPin,
  MessageSquare,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import type {
  RelayEmergencyRequest,
  ResourceCategory,
  ResourceOffer,
  ResourceRequest,
  UserLocation,
} from '../types/suraksha';
import { RESOURCE_CATEGORIES, matchOffersToRequest } from '../services/phase3Data';
import { GMP_ATTRIBUTION_IDS, GMP_MAP_ID } from '../services/googleMapsApi';

interface CommunityPageProps {
  location: UserLocation;
  userName: string;
  offers: ResourceOffer[];
  onChangeOffers: (next: ResourceOffer[]) => void;
  requests: ResourceRequest[];
  onChangeRequests: (next: ResourceRequest[]) => void;
  isOffline: boolean;
}

const RELAY_CATEGORIES: RelayEmergencyRequest['category'][] = [
  'Flood Rescue',
  'Medical Help',
  'Trapped / Stranded',
  'Fire / Hazard',
  'Supply Emergency',
  'General SOS',
];

export const CommunityPage: React.FC<CommunityPageProps> = ({
  location,
  userName,
  offers,
  onChangeOffers,
  requests,
  onChangeRequests,
  isOffline,
}) => {
  const [activeTab, setActiveTab] = useState<'give-get' | 'relay' | 'coordinator'>('give-get');

  // Give & Get state
  const [ggMode, setGgMode] = useState<'need' | 'provide'>('need');
  const [reqCategory, setReqCategory] = useState<ResourceCategory>('Drinking water');
  const [reqUrgency, setReqUrgency] = useState<ResourceRequest['urgency']>('Urgent');
  const [reqDesc, setReqDesc] = useState('');
  const [reqArea, setReqArea] = useState(location.name);
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});

  const [offerCategory, setOfferCategory] = useState<ResourceCategory>('Drinking water');
  const [offerItem, setOfferItem] = useState('');
  const [offerQty, setOfferQty] = useState('');
  const [offerArea, setOfferArea] = useState(location.name);
  const [offerAvail, setOfferAvail] = useState('Today until 20:00');
  const [offerValid, setOfferValid] = useState('Valid for 12 hours');
  const [offerPref, setOfferPref] = useState<ResourceOffer['contactPreference']>('In-app message only');
  const [ggNotice, setGgNotice] = useState<string | null>(null);

  // Community Connect Relay state
  const [relayItems, setRelayItems] = useState<RelayEmergencyRequest[]>([]);
  const [relayLoading, setRelayLoading] = useState(false);
  const [relayMessage, setRelayMessage] = useState('');
  const [relayCategory, setRelayCategory] = useState<RelayEmergencyRequest['category']>('Flood Rescue');
  const [relayNotice, setRelayNotice] = useState<string | null>(null);
  const [coordNoteDraft, setCoordNoteDraft] = useState<Record<string, string>>({});
  const [coordUnitDraft, setCoordUnitDraft] = useState<Record<string, string>>({});

  const loadRelayRequests = useCallback(async () => {
    if (isOffline) return;
    setRelayLoading(true);
    try {
      const res = await fetch(apiUrl('/api/relay/requests'));
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.requests)) {
          setRelayItems(data.requests);
        }
      }
    } catch {
      // Preserve existing state silently if offline
    } finally {
      setRelayLoading(false);
    }
  }, [isOffline]);

  useEffect(() => {
    void loadRelayRequests();
  }, [loadRelayRequests]);

  // Google Maps pins are rendered declaratively inside <GoogleMap>.

  // Give & Get handlers
  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqDesc.trim()) return;
    const tempReq: ResourceRequest = {
      id: `req-${Date.now()}`,
      requesterName: userName,
      category: reqCategory,
      description: reqDesc.trim(),
      areaName: reqArea.trim() || location.name,
      lat: location.lat,
      lng: location.lng,
      urgency: reqUrgency,
      status: 'Searching for assistance',
      connectionState: 'none',
      messages: [],
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const matches = matchOffersToRequest(tempReq, offers);
    if (matches.length > 0) {
      tempReq.status = 'Match found';
      tempReq.matchedOfferId = matches[0].id;
    }

    onChangeRequests([tempReq, ...requests]);
    setReqDesc('');
    setGgNotice(
      matches.length > 0
        ? `Match found nearby: ${matches[0].itemName} offered by ${matches[0].providerName} (${matches[0].distanceKm} km away).`
        : 'Request submitted and searching for nearby community offers.'
    );
  };

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerItem.trim() || !offerQty.trim()) return;
    const offer: ResourceOffer = {
      id: `off-${Date.now()}`,
      providerName: `${userName} (Community)`,
      category: offerCategory,
      itemName: offerItem.trim(),
      quantity: offerQty.trim(),
      areaName: offerArea.trim() || location.name,
      lat: location.lat + 0.006,
      lng: location.lng - 0.005,
      distanceKm: 0.9,
      availability: offerAvail.trim() || 'Available today',
      contactPreference: offerPref,
      validUntil: offerValid.trim() || 'Today',
      verifiedSource: 'Community submitted',
      isDemoData: false,
    };
    onChangeOffers([offer, ...offers]);
    setOfferItem('');
    setOfferQty('');
    setGgNotice('Your resource offer is listed. Exact address and phone remain private.');
  };

  const updateRequest = (id: string, fn: (r: ResourceRequest) => ResourceRequest) => {
    onChangeRequests(requests.map((r) => (r.id === id ? fn(r) : r)));
  };

  // Community Connect Relay handlers
  const handleCreateRelay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!relayMessage.trim()) return;
    setRelayNotice(null);

    if (isOffline) {
      const localId = `SS-LOC-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const offlinePacket: RelayEmergencyRequest = {
        id: localId,
        requesterName: userName,
        message: relayMessage.trim(),
        category: relayCategory,
        locationLabel: `${location.name} (offline cached)`,
        lat: location.lat,
        lng: location.lng,
        createdAt: now,
        updatedAt: now,
        relayStatus: 'Waiting for connection',
        hopCount: 0,
        acknowledged: false,
        responseState: 'Awaiting Review',
        queuedLocally: true,
        timeline: [
          { step: 1, actor: `${userName} (User A)`, status: 'SOS created', time: now, note: 'Stored locally while offline.' },
          { step: 2, actor: 'Offline Queue', status: 'Waiting for connection', time: now, note: 'Will attempt delivery once connectivity returns.' },
        ],
      };
      setRelayItems((prev) => [offlinePacket, ...prev]);
      setRelayMessage('');
      setRelayNotice('You are offline. SOS request queued locally—it has NOT been delivered yet.');
      return;
    }

    try {
      const res = await fetch(apiUrl('/api/relay/requests'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requesterName: userName,
          message: relayMessage.trim(),
          category: relayCategory,
          locationLabel: `${location.name}${location.region ? `, ${location.region}` : ''}`,
          lat: location.lat,
          lng: location.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not queue relay packet.');
      setRelayItems((prev) => [data.request, ...prev]);
      setRelayMessage('');
      setRelayNotice(`SOS packet ${data.request.id} created. Waiting for relay or coordinator delivery.`);
    } catch {
      setRelayNotice('Could not reach the relay backend right now.');
    }
  };

  const handleRelayHop = async (id: string, deliverToCoordinator: boolean) => {
    try {
      const res = await fetch(apiUrl(`/api/relay/requests/${encodeURIComponent(id)}/relay`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actorName: deliverToCoordinator ? 'Relay Bridge (Online Volunteer)' : 'Nearby Participant (Simulated Hop)',
          deliverToCoordinator,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setRelayItems((prev) => prev.map((item) => (item.id === id ? data.request : item)));
    } catch {
      setRelayNotice('Relay step requires backend connectivity.');
    }
  };

  const handleCoordinatorAck = async (
    id: string,
    responseState: 'Team Assigned' | 'Assistance En Route' | 'Resolved'
  ) => {
    try {
      const res = await fetch(apiUrl(`/api/relay/requests/${encodeURIComponent(id)}/acknowledge`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coordinatorNote: coordNoteDraft[id] || 'Acknowledged by local coordinator.',
          assignedUnit: coordUnitDraft[id] || 'Ward Response Unit A',
          responseState,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setRelayItems((prev) => prev.map((item) => (item.id === id ? data.request : item)));
    } catch {
      setRelayNotice('Coordinator update failed. Please try again.');
    }
  };

  const awaitingAckCount = useMemo(
    () => relayItems.filter((r) => !r.acknowledged).length,
    [relayItems]
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#7F416F]">
            Action to Precaution · Community Assistance &amp; Relay
          </p>
          <h1 className="font-display mt-1.5 text-3xl sm:text-[34px] font-bold tracking-[-0.025em] text-[#3A2859]">
            Community Hub
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl leading-relaxed">
            Share essential supplies through Give &amp; Get or coordinate emergency message relays
            through Community Connect.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit">
          {[
            { id: 'give-get', label: 'Give & Get' },
            { id: 'relay', label: 'Community Connect (Relay)' },
            { id: 'coordinator', label: `Coordinator Dashboard (${awaitingAckCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'give-get' | 'relay' | 'coordinator')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id ? 'bg-white text-[#3A2859] shadow-sm' : 'text-slate-600 hover:text-[#3A2859]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: GIVE & GET */}
      {activeTab === 'give-get' && (
        <div className="space-y-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGgMode('need')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                ggMode === 'need' ? 'bg-[#7652BA] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Request Assistance
            </button>
            <button
              type="button"
              onClick={() => setGgMode('provide')}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                ggMode === 'provide' ? 'bg-[#7F416F] text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              Provide Assistance
            </button>
          </div>

          {ggNotice && (
            <div className="rounded-xl bg-[#FDF0F7] border border-[#ECC7DC] px-4 py-3 text-xs font-medium text-[#7F416F]">
              {ggNotice}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Creator Panel */}
            <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-elevated p-6">
              {ggMode === 'need' ? (
                <form onSubmit={handleCreateRequest} className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#3A2859]">
                      What do you need help with?
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Personal phone numbers and exact addresses are kept private until you choose to connect.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                      <select
                        value={reqCategory}
                        onChange={(e) => setReqCategory(e.target.value as ResourceCategory)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      >
                        {RESOURCE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Urgency</label>
                      <select
                        value={reqUrgency}
                        onChange={(e) => setReqUrgency(e.target.value as ResourceRequest['urgency'])}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      >
                        <option value="Normal">Normal</option>
                        <option value="Urgent">Urgent</option>
                        <option value="Critical">Critical</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Locality / general area</label>
                    <input
                      type="text"
                      value={reqArea}
                      onChange={(e) => setReqArea(e.target.value)}
                      placeholder="e.g., Andheri West"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Describe your requirement</label>
                    <textarea
                      rows={3}
                      value={reqDesc}
                      onChange={(e) => setReqDesc(e.target.value)}
                      placeholder="e.g., Need 2 cans of drinking water for a household with elderly members..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#7652BA] text-white text-sm font-semibold hover:bg-[#6340A3] cursor-pointer"
                  >
                    Find Nearby Assistance
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCreateOffer} className="space-y-3.5">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#3A2859]">
                      Offer Community Resources
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Marked clearly as community-submitted assistance.
                    </p>
                  </div>

                  <select
                    value={offerCategory}
                    onChange={(e) => setOfferCategory(e.target.value as ResourceCategory)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {RESOURCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={offerItem}
                    onChange={(e) => setOfferItem(e.target.value)}
                    placeholder="Item available (e.g., Bottled drinking water)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={offerQty}
                      onChange={(e) => setOfferQty(e.target.value)}
                      placeholder="Quantity (e.g., 5 litres)"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="text"
                      value={offerArea}
                      onChange={(e) => setOfferArea(e.target.value)}
                      placeholder="General locality"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={offerAvail}
                      onChange={(e) => setOfferAvail(e.target.value)}
                      placeholder="Availability"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="text"
                      value={offerValid}
                      onChange={(e) => setOfferValid(e.target.value)}
                      placeholder="Valid until"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <select
                    value={offerPref}
                    onChange={(e) => setOfferPref(e.target.value as ResourceOffer['contactPreference'])}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="In-app message only">In-app message only (Private)</option>
                    <option value="Masked callback request">Masked callback request</option>
                  </select>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#7F416F] text-white text-sm font-semibold hover:bg-[#A86495] cursor-pointer"
                  >
                    Publish Offer
                  </button>
                </form>
              )}
            </div>

            {/* Active Requests + Available Offers */}
            <div className="lg:col-span-7 space-y-6">
              {requests.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-display text-lg font-bold text-[#3A2859]">
                    Your Assistance Requests &amp; Matches
                  </h2>
                  {requests.map((r) => {
                    const matched = offers.find((o) => o.id === r.matchedOfferId);
                    return (
                      <div key={r.id} className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#7652BA]">{r.status}</span>
                          <span className="text-slate-500">{r.category} · {r.urgency} · {r.createdAt}</span>
                        </div>
                        <p className="text-sm font-medium text-[#3A2859]">{r.description}</p>

                        {matched && (
                          <div className="rounded-xl bg-[#FDF0F7] border border-[#ECC7DC] p-3.5 text-xs space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[#7F416F]">
                                Matched: {matched.itemName} ({matched.distanceKm} km away)
                              </span>
                              <span>{matched.verifiedSource}</span>
                            </div>
                            <p className="text-slate-700">
                              {matched.providerName} · {matched.quantity} · {matched.areaName} ({matched.contactPreference})
                            </p>

                            <div className="flex flex-wrap gap-2 pt-1">
                              {r.connectionState === 'none' && (
                                <button
                                  type="button"
                                  onClick={() => updateRequest(r.id, (prev) => ({ ...prev, connectionState: 'requested' }))}
                                  className="px-3 py-1.5 rounded-lg bg-[#7F416F] text-white font-semibold cursor-pointer"
                                >
                                  Request Connection
                                </button>
                              )}
                              {r.connectionState === 'requested' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateRequest(r.id, (prev) => ({
                                        ...prev,
                                        connectionState: 'accepted',
                                        status: 'Connection accepted',
                                      }))
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-[#8F4E7E] text-white font-semibold cursor-pointer"
                                  >
                                    Accept (Demo)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => updateRequest(r.id, (prev) => ({ ...prev, connectionState: 'declined' }))}
                                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                              {r.status === 'Connection accepted' && (
                                <button
                                  type="button"
                                  onClick={() => updateRequest(r.id, (prev) => ({ ...prev, status: 'Assistance completed' }))}
                                  className="px-3 py-1.5 rounded-lg bg-[#3A2859] text-white font-semibold cursor-pointer"
                                >
                                  Mark Completed
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => updateRequest(r.id, (prev) => ({ ...prev, flaggedSuspicious: true }))}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-slate-500 hover:text-[#B91C1C] cursor-pointer"
                              >
                                <Flag className="w-3 h-3" />
                                {r.flaggedSuspicious ? 'Flagged for review' : 'Report suspicious'}
                              </button>
                            </div>

                            {/* Safe in-app message box */}
                            {r.connectionState === 'accepted' && (
                              <div className="pt-2 border-t border-[#ECC7DC] space-y-2">
                                {r.messages.map((m) => (
                                  <p key={m.id} className="text-[11px] bg-white rounded-lg px-2.5 py-1.5 border border-[#F9E4F0]">
                                    <strong>{m.sender}:</strong> {m.text} <span className="text-slate-400">({m.time})</span>
                                  </p>
                                ))}
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={chatDrafts[r.id] || ''}
                                    onChange={(e) => setChatDrafts({ ...chatDrafts, [r.id]: e.target.value })}
                                    placeholder="Send a safe in-app message (no need to share phone)..."
                                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const text = (chatDrafts[r.id] || '').trim();
                                      if (!text) return;
                                      updateRequest(r.id, (prev) => ({
                                        ...prev,
                                        messages: [
                                          ...prev.messages,
                                          { id: `msg-${Date.now()}`, sender: userName, text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
                                        ],
                                      }));
                                      setChatDrafts({ ...chatDrafts, [r.id]: '' });
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#7F416F] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Send
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-[#3A2859]">
                    Nearby Community Offers
                  </h2>
                  <span className="text-xs text-slate-500">DEMO + community entries</span>
                </div>
                <div className="divide-y divide-slate-100 bg-white rounded-2xl border border-slate-200 shadow-elevated overflow-hidden">
                  {offers.map((o) => (
                    <div key={o.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500">
                          <span className="font-semibold text-[#7F416F]">{o.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{o.verifiedSource}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">~{o.distanceKm} km away</span>
                        </p>
                        <p className="text-sm font-semibold text-[#3A2859]">{o.itemName}</p>
                        <p className="text-xs text-slate-600">
                          {o.providerName} · {o.quantity} · {o.areaName} · {o.availability}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-500 shrink-0">{o.validUntil}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2 & 3: COMMUNITY CONNECT RELAY & COORDINATOR DASHBOARD */}
      {(activeTab === 'relay' || activeTab === 'coordinator') && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-4 py-3 flex items-start gap-2.5 text-xs text-[#92400E] leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Network limitation note:</strong> Ordinary web browsers cannot automatically
              run an offline Bluetooth mesh network. SurakshaSetu implements a real backend-backed
              relay prototype when online, queues messages locally if offline, and never marks a
              request as &ldquo;Delivered&rdquo; until delivery is actually acknowledged.
            </span>
          </div>

          {relayNotice && (
            <div className="rounded-xl bg-[#F3EEFC] border border-[#DED1F6] px-4 py-3 text-xs text-[#573691]">
              {relayNotice}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Create SOS Relay OR Coordinator summary */}
            <div className="lg:col-span-5 space-y-5">
              {activeTab === 'relay' ? (
                <form onSubmit={handleCreateRelay} className="rounded-2xl bg-[#3A2859] text-white p-6 shadow-elevated space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-[#FCA5A5]">User A → B → C → Coordinator</p>
                    <h2 className="font-display text-xl font-bold mt-1">
                      Create Relay SOS Packet
                    </h2>
                    <p className="text-xs text-slate-300 mt-1">
                      Generates a unique request ID recorded in the relay queue (or locally if offline).
                    </p>
                  </div>

                  <select
                    value={relayCategory}
                    onChange={(e) => setRelayCategory(e.target.value as RelayEmergencyRequest['category'])}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#0F172A] text-sm"
                  >
                    {RELAY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  <textarea
                    rows={3}
                    value={relayMessage}
                    onChange={(e) => setRelayMessage(e.target.value)}
                    placeholder="Briefly describe the emergency and landmarks..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#0F172A] text-sm resize-none"
                  />

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold cursor-pointer"
                  >
                    {isOffline ? <WifiOff className="w-4 h-4" /> : <Radio className="w-4 h-4" />}
                    {isOffline ? 'Queue SOS Locally (Offline)' : 'Create SOS Relay Packet'}
                  </button>
                </form>
              ) : (
                <div className="rounded-2xl bg-[#3A2859] text-white p-6 shadow-elevated space-y-3">
                  <div className="flex items-center gap-2 text-[#F4CBE0] text-xs font-semibold">
                    <UserCheck className="w-4 h-4" />
                    Authorised Coordinator View (Demo Role)
                  </div>
                  <h2 className="font-display text-2xl font-bold">
                    {awaitingAckCount} request{awaitingAckCount === 1 ? '' : 's'} awaiting acknowledgement
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    In production deployment, this dashboard requires verified coordinator
                    authentication. Acknowledge packets, assign units, and keep response statuses
                    factual.
                  </p>
                </div>
              )}

              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-elevated bg-[#F4EEF9] h-[300px]">
                <GoogleMap
                  mapId={GMP_MAP_ID}
                  internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                  defaultCenter={{ lat: location.lat, lng: location.lng }}
                  defaultZoom={12}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={false}
                  className="w-full h-full min-h-[260px]"
                >
                  {relayItems.map((r) => (
                    <AdvancedMarker
                      key={r.id}
                      position={{ lat: r.lat ?? location.lat, lng: r.lng ?? location.lng }}
                      title={`${r.category} · ${r.relayStatus}`}
                    >
                      <span
                        className="text-white text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-white shadow whitespace-nowrap"
                        style={{ backgroundColor: r.acknowledged ? '#8F4E7E' : '#DC2626' }}
                      >
                        {r.id}
                      </span>
                    </AdvancedMarker>
                  ))}
                </GoogleMap>
              </div>
            </div>

            {/* Right: Relay Packet List & Timeline */}
            <div className="lg:col-span-7 space-y-4">
              {relayLoading && relayItems.length === 0 ? (
                <p className="text-sm text-slate-500 p-6">Loading relay requests...</p>
              ) : (
                relayItems.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl bg-white border border-slate-200 shadow-elevated p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-[#3A2859]">{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.hopCount} hop{item.hopCount === 1 ? '' : 's'}</span>
                          {item.isDemoData && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#B45309] font-semibold">DEMO DATA</span>
                            </>
                          )}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#3A2859] mt-1">
                          {item.requesterName} — {item.locationLabel}
                        </h3>
                      </div>

                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1 ${
                          item.acknowledged ? 'text-[#6F3560]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {item.acknowledged ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        {item.relayStatus}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 bg-[#F7EBF3] border border-slate-200/70 rounded-xl px-4 py-3">
                      {item.message}
                    </p>

                    {/* Relay Timeline */}
                    <ol className="space-y-2 border-t border-slate-100 pt-3">
                      {item.timeline.map((t) => (
                        <li key={`${item.id}-${t.step}`} className="flex items-start gap-2.5 text-xs">
                          <span className="font-mono font-semibold text-[#7652BA] tabular-nums shrink-0">
                            {t.step}.
                          </span>
                          <div>
                            <strong className="text-[#3A2859]">{t.status}</strong> · {t.actor}{' '}
                            <span className="text-slate-400">({t.time})</span>
                            <p className="text-slate-500">{t.note}</p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {activeTab === 'relay' && !item.acknowledged && !item.queuedLocally && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => {
                            void handleRelayHop(item.id, false);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#3A2859] hover:bg-slate-50 cursor-pointer"
                        >
                          <HeartHandshake className="w-3.5 h-3.5 text-[#7F416F]" />
                          Simulate Nearby Hop
                        </button>
                        {item.relayStatus !== 'Delivered to coordinator' && (
                          <button
                            type="button"
                            onClick={() => {
                              void handleRelayHop(item.id, true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#7652BA] text-white text-xs font-semibold hover:bg-[#6340A3] cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Forward to Coordinator
                          </button>
                        )}
                      </div>
                    )}

                    {activeTab === 'coordinator' && !item.queuedLocally && (
                      <div className="pt-3 border-t border-slate-100 space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={coordUnitDraft[item.id] || ''}
                            onChange={(e) => setCoordUnitDraft({ ...coordUnitDraft, [item.id]: e.target.value })}
                            placeholder="Assign unit (e.g., Boat Team 2)"
                            className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
                          />
                          <input
                            type="text"
                            value={coordNoteDraft[item.id] || ''}
                            onChange={(e) => setCoordNoteDraft({ ...coordNoteDraft, [item.id]: e.target.value })}
                            placeholder="Coordinator note / update"
                            className="px-3 py-2 rounded-lg border border-slate-200 text-xs"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void handleCoordinatorAck(item.id, 'Team Assigned');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3A2859] text-white text-xs font-semibold cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 text-[#F4CBE0]" />
                            Acknowledge &amp; Assign
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void handleCoordinatorAck(item.id, 'Assistance En Route');
                            }}
                            className="px-3.5 py-2 rounded-lg bg-[#7F416F] text-white text-xs font-semibold cursor-pointer"
                          >
                            Mark En Route
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void handleCoordinatorAck(item.id, 'Resolved');
                            }}
                            className="px-3.5 py-2 rounded-lg border border-[#EBC3DA] bg-[#FDECF5] text-[#6F3560] text-xs font-semibold cursor-pointer"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      </div>
                    )}

                    {item.coordinatorNote && (
                      <p className="text-xs text-[#6F3560] bg-[#FDECF5] border border-[#EBC3DA] rounded-lg px-3 py-2">
                        <strong className="mr-1">Coordinator update ({item.responseState}):</strong>
                        {item.coordinatorNote} {item.assignedUnit ? `— Unit: ${item.assignedUnit}` : ''}
                      </p>
                    )}

                    <div className="text-[11px] text-slate-400 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {item.locationLabel}</span>
                      <span className="inline-flex items-center gap-1"><MessageSquare className="w-3 h-3" /> Updated {item.updatedAt}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

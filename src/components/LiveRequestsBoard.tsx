'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Headphones,
  Loader2,
  PhoneCall,
  RefreshCw,
  UserPlus,
  Users,
  Video,
  Zap,
} from 'lucide-react';
import { CrmDatabase, Role, User } from '@/types/crm';
import { NavTab } from './OverviewSection';
import { formatINR, getPaymentBreakdown, ROLE_META } from './ui';

export type LiveRequestCategory =
  | 'ALL'
  | 'ONBOARDING'
  | 'BILLING_RECHARGE'
  | 'MEET'
  | 'TICKET'
  | 'FOLLOWUP';

export interface LiveRequestItem {
  id: string;
  category: Exclude<LiveRequestCategory, 'ALL'>;
  fromName: string;
  fromRoleLabel: string;
  toDeptLabel: string;
  title: string;
  subtitle: string;
  createdAt: string;
  waitingLabel: string;
  waitingMinutes: number;
  urgency: 'URGENT' | 'WARNING' | 'NORMAL';
  needsMyAction: boolean;
  isMySentOrTeam: boolean;
  targetTab: NavTab;
  actionLabel: string;
  quickAction?: {
    label: string;
    actionName: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    payload: Record<string, any>;
  };
}

function computeWaiting(iso?: string): { minutes: number; label: string; urgency: 'URGENT' | 'WARNING' | 'NORMAL' } {
  if (!iso) return { minutes: 0, label: 'Just now', urgency: 'NORMAL' };
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return { minutes: 0, label: 'Active', urgency: 'NORMAL' };
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  const urgency: 'URGENT' | 'WARNING' | 'NORMAL' =
    diffMin >= 120 ? 'URGENT' : diffMin >= 30 ? 'WARNING' : 'NORMAL';

  if (diffMin < 2) return { minutes: diffMin, label: 'Just now', urgency };
  if (diffMin < 60) return { minutes: diffMin, label: `${diffMin}m waiting`, urgency };
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) {
    const rem = diffMin % 60;
    return { minutes: diffMin, label: rem > 0 ? `${hrs}h ${rem}m waiting` : `${hrs}h waiting`, urgency };
  }
  const days = Math.floor(hrs / 24);
  return { minutes: diffMin, label: `${days}d waiting`, urgency };
}

export function buildLiveRequestItems(db: CrmDatabase, currentUser: User): LiveRequestItem[] {
  const role: Role = currentUser.role;
  const isSupport = role === 'SUPPORT';
  const items: LiveRequestItem[] = [];

  // 1. CLIENT ONBOARDING REQUESTS
  for (const o of db.onboardingRequests || []) {
    if (o.status === 'PENDING_APPROVAL') {
      const w = computeWaiting(o.updatedAt || o.createdAt);
      const isMine = o.agentId === currentUser.id || (o.agentName || '').toLowerCase() === currentUser.name.toLowerCase();
      const needsMyAction = role === 'ADMIN' || role === 'ACCOUNT_MANAGER' || role === 'BILLING';
      const commercialPart =
        !isSupport && o.totalDealAmount
          ? ` • ${o.billingType || 'PREPAID'} • ${formatINR(o.totalDealAmount)}`
          : '';
      items.push({
        id: `req-onb-pend-${o.id}`,
        category: 'ONBOARDING',
        fromName: o.agentName || 'Sales Agent',
        fromRoleLabel: 'Agent',
        toDeptLabel: role === 'BILLING' ? 'Billing & AM Review' : 'Account Manager / Admin',
        title: `New Client Onboarding: ${o.companyName} (@${o.username})`,
        subtitle: `Services: ${(o.services || []).join(', ') || 'Messaging'}${commercialPart}`,
        createdAt: o.updatedAt || o.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: w.urgency,
        needsMyAction,
        isMySentOrTeam: isMine || role === 'ADMIN' || role === 'ACCOUNT_MANAGER' || role === 'BILLING',
        targetTab: 'onboarding',
        actionLabel: role === 'BILLING' ? 'View Billing Master →' : 'Review →',
        quickAction:
          role === 'ADMIN' || role === 'ACCOUNT_MANAGER'
            ? {
                label: 'Approve',
                actionName: 'APPROVE_ONBOARDING',
                payload: { onboardingId: o.id },
              }
            : undefined,
      });
    } else if (o.status === 'APPROVED_FOR_SUPPORT') {
      const w = computeWaiting(o.approvedAt || o.updatedAt || o.createdAt);
      const isMine = o.agentId === currentUser.id;
      const needsMyAction = role === 'SUPPORT' || role === 'ADMIN';
      items.push({
        id: `req-onb-sup-${o.id}`,
        category: 'ONBOARDING',
        fromName: o.approvedBy || o.agentName || 'Account Manager',
        fromRoleLabel: 'AM Approved',
        toDeptLabel: 'Support Team (Create ID)',
        title: `Create Portal Login: @${o.username} (${o.companyName})`,
        subtitle: `Agent: ${o.agentName} • Services: ${(o.services || []).join(', ')}`,
        createdAt: o.approvedAt || o.updatedAt || o.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: w.urgency,
        needsMyAction,
        isMySentOrTeam: isMine || role === 'ACCOUNT_MANAGER' || role === 'ADMIN' || role === 'BILLING',
        targetTab: 'onboarding',
        actionLabel: role === 'SUPPORT' ? 'Create Login →' : 'Track Setup →',
      });
    } else if (o.status === 'REJECTED') {
      const isMine = o.agentId === currentUser.id;
      if (isMine || role === 'ADMIN' || role === 'ACCOUNT_MANAGER') {
        const w = computeWaiting(o.updatedAt || o.createdAt);
        items.push({
          id: `req-onb-rej-${o.id}`,
          category: 'ONBOARDING',
          fromName: 'Account Manager',
          fromRoleLabel: 'AM / Admin',
          toDeptLabel: `${o.agentName} (Agent)`,
          title: `Onboarding Needs Correction: ${o.companyName} (@${o.username})`,
          subtitle: `Reason: ${o.rejectionReason || 'Please update details & re-submit'}`,
          createdAt: o.updatedAt || o.createdAt,
          waitingLabel: w.label,
          waitingMinutes: w.minutes,
          urgency: 'WARNING',
          needsMyAction: isMine,
          isMySentOrTeam: true,
          targetTab: 'onboarding',
          actionLabel: 'Fix & Update →',
        });
      }
    }
  }

  // 2. RECHARGE, EXTERNAL CAMPAIGN & TALLY BILLING REQUESTS
  for (const r of db.rechargeRequests || []) {
    const isMine = r.agentId === currentUser.id || (r.agentName || '').toLowerCase() === currentUser.name.toLowerCase();

    if (r.status === 'PENDING_APPROVAL') {
      const w = computeWaiting(r.updatedAt || r.createdAt);
      const needsMyAction = role === 'BILLING' || role === 'ADMIN' || role === 'ACCOUNT_MANAGER';
      items.push({
        id: `req-rec-bill-${r.id}`,
        category: 'BILLING_RECHARGE',
        fromName: r.agentName || 'Sales Agent',
        fromRoleLabel: 'Agent',
        toDeptLabel: 'Billing Team (Tally Bill)',
        title: `Create Tally Bill & Approve Recharge: @${r.username} (${r.companyName})`,
        subtitle: `${r.service} • ${r.paymentMode}${r.creditCount ? ` • ${r.creditCount.toLocaleString('en-IN')} credits` : ''}${!isSupport ? ` • ${formatINR(r.amount)}` : ''}`,
        createdAt: r.updatedAt || r.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: w.urgency,
        needsMyAction,
        isMySentOrTeam: isMine || role === 'ADMIN' || role === 'ACCOUNT_MANAGER' || role === 'BILLING',
        targetTab: role === 'BILLING' || role === 'ADMIN' ? 'billing' : 'recharges',
        actionLabel: role === 'BILLING' || role === 'ADMIN' ? 'Create Tally Bill →' : 'View Request →',
      });
    } else if (r.status === 'APPROVED_FOR_SUPPORT') {
      const w = computeWaiting(r.approvedAt || r.updatedAt || r.createdAt);
      const needsMyAction = role === 'SUPPORT' || role === 'ADMIN';
      const isExt = Boolean(r.isExternalCampaign);
      items.push({
        id: `req-rec-sup-${r.id}`,
        category: 'BILLING_RECHARGE',
        fromName: isExt ? r.agentName || 'Agent' : r.billingCompletedBy || r.approvedBy || 'Billing Team',
        fromRoleLabel: isExt ? 'Agent' : r.paymentMode === 'DEMO' ? 'Demo Request' : 'Billing Verified',
        toDeptLabel: 'Support Team (Panel Top-Up)',
        title: isExt
          ? `Run External Campaign LIVE: @${r.username} (${r.companyName})`
          : `Add Panel Credits: @${r.username} (${r.companyName})`,
        subtitle: `${r.service}${r.creditCount ? ` • ${r.creditCount.toLocaleString('en-IN')} count` : ''}${!isSupport && r.amount ? ` • ${formatINR(r.amount)}` : ''}`,
        createdAt: r.approvedAt || r.updatedAt || r.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: isExt ? 'URGENT' : w.urgency,
        needsMyAction,
        isMySentOrTeam: isMine || role === 'BILLING' || role === 'ACCOUNT_MANAGER' || role === 'ADMIN',
        targetTab: 'recharges',
        actionLabel: role === 'SUPPORT' ? (isExt ? 'Make Campaign Live →' : 'Add Credits →') : 'Track Top-Up →',
      });
    } else if (
      (r.status === 'RECHARGE_COMPLETED' || (r.isExternalCampaign && Boolean(r.supportCompletedAt))) &&
      !r.billingInvoiceNumber &&
      r.paymentMode !== 'DEMO'
    ) {
      const w = computeWaiting(r.supportCompletedAt || r.updatedAt || r.createdAt);
      const needsMyAction = role === 'BILLING' || role === 'ADMIN';
      items.push({
        id: `req-rec-inv-${r.id}`,
        category: 'BILLING_RECHARGE',
        fromName: r.activityLogs?.[r.activityLogs.length - 1]?.actorName || 'Support Team',
        fromRoleLabel: 'Support Completed',
        toDeptLabel: 'Billing Team (Pending Invoice)',
        title: `Raise Tally Tax Invoice: @${r.username} (${r.companyName})`,
        subtitle: `${r.isExternalCampaign ? 'External Campaign LIVE' : 'Credits Added'} • ${r.service}${!isSupport ? ` • ${formatINR(r.amount)}` : ''}`,
        createdAt: r.supportCompletedAt || r.updatedAt || r.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: 'URGENT',
        needsMyAction,
        isMySentOrTeam: isMine || role === 'SUPPORT' || role === 'ACCOUNT_MANAGER' || role === 'ADMIN',
        targetTab: 'billing',
        actionLabel: 'Raise Tally Bill →',
      });
    }

    // Payment Follow-up Reminder created by Billing (alerts Billing, AM, Admin & assigned Agent)
    if (!isSupport && r.paymentCallbackReminder && !r.paymentCallbackReminder.completed) {
      const dueTime = new Date(r.paymentCallbackReminder.datetime).getTime();
      const isDueOrToday = !isNaN(dueTime) && dueTime <= Date.now() + 4 * 3600 * 1000;
      if (isDueOrToday) {
        const br = getPaymentBreakdown(r);
        const w = computeWaiting(r.paymentCallbackReminder.datetime);
        const needsMyAction =
          role === 'BILLING' ||
          role === 'ADMIN' ||
          role === 'ACCOUNT_MANAGER' ||
          isMine;
        items.push({
          id: `req-pay-cb-${r.id}`,
          category: 'FOLLOWUP',
          fromName: r.paymentUpdatedBy || 'Billing Team',
          fromRoleLabel: 'Billing',
          toDeptLabel: `Billing & ${r.agentName || 'Agent'}`,
          title: `Payment Collection Follow-Up: ${r.companyName} (@${r.username})`,
          subtitle: `Balance Due: ${formatINR(br.balance)} • Note: ${r.paymentCallbackReminder.note}`,
          createdAt: r.paymentCallbackReminder.datetime,
          waitingLabel: dueTime <= Date.now() ? 'Payment Call Due' : 'Upcoming Today',
          waitingMinutes: Math.max(30, w.minutes),
          urgency: dueTime <= Date.now() ? 'URGENT' : 'WARNING',
          needsMyAction,
          isMySentOrTeam: true,
          targetTab: role === 'AGENT' ? 'sales' : 'billing',
          actionLabel: 'Follow Up Payment →',
        });
      }
    }
  }

  // 3. DEMO MEET REQUESTS
  for (const m of db.meetRequests || []) {
    const isMine = m.agentId === currentUser.id || (m.agentName || '').toLowerCase() === currentUser.name.toLowerCase();

    if (m.status === 'PENDING_APPROVAL') {
      const w = computeWaiting(m.updatedAt || m.createdAt);
      const needsMyAction = role === 'SUPPORT' || role === 'ACCOUNT_MANAGER' || role === 'ADMIN';
      items.push({
        id: `req-meet-pend-${m.id}`,
        category: 'MEET',
        fromName: m.agentName || 'Sales Agent',
        fromRoleLabel: 'Agent',
        toDeptLabel: 'Support & Account Manager',
        title: `Confirm Demo Meet: ${m.companyName} (${m.platform})`,
        subtitle: `Slot: ${m.scheduledDate} at ${m.scheduledTime} • Client: ${m.clientName}`,
        createdAt: m.updatedAt || m.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: w.urgency,
        needsMyAction,
        isMySentOrTeam: isMine || needsMyAction,
        targetTab: 'meets',
        actionLabel: 'View Meet →',
        quickAction: needsMyAction
          ? {
              label: 'Accept Meet',
              actionName: 'APPROVE_MEET',
              payload: { meetId: m.id },
            }
          : undefined,
      });
    } else if (m.status === 'RESCHEDULE_PROPOSED') {
      const w = computeWaiting(m.updatedAt || m.createdAt);
      const needsMyAction = isMine || role === 'ACCOUNT_MANAGER' || role === 'ADMIN';
      items.push({
        id: `req-meet-resch-${m.id}`,
        category: 'MEET',
        fromName: 'Support Team',
        fromRoleLabel: 'Support',
        toDeptLabel: `${m.agentName || 'Agent'} (Confirm Client)`,
        title: `Reschedule Proposed for ${m.companyName}`,
        subtitle: `New Slot: ${m.proposedDate} at ${m.proposedTime} • ${m.rescheduleReason || 'Support busy'}`,
        createdAt: m.updatedAt || m.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: 'WARNING',
        needsMyAction,
        isMySentOrTeam: isMine || role === 'SUPPORT' || role === 'ACCOUNT_MANAGER' || role === 'ADMIN',
        targetTab: 'meets',
        actionLabel: 'Confirm Slot →',
      });
    }
  }

  // 4. CROSS-DEPARTMENT TICKETS (Agent <-> Support <-> Billing <-> AM)
  for (const t of db.supportTickets || []) {
    if (t.status === 'RESOLVED') continue;
    const msgs = t.messages || [];
    const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : undefined;
    const w = computeWaiting(t.updatedAt || t.createdAt);

    const lastSenderIsRequester = !lastMsg || lastMsg.senderId === t.fromUserId;
    const isTargetedToMe =
      (t.targetUserId ? t.targetUserId === currentUser.id : t.targetRole === role) ||
      role === 'ADMIN';
    const isMyTicket =
      t.fromUserId === currentUser.id ||
      t.agentId === currentUser.id;

    // If requester sent last message -> Target role needs to act; if target replied -> Requester needs to act!
    const needsMyAction =
      role === 'ADMIN' ||
      (lastSenderIsRequester ? isTargetedToMe : isMyTicket || (role === 'ACCOUNT_MANAGER' && t.fromUserRole === 'AGENT'));

    const fromDisplay = lastMsg?.senderName || t.fromUserName || t.agentName || 'Team Member';
    const rawFromRole = lastMsg?.senderRole || t.fromUserRole;
    const fromRoleShort = (rawFromRole && ROLE_META[rawFromRole]?.short) || rawFromRole || 'Agent';
    const effectiveTargetRole: Role = t.targetRole || 'SUPPORT';
    const toDisplay = lastSenderIsRequester
      ? t.targetUserName || ROLE_META[effectiveTargetRole]?.label || 'Support Team'
      : `${t.fromUserName || t.agentName || 'Requester'} (${(t.fromUserRole && ROLE_META[t.fromUserRole]?.short) || 'Agent'})`;

    items.push({
      id: `req-tkt-${t.id}`,
      category: 'TICKET',
      fromName: fromDisplay,
      fromRoleLabel: fromRoleShort,
      toDeptLabel: toDisplay,
      title: `[${t.priority}] ${t.subject} (@${t.username})`,
      subtitle: lastMsg
        ? `${lastMsg.senderName}: "${lastMsg.text.slice(0, 95)}${lastMsg.text.length > 95 ? '...' : ''}"`
        : `${t.serviceCategory} • ${t.companyName}`,
      createdAt: t.updatedAt || t.createdAt,
      waitingLabel: w.label,
      waitingMinutes: w.minutes,
      urgency: t.priority === 'URGENT' ? 'URGENT' : t.priority === 'HIGH' ? 'WARNING' : w.urgency,
      needsMyAction,
      isMySentOrTeam: isMyTicket || isTargetedToMe || role === 'ACCOUNT_MANAGER',
      targetTab: 'tickets',
      actionLabel: 'Reply / Resolve →',
    });
  }

  // 5. UNASSIGNED LEADS (FOR ADMIN / ACCOUNT MANAGER) & DUE CALLBACK REMINDERS
  if (role === 'ADMIN' || role === 'ACCOUNT_MANAGER') {
    const unassigned = (db.leads || []).filter((l) => !l.assignedToAgentId);
    if (unassigned.length > 0) {
      const latest = unassigned[0];
      const w = computeWaiting(latest.createdAt);
      items.push({
        id: 'req-unassigned-leads',
        category: 'FOLLOWUP',
        fromName: 'Lead Pool',
        fromRoleLabel: 'Inbound',
        toDeptLabel: 'Account Manager / Admin',
        title: `${unassigned.length} Unassigned Lead(s) Waiting Distribution`,
        subtitle: `Latest: ${latest.companyName} (${latest.clientName}) — Distribute to Agents so calling starts immediately`,
        createdAt: latest.createdAt,
        waitingLabel: w.label,
        waitingMinutes: w.minutes,
        urgency: unassigned.length >= 5 ? 'URGENT' : 'WARNING',
        needsMyAction: true,
        isMySentOrTeam: true,
        targetTab: 'leads',
        actionLabel: 'Distribute Leads →',
      });
    }
  }

  // Due Lead Callback Reminders
  for (const l of db.leads || []) {
    if (!l.reminder || l.reminder.completed || !l.reminder.datetime) continue;
    const dueMs = new Date(l.reminder.datetime).getTime();
    if (isNaN(dueMs) || dueMs > Date.now()) continue;

    const isForSupport = l.reminder.targetRole === 'SUPPORT' || l.reminder.reminderType === 'SUPPORT_CALL';
    const isMyLead = l.assignedToAgentId === currentUser.id;
    const needsMyAction =
      (isSupport && isForSupport) ||
      (role === 'AGENT' && isMyLead) ||
      ((role === 'ADMIN' || role === 'ACCOUNT_MANAGER') && (!l.assignedToAgentId || isMyLead));

    if (needsMyAction || role === 'ADMIN' || role === 'ACCOUNT_MANAGER') {
      const w = computeWaiting(l.reminder.datetime);
      items.push({
        id: `req-rem-due-${l.id}`,
        category: 'FOLLOWUP',
        fromName: l.assignedToAgentName || 'Scheduled Callback',
        fromRoleLabel: isForSupport ? 'Support Call' : 'Callback Due',
        toDeptLabel: isForSupport ? 'Support Team' : l.assignedToAgentName || 'Sales Agent',
        title: `Overdue Callback: ${l.companyName} (${l.clientName})`,
        subtitle: `${l.phone ? `📞 ${l.phone} • ` : ''}Note: ${l.reminder.note}`,
        createdAt: l.reminder.datetime,
        waitingLabel: w.label,
        waitingMinutes: Math.max(30, w.minutes),
        urgency: 'URGENT',
        needsMyAction,
        isMySentOrTeam: true,
        targetTab: 'reminders',
        actionLabel: 'Call & Update →',
      });
    }
  }

  // Sort: URGENT first, then longest waiting / most recent actionable
  const urgencyRank = { URGENT: 3, WARNING: 2, NORMAL: 1 };
  return items.sort((a, b) => {
    if (a.needsMyAction !== b.needsMyAction) return a.needsMyAction ? -1 : 1;
    if (urgencyRank[a.urgency] !== urgencyRank[b.urgency]) {
      return urgencyRank[b.urgency] - urgencyRank[a.urgency];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function countActionableRequestsForUser(db: CrmDatabase | null, currentUser: User | null): number {
  if (!db || !currentUser) return 0;
  return buildLiveRequestItems(db, currentUser).filter((i) => i.needsMyAction).length;
}

export function LiveRequestsBoard({
  db,
  currentUser,
  onNavigate,
  onAction,
}: {
  db: CrmDatabase;
  currentUser: User;
  onNavigate: (tab: NavTab) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onAction: (action: string, payload?: Record<string, any>) => Promise<boolean>;
}) {
  const allItems = useMemo(() => buildLiveRequestItems(db, currentUser), [db, currentUser]);
  const myActionItems = useMemo(() => allItems.filter((i) => i.needsMyAction), [allItems]);
  const teamItems = useMemo(() => allItems.filter((i) => i.isMySentOrTeam), [allItems]);

  const [scope, setScope] = useState<'MINE' | 'ALL'>('MINE');
  const [category, setCategory] = useState<LiveRequestCategory>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<boolean>(false);

  const effectiveScope = scope === 'MINE' && myActionItems.length === 0 && teamItems.length > 0 ? 'ALL' : scope;
  const baseList = effectiveScope === 'MINE' ? myActionItems : teamItems;
  const filteredList = useMemo(
    () => (category === 'ALL' ? baseList : baseList.filter((i) => i.category === category)),
    [baseList, category]
  );

  const visibleList = expanded ? filteredList : filteredList.slice(0, 6);

  const catCounts = useMemo(() => {
    return {
      ALL: baseList.length,
      ONBOARDING: baseList.filter((i) => i.category === 'ONBOARDING').length,
      BILLING_RECHARGE: baseList.filter((i) => i.category === 'BILLING_RECHARGE').length,
      MEET: baseList.filter((i) => i.category === 'MEET').length,
      TICKET: baseList.filter((i) => i.category === 'TICKET').length,
      FOLLOWUP: baseList.filter((i) => i.category === 'FOLLOWUP').length,
    };
  }, [baseList]);

  const categoryIcon = (cat: LiveRequestItem['category']) => {
    switch (cat) {
      case 'ONBOARDING':
        return <UserPlus className="w-4 h-4 text-indigo-600" />;
      case 'BILLING_RECHARGE':
        return <CreditCard className="w-4 h-4 text-emerald-600" />;
      case 'MEET':
        return <Video className="w-4 h-4 text-amber-600" />;
      case 'TICKET':
        return <Headphones className="w-4 h-4 text-purple-600" />;
      case 'FOLLOWUP':
        return <PhoneCall className="w-4 h-4 text-rose-600" />;
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-indigo-200/90 shadow-md overflow-hidden">
      {/* Top Live Header Banner */}
      <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-slate-900 via-[#0F2557] to-indigo-950 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-xl bg-[#F2591F]/20 border border-[#F2591F]/40 flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4 text-[#F2591F]" />
            {myActionItems.length > 0 && (
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 ring-2 ring-slate-900 animate-ping" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                Live Incoming Requests &amp; Pending Action Desk
              </h2>
              {myActionItems.length > 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black shadow-xs">
                  {myActionItems.length} Action Pending
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-bold">
                  0 Pending On You
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Agent ↔ Account Manager ↔ Support ↔ Billing ki har live request yahan tak rahegi jab tak kaam complete na ho jaye
            </p>
          </div>
        </div>

        {/* Scope Switcher: Action Needed On Me vs All Live Team Requests */}
        <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl border border-white/15 self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setScope('MINE')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              effectiveScope === 'MINE'
                ? 'bg-[#F2591F] text-white shadow-sm'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Action For Me</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/25 text-[10px] font-black">
              {myActionItems.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setScope('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              effectiveScope === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{currentUser.role === 'AGENT' ? 'My Sent & Live Status' : 'All Dept Live Queue'}</span>
            <span className="px-1.5 py-0.2 rounded-full bg-black/15 text-[10px] font-black">
              {teamItems.length}
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'ALL', label: 'All Requests', count: catCounts.ALL },
            { id: 'ONBOARDING', label: 'Onboarding', count: catCounts.ONBOARDING },
            { id: 'BILLING_RECHARGE', label: 'Recharge & Tally Bill', count: catCounts.BILLING_RECHARGE },
            { id: 'MEET', label: 'Demo Meets', count: catCounts.MEET },
            { id: 'TICKET', label: 'Tickets', count: catCounts.TICKET },
            { id: 'FOLLOWUP', label: 'Callbacks & Leads', count: catCounts.FOLLOWUP },
          ] as Array<{ id: LiveRequestCategory; label: string; count: number }>
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setCategory(pill.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
              category === pill.id
                ? 'bg-[#0A1B3F] text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <span>{pill.label}</span>
            {pill.count > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  category === pill.id ? 'bg-[#F2591F] text-white' : 'bg-slate-100 text-slate-800'
                }`}
              >
                {pill.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Live Requests List */}
      <div className="p-3.5 sm:p-4">
        {filteredList.length === 0 ? (
          <div className="py-6 px-4 text-center rounded-xl bg-emerald-50/60 border border-emerald-200/80 flex flex-col items-center justify-center gap-1.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <div className="text-xs sm:text-sm font-bold text-emerald-900">
              Sab Kaam Complete Hai! Koi Pending Request Nahi Hai.
            </div>
            <div className="text-[11px] text-emerald-700">
              Jaise hi Agent, Account Manager, Support ya Billing koi nayi request raise karega, wo turant yahan live dikhegi.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {visibleList.map((req) => {
              const isUrgent = req.urgency === 'URGENT';
              const isWarn = req.urgency === 'WARNING';
              return (
                <div
                  key={req.id}
                  className={`rounded-xl border p-3 transition flex flex-col justify-between gap-2.5 ${
                    req.needsMyAction
                      ? isUrgent
                        ? 'bg-rose-50/45 border-rose-200 hover:border-rose-300'
                        : 'bg-amber-50/35 border-amber-200/90 hover:border-amber-300'
                      : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    {/* Top Row: From -> To Flow & Waiting Badge */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold min-w-0 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 truncate max-w-[190px]">
                          {req.fromName} ({req.fromRoleLabel})
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#F2591F] shrink-0" />
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 truncate max-w-[200px]">
                          {req.toDeptLabel}
                        </span>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 ${
                          isUrgent
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : isWarn
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {isUrgent ? <AlertCircle className="w-3 h-3 text-rose-600" /> : <Clock className="w-2.5 h-2.5" />}
                        {req.waitingLabel}
                      </span>
                    </div>

                    {/* Title & Subtitle */}
                    <div className="flex items-start gap-2.5 pt-0.5">
                      <div className="w-8 h-8 rounded-xl bg-white border border-slate-200/90 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                        {categoryIcon(req.category)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug">
                          {req.title}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                          {req.subtitle}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {req.needsMyAction ? '⚡ Action Required' : '📡 Live Tracking'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {req.quickAction && (
                        <button
                          type="button"
                          disabled={busyId === req.id}
                          onClick={async () => {
                            setBusyId(req.id);
                            try {
                              await onAction(req.quickAction!.actionName, req.quickAction!.payload);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-2xs inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                        >
                          {busyId === req.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )}
                          <span>{req.quickAction.label}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onNavigate(req.targetTab)}
                        className="px-3 py-1.5 rounded-lg bg-[#0A1B3F] hover:bg-slate-800 text-white text-[11px] font-bold shadow-2xs inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <span>{req.actionLabel}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredList.length > 6 && (
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>
                {expanded
                  ? 'Show Compact View (Top 6)'
                  : `View All ${filteredList.length} Live Requests`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

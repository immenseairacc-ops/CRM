'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  CreditCard,
  Flame,
  Headphones,
  Loader2,
  PhoneCall,
  UserPlus,
  Video,
  Wallet,
} from 'lucide-react';
import { CrmDatabase, Role, User } from '@/types/crm';
import { NavTab } from './OverviewSection';
import { formatINR, getPaymentBreakdown, ROLE_META } from './ui';

export type AutopilotFilter =
  | 'ALL'
  | 'DELAYED'
  | 'CALLS_LEADS'
  | 'MEET'
  | 'BILLS_PAYMENT'
  | 'SUPPORT_ONBOARD';

export interface AutopilotWorkItem {
  id: string;
  bucket: Exclude<AutopilotFilter, 'ALL' | 'DELAYED'>;
  iconKind: 'ONBOARDING' | 'BILL' | 'PAYMENT' | 'MEET' | 'TICKET' | 'CALL' | 'HOT_LEAD';
  fromLabel: string;
  toLabel: string;
  title: string;
  subtitle: string;
  sortScore: number;
  timeTag: string;
  isDelayed: boolean;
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

function getISTDateStr(d: Date = new Date()): string {
  try {
    return new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function toISTDateStr(iso?: string | null): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso.slice(0, 10);
    return new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  } catch {
    return iso.slice(0, 10);
  }
}

function formatClock(iso?: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return '';
  }
}

function elapsedInfo(iso?: string | null, delayThresholdMin = 120): { minutes: number; label: string; isDelayed: boolean } {
  if (!iso) return { minutes: 0, label: 'Today', isDelayed: false };
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return { minutes: 0, label: 'Active', isDelayed: false };
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 0) {
    return { minutes: 0, label: `At ${formatClock(iso)}`, isDelayed: false };
  }
  const isDelayed = diffMin >= delayThresholdMin;
  if (diffMin < 2) return { minutes: diffMin, label: 'Just now', isDelayed };
  if (diffMin < 60) return { minutes: diffMin, label: `${diffMin}m`, isDelayed };
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return { minutes: diffMin, label: `${hrs}h`, isDelayed };
  const days = Math.floor(hrs / 24);
  return { minutes: diffMin, label: `${days}d`, isDelayed };
}

export function buildAutopilotWorkItems(db: CrmDatabase, currentUser: User): AutopilotWorkItem[] {
  const role: Role = currentUser.role;
  const isSupport = role === 'SUPPORT';
  const todayIST = getISTDateStr();
  const nowMs = Date.now();
  const items: AutopilotWorkItem[] = [];

  // =========================================================================
  // 1. TODAY'S CALLBACKS & OVERDUE CALLS ("Kal bola tha aaj call karne ko")
  // =========================================================================
  for (const l of db.leads || []) {
    if (l.reminder && !l.reminder.completed && l.reminder.datetime) {
      const remDay = toISTDateStr(l.reminder.datetime);
      if (remDay && remDay <= todayIST) {
        const remMs = new Date(l.reminder.datetime).getTime();
        const isOverdue = !isNaN(remMs) && remMs < nowMs - 5 * 60000;
        const isForSupport =
          l.reminder.targetRole === 'SUPPORT' || l.reminder.reminderType === 'SUPPORT_CALL';
        const isMyLead = l.assignedToAgentId === currentUser.id;
        const needsMyAction =
          (isSupport && isForSupport) ||
          (role === 'AGENT' && isMyLead) ||
          ((role === 'ADMIN' || role === 'ACCOUNT_MANAGER') && (isOverdue || !l.assignedToAgentId || isMyLead));

        if (needsMyAction || (!isSupport && (role === 'ADMIN' || role === 'ACCOUNT_MANAGER'))) {
          const el = elapsedInfo(l.reminder.datetime, 15);
          items.push({
            id: `ap-call-${l.id}`,
            bucket: 'CALLS_LEADS',
            iconKind: 'CALL',
            fromLabel: 'Callback Scheduled',
            toLabel: isForSupport ? 'Support' : l.assignedToAgentName || 'Sales Agent',
            title: `${isOverdue ? 'Callback Overdue' : `Call Today (${formatClock(l.reminder.datetime)})`}: ${l.companyName}`,
            subtitle: `${l.clientName}${l.phone ? ` • 📞 ${l.phone}` : ''} • "${l.reminder.note}"`,
            sortScore: isOverdue ? 95 : 75,
            timeTag: isOverdue ? `Delayed ${el.label}` : `Today ${formatClock(l.reminder.datetime)}`,
            isDelayed: isOverdue,
            needsMyAction: needsMyAction || (role === 'AGENT' && isMyLead),
            isMySentOrTeam: true,
            targetTab: 'reminders',
            actionLabel: 'Call & Log →',
          });
        }
      }
    }
  }

  // =========================================================================
  // 2. ZERO MISSED LEADS (Unassigned + Untouched NEW Leads + Idle HOT Leads)
  // =========================================================================
  if (!isSupport && role !== 'BILLING') {
    if (role === 'ADMIN' || role === 'ACCOUNT_MANAGER') {
      const unassigned = (db.leads || []).filter((l) => !l.assignedToAgentId);
      if (unassigned.length > 0) {
        const oldest = unassigned[unassigned.length - 1] || unassigned[0];
        const el = elapsedInfo(oldest.createdAt, 60);
        items.push({
          id: 'ap-unassigned-leads',
          bucket: 'CALLS_LEADS',
          iconKind: 'CALL',
          fromLabel: 'Inbound Pool',
          toLabel: 'Account Manager',
          title: `${unassigned.length} New Lead(s) Waiting Distribution`,
          subtitle: `Latest: ${unassigned[0].companyName} — Assign to Agents so no lead gets cold`,
          sortScore: el.isDelayed ? 92 : 72,
          timeTag: el.isDelayed ? `Delayed ${el.label}` : el.label,
          isDelayed: el.isDelayed,
          needsMyAction: true,
          isMySentOrTeam: true,
          targetTab: 'leads',
          actionLabel: 'Distribute →',
        });
      }
    }

    // Untouched NEW leads assigned to an agent (0 call logs)
    const untouchedNew = (db.leads || []).filter(
      (l) =>
        l.status === 'NEW' &&
        Boolean(l.assignedToAgentId) &&
        (!l.callLogs || l.callLogs.filter((c) => c.type === 'CALL').length === 0) &&
        (role === 'AGENT' ? l.assignedToAgentId === currentUser.id : true)
    );
    if (role === 'AGENT') {
      untouchedNew.slice(0, 4).forEach((l) => {
        const el = elapsedInfo(l.updatedAt || l.createdAt, 60);
        items.push({
          id: `ap-newlead-${l.id}`,
          bucket: 'CALLS_LEADS',
          iconKind: 'CALL',
          fromLabel: 'Assigned Lead',
          toLabel: currentUser.name.split(' ')[0],
          title: `First Call Pending: ${l.companyName} (${l.clientName})`,
          subtitle: `${l.phone ? `📞 ${l.phone} • ` : ''}New lead waiting for first call & status update`,
          sortScore: el.isDelayed ? 88 : 68,
          timeTag: el.isDelayed ? `Delayed ${el.label}` : `Assigned ${el.label}`,
          isDelayed: el.isDelayed,
          needsMyAction: true,
          isMySentOrTeam: true,
          targetTab: 'leads',
          actionLabel: 'Call Lead →',
        });
      });
    } else if (untouchedNew.length > 0) {
      const delayedUntouched = untouchedNew.filter((l) => elapsedInfo(l.updatedAt || l.createdAt, 60).isDelayed);
      const targetGroup = delayedUntouched.length > 0 ? delayedUntouched : untouchedNew;
      const sampleAgents = Array.from(new Set(targetGroup.map((l) => l.assignedToAgentName || 'Agent'))).slice(0, 3).join(', ');
      const oldest = targetGroup[targetGroup.length - 1];
      const el = elapsedInfo(oldest.updatedAt || oldest.createdAt, 60);
      items.push({
        id: 'ap-untouched-team-leads',
        bucket: 'CALLS_LEADS',
        iconKind: 'CALL',
        fromLabel: 'Lead SLA Watch',
        toLabel: sampleAgents,
        title: `${targetGroup.length} Assigned New Lead(s) Not Called Yet`,
        subtitle: `Agents (${sampleAgents}) have untouched NEW leads (${targetGroup[0].companyName}${targetGroup.length > 1 ? ` +${targetGroup.length - 1} more` : ''})`,
        sortScore: delayedUntouched.length > 0 ? 86 : 62,
        timeTag: delayedUntouched.length > 0 ? `Delayed ${el.label}` : 'Pending Call',
        isDelayed: delayedUntouched.length > 0,
        needsMyAction: delayedUntouched.length > 0,
        isMySentOrTeam: true,
        targetTab: 'leads',
        actionLabel: 'Check Leads →',
      });
    }

    // Stale HOT leads without an active reminder or active meet
    const activeMeetLeadIds = new Set(
      (db.meetRequests || [])
        .filter((m) => m.status === 'PENDING_APPROVAL' || m.status === 'APPROVED')
        .map((m) => m.leadId)
    );
    const neglectedHot = (db.leads || []).filter((l) => {
      if (l.status !== 'HOT') return false;
      if (role === 'AGENT' && l.assignedToAgentId !== currentUser.id) return false;
      const hasActiveRem = Boolean(l.reminder && !l.reminder.completed);
      if (hasActiveRem || activeMeetLeadIds.has(l.id)) return false;
      const ageMin = elapsedInfo(l.updatedAt || l.createdAt, 1080).minutes;
      return ageMin >= 1080; // > 18 hours with no next step scheduled
    });
    neglectedHot.slice(0, 2).forEach((l) => {
      const el = elapsedInfo(l.updatedAt || l.createdAt, 1080);
      items.push({
        id: `ap-hot-idle-${l.id}`,
        bucket: 'CALLS_LEADS',
        iconKind: 'HOT_LEAD',
        fromLabel: 'Hot Lead Guard',
        toLabel: l.assignedToAgentName || 'Sales Agent',
        title: `Hot Lead Without Next Follow-Up: ${l.companyName}`,
        subtitle: `No callback or demo meet scheduled — Set next follow-up so deal doesn't slip`,
        sortScore: 84,
        timeTag: `Idle ${el.label}`,
        isDelayed: true,
        needsMyAction: role === 'AGENT' ? l.assignedToAgentId === currentUser.id : true,
        isMySentOrTeam: true,
        targetTab: 'leads',
        actionLabel: 'Set Follow-Up →',
      });
    });
  }

  // =========================================================================
  // 3. TODAY'S MEETS & PENDING DEMO APPROVALS ("Aaj kiske saath meet hai")
  // =========================================================================
  if (role !== 'BILLING') {
    for (const m of db.meetRequests || []) {
      const isMine =
        m.agentId === currentUser.id ||
        (m.agentName || '').toLowerCase() === currentUser.name.toLowerCase();

      if (m.status === 'PENDING_APPROVAL') {
        const el = elapsedInfo(m.updatedAt || m.createdAt, 60);
        const canApprove = role === 'SUPPORT' || role === 'ACCOUNT_MANAGER' || role === 'ADMIN';
        items.push({
          id: `ap-meet-pend-${m.id}`,
          bucket: 'MEET',
          iconKind: 'MEET',
          fromLabel: m.agentName || 'Agent',
          toLabel: 'Support / AM',
          title: `Approve Demo Meet: ${m.companyName} (${m.platform})`,
          subtitle: `📅 ${m.scheduledDate} at ${m.scheduledTime} • Client: ${m.clientName}`,
          sortScore: el.isDelayed ? 91 : 78,
          timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
          isDelayed: el.isDelayed,
          needsMyAction: canApprove,
          isMySentOrTeam: isMine || canApprove,
          targetTab: 'meets',
          actionLabel: 'Open →',
          quickAction: canApprove
            ? {
                label: 'Accept Meet',
                actionName: 'APPROVE_MEET',
                payload: { meetId: m.id },
              }
            : undefined,
        });
      } else if (m.status === 'APPROVED' && m.scheduledDate && m.scheduledDate <= todayIST) {
        const meetDtMs = new Date(`${m.scheduledDate}T${m.scheduledTime || '23:59'}:00`).getTime();
        const isPast = !isNaN(meetDtMs) && nowMs > meetDtMs + 30 * 60000;
        const isToday = m.scheduledDate === todayIST;
        const needsMyAction = isSupport || isMine || role === 'ACCOUNT_MANAGER' || role === 'ADMIN';
        if (needsMyAction) {
          items.push({
            id: `ap-meet-today-${m.id}`,
            bucket: 'MEET',
            iconKind: 'MEET',
            fromLabel: m.agentName || 'Demo Scheduled',
            toLabel: 'Support & Agent',
            title: isPast
              ? `Meet Update Pending: ${m.companyName} (${m.scheduledTime})`
              : `${isToday ? "Today's Meet" : 'Scheduled Meet'} (${m.scheduledTime}): ${m.companyName}`,
            subtitle: `${m.platform} with ${m.clientName} — ${isPast ? 'Mark completed or log outcome' : 'Confirmed demo session'}`,
            sortScore: isPast ? 89 : 82,
            timeTag: isPast ? 'Delayed Outcome' : `Today ${m.scheduledTime}`,
            isDelayed: isPast,
            needsMyAction: true,
            isMySentOrTeam: true,
            targetTab: 'meets',
            actionLabel: isPast ? 'Mark Complete →' : 'Join / View →',
          });
        }
      } else if (m.status === 'RESCHEDULE_PROPOSED') {
        const el = elapsedInfo(m.updatedAt || m.createdAt, 90);
        items.push({
          id: `ap-meet-resch-${m.id}`,
          bucket: 'MEET',
          iconKind: 'MEET',
          fromLabel: 'Support',
          toLabel: m.agentName || 'Agent',
          title: `Confirm Rescheduled Meet: ${m.companyName}`,
          subtitle: `New Slot: ${m.proposedDate} at ${m.proposedTime} • ${m.rescheduleReason || 'Confirm with client'}`,
          sortScore: 80,
          timeTag: el.isDelayed ? `Delayed ${el.label}` : 'Confirm Client',
          isDelayed: el.isDelayed,
          needsMyAction: isMine || role === 'ACCOUNT_MANAGER' || role === 'ADMIN',
          isMySentOrTeam: true,
          targetTab: 'meets',
          actionLabel: 'Confirm Slot →',
        });
      }
    }
  }

  // =========================================================================
  // 4. BILLS TO RAISE & PAYMENT FOLLOW-UPS ("Aaj kiska bill rise karna hai & Payment Follow-Up")
  // =========================================================================
  for (const r of db.rechargeRequests || []) {
    const isMine =
      r.agentId === currentUser.id ||
      (r.agentName || '').toLowerCase() === currentUser.name.toLowerCase();

    // A) Recharge awaiting Tally Bill from Billing
    if (r.status === 'PENDING_APPROVAL') {
      const el = elapsedInfo(r.updatedAt || r.createdAt, 90);
      const needsMyAction = role === 'BILLING' || role === 'ADMIN' || role === 'ACCOUNT_MANAGER';
      items.push({
        id: `ap-bill-pend-${r.id}`,
        bucket: 'BILLS_PAYMENT',
        iconKind: 'BILL',
        fromLabel: r.agentName || 'Agent',
        toLabel: 'Billing Team',
        title: `Raise Tally Bill: @${r.username} (${r.companyName})`,
        subtitle: `${r.service} • ${r.paymentMode}${!isSupport ? ` • ${formatINR(r.amount)}` : ''}`,
        sortScore: el.isDelayed ? 94 : 83,
        timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
        isDelayed: el.isDelayed,
        needsMyAction,
        isMySentOrTeam: isMine || needsMyAction,
        targetTab: role === 'BILLING' || role === 'ADMIN' ? 'billing' : 'recharges',
        actionLabel: role === 'BILLING' || role === 'ADMIN' ? 'Raise Bill →' : 'View →',
      });
    }
    // B) Support Panel Credit Top-Up / External Campaign Live execution
    else if (r.status === 'APPROVED_FOR_SUPPORT') {
      const el = elapsedInfo(r.approvedAt || r.updatedAt || r.createdAt, 60);
      const isExt = Boolean(r.isExternalCampaign);
      const needsMyAction = role === 'SUPPORT' || role === 'ADMIN';
      items.push({
        id: `ap-sup-rec-${r.id}`,
        bucket: 'SUPPORT_ONBOARD',
        iconKind: 'BILL',
        fromLabel: isExt ? r.agentName || 'Agent' : r.billingCompletedBy || 'Billing',
        toLabel: 'Support Team',
        title: isExt
          ? `Run External Campaign: @${r.username} (${r.companyName})`
          : `Add Panel Credits: @${r.username} (${r.companyName})`,
        subtitle: `${r.service}${r.creditCount ? ` • ${r.creditCount.toLocaleString('en-IN')} credits` : ''}${!isSupport && r.amount ? ` • ${formatINR(r.amount)}` : ''}`,
        sortScore: el.isDelayed ? 93 : 81,
        timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
        isDelayed: el.isDelayed,
        needsMyAction,
        isMySentOrTeam: isMine || role === 'BILLING' || role === 'ACCOUNT_MANAGER' || needsMyAction,
        targetTab: 'recharges',
        actionLabel: isSupport ? 'Execute Now →' : 'Track Top-Up →',
      });
    }
    // C) Live External Campaign / Completed Recharge still missing Tally Invoice
    else if (
      (r.status === 'RECHARGE_COMPLETED' || (r.isExternalCampaign && Boolean(r.supportCompletedAt))) &&
      !r.billingInvoiceNumber &&
      r.paymentMode !== 'DEMO'
    ) {
      const el = elapsedInfo(r.supportCompletedAt || r.updatedAt || r.createdAt, 90);
      const needsMyAction = role === 'BILLING' || role === 'ADMIN';
      items.push({
        id: `ap-bill-after-sup-${r.id}`,
        bucket: 'BILLS_PAYMENT',
        iconKind: 'BILL',
        fromLabel: 'Support Done',
        toLabel: 'Billing Team',
        title: `Pending Tally Invoice: @${r.username} (${r.companyName})`,
        subtitle: `${r.isExternalCampaign ? 'Campaign LIVE' : 'Credits Added'} • ${r.service}${!isSupport ? ` • ${formatINR(r.amount)}` : ''}`,
        sortScore: 93,
        timeTag: el.isDelayed ? `Delayed ${el.label}` : 'Bill Today',
        isDelayed: el.isDelayed,
        needsMyAction,
        isMySentOrTeam: isMine || needsMyAction || role === 'ACCOUNT_MANAGER',
        targetTab: 'billing',
        actionLabel: 'Raise Bill →',
      });
    }

    // D) ZERO MISSED PAYMENT FOLLOW-UPS (Every Unpaid / Partial Tally Bill!)
    if (!isSupport && r.paymentMode !== 'DEMO' && (r.status === 'BILLED' || Boolean(r.billingInvoiceNumber))) {
      const br = getPaymentBreakdown(r);
      if (br.balance > 0) {
        const rem = r.paymentCallbackReminder && !r.paymentCallbackReminder.completed
          ? r.paymentCallbackReminder
          : undefined;
        const remDay = rem ? toISTDateStr(rem.datetime) : '';
        const hasFutureSchedule = Boolean(remDay && remDay > todayIST);

        // Surface on Dashboard if:
        // 1) Callback is scheduled for TODAY or OVERDUE, OR
        // 2) NO callback date is scheduled at all (so no unpaid bill is EVER forgotten!)
        if (!hasFutureSchedule) {
          const isOverdueRem = Boolean(rem && new Date(rem.datetime).getTime() < nowMs);
          const billAge = elapsedInfo(r.billingCompletedAt || r.updatedAt || r.createdAt, 1440);
          const isDelayed = isOverdueRem || (!rem && billAge.isDelayed);
          const needsMyAction =
            role === 'BILLING' ||
            role === 'ADMIN' ||
            role === 'ACCOUNT_MANAGER' ||
            isMine;

          if (needsMyAction) {
            items.push({
              id: `ap-pay-due-${r.id}`,
              bucket: 'BILLS_PAYMENT',
              iconKind: 'PAYMENT',
              fromLabel: `Bill #${r.billingInvoiceNumber || 'Pending'}`,
              toLabel: `Billing & ${r.agentName || 'Agent'}`,
              title: `Payment Follow-Up (${formatINR(br.balance)} Due): ${r.companyName}`,
              subtitle: rem
                ? `📞 Today ${formatClock(rem.datetime)} • @${r.username} • "${rem.note}"`
                : `@${r.username} • Total ${formatINR(br.total)} (Paid ${formatINR(br.paid)}) — Collect or set callback date`,
              sortScore: isDelayed ? 90 : 76,
              timeTag: isOverdueRem
                ? 'Callback Overdue'
                : rem
                ? `Call ${formatClock(rem.datetime)}`
                : isDelayed
                ? `Unpaid ${billAge.label}`
                : 'Follow-Up Needed',
              isDelayed,
              needsMyAction: true,
              isMySentOrTeam: true,
              targetTab: role === 'AGENT' ? 'sales' : 'billing',
              actionLabel: role === 'AGENT' ? 'View Outstanding →' : 'Update Payment →',
            });
          }
        }
      }
    }
  }

  // =========================================================================
  // 5. CLIENT ONBOARDING & CROSS-TEAM TICKETS
  // =========================================================================
  for (const o of db.onboardingRequests || []) {
    const isMine = o.agentId === currentUser.id;
    if (o.status === 'PENDING_APPROVAL') {
      const el = elapsedInfo(o.updatedAt || o.createdAt, 90);
      const needsMyAction = role === 'ADMIN' || role === 'ACCOUNT_MANAGER' || role === 'BILLING';
      items.push({
        id: `ap-onb-pend-${o.id}`,
        bucket: 'SUPPORT_ONBOARD',
        iconKind: 'ONBOARDING',
        fromLabel: o.agentName || 'Agent',
        toLabel: 'AM & Billing',
        title: `Approve Onboarding: ${o.companyName} (@${o.username})`,
        subtitle: `Services: ${(o.services || []).join(', ')}${!isSupport && o.totalDealAmount ? ` • ${o.billingType || 'PREPAID'} • ${formatINR(o.totalDealAmount)}` : ''}`,
        sortScore: el.isDelayed ? 91 : 79,
        timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
        isDelayed: el.isDelayed,
        needsMyAction,
        isMySentOrTeam: isMine || needsMyAction,
        targetTab: 'onboarding',
        actionLabel: 'Review →',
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
      const el = elapsedInfo(o.approvedAt || o.updatedAt || o.createdAt, 90);
      const needsMyAction = role === 'SUPPORT' || role === 'ADMIN';
      items.push({
        id: `ap-onb-sup-${o.id}`,
        bucket: 'SUPPORT_ONBOARD',
        iconKind: 'ONBOARDING',
        fromLabel: o.approvedBy || 'AM Approved',
        toLabel: 'Support Team',
        title: `Create Portal ID: @${o.username} (${o.companyName})`,
        subtitle: `Agent: ${o.agentName} • Services: ${(o.services || []).join(', ')}`,
        sortScore: el.isDelayed ? 90 : 77,
        timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
        isDelayed: el.isDelayed,
        needsMyAction,
        isMySentOrTeam: isMine || needsMyAction || role === 'ACCOUNT_MANAGER' || role === 'BILLING',
        targetTab: 'onboarding',
        actionLabel: isSupport ? 'Create Login →' : 'Track →',
      });
    } else if (o.status === 'REJECTED' && (isMine || role === 'ADMIN' || role === 'ACCOUNT_MANAGER')) {
      items.push({
        id: `ap-onb-rej-${o.id}`,
        bucket: 'SUPPORT_ONBOARD',
        iconKind: 'ONBOARDING',
        fromLabel: 'Account Manager',
        toLabel: o.agentName || 'Agent',
        title: `Fix Rejected Onboarding: ${o.companyName} (@${o.username})`,
        subtitle: `Reason: ${o.rejectionReason || 'Correction required'}`,
        sortScore: 74,
        timeTag: 'Fix Needed',
        isDelayed: true,
        needsMyAction: isMine,
        isMySentOrTeam: true,
        targetTab: 'onboarding',
        actionLabel: 'Fix Now →',
      });
    }
  }

  for (const t of db.supportTickets || []) {
    if (t.status === 'RESOLVED' || t.status === 'CLOSED') continue;
    const msgs = t.messages || [];
    const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1] : undefined;
    const el = elapsedInfo(t.updatedAt || t.createdAt, 180);

    const lastSenderIsRequester = !lastMsg || lastMsg.senderId === t.fromUserId;
    const effectiveTargetRole: Role = t.targetRole || 'SUPPORT';
    const isTargetedToMe =
      (t.targetUserId ? t.targetUserId === currentUser.id : effectiveTargetRole === role) ||
      role === 'ADMIN';
    const isMyTicket = t.fromUserId === currentUser.id || t.agentId === currentUser.id;
    const needsMyAction =
      role === 'ADMIN' ||
      (lastSenderIsRequester ? isTargetedToMe : isMyTicket || (role === 'ACCOUNT_MANAGER' && t.fromUserRole === 'AGENT'));

    const fromDisplay = lastMsg?.senderName || t.fromUserName || t.agentName || 'Team Member';
    const toDisplay = lastSenderIsRequester
      ? t.targetUserName || ROLE_META[effectiveTargetRole]?.label || 'Support Team'
      : t.fromUserName || t.agentName || 'Requester';

    items.push({
      id: `ap-tkt-${t.id}`,
      bucket: 'SUPPORT_ONBOARD',
      iconKind: 'TICKET',
      fromLabel: fromDisplay.split(' ')[0],
      toLabel: toDisplay,
      title: `${t.subject} (@${t.username})`,
      subtitle: lastMsg
        ? `${lastMsg.senderName}: "${lastMsg.text.slice(0, 85)}${lastMsg.text.length > 85 ? '...' : ''}"`
        : `${t.serviceCategory} • ${t.companyName}`,
      sortScore: t.priority === 'URGENT' ? 92 : el.isDelayed ? 85 : 70,
      timeTag: el.isDelayed ? `Delayed ${el.label}` : `Wait ${el.label}`,
      isDelayed: el.isDelayed || t.priority === 'URGENT',
      needsMyAction,
      isMySentOrTeam: isMyTicket || isTargetedToMe || role === 'ACCOUNT_MANAGER',
      targetTab: 'tickets',
      actionLabel: 'Reply / Resolve →',
    });
  }

  return items.sort((a, b) => {
    if (a.needsMyAction !== b.needsMyAction) return a.needsMyAction ? -1 : 1;
    if (a.isDelayed !== b.isDelayed) return a.isDelayed ? -1 : 1;
    return b.sortScore - a.sortScore;
  });
}

export function countActionableRequestsForUser(db: CrmDatabase | null, currentUser: User | null): number {
  if (!db || !currentUser) return 0;
  return buildAutopilotWorkItems(db, currentUser).filter((i) => i.needsMyAction).length;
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
  const allItems = useMemo(() => buildAutopilotWorkItems(db, currentUser), [db, currentUser]);
  const myActionItems = useMemo(() => allItems.filter((i) => i.needsMyAction), [allItems]);
  const teamItems = useMemo(() => allItems.filter((i) => i.isMySentOrTeam), [allItems]);

  const [scope, setScope] = useState<'MINE' | 'ALL'>('MINE');
  const [filter, setFilter] = useState<AutopilotFilter>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nudging, setNudging] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);

  const effectiveScope = scope === 'MINE' && myActionItems.length === 0 && teamItems.length > 0 ? 'ALL' : scope;
  const baseList = effectiveScope === 'MINE' ? myActionItems : teamItems;

  const counts = useMemo(() => {
    return {
      ALL: baseList.length,
      DELAYED: baseList.filter((i) => i.isDelayed).length,
      CALLS_LEADS: baseList.filter((i) => i.bucket === 'CALLS_LEADS').length,
      MEET: baseList.filter((i) => i.bucket === 'MEET').length,
      BILLS_PAYMENT: baseList.filter((i) => i.bucket === 'BILLS_PAYMENT').length,
      SUPPORT_ONBOARD: baseList.filter((i) => i.bucket === 'SUPPORT_ONBOARD').length,
    };
  }, [baseList]);

  const filteredList = useMemo(() => {
    if (filter === 'ALL') return baseList;
    if (filter === 'DELAYED') return baseList.filter((i) => i.isDelayed);
    return baseList.filter((i) => i.bucket === filter);
  }, [baseList, filter]);

  const visibleList = expanded ? filteredList : filteredList.slice(0, 6);

  const iconMeta = (kind: AutopilotWorkItem['iconKind']) => {
    switch (kind) {
      case 'CALL':
        return { icon: <PhoneCall className="w-4 h-4 text-sky-600" />, bg: 'bg-sky-50 border-sky-100' };
      case 'HOT_LEAD':
        return { icon: <Flame className="w-4 h-4 text-orange-600" />, bg: 'bg-orange-50 border-orange-100' };
      case 'MEET':
        return { icon: <Video className="w-4 h-4 text-amber-600" />, bg: 'bg-amber-50 border-amber-100' };
      case 'BILL':
        return { icon: <CreditCard className="w-4 h-4 text-emerald-600" />, bg: 'bg-emerald-50 border-emerald-100' };
      case 'PAYMENT':
        return { icon: <Wallet className="w-4 h-4 text-rose-600" />, bg: 'bg-rose-50 border-rose-100' };
      case 'ONBOARDING':
        return { icon: <UserPlus className="w-4 h-4 text-indigo-600" />, bg: 'bg-indigo-50 border-indigo-100' };
      case 'TICKET':
        return { icon: <Headphones className="w-4 h-4 text-purple-600" />, bg: 'bg-purple-50 border-purple-100' };
    }
  };

  const pills = (
    [
      { id: 'ALL', label: 'Aaj Ka Kaam', count: counts.ALL, danger: false },
      { id: 'DELAYED', label: '⚠ Delayed', count: counts.DELAYED, danger: true },
      { id: 'CALLS_LEADS', label: 'Calls & Leads', count: counts.CALLS_LEADS, danger: false },
      { id: 'MEET', label: 'Today Meets', count: counts.MEET, danger: false },
      { id: 'BILLS_PAYMENT', label: 'Bills & Payment', count: counts.BILLS_PAYMENT, danger: false },
      { id: 'SUPPORT_ONBOARD', label: 'Onboard & Tickets', count: counts.SUPPORT_ONBOARD, danger: false },
    ] as Array<{ id: AutopilotFilter; label: string; count: number; danger: boolean }>
  ).filter((p) => p.id === 'ALL' || p.count > 0);

  if (myActionItems.length === 0 && teamItems.length === 0) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Autopilot Active — Aaj Ka Saara Kaam Complete Hai! (0 Pending / 0 Delayed)</span>
        </div>
        <span className="text-[11px] text-emerald-700 hidden sm:inline">
          Calls, Meets, Bills &amp; Payment Follow-Ups Auto-Monitored
        </span>
      </div>
    );
  }

  const canTriggerTeamNudge =
    (currentUser.role === 'ADMIN' || currentUser.role === 'ACCOUNT_MANAGER') && counts.DELAYED > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Clean Single-Line Autopilot Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <h2 className="text-sm font-extrabold text-slate-900">
            Autopilot — Aaj Ka Kaam
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[11px] font-black">
            {baseList.length}
          </span>
          {counts.DELAYED > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {counts.DELAYED} Delayed
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {pills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                filter === pill.id
                  ? pill.danger
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#0A1B3F] text-white'
                  : pill.danger
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {pill.label} ({pill.count})
            </button>
          ))}

          {myActionItems.length !== teamItems.length && teamItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setScope((prev) => (prev === 'MINE' ? 'ALL' : 'MINE'));
                setFilter('ALL');
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {effectiveScope === 'MINE' ? `All Team (${teamItems.length})` : `My Work (${myActionItems.length})`}
            </button>
          )}

          {canTriggerTeamNudge && (
            <button
              type="button"
              disabled={nudging}
              onClick={async () => {
                setNudging(true);
                try {
                  await onAction('TRIGGER_AUTOPILOT_NUDGE', {});
                } finally {
                  setNudging(false);
                }
              }}
              title="Send instant reminder notifications to all team members who have delayed tasks"
              className="px-2.5 py-1 rounded-lg bg-[#F2591F] hover:bg-orange-600 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
            >
              {nudging ? <Loader2 className="w-3 h-3 animate-spin" /> : <BellRing className="w-3 h-3" />}
              <span>Remind Delayed</span>
            </button>
          )}
        </div>
      </div>

      {/* Clean Compact Single-Row Work List */}
      <div className="divide-y divide-slate-100">
        {visibleList.map((item) => {
          const meta = iconMeta(item.iconKind);
          return (
            <div
              key={item.id}
              className={`px-4 py-2.5 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                item.isDelayed ? 'bg-rose-50/20' : ''
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.bg}`}>
                  {meta.icon}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 truncate">
                      {item.title}
                    </span>

                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 inline-flex items-center gap-1">
                      <span>{item.fromLabel}</span>
                      <ArrowRight className="w-2.5 h-2.5 text-[#F2591F]" />
                      <span className="text-indigo-700 font-bold">{item.toLabel}</span>
                    </span>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        item.isDelayed
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {item.isDelayed ? `⚠ ${item.timeTag}` : item.timeTag}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {item.subtitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                {item.quickAction && (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={async () => {
                      setBusyId(item.id);
                      try {
                        await onAction(item.quickAction!.actionName, item.quickAction!.payload);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                  >
                    {busyId === item.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Check className="w-3 h-3" />
                    )}
                    <span>{item.quickAction.label}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate(item.targetTab)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  {item.actionLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredList.length > 6 && (
        <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
          >
            {expanded ? 'Show Less' : `View All ${filteredList.length} Items`}
          </button>
        </div>
      )}
    </div>
  );
}

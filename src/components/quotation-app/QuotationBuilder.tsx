import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { QuotationDocument } from "./QuotationDocument";
import { ChannelLogo } from "./ChannelLogos";
import { PreviewFocusContext } from "./preview-focus";
import { captureExactQuotationHtmlPdf } from "@/lib/pdfGenerator";
import {
  PRODUCT_LABELS,
  computeTotal,
  defaultQuotation,
  type Product,
  type Quotation,
} from "@/lib/quotation";

const MM = 96 / 25.4;
const PAGE_W = 210 * MM;
const PAGE_H = 297 * MM;

function Field({
  label,
  value,
  onChange,
  onFocusPreview,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onFocusPreview?: () => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onFocus={onFocusPreview}
        onChange={(e) => {
          onChange(e.target.value);
          onFocusPreview?.();
        }}
        className="w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-navy outline-none transition-all placeholder:text-brand-ink/35 focus:border-navy focus:ring-4 focus:ring-navy/10"
      />
    </label>
  );
}

function EyeButton({ onClick, title }: { onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-brand-line bg-white text-brand-ink/60 transition-colors hover:border-navy hover:text-navy"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    </button>
  );
}

function Card({
  title,
  subtitle,
  children,
  right,
  innerRef,
  active,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  innerRef?: (el: HTMLElement | null) => void;
  active?: boolean;
}) {
  return (
    <section
      ref={innerRef}
      className={`fade-up scroll-mt-24 rounded-2xl border bg-white p-5 shadow-panel transition-colors ${
        active ? "border-navy/60 ring-4 ring-navy/10" : "border-brand-line"
      }`}
    >
      <header className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-navy">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-brand-ink/60">{subtitle}</p> : null}
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${
        on ? "bg-navy" : "bg-brand-line"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-300 ${
          on ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function toNumericCount(val: string | number): string {
  if (!val) return "1,00,000";
  const num = parseVolumeToNumber(String(val));
  return num > 0 ? num.toLocaleString("en-IN") : "1,00,000";
}

function parseVolumeToNumber(volStr: string): number {
  if (!volStr) return 0;
  const s = String(volStr).trim().toLowerCase();
  if (s.includes("lac") || s.includes("lakh")) {
    const num = parseFloat(s.replace(/[^0-9.]/g, "")) || 1;
    return Math.round(num * 100000);
  }
  if (s.includes("cr") || s.includes("crore")) {
    const num = parseFloat(s.replace(/[^0-9.]/g, "")) || 1;
    return Math.round(num * 10000000);
  }
  if (s.endsWith("k")) {
    const num = parseFloat(s.replace(/[^0-9.]/g, "")) || 1;
    return Math.round(num * 1000);
  }
  if (s.endsWith("m")) {
    const num = parseFloat(s.replace(/[^0-9.]/g, "")) || 1;
    return Math.round(num * 1000000);
  }
  const clean = s.replace(/[^0-9.]/g, "");
  return parseFloat(clean) || 0;
}

const AVAILABLE_CHANNELS: Array<{
  key: string;
  name: string;
  shortName: string;
  badge: string;
  icon: string;
  color: string;
  desc: string;
  defaultRate: string;
  defaultVolume: string;
}> = [
  { key: "bulkSms", name: "Promotional Bulk SMS", shortName: "Bulk SMS", badge: "SMS", icon: "💬", color: "from-blue-500/15 to-indigo-500/15 border-blue-200/60", desc: "Outreach & campaigns", defaultRate: "0.10", defaultVolume: "1,00,000" },
  { key: "otpSms", name: "Transactional OTP SMS", shortName: "OTP SMS", badge: "OTP", icon: "🔑", color: "from-amber-500/15 to-orange-500/15 border-amber-200/60", desc: "24x7 instant OTP", defaultRate: "0.12", defaultVolume: "1,00,000" },
  { key: "metaWhatsapp", name: "WhatsApp Business API", shortName: "WhatsApp API", badge: "WA", icon: "📱", color: "from-emerald-500/15 to-green-500/15 border-emerald-200/60", desc: "Meta verified API", defaultRate: "0.45", defaultVolume: "50,000" },
  { key: "rcs", name: "RCS Business Messaging", shortName: "RCS Messaging", badge: "RCS", icon: "⚡", color: "from-sky-500/15 to-blue-500/15 border-sky-200/60", desc: "Interactive cards", defaultRate: "0.20", defaultVolume: "50,000" },
  { key: "virtualWhatsapp", name: "Virtual WhatsApp", shortName: "Virtual WA", badge: "V-WA", icon: "🤖", color: "from-teal-500/15 to-emerald-500/15 border-teal-200/60", desc: "Virtual broadcasting", defaultRate: "0.15", defaultVolume: "50,000" },
  { key: "cpaas", name: "CPaaS Omni Platform", shortName: "CPaaS Omni", badge: "CPaaS", icon: "🌐", color: "from-purple-500/15 to-indigo-500/15 border-purple-200/60", desc: "Unified SMS/WA panel", defaultRate: "0.20", defaultVolume: "1,00,000" },
  { key: "ivr", name: "Cloud IVR Solutions", shortName: "Cloud IVR", badge: "IVR", icon: "📞", color: "from-rose-500/15 to-pink-500/15 border-rose-200/60", desc: "Automated routing", defaultRate: "1.20", defaultVolume: "10,000" },
  { key: "obd", name: "Outbound Voice (OBD)", shortName: "OBD Voice", badge: "OBD", icon: "🔊", color: "from-orange-500/15 to-red-500/15 border-orange-200/60", desc: "Voice broadcasting", defaultRate: "0.30", defaultVolume: "50,000" },
  { key: "email", name: "Transactional Email", shortName: "Email Gateway", badge: "Email", icon: "✉️", color: "from-cyan-500/15 to-blue-500/15 border-cyan-200/60", desc: "High deliverability", defaultRate: "0.03", defaultVolume: "1,00,000" },
  { key: "smpp", name: "SMPP Protocol Gateway", shortName: "SMPP Gateway", badge: "SMPP", icon: "🔌", color: "from-slate-500/15 to-zinc-500/15 border-slate-200/60", desc: "Direct telecom bind", defaultRate: "0.10", defaultVolume: "5,00,000" },
  { key: "mca", name: "Missed Call Alert (MCA)", shortName: "Missed Call Alert", badge: "MCA", icon: "🔔", color: "from-yellow-500/15 to-amber-500/15 border-yellow-200/60", desc: "Callback verification", defaultRate: "0.15", defaultVolume: "25,000" },
];

const WIZARD_STEPS = [
  { num: 1, title: "Client Details", desc: "Company & Person" },
  { num: 2, title: "Channels", desc: "Select Services" },
  { num: 3, title: "Pricing & Count", desc: "Count & Rates" },
  { num: 4, title: "Account Manager", desc: "Wasim Hashmi" },
  { num: 5, title: "Quotation Preview", desc: "Ready to Download" },
];

export interface QuotationLogEntry {
  id: string;
  proposalNumber: string;
  companyName: string;
  clientName: string;
  date: string;
  timestamp: number;
  channelsCount: number;
  channels: Array<{ key: string; name: string; badge: string }>;
  grandTotal: number;
  pagesCount: number;
  managerName: string;
  data: Quotation;
}

const QUOTATION_STORAGE_KEY = "immense_quotation_logs";

function getNextProposalNumber(logs: QuotationLogEntry[]): string {
  const currentYear = new Date().getFullYear();
  const yearPattern = new RegExp(`ISS[/-]${currentYear}[/-](\\d+)`, "i");
  let maxSeq = 0;
  for (const log of logs) {
    const num = log.proposalNumber || log.data?.client?.proposalNumber || "";
    const match = num.match(yearPattern);
    if (match && match[1]) {
      const val = parseInt(match[1], 10);
      if (!isNaN(val) && val > maxSeq) {
        maxSeq = val;
      }
    }
  }
  return `ISS/${currentYear}/${String(maxSeq + 1).padStart(3, "0")}`;
}

type ZoomMode = number | "fit-width" | "fit-page";

export function QuotationBuilder() {
  const [data, setData] = useState<Quotation>(defaultQuotation);
  const [editorMode, setEditorMode] = useState<"simple" | "advanced">("simple");
  const [openKey, setOpenKey] = useState<string | null>("cpaas");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [zoom, setZoom] = useState<ZoomMode>("fit-width");
  const [scale, setScale] = useState(1);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const [showManagerEdit, setShowManagerEdit] = useState(false);
  const [logs, setLogs] = useState<QuotationLogEntry[]>([]);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [searchLogQuery, setSearchLogQuery] = useState("");
  const [copyNotice, setCopyNotice] = useState<string | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const editorRefs = useRef<Record<string, HTMLElement | null>>({});
  const glowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toggleChannel = (key: string) => {
    setData((d) => ({
      ...d,
      products: d.products.map((p) =>
        p.key === key ? { ...p, enabled: !p.enabled } : p
      ),
    }));
  };

  const selectPreset = (preset: "sms_wa" | "all" | "clear") => {
    setData((d) => ({
      ...d,
      products: d.products.map((p) => {
        if (preset === "all") return { ...p, enabled: true };
        if (preset === "clear") return { ...p, enabled: false };
        if (preset === "sms_wa") {
          return {
            ...p,
            enabled: p.key === "bulkSms" || p.key === "otpSms" || p.key === "metaWhatsapp",
          };
        }
        return p;
      }),
    }));
  };

  const updateProductQuickPricing = (key: string, newVolume: string, newRate: string) => {
    setData((d) => ({
      ...d,
      products: d.products.map((p) => {
        if (p.key !== key) return p;
        const volNum = parseVolumeToNumber(newVolume);
        const rateNum = parseFloat(String(newRate).replace(/[^0-9.]/g, "")) || 0;
        const subtotal = Math.round(volNum * rateNum);
        const gst = Math.round(subtotal * 0.18);
        const grand = subtotal + gst;

        const rateFormatted = rateNum < 1 ? `${newRate} Paisa + GST` : `₹ ${newRate} + GST`;

        const updatedTables = p.tables.map((t, idx) =>
          idx === 0
            ? {
                ...t,
                slabValue: toNumericCount(newVolume),
                rateValue: rateFormatted,
              }
            : t
        );

        const updatedEstimateBudget = p.estimateBudget
          ? {
              ...p.estimateBudget,
              items: p.estimateBudget.items.map((it, idx) =>
                idx === 0
                  ? {
                      ...it,
                      volume: toNumericCount(newVolume),
                      rate: newRate,
                      amount: subtotal.toLocaleString("en-IN"),
                    }
                  : it
              ),
              gst: gst.toLocaleString("en-IN"),
              total: grand.toLocaleString("en-IN"),
            }
          : undefined;

        const updatedPricing = {
          ...p.pricing,
          price: String(subtotal),
          gst: "18",
          total: String(grand),
        };

        return {
          ...p,
          tables: updatedTables,
          estimateBudget: updatedEstimateBudget,
          pricing: updatedPricing,
        };
      }),
    }));
  };

  const hiddenPrintRootRef = useRef<HTMLDivElement>(null);

  const handleDownloadPdf = async () => {
    const filename = `Proposal_${(data.client.companyName || data.client.clientName || 'ImmenseAir').replace(/[^a-zA-Z0-9_-]/g, '_')}_${(data.client.proposalNumber || 'ISS').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    const root = scrollerRef.current || hiddenPrintRootRef.current || document.getElementById('print-root');
    if (!root) {
      window.print();
      return;
    }
    try {
      setDownloadingPdf(true);
      const { blob } = await captureExactQuotationHtmlPdf(root);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.warn('captureExactQuotationHtmlPdf failed, using browser print fallback:', err);
      window.print();
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Initialize quotation logs from localStorage and auto-assign next proposal number
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem(QUOTATION_STORAGE_KEY);
        let loadedLogs: QuotationLogEntry[] = [];
        if (stored) {
          loadedLogs = JSON.parse(stored);
          setLogs(loadedLogs);
        }
        const nextNo = getNextProposalNumber(loadedLogs);
        setData((d) => {
          const currentNo = d.client?.proposalNumber;
          const isDefaultOrEmpty =
            !currentNo || currentNo === "ISS/2026/001" || currentNo.trim() === "";
          return {
            ...d,
            client: {
              ...d.client,
              proposalNumber: isDefaultOrEmpty ? nextNo : currentNo,
              date: d.client.date || new Date().toLocaleDateString("en-GB"),
            },
            manager: {
              ...d.manager,
              name: d.manager.name || "Wasim Hashmi",
              designation: d.manager.designation || "Sales & Marketing Manager",
              mobile: d.manager.mobile || "+91 9768566466",
              email: d.manager.email || "sales@immenseair.in",
            },
          };
        });
      } catch (e) {
        console.warn("Failed reading quotation logs:", e);
      }
    }
  }, []);

  /* ------------------------------- zoom ------------------------------- */
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const apply = () => {
      if (typeof zoom === "number") return setScale(zoom);
      const w = (el.clientWidth - 48) / PAGE_W;
      if (zoom === "fit-width") return setScale(Math.min(1.5, Math.max(0.2, w)));
      const h = (el.clientHeight - 48) / PAGE_H;
      setScale(Math.min(1.5, Math.max(0.2, Math.min(w, h))));
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [zoom]);

  /* ---------------------- preview navigation --------------------- */
  const scrollPreviewTo = useCallback((el: HTMLElement | null) => {
    const scroller = scrollerRef.current;
    if (!el || !scroller) return;
    const top =
      el.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop -
      scroller.clientHeight / 2 +
      el.getBoundingClientRect().height / 2;
    scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, []);

  const focusPreview = useCallback(
    (focusId: string) => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const el = scroller.querySelector<HTMLElement>(`[data-focus="${focusId}"]`);
      if (!el) return;
      scrollPreviewTo(el);
      setHighlight(focusId);
      if (glowTimer.current) clearTimeout(glowTimer.current);
      glowTimer.current = setTimeout(() => setHighlight(null), 2000);
    },
    [scrollPreviewTo],
  );

  const goToPage = useCallback((pageId: string) => {
    const scroller = scrollerRef.current;
    const el = document.getElementById(`page-${pageId}`);
    if (!el) return;
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 10) {
      const top =
        el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      scroller.scrollTo({ top: Math.max(0, top - 12), behavior: "smooth" });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  /* --------------- preview click -> open editor section --------------- */
  const onSelect = useCallback((focusId: string) => {
    const section = focusId.split(":")[0] ?? "client";
    setActiveSection(section);
    if (section !== "client" && section !== "manager" && section !== "contact") {
      setOpenKey(section);
    }
    const target =
      editorRefs.current[section === "contact" ? "manager" : section] ?? editorRefs.current["client"];
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => setActiveSection(null), 2000);
  }, []);

  const enabledCount = data.products.filter((p) => p.enabled).length;
  const pageCount = enabledCount + 2;

  const grandTotal = useMemo(
    () =>
      data.products
        .filter((p) => p.enabled)
        .reduce((sum, p) => {
          if (p.estimateBudget?.enabled) {
            const ebTotal = Number(String(p.estimateBudget.total).replace(/,/g, ""));
            if (ebTotal > 0) return sum + ebTotal;
          }
          const explicit = Number(p.pricing.total);
          return sum + (explicit > 0 ? explicit : computeTotal(p.pricing));
        }, 0),
    [data.products],
  );

  const pages = useMemo(
    () => [
      { id: "cover", label: "Cover" },
      ...data.products.filter((p) => p.enabled).map((p) => ({ id: p.key, label: PRODUCT_LABELS[p.key] })),
      { id: "contact", label: "Terms & Contact" },
    ],
    [data.products],
  );

  const patchProduct = (key: string, patch: Partial<Product>) =>
    setData((d) => ({
      ...d,
      products: d.products.map((p) => (p.key === key ? { ...p, ...patch } : p)),
    }));

  const setEditorRef = (key: string) => (el: HTMLElement | null) => {
    editorRefs.current[key] = el;
  };

  const [fontPreset, setFontPreset] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("quotation_font_preset") || "jakarta";
    }
    return "jakarta";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-font-preset", fontPreset);
    if (typeof window !== "undefined") {
      localStorage.setItem("quotation_font_preset", fontPreset);
    }
  }, [fontPreset]);

  // Save current proposal snapshot into quotation logs
  const saveQuotationToLogs = useCallback(
    (quoteData?: Quotation) => {
      const activeData = quoteData || data;
      const propNo = activeData.client.proposalNumber || getNextProposalNumber(logs);
      const selectedChans = activeData.products
        .filter((p) => p.enabled)
        .map((p) => ({
          key: p.key,
          name: PRODUCT_LABELS[p.key] || p.key,
          badge: (p as any).titleBadge || p.key.slice(0, 3).toUpperCase(),
        }));

      const entry: QuotationLogEntry = {
        id: `quote_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        proposalNumber: propNo,
        companyName: activeData.client.companyName || "Valued Client",
        clientName: activeData.client.clientName || "Contact Person",
        date: activeData.client.date || new Date().toLocaleDateString("en-GB"),
        timestamp: Date.now(),
        channelsCount: selectedChans.length,
        channels: selectedChans,
        grandTotal: grandTotal,
        pagesCount: pages.length,
        managerName: activeData.manager.name || "Wasim Hashmi",
        data: JSON.parse(JSON.stringify(activeData)),
      };

      setLogs((prev) => {
        const existingIdx = prev.findIndex(
          (l) => l.proposalNumber.trim().toUpperCase() === propNo.trim().toUpperCase(),
        );
        let updated: QuotationLogEntry[];
        if (existingIdx >= 0) {
          updated = [...prev];
          updated[existingIdx] = entry;
        } else {
          updated = [entry, ...prev];
        }
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(QUOTATION_STORAGE_KEY, JSON.stringify(updated));
          } catch (e) {
            console.error("Failed saving quotation logs:", e);
          }
        }
        return updated;
      });

      return propNo;
    },
    [data, grandTotal, logs, pages.length],
  );

  // Generate quotation and advance to Step 5
  const handleGenerateQuotation = () => {
    saveQuotationToLogs();
    setWizardStep(5);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Generate next proposal sequence
  const handleGenerateNextProposalNumber = () => {
    const nextNo = getNextProposalNumber(logs);
    setData((d) => ({
      ...d,
      client: {
        ...d.client,
        proposalNumber: nextNo,
      },
    }));
  };

  // Create brand new quotation
  const createNewQuotation = () => {
    const nextNo = getNextProposalNumber(logs);
    const base = defaultQuotation();
    setData({
      ...base,
      client: {
        ...base.client,
        proposalNumber: nextNo,
        companyName: "",
        clientName: "",
        date: new Date().toLocaleDateString("en-GB"),
      },
      manager: {
        ...base.manager,
        name: "Wasim Hashmi",
        designation: "Sales & Marketing Manager",
        mobile: "+91 9768566466",
        email: "sales@immenseair.in",
      },
    });
    setWizardStep(1);
    setShowLogsModal(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Load past quotation from history log
  const loadQuotationFromLog = (entry: QuotationLogEntry) => {
    if (entry.data) {
      setData(entry.data);
      setWizardStep(5);
      setShowLogsModal(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Delete log entry
  const deleteQuotationFromLog = (id: string, propNo: string) => {
    if (typeof window !== "undefined") {
      const confirmed = window.confirm(
        `Are you sure you want to delete proposal log ${propNo}?`,
      );
      if (!confirmed) return;
    }
    setLogs((prev) => {
      const filtered = prev.filter(
        (item) => item.id !== id && item.proposalNumber !== propNo,
      );
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(QUOTATION_STORAGE_KEY, JSON.stringify(filtered));
        } catch (e) {
          console.error("Error updating quotation logs after delete", e);
        }
      }
      return filtered;
    });
  };

  // Filter logs by search query
  const filteredLogs = useMemo(() => {
    const q = searchLogQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        l.proposalNumber.toLowerCase().includes(q) ||
        l.companyName.toLowerCase().includes(q) ||
        l.clientName.toLowerCase().includes(q) ||
        l.managerName?.toLowerCase().includes(q),
    );
  }, [logs, searchLogQuery]);

  return (
    <div className="min-h-screen bg-brand-grey">
      <header className="no-print sticky top-0 z-30 border-b border-brand-line bg-white/85 backdrop-blur">
        <div className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-sm font-bold text-white">
              IS
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold leading-tight text-navy">
                Immense Smart Solution
              </h1>
              <p className="truncate text-xs text-brand-ink/60">Quotation Management System</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Font Style Switcher */}
            <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-brand-line bg-white px-2.5 py-1.5 text-xs shadow-sm">
              <span className="font-semibold text-brand-ink/70 hidden sm:inline">Font:</span>
              <select
                value={fontPreset}
                onChange={(e) => setFontPreset(e.target.value)}
                className="bg-transparent font-medium text-navy outline-none cursor-pointer text-xs"
                title="Change quotation font style"
              >
                <option value="jakarta">✨ Modern Executive (Plus Jakarta + Inter)</option>
                <option value="outfit">💎 Luxury Tech (Outfit + Inter)</option>
                <option value="inter">⚡ Clean Minimal (Pure Inter)</option>
                <option value="montserrat">🏛️ Classic Corporate (Montserrat)</option>
                <option value="poppins">Old Classic (Poppins)</option>
              </select>
            </div>

            <div className="hidden text-right md:block">
              <p className="text-xs text-brand-ink/60">
                {enabledCount} products · {pageCount} pages
              </p>
              <p className="text-sm font-semibold text-navy">
                Grand Total ₹{" "}
                {grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogsModal(true)}
              title="View quotation history and logs"
              className="rounded-lg border border-brand-line bg-white px-3 py-2 text-xs font-bold text-navy shadow-xs transition-all hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-3.5 h-3.5 text-[#F2591F]" />
              <span>Logs ({logs.length})</span>
            </button>
            <button
              type="button"
              onClick={createNewQuotation}
              title="Create new commercial proposal with auto-increment number"
              className="hidden lg:flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 hover:bg-orange-100 px-3 py-2 text-xs font-bold text-orange-700 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Quote</span>
            </button>
            <a
              href="/quotation"
              target="_blank"
              rel="noopener noreferrer"
              title="Open full window Quotation Manager"
              className="rounded-lg border border-brand-line bg-white px-3 py-2 text-xs font-semibold text-navy shadow-xs transition-all hover:bg-slate-50 flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-orange-600" />
              <span className="hidden sm:inline">Full Window</span>
            </a>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-panel transition-all hover:bg-emerald-500 active:scale-[0.98] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              title="Download all 13 pages as high-quality PDF document"
            >
              {downloadingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-navy px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-panel transition-all hover:bg-navy-deep active:scale-[0.98] flex items-center gap-1.5 cursor-pointer"
              title="Print all pages or save via browser print"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">Print</span>
            </button>
          </div>
        </div>
      </header>

      {editorMode === "simple" ? (
        /* ========================================================
           SEQUENTIAL STEP-BY-STEP QUOTE WIZARD (SIMPLE MODE)
           ======================================================== */
        <div className="mx-auto max-w-4xl px-4 py-6 sm:py-8 space-y-6">
          {/* Top Control Bar */}
          <div className="no-print flex items-center justify-between bg-white p-2.5 rounded-2xl border border-brand-line shadow-xs">
            <div className="flex items-center gap-2 px-2">
              <Zap className="w-4 h-4 text-[#F2591F]" />
              <span className="text-xs sm:text-sm font-bold text-navy">Sequential Proposal Wizard</span>
              <span className="text-[10px] sm:text-xs bg-emerald-50 text-emerald-700 font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-200">
                Step {wizardStep} of 5
              </span>
            </div>
            <button
                    type="button"
                    onClick={() => setShowLogsModal(true)}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Open Quotation Logs Drawer"
                  >
                    <History className="w-3.5 h-3.5 text-[#F2591F]" />
                    <span>Logs ({logs.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={createNewQuotation}
                    className="rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 px-3 py-2 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Create a fresh quotation with next sequence number"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Quote</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("advanced")}
              className="py-1.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer text-slate-600 hover:text-navy hover:bg-slate-50 border border-slate-200"
            >
              <Sliders className="w-3.5 h-3.5 text-indigo-500" />
              <span>⚙️ Advanced Customizer</span>
            </button>
          </div>

          {/* Stepper Progress Bar */}
          <div className="no-print bg-white p-4 sm:p-5 rounded-2xl border border-brand-line shadow-xs">
            <div className="flex items-center justify-between relative">
              <div className="absolute top-1/2 left-0 w-full -translate-y-1/2 h-1 bg-slate-200 -z-0 rounded-full" />
              <div
                className="absolute top-1/2 left-0 -translate-y-1/2 h-1 bg-navy transition-all duration-300 -z-0 rounded-full"
                style={{
                  width: `${((wizardStep - 1) / (WIZARD_STEPS.length - 1)) * 100}%`,
                }}
              />

              {WIZARD_STEPS.map((st) => {
                const isDone = wizardStep > st.num;
                const isCurrent = wizardStep === st.num;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => {
                      if (st.num <= wizardStep || isDone) {
                        setWizardStep(st.num);
                      }
                    }}
                    disabled={st.num > wizardStep && !isDone}
                    className="flex flex-col items-center group relative z-10 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all duration-200 border-2 ${
                        isCurrent
                          ? "bg-navy text-white border-navy ring-4 ring-navy/15 scale-110 shadow-md"
                          : isDone
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                          : "bg-white text-slate-400 border-slate-200"
                      }`}
                    >
                      {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : st.num}
                    </div>
                    <span
                      className={`mt-1.5 text-[11px] sm:text-xs font-bold transition-colors hidden sm:block ${
                        isCurrent
                          ? "text-navy font-extrabold"
                          : isDone
                          ? "text-emerald-700"
                          : "text-slate-400"
                      }`}
                    >
                      {st.title}
                    </span>
                    <span className="text-[10px] text-slate-400 hidden md:block">
                      {st.desc}
                    </span>
                  </button>
                );
              })}
            </div>
            {/* Mobile step label */}
            <div className="sm:hidden text-center mt-3">
              <span className="text-xs font-bold text-navy">
                Step {wizardStep} of 5: {WIZARD_STEPS.find((s) => s.num === wizardStep)?.title}
              </span>
            </div>
          </div>

          {/* STEP 1: Client & Partner Details */}
          {wizardStep === 1 && (
            <Card
              title="1. Client & Partner Details"
              subtitle="Enter client company name & contact person for whom this proposal is prepared"
              right={
                <button
                  type="button"
                  onClick={() => setShowLogsModal(true)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-[#F2591F]" />
                  <span>Quotation Logs ({logs.length})</span>
                </button>
              }
            >
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field
                  label="Company Name"
                  value={data.client.companyName}
                  onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, companyName: v } }))}
                />
                <Field
                  label="Contact Person Name"
                  value={data.client.clientName}
                  onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, clientName: v } }))}
                />
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                      Proposal Number
                    </span>
                    <button
                      type="button"
                      onClick={handleGenerateNextProposalNumber}
                      title="Auto-calculate next sequential proposal number"
                      className="text-[10px] font-bold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-2 py-0.5 rounded flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Auto-Next No</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={data.client.proposalNumber}
                    onChange={(e) =>
                      setData((d) => ({
                        ...d,
                        client: { ...d.client, proposalNumber: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm font-semibold text-navy outline-none transition-all placeholder:text-brand-ink/35 focus:border-navy focus:ring-4 focus:ring-navy/10 font-mono"
                  />
                </div>
                <Field
                  label="Proposal Date"
                  value={data.client.date}
                  onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, date: v } }))}
                />
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-medium">Step 1 of 4: Client Information</span>
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="px-6 py-2.5 rounded-xl bg-navy hover:bg-navy-deep text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>Continue to Step 2: Select Channels</span>
                  <ArrowRight className="w-4 h-4 text-[#F2591F]" />
                </button>
              </div>
            </Card>
          )}

          {/* STEP 2: Select Communication Channels */}
          {wizardStep === 2 && (
            <Card
              title="2. Select Communication Channels"
              subtitle="Tick only the services you want to propose to this client"
              right={
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectPreset("sms_wa")}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer"
                  >
                    SMS + WA
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPreset("all")}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => selectPreset("clear")}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              }
            >
              {/* App-style Grid (Compact & Clean) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {AVAILABLE_CHANNELS.map((ch) => {
                  const product = data.products.find((p) => p.key === ch.key);
                  const isSelected = !!product?.enabled;
                  return (
                    <div
                      key={ch.key}
                      onClick={() => toggleChannel(ch.key)}
                      className={`group relative p-3 rounded-2xl border transition-all duration-200 cursor-pointer select-none flex flex-col justify-between ${
                        isSelected
                          ? "border-navy bg-navy/[0.04] ring-2 ring-navy/20 shadow-xs"
                          : "border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/70 shadow-2xs hover:shadow-xs"
                      }`}
                    >
                      {/* Top: Real Brand Logo + Circular Check Indicator */}
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 shrink-0 overflow-hidden">
                          <ChannelLogo channelKey={ch.key} className="w-10 h-10 object-contain" />
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                            isSelected
                              ? "bg-navy text-white shadow-xs"
                              : "border-2 border-slate-300 bg-white group-hover:border-slate-400"
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>

                      {/* Middle: App Title & Badge */}
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <span
                            className={`text-xs sm:text-sm font-bold truncate block ${
                              isSelected ? "text-navy font-extrabold" : "text-slate-800"
                            }`}
                            title={ch.name}
                          >
                            {ch.shortName || ch.name}
                          </span>
                          <span
                            className={`text-[8px] font-black px-1.5 py-0.2 rounded uppercase tracking-wider shrink-0 ${
                              isSelected ? "bg-navy text-white" : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {ch.badge}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 truncate block">
                          {ch.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Client Details</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-6 py-2.5 rounded-xl bg-navy hover:bg-navy-deep text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>Continue to Step 3: Pricing & Count ({enabledCount} Selected)</span>
                  <ArrowRight className="w-4 h-4 text-[#F2591F]" />
                </button>
              </div>
            </Card>
          )}

          {/* STEP 3: Set Pricing & Count */}
          {wizardStep === 3 && (
            <Card
              title="3. Set Pricing & Count"
              subtitle="Enter proposed count and rate for each selected communication channel"
              right={
                <span className="text-xs font-black text-navy bg-slate-100 px-3 py-1 rounded-full">
                  {enabledCount} Channels Selected
                </span>
              }
            >
              {enabledCount === 0 ? (
                <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3">
                  <p className="text-sm font-bold text-slate-700">No communication channels selected</p>
                  <p className="text-xs text-slate-500">
                    Please go back to Step 2 and tick at least one channel to propose pricing.
                  </p>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="px-4 py-2 rounded-lg bg-navy text-white text-xs font-bold hover:bg-navy-deep transition-all cursor-pointer"
                  >
                    ← Go to Step 2: Select Channels
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 2-Column Responsive Card Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {data.products
                      .filter((p) => p.enabled)
                      .map((p) => {
                        const ch = AVAILABLE_CHANNELS.find((c) => c.key === p.key);
                        const rawVolume = p.estimateBudget?.items[0]?.volume || p.tables[0]?.slabValue || "1,00,000";
                        const currentVolume = toNumericCount(rawVolume);
                        const currentRate =
                          p.estimateBudget?.items[0]?.rate ||
                          p.tables[0]?.rateValue?.replace(/[^0-9.]/g, "") ||
                          "0.10";
                        const volNum = parseVolumeToNumber(currentVolume);
                        const rateNum = parseFloat(String(currentRate).replace(/[^0-9.]/g, "")) || 0;
                        const subtotal = Math.round(volNum * rateNum);
                        const gst = Math.round(subtotal * 0.18);
                        const totalWithGst = subtotal + gst;

                        return (
                          <div
                            key={p.key}
                            className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs hover:border-navy/40 hover:shadow-xs transition-all flex flex-col justify-between"
                          >
                            {/* Card Header: Real Logo + Channel Title + Total Pill */}
                            <div>
                              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <ChannelLogo channelKey={p.key} className="w-8 h-8 rounded-lg shrink-0 shadow-2xs" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs sm:text-sm font-bold text-navy truncate block">
                                        {ch?.shortName || PRODUCT_LABELS[p.key] || p.title}
                                      </span>
                                      <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 uppercase tracking-wider shrink-0">
                                        {ch?.badge || "PRO"}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 block truncate">
                                      Est: ₹ {subtotal.toLocaleString("en-IN")} + 18% GST
                                    </span>
                                  </div>
                                </div>
                                <span className="text-xs font-black text-[#F2591F] shrink-0 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200/60">
                                  ₹ {totalWithGst.toLocaleString("en-IN")}
                                </span>
                              </div>

                              {/* Card Inputs: Count & Rate */}
                              <div className="grid grid-cols-2 gap-2.5">
                                {/* Highlighted COUNT Input Container */}
                                <div className="bg-gradient-to-br from-orange-50/80 via-amber-50/40 to-white p-2.5 rounded-xl border-2 border-orange-300/90 shadow-2xs hover:border-[#F2591F] transition-all ring-2 ring-orange-200/40 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                      <label className="text-[10px] font-black uppercase tracking-wider text-orange-950 flex items-center gap-1">
                                        <span>COUNT</span>
                                      </label>
                                      <span className="text-[9px] font-black text-orange-700 bg-orange-100 px-1.5 py-0.5 rounded border border-orange-200/80 animate-pulse">
                                        ✏️ Add Count
                                      </span>
                                    </div>
                                    <div className="relative flex items-center rounded-lg border-2 border-orange-300 bg-white px-2.5 py-1.5 shadow-xs focus-within:border-[#F2591F] focus-within:ring-2 focus-within:ring-orange-400/25 transition-all">
                                      <span className="text-orange-500 font-black text-xs mr-1.5 select-none">#</span>
                                      <input
                                        type="text"
                                        value={currentVolume}
                                        onChange={(e) => updateProductQuickPricing(p.key, e.target.value, currentRate)}
                                        placeholder="1,00,000"
                                        className="w-full bg-transparent text-xs font-black text-navy outline-none placeholder:text-slate-400"
                                      />
                                    </div>
                                  </div>

                                  {/* Quick Count Chips */}
                                  <div className="flex items-center gap-1 mt-2 pt-1.5 border-t border-orange-200/60 overflow-x-auto">
                                    <span className="text-[8px] font-extrabold uppercase text-orange-600/80 shrink-0">Quick:</span>
                                    {["25,000", "50,000", "1,00,000", "5,00,000"].map((chip) => (
                                      <button
                                        key={chip}
                                        type="button"
                                        onClick={() => updateProductQuickPricing(p.key, chip, currentRate)}
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                          volNum === parseVolumeToNumber(chip)
                                            ? "bg-[#F2591F] text-white shadow-2xs font-black scale-105"
                                            : "bg-white text-slate-700 hover:bg-orange-100/70 border border-orange-200/90"
                                        }`}
                                      >
                                        {chip}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                {/* RATE Input Container */}
                                <div className="bg-slate-50/90 p-2.5 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
                                        Rate (₹ / Unit)
                                      </label>
                                      <span className="text-[9px] font-semibold text-slate-500 bg-slate-200/70 px-1.5 py-0.5 rounded">
                                        Unit Price
                                      </span>
                                    </div>
                                    <div className="relative flex items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 shadow-xs focus-within:border-navy focus-within:ring-2 focus-within:ring-navy/10 transition-all">
                                      <span className="text-xs font-bold text-slate-400 mr-1 select-none">₹</span>
                                      <input
                                        type="text"
                                        value={currentRate}
                                        onChange={(e) => updateProductQuickPricing(p.key, currentVolume, e.target.value)}
                                        placeholder="0.10"
                                        className="w-full bg-transparent text-xs font-black text-navy outline-none placeholder:text-slate-400 font-mono"
                                      />
                                    </div>
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-2 pt-1 border-t border-slate-200/50 flex items-center justify-between">
                                    <span>+ 18% GST</span>
                                    <span className="font-semibold text-slate-500">Applicable</span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Card Bottom Breakdown */}
                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                              <span>Subtotal: <strong className="text-navy font-bold">₹ {subtotal.toLocaleString("en-IN")}</strong></span>
                              <span>GST: <strong className="text-slate-700">₹ {gst.toLocaleString("en-IN")}</strong></span>
                            </div>
                          </div>
                        );
                      })}
                  </div>

                  {/* Summary Bar */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-indigo-50/30 border border-slate-200/90 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-xs font-bold text-slate-700">
                        {enabledCount} Communication Channels Configured
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span className="text-slate-500">
                        Total Base: ₹ {(grandTotal / 1.18).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                      </span>
                      <span className="text-slate-500">
                        18% GST: ₹ {(grandTotal - grandTotal / 1.18).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                      </span>
                      <span className="text-sm font-black text-navy bg-white px-3 py-1 rounded-xl border border-slate-200 shadow-2xs">
                        Grand Total: ₹ {grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Channels</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="px-6 py-2.5 rounded-xl bg-navy hover:bg-navy-deep text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>Continue to Step 4: Account Manager</span>
                  <ArrowRight className="w-4 h-4 text-[#F2591F]" />
                </button>
              </div>
            </Card>
          )}

          {/* STEP 4: Account Manager Details */}
          {wizardStep === 4 && (
            <div className="space-y-4">
              <Card
                title="4. Account Manager Details"
                subtitle="Pre-filled contact person who will manage this account (shown on footer & contact page)"
                right={
                  <button
                    type="button"
                    onClick={() => setShowManagerEdit((v) => !v)}
                    className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                  >
                    {showManagerEdit ? "Hide Fields" : "✏️ Edit Details"}
                  </button>
                }
              >
                {!showManagerEdit ? (
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-navy text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                        {data.manager.name ? data.manager.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() : "WH"}
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-black text-navy block truncate">
                          {data.manager.name} • {data.manager.designation}
                        </span>
                        <span className="text-xs text-slate-500 block truncate mt-0.5">
                          📞 {data.manager.mobile} | ✉️ {data.manager.email}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 shrink-0">
                      Default Assigned
                    </span>
                  </div>
                ) : (
                  <div className="grid gap-3.5 sm:grid-cols-2 pt-1">
                    <Field
                      label="Manager Name"
                      value={data.manager.name}
                      onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, name: v } }))}
                    />
                    <Field
                      label="Designation"
                      value={data.manager.designation}
                      onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, designation: v } }))}
                    />
                    <Field
                      label="Mobile Number"
                      value={data.manager.mobile}
                      onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, mobile: v } }))}
                    />
                    <Field
                      label="Email Address"
                      value={data.manager.email}
                      onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, email: v } }))}
                    />
                  </div>
                )}
              </Card>

              {/* Commercial Proposal Summary Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-panel space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-navy">Proposal Summary Preview</h3>
                    <p className="text-xs text-slate-500">Ready to generate official commercial proposal</p>
                  </div>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    {pages.length} Pages Document
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Client Company</span>
                    <span className="font-extrabold text-navy truncate block">
                      {data.client.companyName || "N/A"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Contact Person</span>
                    <span className="font-extrabold text-navy truncate block">
                      {data.client.clientName || "N/A"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Proposal No</span>
                    <span className="font-extrabold text-navy truncate block">
                      {data.client.proposalNumber || "ISS/2026/001"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Proposal Value</span>
                    <span className="font-extrabold text-[#F2591F] truncate block">
                      ₹ {grandTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                      Included Channels ({enabledCount})
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active In Proposal
                    </span>
                  </div>

                  {/* Aligned Grid for Included Channels with Logo, Name & Description */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {data.products
                      .filter((p) => p.enabled)
                      .map((p) => {
                        const ch = AVAILABLE_CHANNELS.find((c) => c.key === p.key);
                        return (
                          <div
                            key={p.key}
                            className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50/90 border border-slate-200/80 hover:bg-white hover:border-navy/30 transition-all shadow-2xs"
                          >
                            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                              <ChannelLogo channelKey={p.key} className="w-5 h-5 rounded" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-bold text-navy truncate block">
                                  {ch?.shortName || PRODUCT_LABELS[p.key] || p.title}
                                </span>
                                <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-slate-200/70 text-slate-600 uppercase tracking-wider shrink-0">
                                  {ch?.badge || "PRO"}
                                </span>
                              </div>
                              <span className="text-[9px] text-slate-400 block truncate">
                                {ch?.desc || "Active communication service"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Step 4 Navigation */}
              <div className="pt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Pricing</span>
                </button>
                <button
                  type="button"
                  onClick={handleGenerateQuotation}
                  className="px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-extrabold shadow-lg transition-all flex items-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>🚀 Generate Quotation & View Preview →</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: Generated Quotation Preview */}
          {wizardStep === 5 && (
            <div className="space-y-4">
              {/* Top Success Action Bar */}
              <div className="no-print bg-white p-4 rounded-2xl border border-brand-line shadow-panel flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Edit Proposal Steps</span>
                  </button>
                  <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <h2 className="text-sm font-black text-navy">
                        Quotation Ready: {data.client.companyName || data.client.clientName || "Valued Client"}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {pages.length} Pages Generated · Total: ₹ {grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })} (incl. 18% GST)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={downloadingPdf}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {downloadingPdf ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Download PDF</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-xl bg-navy hover:bg-navy-deep text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorMode("advanced")}
                    className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 px-3 py-2 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="hidden sm:inline">Advanced Customizer</span>
                  </button>
                </div>
              </div>

              {/* Live Preview Scroller with Zoom & Jump Controls */}
              <div className="bg-white p-4 rounded-2xl border border-brand-line shadow-panel">
                <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-navy">Live A4 Proposal Document ({pages.length} Pages)</h2>
                  <div className="flex items-center gap-1.5">
                    {([50, 75, 100] as const).map((z) => (
                      <ZoomBtn key={z} active={zoom === z / 100} onClick={() => setZoom(z / 100)}>
                        {z}%
                      </ZoomBtn>
                    ))}
                    <ZoomBtn active={zoom === "fit-width"} onClick={() => setZoom("fit-width")}>
                      Fit Width
                    </ZoomBtn>
                    <ZoomBtn active={zoom === "fit-page"} onClick={() => setZoom("fit-page")}>
                      Fit Page
                    </ZoomBtn>
                  </div>
                </div>

                {/* Quick Page Jump Pills Bar */}
                <div className="no-print mb-3 flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                    JUMP TO:
                  </span>
                  {pages.map((pg, idx) => (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => goToPage(pg.id)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-navy hover:border-navy/30 flex items-center gap-1 shadow-2xs shrink-0 cursor-pointer active:scale-95"
                    >
                      <span className="text-[10px] text-[#f2591f] font-bold">{idx + 1}.</span>
                      <span>{pg.label}</span>
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <div
                    id="print-root"
                    ref={scrollerRef}
                    className="preview-scroller overflow-auto rounded-2xl bg-brand-grey h-[78vh] border border-slate-200/80 shadow-xs"
                  >
                    <div
                      className="page-scaler flex flex-col items-center gap-6 py-4"
                      style={{ zoom: scale }}
                    >
                      <PreviewFocusContext.Provider value={{ highlight, onSelect }}>
                        <QuotationDocument data={data} />
                      </PreviewFocusContext.Provider>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Hidden print root for wizardStep < 5 so window.print() still works */}
          {wizardStep < 5 && (
            <div id="print-root" ref={hiddenPrintRootRef} className="hidden print:block">
              <PreviewFocusContext.Provider value={{ highlight, onSelect }}>
                <QuotationDocument data={data} />
              </PreviewFocusContext.Provider>
            </div>
          )}
        </div>
      ) : (
        /* ========================================================
           ADVANCED CUSTOMIZER (GRANULAR 2-COLUMN MODE)
           ======================================================== */
        <div className="print-area-wrapper mx-auto grid max-w-[1600px] items-start gap-6 px-5 py-4 lg:py-6 lg:grid-cols-[480px_minmax(0,1fr)]">
          {/* Mobile Tab Switcher */}
          <div className="no-print lg:hidden col-span-full pb-1">
            <div className="grid grid-cols-2 gap-2 bg-slate-200/80 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMobileTab("preview")}
                className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === "preview"
                    ? "bg-white text-navy shadow-sm"
                    : "text-slate-600 hover:text-navy"
                }`}
              >
                <span>👁️ Live Preview ({pages.length} Pages)</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileTab("editor")}
                className={`py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mobileTab === "editor"
                    ? "bg-white text-navy shadow-sm"
                    : "text-slate-600 hover:text-navy"
                }`}
              >
                <span>📝 Edit Proposal Data</span>
              </button>
            </div>
          </div>

          {/* -------- Left Column: Advanced Editor -------- */}
          <div className={`no-print space-y-4 ${mobileTab === "editor" ? "block" : "hidden lg:block"}`}>
            <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900">
              <div className="flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <span>Advanced Customizer Mode</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditorMode("simple");
                  setWizardStep(5);
                }}
                className="px-2.5 py-1 rounded-lg bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-100 transition-all cursor-pointer font-bold"
              >
                ← Back to Step Wizard
              </button>
            </div>

              <Card
                title="Client Information"
                subtitle="Appears on the proposal cover page"
                innerRef={setEditorRef("client")}
                active={activeSection === "client"}
                right={<EyeButton title="Preview cover page" onClick={() => focusPreview("client:name")} />}
              >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Client Name"
                value={data.client.clientName}
                onFocusPreview={() => focusPreview("client:name")}
                onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, clientName: v } }))}
              />
              <Field
                label="Company Name"
                value={data.client.companyName}
                onFocusPreview={() => focusPreview("client:company")}
                onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, companyName: v } }))}
              />
              <Field
                label="Proposal Number"
                value={data.client.proposalNumber}
                onFocusPreview={() => focusPreview("client:proposal")}
                onChange={(v) =>
                  setData((d) => ({ ...d, client: { ...d.client, proposalNumber: v } }))
                }
              />
              <Field
                label="Date"
                value={data.client.date}
                onFocusPreview={() => focusPreview("client:date")}
                onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, date: v } }))}
              />
              <div className="sm:col-span-2">
                <Field
                  label="Footer Website URL"
                  value={data.client.website || "www.immenseair.in"}
                  onChange={(v) => setData((d) => ({ ...d, client: { ...d.client, website: v } }))}
                />
              </div>

              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                  Footer Color Theme
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setData((d) => ({ ...d, client: { ...d.client, footerTheme: "navy" } }))
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                      (data.client.footerTheme || "navy") === "navy"
                        ? "border-[#061e44] bg-[#061e44]/10 text-[#061e44] ring-2 ring-[#061e44]/20"
                        : "border-brand-line bg-white text-navy hover:bg-slate-50"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#061e44]" />
                    Logo Navy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setData((d) => ({ ...d, client: { ...d.client, footerTheme: "blue" } }))
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                      data.client.footerTheme === "blue"
                        ? "border-[#0066d6] bg-[#0066d6]/10 text-[#0066d6] ring-2 ring-[#0066d6]/20"
                        : "border-brand-line bg-white text-navy hover:bg-slate-50"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#0066d6]" />
                    Royal Blue
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setData((d) => ({ ...d, client: { ...d.client, footerTheme: "brand" } }))
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
                      data.client.footerTheme === "brand"
                        ? "border-[#f26722] bg-[#f26722]/10 text-[#f26722] ring-2 ring-[#f26722]/20"
                        : "border-brand-line bg-white text-navy hover:bg-slate-50"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[#f26722]" />
                    Brand Orange
                  </button>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Product Pages" subtitle="Only enabled products are included in the PDF">
            <div className="space-y-2.5">
              {data.products.map((p) => {
                const open = openKey === p.key;
                return (
                  <div
                    key={p.key}
                    ref={setEditorRef(p.key) as unknown as React.Ref<HTMLDivElement>}
                    className={`scroll-mt-24 overflow-hidden rounded-xl border transition-colors ${
                      activeSection === p.key
                        ? "border-navy ring-4 ring-navy/10"
                        : p.enabled
                          ? "border-navy/25 bg-navy/[0.03]"
                          : "border-brand-line bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 px-4 py-3">
                      <Toggle on={p.enabled} onChange={(v) => patchProduct(p.key, { enabled: v })} />
                      <button
                        type="button"
                        onClick={() => setOpenKey(open ? null : p.key)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block truncate text-sm font-semibold text-navy">
                          {PRODUCT_LABELS[p.key]}
                        </span>
                        <span className="block text-xs text-brand-ink/55">
                          {p.enabled ? "Included in PDF" : "Excluded from PDF"}
                        </span>
                      </button>
                      {p.enabled ? (
                        <EyeButton
                          title={`Preview ${PRODUCT_LABELS[p.key]}`}
                          onClick={() => goToPage(p.key)}
                        />
                      ) : null}
                      <span
                        className={`text-brand-ink/40 transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      >
                        ▾
                      </span>
                    </div>

                    <div
                      className="grid transition-all duration-300"
                      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
                    >
                      <div className="overflow-hidden">
                        <div className="space-y-3 border-t border-brand-line/70 px-4 py-4">
                          <Field
                            label="Page Title"
                            value={p.title}
                            onFocusPreview={() => focusPreview(`${p.key}:title`)}
                            onChange={(v) => patchProduct(p.key, { title: v })}
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <Field
                              label="Badge Icon Label"
                              value={p.badge}
                              onFocusPreview={() => focusPreview(`${p.key}:sub`)}
                              onChange={(v) => patchProduct(p.key, { badge: v })}
                            />
                            <Field
                              label="Section Heading"
                              value={p.subTitle}
                              onFocusPreview={() => focusPreview(`${p.key}:sub`)}
                              onChange={(v) => patchProduct(p.key, { subTitle: v })}
                            />
                          </div>
                          <label className="block">
                            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                              Intro Description
                            </span>
                            <textarea
                              rows={3}
                              value={p.intro}
                              onFocus={() => focusPreview(`${p.key}:intro`)}
                              onChange={(e) => {
                                patchProduct(p.key, { intro: e.target.value });
                                focusPreview(`${p.key}:intro`);
                              }}
                              className="w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-4 focus:ring-navy/10"
                            />
                          </label>

                          <div className="rounded-lg border border-brand-line/70 bg-white p-3 space-y-3">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                                Table Blocks & Headers
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  patchProduct(p.key, {
                                    tables: [
                                      ...p.tables,
                                      {
                                        slabLabel: "Credit Slab",
                                        slabValue: "Per WhatsApp",
                                        rateLabel: "WhatsApp Rate",
                                        rateValue: "0.00",
                                      },
                                    ],
                                  })
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline cursor-pointer"
                              >
                                + Add Table Block
                              </button>
                            </div>
                            <div className="space-y-3">
                              {p.tables.map((t, i) => (
                                <div
                                  key={i}
                                  className="rounded-lg border border-brand-line/70 bg-brand-grey/40 p-3 space-y-2.5"
                                >
                                  <div className="flex items-center justify-between border-b border-brand-line/50 pb-1.5">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-navy">
                                      Table Block {i + 1}
                                    </span>
                                    {p.tables.length > 1 ? (
                                      <button
                                        type="button"
                                        title="Remove table block"
                                        onClick={() =>
                                          patchProduct(p.key, {
                                            tables: p.tables.filter((_, j) => j !== i),
                                          })
                                        }
                                        className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                                      >
                                        ✕ Remove Table
                                      </button>
                                    ) : null}
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                        Left Header
                                      </span>
                                      <input
                                        type="text"
                                        placeholder="Header Label"
                                        value={t.slabLabel}
                                        onFocus={() => focusPreview(`${p.key}:pricing`)}
                                        onChange={(e) =>
                                          patchProduct(p.key, {
                                            tables: p.tables.map((x, j) =>
                                              j === i ? { ...x, slabLabel: e.target.value } : x,
                                            ),
                                          })
                                        }
                                        className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs text-navy outline-none focus:border-navy"
                                      />
                                    </div>
                                    <div>
                                      <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                        Right Header
                                      </span>
                                      <input
                                        type="text"
                                        placeholder="Header Label"
                                        value={t.rateLabel}
                                        onFocus={() => focusPreview(`${p.key}:pricing`)}
                                        onChange={(e) =>
                                          patchProduct(p.key, {
                                            tables: p.tables.map((x, j) =>
                                              j === i ? { ...x, rateLabel: e.target.value } : x,
                                            ),
                                          })
                                        }
                                        className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs text-navy outline-none focus:border-navy"
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                                    <div>
                                      <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                        Left Value (Slab)
                                      </span>
                                      <input
                                        type="text"
                                        placeholder="Slab / Particulars"
                                        value={t.slabValue}
                                        onFocus={() => focusPreview(`${p.key}:pricing`)}
                                        onChange={(e) =>
                                          patchProduct(p.key, {
                                            tables: p.tables.map((x, j) =>
                                              j === i ? { ...x, slabValue: e.target.value } : x,
                                            ),
                                          })
                                        }
                                        className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy outline-none focus:border-navy"
                                      />
                                    </div>
                                    <div>
                                      <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                        Right Value (Rate)
                                      </span>
                                      <input
                                        type="text"
                                        placeholder="Rate"
                                        value={t.rateValue}
                                        onFocus={() => focusPreview(`${p.key}:pricing`)}
                                        onChange={(e) =>
                                          patchProduct(p.key, {
                                            tables: p.tables.map((x, j) =>
                                              j === i ? { ...x, rateValue: e.target.value } : x,
                                            ),
                                          })
                                        }
                                        className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy outline-none focus:border-navy"
                                      />
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-lg border border-brand-line/70 bg-white p-3 space-y-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                              Total Agent Limit Section (Optional)
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                  Header Title
                                </span>
                                <input
                                  type="text"
                                  placeholder="Total Agent Limit"
                                  value={p.agentLimitLabel ?? "Total Agent Limit"}
                                  onFocus={() => focusPreview(`${p.key}:pricing`)}
                                  onChange={(e) =>
                                    patchProduct(p.key, { agentLimitLabel: e.target.value })
                                  }
                                  className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs text-navy outline-none focus:border-navy"
                                />
                              </div>
                              <div>
                                <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                  Limit Value
                                </span>
                                <input
                                  type="text"
                                  placeholder="e.g. Unlimited or 5 (Leave empty to hide)"
                                  value={p.agentLimitValue ?? ""}
                                  onFocus={() => focusPreview(`${p.key}:pricing`)}
                                  onChange={(e) =>
                                    patchProduct(p.key, { agentLimitValue: e.target.value })
                                  }
                                  className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy outline-none focus:border-navy"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="rounded-lg bg-white p-3 space-y-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                              Summary Pricing Table & Header Labels (Optional)
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              <Field
                                label="Setup Header Title"
                                value={p.pricing.setupLabel || "Setup Charges"}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, setupLabel: v } })
                                }
                              />
                              <Field
                                label="Setup Charges Value"
                                value={p.pricing.setup}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, setup: v } })
                                }
                              />

                              <Field
                                label="Monthly Header Title"
                                value={p.pricing.monthlyLabel || "Monthly Charges"}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, monthlyLabel: v } })
                                }
                              />
                              <Field
                                label="Monthly Charges Value"
                                value={p.pricing.monthly}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, monthly: v } })
                                }
                              />

                              <Field
                                label="Price Header Title"
                                value={p.pricing.priceLabel || "Price"}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, priceLabel: v } })
                                }
                              />
                              <Field
                                label="Price Value"
                                value={p.pricing.price}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, price: v } })
                                }
                              />

                              <Field
                                label="GST Header Title"
                                value={p.pricing.gstLabel || "GST (%)"}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, gstLabel: v } })
                                }
                              />
                              <Field
                                label="GST (%) Value"
                                value={p.pricing.gst}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, gst: v } })
                                }
                              />

                              <Field
                                label="Total Header Title"
                                value={p.pricing.totalLabel || "Final Total"}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, totalLabel: v } })
                                }
                              />
                              <Field
                                label="Final Total (0 = Auto)"
                                value={p.pricing.total}
                                onFocusPreview={() => focusPreview(`${p.key}:pricing`)}
                                onChange={(v) =>
                                  patchProduct(p.key, { pricing: { ...p.pricing, total: v } })
                                }
                              />
                            </div>
                            <p className="mt-1.5 text-xs text-brand-ink/60">
                              Auto total: ₹{" "}
                              {computeTotal(p.pricing).toLocaleString("en-IN", {
                                maximumFractionDigits: 2,
                              })}
                            </p>
                          </div>

                          {/* Estimate Budget As per Requirements Section */}
                          <div className="rounded-lg border border-navy/20 bg-slate-50/70 p-3 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  id={`eb-${p.key}`}
                                  checked={!!p.estimateBudget?.enabled}
                                  onChange={(e) => {
                                    const current = p.estimateBudget || {
                                      enabled: false,
                                      theme: "quotation",
                                      title: "Estimate Budget As per Requirements:",
                                      items: [
                                        {
                                          srNo: "",
                                          service: p.title || "Service",
                                          volume: "1 Lac",
                                          rate: "0.12",
                                          amount: "12,000",
                                        },
                                      ],
                                      gst: "2160",
                                      total: "14160",
                                    };
                                    patchProduct(p.key, {
                                      estimateBudget: {
                                        ...current,
                                        enabled: e.target.checked,
                                      },
                                    });
                                  }}
                                  className="h-4 w-4 rounded border-brand-line text-navy accent-navy focus:ring-navy"
                                />
                                <label htmlFor={`eb-${p.key}`} className="text-xs font-bold text-navy cursor-pointer">
                                  Estimate Budget Table
                                </label>
                              </div>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  p.estimateBudget?.enabled
                                    ? "bg-navy/10 text-navy"
                                    : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {p.estimateBudget?.enabled ? "Active" : "Off"}
                              </span>
                            </div>

                            {p.estimateBudget?.enabled && (
                              <div className="space-y-3 pt-1 border-t border-brand-line/60">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <span className="text-[10px] font-semibold uppercase text-brand-ink/60">
                                    Table Theme
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchProduct(p.key, {
                                          estimateBudget: {
                                            ...p.estimateBudget!,
                                            theme: "quotation",
                                          },
                                        })
                                      }
                                      className={`rounded px-2 py-1 text-[11px] font-semibold border transition-all ${
                                        p.estimateBudget.theme !== "yellow"
                                          ? "bg-navy text-white border-navy shadow-sm"
                                          : "bg-white text-navy border-brand-line hover:bg-slate-50"
                                      }`}
                                    >
                                      Quotation Theme (Navy)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        patchProduct(p.key, {
                                          estimateBudget: {
                                            ...p.estimateBudget!,
                                            theme: "yellow",
                                          },
                                        })
                                      }
                                      className={`rounded px-2 py-1 text-[11px] font-semibold border transition-all ${
                                        p.estimateBudget.theme === "yellow"
                                          ? "bg-amber-300 text-black border-amber-400 font-bold shadow-sm"
                                          : "bg-white text-slate-600 border-brand-line hover:bg-slate-50"
                                      }`}
                                    >
                                      Yellow Header
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                    Table Title / Heading
                                  </span>
                                  <input
                                    type="text"
                                    value={p.estimateBudget.title ?? "Estimate Budget As per Requirements:"}
                                    onChange={(e) =>
                                      patchProduct(p.key, {
                                        estimateBudget: { ...p.estimateBudget!, title: e.target.value },
                                      })
                                    }
                                    className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-orange outline-none focus:border-brand-orange"
                                  />
                                </div>

                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-semibold uppercase text-brand-ink/60">
                                      Table Rows
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const currentItems = p.estimateBudget?.items || [];
                                        patchProduct(p.key, {
                                          estimateBudget: {
                                            ...p.estimateBudget!,
                                            items: [
                                              ...currentItems,
                                              {
                                                srNo: "",
                                                service: "",
                                                volume: "",
                                                rate: "",
                                                amount: "",
                                              },
                                            ],
                                          },
                                        });
                                      }}
                                      className="text-[10px] font-semibold text-navy hover:underline"
                                    >
                                      + Add Row
                                    </button>
                                  </div>

                                  {p.estimateBudget.items.map((item, idx) => (
                                    <div key={idx} className="rounded-lg border border-brand-line bg-white p-2.5 space-y-2 shadow-xs">
                                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                                        <span className="text-[10px] font-bold text-slate-500">Row #{idx + 1}</span>
                                        {p.estimateBudget!.items.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const newItems = p.estimateBudget!.items.filter((_, i) => i !== idx);
                                              patchProduct(p.key, {
                                                estimateBudget: { ...p.estimateBudget!, items: newItems },
                                              });
                                            }}
                                            className="text-[10px] text-red-600 hover:underline"
                                          >
                                            Remove
                                          </button>
                                        )}
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <div>
                                          <span className="block text-[9px] font-medium text-slate-500">S.R No</span>
                                          <input
                                            type="text"
                                            placeholder="e.g. 1"
                                            value={item.srNo ?? ""}
                                            onChange={(e) => {
                                              const newItems = [...p.estimateBudget!.items];
                                              newItems[idx] = { ...newItems[idx], srNo: e.target.value };
                                              patchProduct(p.key, {
                                                estimateBudget: { ...p.estimateBudget!, items: newItems },
                                              });
                                            }}
                                            className="w-full rounded border border-brand-line px-2 py-1 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[9px] font-medium text-slate-500">Service</span>
                                          <input
                                            type="text"
                                            placeholder="e.g. Transactional SMS-OTP"
                                            value={item.service}
                                            onChange={(e) => {
                                              const newItems = [...p.estimateBudget!.items];
                                              newItems[idx] = { ...newItems[idx], service: e.target.value };
                                              patchProduct(p.key, {
                                                estimateBudget: { ...p.estimateBudget!, items: newItems },
                                              });
                                            }}
                                            className="w-full rounded border border-brand-line px-2 py-1 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[9px] font-medium text-slate-500">Volume</span>
                                          <input
                                            type="text"
                                            placeholder="e.g. 1 Lac"
                                            value={item.volume}
                                            onChange={(e) => {
                                              const newItems = [...p.estimateBudget!.items];
                                              newItems[idx] = { ...newItems[idx], volume: e.target.value };
                                              patchProduct(p.key, {
                                                estimateBudget: { ...p.estimateBudget!, items: newItems },
                                              });
                                            }}
                                            className="w-full rounded border border-brand-line px-2 py-1 text-xs"
                                          />
                                        </div>
                                        <div>
                                          <span className="block text-[9px] font-medium text-slate-500">Rate (₹)</span>
                                          <input
                                            type="text"
                                            placeholder="e.g. 0.12"
                                            value={item.rate}
                                            onChange={(e) => {
                                              const newItems = [...p.estimateBudget!.items];
                                              newItems[idx] = { ...newItems[idx], rate: e.target.value };
                                              patchProduct(p.key, {
                                                estimateBudget: { ...p.estimateBudget!, items: newItems },
                                              });
                                            }}
                                            className="w-full rounded border border-brand-line px-2 py-1 text-xs"
                                          />
                                        </div>
                                      </div>
                                      <div>
                                        <span className="block text-[9px] font-medium text-slate-500">Total Amount (₹)</span>
                                        <input
                                          type="text"
                                          placeholder="e.g. 12,000"
                                          value={item.amount}
                                          onChange={(e) => {
                                            const newItems = [...p.estimateBudget!.items];
                                            newItems[idx] = { ...newItems[idx], amount: e.target.value };
                                            patchProduct(p.key, {
                                              estimateBudget: { ...p.estimateBudget!, items: newItems },
                                            });
                                          }}
                                          className="w-full rounded border border-brand-line px-2 py-1 text-xs font-semibold"
                                        />
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-1">
                                  <div>
                                    <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                      GST Value (₹)
                                    </span>
                                    <input
                                      type="text"
                                      placeholder="e.g. 2160"
                                      value={p.estimateBudget.gst}
                                      onChange={(e) =>
                                        patchProduct(p.key, {
                                          estimateBudget: {
                                            ...p.estimateBudget!,
                                            gst: e.target.value,
                                          },
                                        })
                                      }
                                      className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy outline-none focus:border-navy"
                                    />
                                  </div>
                                  <div>
                                    <span className="mb-1 block text-[10px] font-semibold uppercase text-brand-ink/60">
                                      Total Amount (₹)
                                    </span>
                                    <input
                                      type="text"
                                      placeholder="e.g. 14160"
                                      value={p.estimateBudget.total}
                                      onChange={(e) =>
                                        patchProduct(p.key, {
                                          estimateBudget: {
                                            ...p.estimateBudget!,
                                            total: e.target.value,
                                          },
                                        })
                                      }
                                      className="w-full rounded-md border border-brand-line bg-white px-2.5 py-1.5 text-xs font-bold text-navy outline-none focus:border-navy"
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          <label className="block">
                            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-brand-ink/60">
                              Bullet Points (one per line)
                            </span>
                            <textarea
                              rows={6}
                              value={p.bullets.join("\n")}
                              onFocus={() => focusPreview(`${p.key}:bullets`)}
                              onChange={(e) => {
                                patchProduct(p.key, { bullets: e.target.value.split("\n") });
                                focusPreview(`${p.key}:bullets`);
                              }}
                              className="w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-navy outline-none focus:border-navy focus:ring-4 focus:ring-navy/10"
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card
            title="Account Manager"
            subtitle="Shown on the final Contact Us page"
            innerRef={setEditorRef("manager")}
            active={activeSection === "manager"}
            right={
              <EyeButton title="Preview contact page" onClick={() => focusPreview("manager:card")} />
            }
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Name"
                value={data.manager.name}
                onFocusPreview={() => focusPreview("manager:card")}
                onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, name: v } }))}
              />
              <Field
                label="Designation"
                value={data.manager.designation}
                onFocusPreview={() => focusPreview("manager:card")}
                onChange={(v) =>
                  setData((d) => ({ ...d, manager: { ...d.manager, designation: v } }))
                }
              />
              <Field
                label="Mobile Number"
                value={data.manager.mobile}
                onFocusPreview={() => focusPreview("manager:card")}
                onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, mobile: v } }))}
              />
              <Field
                label="Email Address"
                value={data.manager.email}
                onFocusPreview={() => focusPreview("manager:card")}
                onChange={(v) => setData((d) => ({ ...d, manager: { ...d.manager, email: v } }))}
              />
            </div>
          </Card>
        </div>

        {/* -------- Right Column: Sticky live A4 preview -------- */}
        <div className={`min-w-0 lg:sticky lg:top-[76px] ${mobileTab === "preview" ? "block" : "hidden lg:block print:block"}`}>
          <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-navy">Live A4 Preview ({pages.length} Pages)</h2>
            <div className="flex items-center gap-1.5">
              {([50, 75, 100] as const).map((z) => (
                <ZoomBtn key={z} active={zoom === z / 100} onClick={() => setZoom(z / 100)}>
                  {z}%
                </ZoomBtn>
              ))}
              <ZoomBtn active={zoom === "fit-width"} onClick={() => setZoom("fit-width")}>
                Fit Width
              </ZoomBtn>
              <ZoomBtn active={zoom === "fit-page"} onClick={() => setZoom("fit-page")}>
                Fit Page
              </ZoomBtn>
            </div>
          </div>

          {/* Quick Page Jump Pills Bar */}
          <div className="no-print mb-3 flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0 mr-1">
              JUMP TO:
            </span>
            {pages.map((pg, idx) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => goToPage(pg.id)}
                className="px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-navy hover:border-navy/30 flex items-center gap-1 shadow-2xs shrink-0 cursor-pointer active:scale-95"
              >
                <span className="text-[10px] text-[#f2591f] font-bold">{idx + 1}.</span>
                <span>{pg.label}</span>
              </button>
            ))}
          </div>

          <div className="relative">
            <div
              id="print-root"
              ref={scrollerRef}
              className="preview-scroller overflow-auto rounded-2xl bg-brand-grey h-[74vh] lg:h-[calc(100vh-140px)] border border-slate-200/80 shadow-xs"
            >
              <div
                className="page-scaler flex flex-col items-center gap-6 py-3"
                style={{ zoom: scale }}
              >
                <PreviewFocusContext.Provider value={{ highlight, onSelect }}>
                  <QuotationDocument data={data} />
                </PreviewFocusContext.Provider>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}

      {/* ========================================================
          QUOTATION LOGS & HISTORY MODAL / SLIDE-OVER DRAWER
          ======================================================== */}
      {showLogsModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogsModal(false);
          }}
        >
          <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-slate-50 via-white to-orange-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-500/10 text-[#F2591F] flex items-center justify-center">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-navy">
                      Quotation History & Logs
                    </h2>
                    <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-black text-orange-700">
                      {logs.length} Total
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Track, load, inspect and download all generated proposals
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={createNewQuotation}
                  className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy hover:bg-navy-deep text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F2591F]" />
                  <span>New Proposal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowLogsModal(false)}
                  className="w-9 h-9 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Metrics & Search Bar */}
            <div className="border-b border-slate-100 bg-slate-50/70 p-4 sm:px-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by Proposal No, Client Company, Contact..."
                  value={searchLogQuery}
                  onChange={(e) => setSearchLogQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs sm:text-sm text-navy outline-none placeholder:text-slate-400 focus:border-navy focus:ring-2 focus:ring-navy/10"
                />
                {searchLogQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchLogQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200">
                  <span className="text-slate-400 font-medium">Next Sequence:</span>
                  <span className="font-bold text-navy font-mono">
                    {getNextProposalNumber(logs)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={createNewQuotation}
                  className="sm:hidden flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-white font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
              </div>
            </div>

            {/* Logs List Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
              {filteredLogs.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="w-16 h-16 rounded-3xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
                    <FileText className="w-8 h-8" />
                  </div>
                  <h3 className="text-sm font-bold text-navy">No Quotation Logs Found</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    {searchLogQuery
                      ? "No proposals match your search query. Try another term or clear the filter."
                      : "You haven't generated any proposals yet. Build a proposal and click Generate to automatically record logs here."}
                  </p>
                  <button
                    type="button"
                    onClick={createNewQuotation}
                    className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm hover:bg-navy-deep"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#F2591F]" />
                    <span>Create Your First Proposal</span>
                  </button>
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-navy/40 hover:shadow-md transition-all group"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-navy text-white font-mono text-xs font-black shadow-2xs">
                            {log.proposalNumber}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {log.date}
                          </span>
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            {log.channelsCount} Channels
                          </span>
                          <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            Manager: {log.managerName || "Wasim Hashmi"}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2">
                          <h4 className="text-sm sm:text-base font-black text-navy truncate">
                            {log.companyName || "Unnamed Company"}
                          </h4>
                          {log.clientName && (
                            <span className="text-xs text-slate-500 font-medium truncate">
                              ({log.clientName})
                            </span>
                          )}
                        </div>

                        {/* Channel Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {log.channels.map((ch) => (
                            <span
                              key={ch.key}
                              className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700 flex items-center gap-1"
                            >
                              <ChannelLogo channelKey={ch.key} className="w-3 h-3 shrink-0 rounded" />
                              <span>{ch.badge}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 shrink-0 gap-2">
                        <div className="text-right">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">
                            Total Quoted
                          </span>
                          <span className="text-sm sm:text-base font-black text-navy">
                            ₹{" "}
                            {log.grandTotal.toLocaleString("en-IN", {
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadQuotationFromLog(log)}
                            className="px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-deep text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1"
                            title="Load this proposal into preview and editor"
                          >
                            <span>Load / View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setData(log.data);
                              setWizardStep(5);
                              setShowLogsModal(false);
                              setTimeout(() => handleDownloadPdf(), 300);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                            title="Download PDF"
                          >
                            <Download className="w-3.5 h-3.5 text-emerald-600" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteQuotationFromLog(log.id, log.proposalNumber)}
                            className="p-1.5 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-all cursor-pointer"
                            title="Delete Log"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-3 flex items-center justify-between text-xs text-slate-500">
              <span>
                Proposal logs automatically sync to browser storage for instant retrieval.
              </span>
              <button
                type="button"
                onClick={() => setShowLogsModal(false)}
                className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

  </div>
);
}

function ZoomBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? "border-navy bg-navy text-white"
          : "border-brand-line bg-white text-brand-ink/70 hover:border-navy/40 hover:text-navy"
      }`}
    >
      {children}
    </button>
  );
}

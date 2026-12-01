import {
  BrandHeader,
  CornerBlob,
  DotGrid,
  Glyph,
  LogoMark,
  NAVY,
  ORANGE,
  PageFooter,
  RibbonTitle,
} from "./brand";
import { computeTotal, currency, type Product, type Quotation } from "@/lib/quotation";
import { AutoFit } from "./AutoFit";
import { useFocusProps } from "./preview-focus";

export function QuotationDocument({ data }: { data: Quotation }) {
  const active = data.products.filter((p) => p.enabled);
  const website = data.client?.website || "www.immenseair.in";
  const footerTheme = data.client?.footerTheme || "navy";
  return (
    <>
      <CoverPage data={data} website={website} footerTheme={footerTheme} />
      {active.map((p) => (
        <ProductPage key={p.key} product={p} website={website} footerTheme={footerTheme} />
      ))}
      <ContactPage data={data} website={website} footerTheme={footerTheme} />
    </>
  );
}

/* --------------------------------- Cover --------------------------------- */

function CoverPage({
  data,
  website,
  footerTheme,
}: {
  data: Quotation;
  website?: string;
  footerTheme?: "navy" | "brand" | "blue" | "duo";
}) {
  const services = ["CPaaS", "SMS & RCS", "WhatsApp", "Voice & IVR", "Email & SMPP"];
  const proposalFx = useFocusProps("client:proposal");
  const dateFx = useFocusProps("client:date");
  return (
    <section id="page-cover" data-page="cover" className="a4-page shadow-page">
      {/* top-right navy wave */}
      <div
        className="absolute right-0 top-0 pointer-events-none"
        style={{ width: "420px", height: "430px" }}
        aria-hidden="true"
      >
        <svg
          width="420"
          height="430"
          viewBox="0 0 420 430"
          fill="none"
          style={{ width: "420px", height: "430px", display: "block" }}
        >
          <path d="M160 0h260v430c-90-40-40-150-120-220C230 150 120 120 160 0Z" fill={NAVY} />
          <path
            d="M120 0c-30 130 80 155 160 215 80 62 30 175 120 215"
            stroke={ORANGE}
            strokeWidth="9"
            fill="none"
          />
        </svg>
      </div>
      <DotGrid className="absolute right-[16mm] top-[10mm]" rows={5} cols={6} gap={4.4} />

      <div className="absolute left-[16mm] top-[13mm] flex items-center gap-[4mm]">
        <LogoMark size={58} />
        <div className="leading-none">
          <div className="font-display font-extrabold" style={{ color: NAVY, fontSize: "8mm" }}>
            IMMENSE AIR
          </div>
          <div
            className="font-display font-extrabold mt-[1.5mm]"
            style={{ color: ORANGE, fontSize: "8mm" }}
          >
            PVT LTD
          </div>

        </div>
      </div>
      <div className="absolute left-[16mm] top-[38mm]" style={{ fontSize: "4mm", color: NAVY }}>
        <span className="font-semibold">Smart Communication. </span>
        <span className="font-semibold" style={{ color: ORANGE }}>
          Stronger Results.
        </span>
        <div style={{ width: "24mm", height: "1.1mm", background: ORANGE, marginTop: "3mm" }} />
      </div>

      <h1
        className="absolute left-[16mm] top-[55mm] font-display font-black leading-[0.88]"
        style={{ fontSize: "21mm", letterSpacing: "-0.4mm" }}
      >
        <span style={{ color: NAVY, display: "block" }}>BUSINESS</span>
        <span style={{ color: ORANGE, display: "block" }}>PROPOSAL</span>
      </h1>

      <div className="absolute left-[16mm] top-[110mm] flex items-center gap-[3mm]">
        <span style={{ width: "26mm", height: "1.6mm", background: NAVY }} />
        <span style={{ width: "16mm", height: "1.6mm", background: ORANGE }} />
        <span style={{ width: "18mm", height: "1.6mm", background: NAVY }} />
        {[NAVY, ORANGE, NAVY].map((c, i) => (
          <span key={i} style={{ width: "2.4mm", height: "2.4mm", borderRadius: 99, background: c }} />
        ))}
      </div>

      {/* handshake medallion */}
      <div className="absolute right-[14mm] top-[92mm]">
        <svg width="200" height="200" viewBox="0 0 230 230" fill="none" aria-hidden="true">
          <circle cx="115" cy="115" r="112" stroke="#e8ecf4" strokeWidth="2" />
          <circle cx="115" cy="115" r="88" stroke="#f6d9cc" strokeWidth="2" />
          <rect x="78" y="60" width="76" height="96" rx="6" stroke={NAVY} strokeWidth="5" fill="#fff" />
          <path d="M92 84h48M92 100h48M92 116h30" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
          <path
            d="M70 130c10-8 20-4 28 4l16 14c5 5 2 12-5 12-4 0-8-2-12-6"
            stroke={NAVY}
            strokeWidth="5"
            fill="#fff"
            strokeLinejoin="round"
          />
          <circle cx="158" cy="124" r="22" fill={ORANGE} />
          <path d="m148 124 7 7 13-14" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
        </svg>
      </div>

      <p
        className="absolute left-[16mm] top-[122mm] leading-[1.75]"
        style={{ width: "88mm", fontSize: "3.6mm", color: "#3c4a63" }}
      >
        We are pleased to present our Communication Solutions that empower your business to connect,
        engage, and grow faster with our reliable and innovative messaging services.
      </p>

      {/* prepared for card */}
      <div
        className="absolute left-[16mm] flex items-stretch"
        style={{
          top: "158mm",
          width: "120mm",
          border: `0.4mm solid ${NAVY}`,
          borderRadius: "3mm",
          padding: "4mm",
        }}
      >
        <PartyBlock
          focusId="client:name"
          label="Prepared For"
          value={data.client.clientName || "—"}
          bg={ORANGE}
        />
        <span style={{ width: "0.3mm", background: "#d9dee9", margin: "0 5mm" }} />
        <PartyBlock
          focusId="client:company"
          label="Our Valued Partner"
          value={data.client.companyName || "—"}
          bg={NAVY}
        />
      </div>

      {/* meta strip */}
      <div
        className="absolute left-[16mm] flex items-center justify-between"
        style={{
          top: "190mm",
          width: "120mm",
          background: "#f4f6fa",
          borderRadius: "2.5mm",
          padding: "3.2mm 5mm",
          fontSize: "3.2mm",
          lineHeight: 1.35,
          color: NAVY,
        }}
      >
        <span {...proposalFx} style={{ maxWidth: "66mm", whiteSpace: "nowrap" }}>
          <span style={{ color: "#7b8699" }}>Proposal No: </span>
          <strong>{data.client.proposalNumber || "—"}</strong>
        </span>
        <span {...dateFx} style={{ whiteSpace: "nowrap" }}>
          <span style={{ color: "#7b8699" }}>Date: </span>
          <strong>{data.client.date || "—"}</strong>
        </span>
      </div>

      {/* services */}
      <div
        className="absolute left-[16mm] flex items-center justify-between"
        style={{
          top: "206mm",
          width: "178mm",
          background: "#f4f6fa",
          borderRadius: "3mm",
          padding: "5mm 4mm",
        }}
      >
        {services.map((s, i) => (
          <div key={s} className="flex flex-1 flex-col items-center gap-[2.5mm]">
            <span
              className="flex items-center justify-center rounded-full"
              style={{
                width: "15mm",
                height: "15mm",
                background: i % 2 === 1 ? ORANGE : NAVY,
              }}
            >
              <Glyph name={["mail", "phone", "check", "phone", "doc"][i] as never} size={7} />
            </span>
            <span className="font-semibold" style={{ fontSize: "3.2mm", color: NAVY }}>
              {s}
            </span>
          </div>
        ))}
      </div>

      {/* tagline */}
      <div className="absolute left-[16mm] flex" style={{ top: "238mm" }}>
        <div
          className="flex items-center justify-center"
          style={{ width: "36mm", height: "26mm", background: ORANGE, borderRadius: "2mm 0 0 2mm" }}
        >
          <svg width="60" height="46" viewBox="0 0 60 46" fill="none" aria-hidden="true">
            <path d="M56 4 6 24l20 6 4 14 10-16 16-24Z" fill="#fff" />
          </svg>
        </div>
        <div
          style={{
            width: "84mm",
            background: NAVY,
            borderRadius: "0 2mm 2mm 0",
            padding: "3.5mm 6mm",
          }}
        >
          <div className="font-semibold" style={{ color: "#fff", fontSize: "4.4mm" }}>
            Smart Communication.
          </div>
          <div className="font-bold" style={{ color: ORANGE, fontSize: "4.6mm" }}>
            Stronger Results.
          </div>
          <div style={{ height: "0.5mm", background: ORANGE, margin: "1.5mm 0" }} />
          <div style={{ color: "#fff", fontSize: "2.8mm" }}>
            Powerful Solutions. Better Connections.
          </div>
        </div>
      </div>

      <PageFooter site={website} colorTheme={footerTheme} />
    </section>
  );
}

function PartyBlock({
  label,
  value,
  bg,
  focusId,
}: {
  label: string;
  value: string;
  bg: string;
  focusId: string;
}) {
  const fx = useFocusProps(focusId, "flex flex-1 items-center gap-[3.5mm] min-w-0");
  return (
    <div {...fx}>
      <span
        className="flex items-center justify-center rounded-full"
        style={{ width: "13mm", height: "13mm", background: bg, flexShrink: 0 }}
      >
        <Glyph name="user" size={7} />
      </span>
      <div className="min-w-0 flex-1">
        <div style={{ fontSize: "3mm", lineHeight: 1.3, color: "#6c7789", marginBottom: "0.6mm" }}>{label}</div>
        <AutoFit
          size={5.6}
          maxLines={2}
          lineHeight={1.25}
          className="font-display font-extrabold"
          style={{ color: ORANGE }}
        >
          {value}
        </AutoFit>
      </div>
    </div>
  );
}

/* ------------------------------ Product page ------------------------------ */

function ProductPage({
  product,
  website,
  footerTheme,
}: {
  product: Product;
  website?: string;
  footerTheme?: "navy" | "brand" | "blue" | "duo";
}) {
  const total = computeTotal(product.pricing);
  const k = product.key;
  const titleFx = useFocusProps(`${k}:title`, "absolute inset-x-0");
  const introFx = useFocusProps(`${k}:intro`, "absolute text-center leading-[1.8]");
  const subFx = useFocusProps(`${k}:sub`, "absolute flex items-center justify-center");
  const priceFx = useFocusProps(`${k}:pricing`, "");
  const bulletFx = useFocusProps(`${k}:bullets`, "");
  return (
    <section id={`page-${k}`} data-page={k} className="a4-page shadow-page">
      <CornerBlob />
      <DotGrid className="absolute left-[12mm] top-[8mm]" rows={4} cols={6} gap={4.2} />
      <BrandHeader compact />
      <DotGrid
        className="absolute right-[8mm] top-[105mm]"
        rows={4}
        cols={4}
        gap={4}
        dot={1.2}
        color="#d6dbe6"
      />

      <div {...titleFx} style={{ top: "39mm" }}>
        <RibbonTitle>{product.title}</RibbonTitle>
      </div>

      <p
        {...introFx}
        style={{
          left: "24mm",
          right: "24mm",
          top: "57mm",
          fontSize: "3.4mm",
          color: "#3c4a63",
          lineHeight: 1.65,
        }}
      >
        <strong style={{ color: NAVY }}>Immense Smart Solution</strong>{" "}
        {product.intro.replace(/^Immense Smart Solution\s*/, "")}
      </p>

      <div {...subFx} style={{ left: "20mm", right: "20mm", top: "83mm", height: "17mm" }}>
        <span
          className="absolute left-0 flex items-center justify-center rounded-full font-bold"
          style={{
            width: "17mm",
            height: "17mm",
            border: `1.4mm solid ${NAVY}`,
            color: NAVY,
            fontSize: "3.4mm",
          }}
        >
          {product.badge}
        </span>
        <div className="flex items-center justify-center gap-[3.5mm]">
          <span style={{ width: "14mm", height: "0.8mm", background: ORANGE, flexShrink: 0 }} />
          <span style={{ width: "2.6mm", height: "2.6mm", borderRadius: 99, background: ORANGE, flexShrink: 0 }} />
          <span className="min-w-0" style={{ maxWidth: "110mm" }}>
            <AutoFit
              size={5.8}
              maxLines={1}
              lineHeight={1.25}
              align="center"
              className="font-display font-extrabold whitespace-nowrap"
              style={{ color: ORANGE }}
            >
              {product.subTitle}
            </AutoFit>
          </span>
          <span style={{ width: "2.6mm", height: "2.6mm", borderRadius: 99, background: ORANGE, flexShrink: 0 }} />
          <span style={{ width: "14mm", height: "0.8mm", background: ORANGE, flexShrink: 0 }} />
        </div>
      </div>

      <div
        className="absolute flex flex-col"
        style={{ left: "20mm", right: "20mm", top: "106mm", bottom: "24mm", overflow: "hidden" }}
      >
        <div {...priceFx} style={{ marginLeft: "4mm", marginRight: "4mm", flexShrink: 0 }}>
          {product.tables.map((t, i) => (
            <table
              key={i}
              className="w-full"
              style={{
                borderCollapse: "collapse",
                marginBottom: "4mm",
                fontSize: "3.5mm",
                border: `0.35mm solid ${NAVY}`,
              }}
            >
              <thead>
                <tr>
                  <Th width="62%" align="center">
                    {t.slabLabel || "Credit Slab"}
                  </Th>
                  <Th width="38%" align="center">
                    {t.rateLabel || "Rate"}
                  </Th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <Td align="center" style={{ fontWeight: 600 }}>
                    {t.slabValue}
                  </Td>
                  <Td align="center" style={{ fontWeight: 700 }}>
                    {t.rateValue}
                  </Td>
                </tr>
              </tbody>
            </table>
          ))}

          {product.agentLimitValue && product.agentLimitValue.trim() !== "" && (
            <table
              className="w-full"
              style={{
                borderCollapse: "collapse",
                marginBottom: "4mm",
                fontSize: "3.5mm",
                border: `0.35mm solid ${NAVY}`,
              }}
            >
              <thead>
                <tr>
                  <Th width="100%" align="center">
                    {product.agentLimitLabel || "Total Agent Limit"}
                  </Th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <Td align="center" style={{ fontWeight: 700 }}>
                    {product.agentLimitValue}
                  </Td>
                </tr>
              </tbody>
            </table>
          )}

          {!product.estimateBudget?.enabled &&
            (product.pricing.setup !== "0" ||
              product.pricing.monthly !== "0" ||
              product.pricing.price !== "0" ||
              (product.pricing.total && Number(product.pricing.total) > 0)) && (
            <table className="w-full" style={{ borderCollapse: "collapse", fontSize: "3.3mm", marginBottom: "4mm" }}>
              <thead>
                <tr>
                  <Th small>{product.pricing.setupLabel || "Setup Charges"}</Th>
                  <Th small>{product.pricing.monthlyLabel || "Monthly Charges"}</Th>
                  <Th small>{product.pricing.priceLabel || "Price"}</Th>
                  <Th small>{product.pricing.gstLabel || "GST (%)"}</Th>
                  <Th small>{product.pricing.totalLabel || "Final Total"}</Th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <Td small>₹ {currency(product.pricing.setup)}</Td>
                  <Td small>₹ {currency(product.pricing.monthly)}</Td>
                  <Td small>₹ {currency(product.pricing.price)}</Td>
                  <Td small>{product.pricing.gst}%</Td>
                  <Td small highlight>
                    ₹{" "}
                    {product.pricing.total && Number(product.pricing.total) > 0
                      ? currency(product.pricing.total)
                      : currency(String(total))}
                  </Td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <ul
          {...bulletFx}
          style={{
            marginLeft: "4mm",
            marginTop: product.key === "cpaas" ? "4mm" : product.estimateBudget?.enabled ? "4mm" : "8mm",
            overflow: "hidden",
            fontSize: product.estimateBudget?.enabled ? "3.05mm" : "3.35mm",
            color: "#33405a",
            flex: product.estimateBudget?.enabled ? "initial" : 1,
            minHeight: 0,
          }}
        >
          {product.bullets.slice(0, product.estimateBudget?.enabled ? 9 : 13).map((b, i) => (
            <li
              key={i}
              className="flex gap-[3mm]"
              style={{ marginBottom: product.estimateBudget?.enabled ? "2.1mm" : "3.2mm" }}
            >
              <span
                style={{
                  width: "2mm",
                  height: "2mm",
                  borderRadius: 99,
                  background: NAVY,
                  marginTop: "1.7mm",
                  flexShrink: 0,
                }}
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        {/* Estimate Budget As per Requirements Table */}
        {product.estimateBudget?.enabled && (() => {
          const isYellow = product.estimateBudget.theme === "yellow";
          const tableBorder = isYellow ? "0.35mm solid #000000" : `0.35mm solid ${NAVY}`;
          const cellBorder = isYellow ? "0.35mm solid #000000" : "0.3mm solid #d7dce7";
          const thBg = isYellow ? "#ffea28" : NAVY;
          const thColor = isYellow ? "#000000" : "#ffffff";
          const thBorder = isYellow ? "0.35mm solid #000000" : "0.3mm solid rgba(255, 255, 255, 0.35)";

          return (
            <div style={{ marginTop: "3.5mm", flexShrink: 0, marginLeft: "4mm", marginRight: "4mm" }}>
              <div
                className="text-center font-bold"
                style={{
                  color: ORANGE,
                  fontSize: "3.6mm",
                  marginBottom: "2mm",
                  letterSpacing: "0.01em",
                }}
              >
                {product.estimateBudget.title || "Estimate Budget As per Requirements:"}
              </div>

              <table
                className="w-full"
                style={{
                  borderCollapse: "collapse",
                  border: tableBorder,
                  fontSize: "3.1mm",
                  borderRadius: isYellow ? 0 : "1mm",
                  overflow: "hidden",
                }}
              >
                <thead>
                  <tr style={{ background: thBg, color: thColor }}>
                    <th
                      style={{
                        border: thBorder,
                        padding: "1.6mm 1.5mm",
                        width: "12%",
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      S.R No
                    </th>
                    <th
                      style={{
                        border: thBorder,
                        padding: "1.6mm 2.5mm",
                        width: "38%",
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      Service
                    </th>
                    <th
                      style={{
                        border: thBorder,
                        padding: "1.6mm 2mm",
                        width: "16%",
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      Volume
                    </th>
                    <th
                      style={{
                        border: thBorder,
                        padding: "1.6mm 2mm",
                        width: "16%",
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      Rate (₹)
                    </th>
                    <th
                      style={{
                        border: thBorder,
                        padding: "1.6mm 2.5mm",
                        width: "18%",
                        textAlign: "center",
                        fontWeight: 700,
                      }}
                    >
                      Total Amount (₹)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {product.estimateBudget.items.map((item, idx) => (
                    <tr
                      key={idx}
                      style={{
                        background: isYellow ? "#ffffff" : idx % 2 === 1 ? "#f8fafc" : "#ffffff",
                        color: isYellow ? "#000000" : NAVY,
                      }}
                    >
                      <td
                        style={{
                          border: cellBorder,
                          padding: "1.4mm 1.5mm",
                          textAlign: "center",
                          fontWeight: 600,
                        }}
                      >
                        {item.srNo || ""}
                      </td>
                      <td
                        style={{
                          border: cellBorder,
                          padding: "1.4mm 2.5mm",
                          textAlign: "left",
                          fontWeight: 600,
                        }}
                      >
                        {item.service}
                      </td>
                      <td
                        style={{
                          border: cellBorder,
                          padding: "1.4mm 2mm",
                          textAlign: "center",
                          fontWeight: 600,
                        }}
                      >
                        {item.volume}
                      </td>
                      <td
                        style={{
                          border: cellBorder,
                          padding: "1.4mm 2mm",
                          textAlign: "center",
                          fontWeight: 600,
                        }}
                      >
                        {item.rate}
                      </td>
                      <td
                        style={{
                          border: cellBorder,
                          padding: "1.4mm 2.5mm",
                          textAlign: "right",
                          fontWeight: 700,
                        }}
                      >
                        {item.amount}
                      </td>
                    </tr>
                  ))}

                  {/* GST Row */}
                  <tr
                    style={{
                      background: isYellow ? "#ffffff" : "#f8fafc",
                      color: isYellow ? "#000000" : NAVY,
                    }}
                  >
                    <td style={{ border: cellBorder }} />
                    <td style={{ border: cellBorder }} />
                    <td style={{ border: cellBorder }} />
                    <td
                      style={{
                        border: cellBorder,
                        padding: "1.4mm 2mm",
                        textAlign: "center",
                        fontWeight: 700,
                        color: isYellow ? "#000000" : NAVY,
                      }}
                    >
                      GST
                    </td>
                    <td
                      style={{
                        border: cellBorder,
                        padding: "1.4mm 2.5mm",
                        textAlign: "right",
                        fontWeight: 700,
                        color: isYellow ? "#000000" : NAVY,
                      }}
                    >
                      {product.estimateBudget.gst}
                    </td>
                  </tr>

                  {/* Total Amount Row */}
                  <tr
                    style={{
                      background: isYellow ? "#ffffff" : "#f0f4f9",
                      color: isYellow ? "#000000" : NAVY,
                    }}
                  >
                    <td style={{ border: cellBorder }} />
                    <td style={{ border: cellBorder }} />
                    <td style={{ border: cellBorder }} />
                    <td
                      style={{
                        border: cellBorder,
                        padding: "1.6mm 2mm",
                        textAlign: "center",
                        fontWeight: 800,
                        color: isYellow ? "#000000" : NAVY,
                      }}
                    >
                      Total Amount
                    </td>
                    <td
                      style={{
                        border: cellBorder,
                        padding: "1.6mm 2.5mm",
                        textAlign: "right",
                        fontWeight: 800,
                        color: isYellow ? "#000000" : ORANGE,
                      }}
                    >
                      {product.estimateBudget.total}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          );
        })()}
      </div>

      <PageFooter site={website} colorTheme={footerTheme} />
    </section>
  );
}

function Th({
  children,
  small,
  align = "center",
  width,
}: {
  children: React.ReactNode;
  small?: boolean;
  align?: "left" | "center" | "right";
  width?: string;
}) {
  return (
    <th
      style={{
        background: NAVY,
        color: "#fff",
        padding: small ? "2.6mm" : "3.4mm",
        fontWeight: 600,
        textAlign: align,
        width,
        overflowWrap: "anywhere",
        border: "0.3mm solid #fff",
      }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  small,
  highlight,
  align = "center",
  style: customStyle,
}: {
  children: React.ReactNode;
  small?: boolean;
  highlight?: boolean;
  align?: "left" | "center" | "right";
  style?: React.CSSProperties;
}) {
  return (
    <td
      style={{
        padding: small ? "2.6mm" : "3.4mm",
        textAlign: align,
        fontWeight: 600,
        color: highlight ? ORANGE : NAVY,
        overflowWrap: "anywhere",
        border: "0.3mm solid #d7dce7",
        ...customStyle,
      }}
    >
      {children}
    </td>
  );
}

/* ------------------------------ Contact page ------------------------------ */

function ContactPage({
  data,
  website,
  footerTheme,
}: {
  data: Quotation;
  website?: string;
  footerTheme?: "navy" | "brand" | "blue" | "duo";
}) {
  const bank: Array<[string, string, "user" | "bank" | "pin" | "card" | "doc"]> = [
    ["Acc Name", "Immense Air Private Limited", "user"],
    ["Bank name", "ICICI Bank", "bank"],
    ["Account Number", "777705101366", "card"],
    ["IFSC Code", "ICIC0001218", "doc"],
  ];
  const mgrFx = useFocusProps("manager:card", "absolute flex gap-[6mm]");
  const footFx = useFocusProps("contact:footer", "absolute text-center");
  return (
    <section id="page-contact" data-page="contact" className="a4-page shadow-page">
      <CornerBlob />
      <DotGrid className="absolute left-[12mm] top-[8mm]" rows={4} cols={6} gap={4.2} />
      <BrandHeader compact />

      <div className="absolute inset-x-0 flex items-center justify-center gap-[4mm]" style={{ top: "38mm" }}>
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
        <span style={{ width: "16mm", height: "1mm", background: ORANGE }} />
        <h2 className="font-display font-black" style={{ color: ORANGE, fontSize: "13mm" }}>
          Contact Us
        </h2>
        <span style={{ width: "16mm", height: "1mm", background: ORANGE }} />
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
      </div>

      <div {...mgrFx} style={{ left: "26mm", right: "26mm", top: "58mm" }}>
        <span
          className="flex items-center justify-center rounded-full"
          style={{ width: "18mm", height: "18mm", background: NAVY, flexShrink: 0 }}
        >
          <Glyph name="user" size={10} />
        </span>
        <div
          className="min-w-0 flex-1"
          style={{ borderLeft: `0.5mm solid ${ORANGE}`, paddingLeft: "5mm", maxWidth: "124mm" }}
        >
          <AutoFit size={5.4} maxLines={2} lineHeight={1.25} className="font-bold" style={{ color: NAVY }}>
            {data.manager.name || "—"}
          </AutoFit>
          <AutoFit size={3.8} maxLines={2} lineHeight={1.28} style={{ color: "#3c4a63", marginTop: "1mm" }}>
            {data.manager.designation}
          </AutoFit>
          <div className="flex min-w-0 items-center gap-[2.5mm]" style={{ marginTop: "2.5mm" }}>
            <span
              className="flex items-center justify-center rounded-full"
              style={{ width: "5.6mm", height: "5.6mm", background: ORANGE, flexShrink: 0 }}
            >
              <Glyph name="phone" size={3.2} />
            </span>
            <AutoFit size={3.7} maxLines={1} lineHeight={1.28} style={{ color: NAVY }}>
              {data.manager.mobile}
            </AutoFit>
          </div>
          <div className="flex min-w-0 items-center gap-[2.5mm]" style={{ marginTop: "2mm" }}>
            <span
              className="flex items-center justify-center rounded-full"
              style={{ width: "5.6mm", height: "5.6mm", background: ORANGE, flexShrink: 0 }}
            >
              <Glyph name="mail" size={3.2} />
            </span>
            <AutoFit size={3.7} maxLines={1} lineHeight={1.28} style={{ color: "#1857c8" }}>
              {data.manager.email}
            </AutoFit>
          </div>
        </div>
      </div>

      <div className="absolute flex items-center gap-[5mm]" style={{ left: "26mm", right: "22mm", top: "98mm" }}>
        <span
          className="flex items-center justify-center rounded-full"
          style={{ width: "15mm", height: "15mm", background: NAVY, flexShrink: 0 }}
        >
          <Glyph name="bank" size={8} />
        </span>
        <h3 className="font-display font-extrabold" style={{ color: ORANGE, fontSize: "6.6mm" }}>
          Bank Account Details:
        </h3>
        <span style={{ flex: 1, height: "0.7mm", background: ORANGE }} />
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
      </div>

      <div
        className="absolute"
        style={{
          left: "34mm",
          right: "26mm",
          top: "116mm",
          border: "0.3mm solid #dfe4ee",
          borderRadius: "3mm",
          padding: "3mm 5mm",
        }}
      >
        {bank.map(([k, v, icon], i) => (
          <div
            key={k}
            className="flex items-center gap-[4mm]"
            style={{
              padding: "1.4mm 0",
              borderBottom: i < bank.length - 1 ? "0.25mm solid #edf0f5" : "none",
              fontSize: "3.5mm",
            }}
          >
            <span
              className="flex items-center justify-center rounded-full"
              style={{ width: "6.4mm", height: "6.4mm", background: NAVY, flexShrink: 0 }}
            >
              <Glyph name={icon} size={3.6} />
            </span>
            <span className="font-semibold" style={{ color: NAVY, width: "38mm" }}>
              {k}
            </span>
            <span style={{ color: NAVY }}>:</span>
            <span style={{ color: "#3c4a63" }}>{v}</span>
          </div>
        ))}
      </div>

      <div className="absolute flex items-center gap-[5mm]" style={{ left: "26mm", right: "22mm", top: "165mm" }}>
        <span
          className="flex items-center justify-center rounded-full"
          style={{ width: "14mm", height: "14mm", background: NAVY, flexShrink: 0 }}
        >
          <Glyph name="doc" size={7.5} />
        </span>
        <h3 className="font-display font-extrabold" style={{ color: ORANGE, fontSize: "6.2mm" }}>
          Terms &amp; Conditions: -
        </h3>
        <span style={{ flex: 1, height: "0.7mm", background: ORANGE }} />
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
      </div>

      <ul
        className="absolute"
        style={{
          left: "42mm",
          right: "22mm",
          top: "182mm",
          fontSize: "3.4mm",
          lineHeight: 1.4,
          color: "#33405a",
        }}
      >
        {[
          "No Service taxes.",
          "Rates are non-negotiable.",
          "Payment Terms is postpaid.",
          "All Payment In favor of Immense Smart Solutions.",
        ].map((t) => (
          <li key={t} className="flex items-start gap-[3mm]" style={{ marginBottom: "2mm" }}>
            <span
              style={{
                width: "2mm",
                height: "2mm",
                borderRadius: 99,
                background: NAVY,
                marginTop: "1.6mm",
                flexShrink: 0,
              }}
            />
            <span>{t}</span>
          </li>
        ))}
      </ul>

      <div className="absolute inset-x-0 flex items-center justify-center gap-[4mm]" style={{ top: "214mm" }}>
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
        <span style={{ width: "16mm", height: "1mm", background: ORANGE }} />
        <span
          className="font-display font-black"
          style={{ color: ORANGE, fontSize: "10.5mm", lineHeight: 1.1 }}
        >
          Thank You
        </span>
        <span style={{ width: "16mm", height: "1mm", background: ORANGE }} />
        <span style={{ width: "3mm", height: "3mm", borderRadius: 99, background: ORANGE }} />
      </div>

      <div
        className="absolute text-center"
        style={{
          left: "16mm",
          right: "16mm",
          top: "231mm",
          fontSize: "3.05mm",
          lineHeight: 1.45,
          color: "#33405a",
        }}
      >
        <div>
          24/7 Support Center: Call us on +91 8898648592 | +91 8097018757 | Or Mail us on support@immenseair.in
        </div>
        <div className="font-semibold italic" style={{ color: NAVY, marginTop: "2mm" }}>
          &ldquo;Any Changes in rules and Regulations by Company, TRAI or Operator will be Applicable
          with effect from the date communicated&rdquo;
        </div>
      </div>

      <div
        {...footFx}
        style={{ left: "20mm", right: "20mm", top: "253mm", fontSize: "3mm", color: "#33405a", lineHeight: 1.45 }}
      >
        <div>
          02240136508 &nbsp;|&nbsp;{" "}
          <span style={{ color: "#1857c8" }}>info@immenseair.in</span> &nbsp;|&nbsp;{" "}
          <span style={{ color: "#1857c8" }}>www.immenseair.in</span>
        </div>
        <div>9 Business Bay, Office 404, Off Link Road, Malad West, Mumbai, 400064</div>
      </div>

      <PageFooter site={website} colorTheme={footerTheme} />
    </section>
  );
}

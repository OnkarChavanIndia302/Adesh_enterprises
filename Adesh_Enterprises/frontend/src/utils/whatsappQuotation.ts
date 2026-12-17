export interface QuotationSharePayload {
  customerName?: string;
  customerPhone?: string;
  quoteCode?: string;
  accessPin?: string;
  totalCost?: number | string;
  siteLocation?: string;
  validityDate?: string;
}

export function normalizeIndianWhatsAppPhone(rawPhone?: string): string {
  const digits = String(rawPhone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("91") && digits.length >= 12) return digits;
  return digits;
}

export function buildQuotationWhatsAppMessage(q: QuotationSharePayload): string {
  const greetingName = String(q.customerName || "Customer").trim();
  const code = String(q.quoteCode || "").trim() || "Pending";
  const pin = String(q.accessPin || "").trim() || "Pending";
  const numericCost = Number(String(q.totalCost ?? 0).replace(/[^\d.]/g, ""));
  const formattedCost = !Number.isNaN(numericCost)
    ? `\u20B9${numericCost.toLocaleString("en-IN")}`
    : String(q.totalCost || "");

  const lines = [
    `Hello ${greetingName},`,
    `Greetings from *Adesh Enterprises*! Your quotation has been prepared and issued.`,
    ``,
    `*Quote Code:* ${code}`,
    `*Access PIN:* ${pin}`,
  ];

  if (formattedCost) {
    lines.push(`*Estimated Total:* ${formattedCost}`);
  }
  if (q.siteLocation) {
    lines.push(`*Site Location:* ${String(q.siteLocation).trim()}`);
  }
  if (q.validityDate) {
    lines.push(`*Valid Until:* ${String(q.validityDate).trim()}`);
  }

  const portalUrl =
    typeof window !== "undefined" && window.location?.origin
      ? `${window.location.origin}/quotation`
      : "http://localhost:5173/quotation";

  lines.push(``, `View & approve your quotation here: ${portalUrl}`);
  lines.push(`Use your Quote Code and 6-digit Access PIN to unlock.`);

  return lines.join("\n");
}

export function openQuotationOnWhatsApp(q: QuotationSharePayload): boolean {
  const phone = normalizeIndianWhatsAppPhone(q.customerPhone);
  if (!phone) return false;
  const text = encodeURIComponent(buildQuotationWhatsAppMessage(q));
  const url = `https://wa.me/${phone}?text=${text}`;
  window.open(url, "_blank", "noopener,noreferrer");
  return true;
}
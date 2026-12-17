export async function shareQuotationCodesSimple(params: {
  customerName?: string;
  phone?: string;
  quoteCode?: string;
  accessPin?: string;
  totalCost?: string | number;
}) {
  const name = (params.customerName || "Customer").trim();
  const code = (params.quoteCode || "").trim();
  const pin = (params.accessPin || "").trim();
  const digits = (params.phone || "").replace(/\D/g, "");
  const waPhone = digits.length === 10 ? `91${digits}` : digits;

  const message = [
    `Hello ${name},`,
    `Greetings from Adesh Enterprises! Your quotation has been issued.`,
    `Quote Code: ${code}`,
    `Access PIN: ${pin}`,
    params.totalCost ? `Estimated Total: Rs.${params.totalCost}` : "",
    `Open Quotation: ${window.location.origin}/quotation`
  ].filter(Boolean).join("\n");

  try {
    await navigator.clipboard?.writeText(message);
  } catch {
    // Ignore clipboard permission errors
  }

  if (waPhone) {
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }
  return message;
}
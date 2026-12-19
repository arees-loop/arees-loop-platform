export const AREES_EMAIL_NAME = "أريس للسفر والسياحة";
export const AREES_EMAIL_LOGO_URL =
  "https://www.areestravel-ksa.com/Logo/arees-integrated-solutions-logo.png";

/** Replace only the sender's display name; keep the configured mailbox. */
export function areesEmailFrom(from: string): string {
  const value = from.trim();
  const address = value.match(/<([^<>]+)>$/)?.[1]?.trim() ?? value;
  return AREES_EMAIL_NAME + " <" + address + ">";
}

export const AREES_EMAIL_HEADER =
  '<div dir="rtl" style="text-align:center;padding:8px 0 16px;color:#0d3b34;font:700 15px Arial,sans-serif">' +
  '<img src="' + AREES_EMAIL_LOGO_URL + '" width="120" alt="شعار أريس" style="display:block;margin:0 auto 8px;width:120px;max-width:100%;height:auto;border:0">' +
  AREES_EMAIL_NAME + '</div>';

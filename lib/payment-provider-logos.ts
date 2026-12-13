export type PaymentProviderLogoId =
  | "tabby"
  | "tamara"
  | "madfu"
  | "madafooat"
  | "mispay"
  | "emkan";

export const paymentProviderLogos: Record<PaymentProviderLogoId, {
  src: string;
  alt: string;
  width: number;
  height: number;
}> = {
  tabby: { src: "/payment-icons/tabby.webp", alt: "تابي — Tabby", width: 779, height: 314 },
  tamara: { src: "/payment-icons/tamara.svg", alt: "تمارا — Tamara", width: 214, height: 56 },
  madfu: { src: "/payment-icons/madfu.webp", alt: "MADFU – مدفوع", width: 662, height: 256 },
  // Keep the legacy policy identifier; it is not a provider/database ID.
  madafooat: { src: "/payment-icons/madfu.webp", alt: "MADFU – مدفوع", width: 662, height: 256 },
  mispay: { src: "/payment-icons/mispay.webp", alt: "MIS Pay – ميس باي", width: 117, height: 36 },
  emkan: { src: "/payment-icons/emkan.webp", alt: "إمكان — Emkan", width: 407, height: 124 },
};

export function isPaymentProviderLogoId(value: string): value is PaymentProviderLogoId {
  return Object.hasOwn(paymentProviderLogos, value);
}

/** Display metadata only. This does not imply a provider is connected or enabled. */
export const paymentProviderCatalog = {
  tabby: { label: "تابي", required: ["merchantCode", "secretKey"] },
  tamara: { label: "تمارا", required: ["apiToken", "notificationToken"] },
  mispay: { label: "MIS Pay – ميس باي", required: ["appId", "appSecret"] },
  madfu: { label: "MADFU – مدفوع", required: ["apiKey", "authorization", "appCode", "username", "password", "platformTypeId"] },
  emkan: { label: "إمكان", required: ["apiKey", "apiSecret", "merchantId"] },
} as const;
export type PaymentProviderCode = keyof typeof paymentProviderCatalog;
export function isPaymentProviderCode(value: string): value is PaymentProviderCode {
  return Object.prototype.hasOwnProperty.call(paymentProviderCatalog, value);
}

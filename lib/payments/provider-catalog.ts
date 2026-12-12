/** Display metadata only. This does not imply a provider is connected or enabled. */
export const paymentProviderCatalog = {
  tabby: { label: "تابي", required: ["publicKey", "secretKey"] },
  tamara: { label: "تمارا", required: ["merchantKey", "publicKey"] },
  mispay: { label: "ميس باي", required: ["appId", "appSecret", "merchantPublicKey"] },
  madfu: { label: "مدفوع", required: ["apiKey", "authorization", "appCode", "username", "password", "platformTypeId"] },
  emkan: { label: "إمكان", required: ["apiKey", "apiSecret", "merchantId"] },
} as const;
export type PaymentProviderCode = keyof typeof paymentProviderCatalog;
export function isPaymentProviderCode(value: string): value is PaymentProviderCode {
  return Object.prototype.hasOwnProperty.call(paymentProviderCatalog, value);
}

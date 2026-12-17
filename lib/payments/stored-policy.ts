import { prisma } from "@/lib/prisma";
import { defaultPaymentRules, validPaymentRules, type PaymentRule } from "@/lib/payment-method-policy";

export async function readPaymentRules(): Promise<PaymentRule[]> {
  const stored = await prisma.ksaPaymentPolicyConfig.findUnique({ where: { id: "default" }, select: { rules: true } });
  if (!stored) return defaultPaymentRules();
  if (!validPaymentRules(stored.rules)) throw new Error("Invalid stored payment policy");
  return stored.rules;
}

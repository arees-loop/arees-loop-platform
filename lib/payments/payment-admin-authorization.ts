export function isActivePaymentAdmin(user: { status?: string; role?: string } | null | undefined): boolean {
  return user?.status === "ACTIVE" && user.role === "SUPER_ADMIN";
}

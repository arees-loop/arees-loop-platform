import Image from "next/image";
import {
  isPaymentProviderLogoId,
  paymentProviderLogos,
  type PaymentProviderLogoId,
} from "@/lib/payment-provider-logos";

type Props = {
  providerId: string;
  className?: string;
  decorative?: boolean;
};

/** Shared local payment-provider artwork. The fixed frame prevents layout shifts. */
export default function PaymentProviderLogo({ providerId, className = "", decorative = false }: Props) {
  if (!isPaymentProviderLogoId(providerId)) return null;

  const provider: PaymentProviderLogoId = providerId;
  const logo = paymentProviderLogos[provider];

  return (
    <span className={`inline-flex h-10 w-32 shrink-0 items-center justify-center overflow-hidden ${className}`}>
      <Image
        src={logo.src}
        alt={decorative ? "" : logo.alt}
        width={logo.width}
        height={logo.height}
        sizes="128px"
        className="max-h-full max-w-full object-contain"
      />
    </span>
  );
}

export function PaymentProviderLogoRow({
  providerIds = ["madfu", "mispay"],
  className = "",
  decorative = false,
}: {
  providerIds?: PaymentProviderLogoId[];
  className?: string;
  decorative?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      {providerIds.map((providerId) => (
        <PaymentProviderLogo key={providerId} providerId={providerId} decorative={decorative} />
      ))}
    </div>
  );
}

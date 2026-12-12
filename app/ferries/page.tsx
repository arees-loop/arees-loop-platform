import TransportRequestPage from "@/app/transport/TransportRequestPage";
import { offerMetadata,offerId,type OfferPageProps } from "@/lib/offer-metadata";

export async function generateMetadata({searchParams}:OfferPageProps){
  return offerMetadata("FERRY","/ferries","حجوزات البواخر","خطط لرحلتك البحرية بين سواكن وجدة. أرسل طلب الحجز وتابع مواعيد الإبحار والعروض مع أريس للسفر والسياحة.",(await searchParams).offer);
}

export default async function Page({searchParams}:OfferPageProps){
  const id=offerId((await searchParams).offer);
  return <TransportRequestPage key={id||"all"} kind="FERRY" sharedOfferId={id}/>;
}

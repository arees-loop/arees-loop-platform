import TransportRequestPage from "@/app/transport/TransportRequestPage";
import { offerMetadata,offerId,type OfferPageProps } from "@/lib/offer-metadata";

export async function generateMetadata({searchParams}:OfferPageProps){
  return offerMetadata("FLIGHT","/flights","حجوزات الطيران","ابحث عن رحلة الطيران المناسبة، وأرسل طلبك لمتابعة الخيارات والأسعار مع فريق أريس للسفر والسياحة.",(await searchParams).offer);
}

export default async function Page({searchParams}:OfferPageProps){
  const id=offerId((await searchParams).offer);
  return <TransportRequestPage key={id||"all"} kind="FLIGHT" sharedOfferId={id}/>;
}

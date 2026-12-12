import RequestServicePage from "@/app/components/RequestServicePage";
import {offerMetadata} from "@/lib/offer-metadata";
export const dynamic="force-dynamic";
export function generateMetadata(){
  return offerMetadata("VISA","/visas","إصدار التأشيرات حول العالم","قدّم طلب التأشيرة السياحية أو العائلية أو التجارية عبر أريس للسفر والسياحة. متابعة منظمة للمتطلبات والخيارات المناسبة لوجهتك.");
}
export default function VisasPage(){return <RequestServicePage kind="VISA"/>;}

import HotelsClient from "./HotelsClient";
import {offerMetadata} from "@/lib/offer-metadata";
export const dynamic="force-dynamic";
export function generateMetadata(){
  return offerMetadata("HOTEL","/hotels","حجوزات الفنادق","اكتشف عروض الفنادق وأرسل طلب الإقامة المناسب لوجهتك وتواريخ سفرك عبر أريس للسفر والسياحة.");
}
export default function HotelsPage(){return <HotelsClient/>;}

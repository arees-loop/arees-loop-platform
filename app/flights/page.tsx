import type { Metadata } from "next";
import TransportRequestPage from "@/app/transport/TransportRequestPage";
import { buildPageMetadata } from "@/lib/seo-metadata";
export const metadata: Metadata = buildPageMetadata({title:"حجوزات الطيران",description:"ابحث عن رحلة الطيران المناسبة، وأرسل طلبك لمتابعة الخيارات والأسعار مع فريق أريس للسفر والسياحة.",path:"/flights",image:"/Image/hero/arees-flight-banner.webp",imageWidth:2048,imageHeight:488,imageType:"image/webp",imageAlt:"حجوزات الطيران مع أريس للسفر والسياحة",index:true});
export default function FlightsPage(){return <TransportRequestPage kind="FLIGHT"/>;}

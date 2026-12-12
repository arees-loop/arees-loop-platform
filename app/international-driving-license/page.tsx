import type { Metadata } from "next";
import InternationalLicenseForm from "@/app/components/InternationalLicenseForm";
import { buildPageMetadata } from "@/lib/seo-metadata";
export const metadata: Metadata = buildPageMetadata({title:"رخصة القيادة الدولية",description:"قدّم طلب إصدار رخصة القيادة الدولية مع أريس للسفر والسياحة، وتعرّف على خطوات الطلب والمتطلبات التي تنطبق على وجهتك.",path:"/international-driving-license",image:"/Image/social/arees-international-driving-license.webp",imageWidth:1254,imageHeight:1254,imageType:"image/webp",imageAlt:"رخصة القيادة الدولية من أريس للسفر والسياحة",index:true});
export default function InternationalDrivingLicensePage(){return <InternationalLicenseForm/>;}

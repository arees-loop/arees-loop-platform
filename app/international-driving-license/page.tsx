import { latestLicenseImage } from "@/lib/license-share";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import InternationalLicenseForm from "@/app/components/InternationalLicenseForm";
import { buildPageMetadata } from "@/lib/seo-metadata";
export async function generateMetadata():Promise<Metadata>{
  const latest=await latestLicenseImage();
  return buildPageMetadata({
    title:"رخصة القيادة الدولية",description:"قدّم طلب إصدار رخصة القيادة الدولية مع أريس للسفر والسياحة، وتعرّف على خطوات الطلب والمتطلبات التي تنطبق على وجهتك.",path:"/international-driving-license",
    image:`/international-driving-license/share.jpg?v=${latest?.version??"default"}`,
    imageWidth:1200,imageHeight:1200,imageType:"image/jpeg",imageAlt:"رخصة القيادة الدولية من أريس للسفر والسياحة",index:true,
  });
}

export const dynamic="force-dynamic";

export default async function InternationalDrivingLicensePage(){
  const now=new Date();
  const offer=await prisma.transportOffer.findFirst({
    where:{kind:"DRIVING_LICENSE",isVisible:true,deletedAt:null,AND:[
      {OR:[{startsAt:null},{startsAt:{lte:now}}]},
      {OR:[{endsAt:null},{endsAt:{gte:now}}]},
    ]},
    orderBy:[{sortOrder:"asc"},{createdAt:"desc"}],
    select:{title:true,description:true,bannerUrl:true,amountSar:true,scheduleData:true},
  }).catch(()=>{console.error("License offer lookup failed");return undefined;});
  const meta=offer?.scheduleData as {validity?:unknown;deliveryScope?:unknown}|null;
  return <InternationalLicenseForm priceUnavailable={offer===undefined} offer={offer?{
    title:offer.title,description:offer.description,bannerUrl:offer.bannerUrl,
    price:Number(offer.amountSar??199),
    terms:[meta?.deliveryScope,meta?.validity].filter(v=>typeof v==="string"&&v).join(" · "),
  }:null}/>;
}

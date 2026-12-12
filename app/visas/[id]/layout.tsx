import type {Metadata} from "next";
import {prisma} from "@/lib/prisma";
import {buildPageMetadata} from "@/lib/seo-metadata";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;
 const now=new Date();
 const offer=await prisma.transportOffer.findFirst({where:{id,kind:"VISA",deletedAt:null,isVisible:true,AND:[{OR:[{startsAt:null},{startsAt:{lte:now}}]},{OR:[{endsAt:null},{endsAt:{gte:now}}]}]},select:{title:true,description:true,bannerUrl:true,imageUrls:true}});
 if(!offer)return {title:"التأشيرة غير متاحة",robots:{index:false,follow:false}};
 const images=Array.isArray(offer.imageUrls)?offer.imageUrls.filter((x):x is string=>typeof x==="string"&&x.trim().length>0):[];
 const image=[...images,offer.bannerUrl].find((value)=>{if(typeof value!=="string")return false;try{const url=new URL(value,"https://www.areestravel-ksa.com");return (url.protocol==="https:"||url.protocol==="http:")&&Boolean(url.hostname)}catch{return false}})||"/api/og/share?service=visas";
 return buildPageMetadata({title:offer.title,description:offer.description||"تفاصيل التأشيرة ومتطلبات التقديم عبر أريس للسفر والسياحة",path:`/visas/${encodeURIComponent(id)}`,image,imageWidth:1200,imageHeight:image.startsWith("/api/og/")?630:1200,imageType:image.startsWith("/api/og/")||/\.png(?:$|\?)/i.test(image)?"image/png":/\.jpe?g(?:$|\?)/i.test(image)?"image/jpeg":"image/webp",index:true,imageAlt:offer.title});
}
export default function Layout({children}:{children:React.ReactNode}){return children;}

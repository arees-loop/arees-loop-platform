import type {Metadata} from "next";
import {prisma} from "@/lib/prisma";
import {buildPageMetadata} from "@/lib/seo-metadata";
export const dynamic="force-dynamic";
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;
 const service=await prisma.service.findFirst({where:{id,status:"PUBLISHED"},select:{nameAr:true,descriptionAr:true,images:{orderBy:{sortOrder:"asc"},take:1,select:{url:true}}}});
 if(!service)return {title:"الخدمة غير متاحة",robots:{index:false,follow:false}};
 const image=service.images[0]?.url||"/api/og/share?service=services";
 const description=(service.descriptionAr||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,180)||"اكتشف تفاصيل التجربة عبر أريس للسفر والسياحة";
 return buildPageMetadata({title:service.nameAr,description,path:`/services/${encodeURIComponent(id)}`,image,imageWidth:1200,imageHeight:image.startsWith("/api/og/")?630:1200,imageType:image.startsWith("/api/og/")||/\.png(?:$|\?)/i.test(image)?"image/png":/\.jpe?g(?:$|\?)/i.test(image)?"image/jpeg":"image/webp",index:true,imageAlt:service.nameAr});
}
export default function Layout({children}:{children:React.ReactNode}){return children;}

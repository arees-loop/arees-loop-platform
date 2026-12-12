import type { Metadata } from "next";
import TransportRequestPage from "@/app/transport/TransportRequestPage";
import { buildPageMetadata } from "@/lib/seo-metadata";
import { prisma } from "@/lib/prisma";

type Props = {searchParams: Promise<{offer?:string|string[]}>};
function offerId(value:string|string[]|undefined) {
  return typeof value==="string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : undefined;
}

export async function generateMetadata({searchParams}:Props):Promise<Metadata>{
  const requested=(await searchParams).offer;
  const id=offerId(requested);
  const now=new Date();
  const offer=requested!==undefined&&!id?null:await prisma.transportOffer.findFirst({
    where:{kind:"FLIGHT",...(id?{id}:{}),isVisible:true,deletedAt:null,AND:[
      {OR:[{startsAt:null},{startsAt:{lte:now}}]},
      {OR:[{endsAt:null},{endsAt:{gte:now}}]},
    ]},
    orderBy:[{sortOrder:"asc"},{createdAt:"desc"},{id:"asc"}],
    select:{title:true,description:true,bannerUrl:true,imageUrls:true},
  }).catch(()=>null);
  const image=[...(Array.isArray(offer?.imageUrls)?offer.imageUrls:[]),offer?.bannerUrl]
    .find((url):url is string=>typeof url==="string"&&
      /^(?:\/api\/media\?pathname=transport-offers%2FFLIGHT%2F[a-f0-9-]+|\/Image\/[\w/-]+)\.(?:png|jpe?g|webp)$/i.test(url));
  const title=offer?.title||"حجوزات الطيران";
  const description=offer?.description?.replace(/\s+/g," ").trim().slice(0,160)||
    "ابحث عن رحلة الطيران المناسبة، وأرسل طلبك لمتابعة الخيارات والأسعار مع فريق أريس للسفر والسياحة.";
  return buildPageMetadata({
    title,description,path:id&&offer?"/flights?offer="+id:"/flights",
    image:image||"/Image/hero/arees-flight-banner.webp",
    imageWidth:image?1200:2048,imageHeight:image?1200:488,
    imageType:image&&/\.png$/i.test(image)?"image/png":image&&/\.jpe?g$/i.test(image)?"image/jpeg":"image/webp",
    imageAlt:title,index:requested===undefined||!!offer,
  });
}

export default async function FlightsPage({searchParams}:Props){
  const id=offerId((await searchParams).offer);
  return <TransportRequestPage key={id||"all"} kind="FLIGHT" sharedOfferId={id}/>;
}

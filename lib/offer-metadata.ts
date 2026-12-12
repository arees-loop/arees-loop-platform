import { prisma } from "@/lib/prisma";
import { buildPageMetadata } from "@/lib/seo-metadata";

export type OfferPageProps={searchParams:Promise<{offer?:string|string[]}>};
export function offerId(value:string|string[]|undefined){
  return typeof value==="string"&&/^[a-zA-Z0-9_-]{1,100}$/.test(value)?value:undefined;
}

export async function offerMetadata(kind:"HOTEL"|"FLIGHT"|"VISA"|"FERRY",path:string,title:string,description:string,requested?:string|string[]){
  const now=new Date();
  const id=offerId(requested);
  const where={deletedAt:null,isVisible:true,AND:[
    {OR:[{startsAt:null},{startsAt:{lte:now}}]},
    {OR:[{endsAt:null},{endsAt:{gte:now}}]},
  ]};
  const select={title:true,description:true,imageUrls:true,bannerUrl:true};
  const offer=requested!==undefined&&!id?null:await (kind==="HOTEL"?
    prisma.hotelOffer.findFirst({where,select,orderBy:[{sortOrder:"asc"},{createdAt:"desc"}]}):
    prisma.transportOffer.findFirst({where:{...where,kind,...(id?{id}:{})},select,orderBy:[{sortOrder:"asc"},{createdAt:"desc"},{id:"asc"}]})
  ).catch(()=>null);
  const image=[...(Array.isArray(offer?.imageUrls)?offer.imageUrls:[]),offer?.bannerUrl]
    .find((url):url is string=>typeof url==="string"&&
      (url.startsWith("/api/media?pathname=transport-offers%2F"+kind+"%2F")||url.startsWith("/Image/"))&&
      /\.(png|jpe?g|webp)$/i.test(url));
  const fallback="/api/og/share?service="+path.slice(1);
  return buildPageMetadata({
    title:offer?.title||title,
    description:offer?.description?.replace(/\s+/g," ").trim().slice(0,160)||description,
    path:offer&&id?path+"?offer="+id:path,
    image:image||fallback,imageWidth:1200,imageHeight:image?1200:630,
    imageType:!image||/\.png$/i.test(image)?"image/png":/\.jpe?g$/i.test(image)?"image/jpeg":"image/webp",
    imageAlt:offer?.title||title,index:requested===undefined||!!offer,
  });
}

import { prisma } from "@/lib/prisma";

export async function latestLicenseImage(){
  const now=new Date();
  const offer=await prisma.transportOffer.findFirst({
    where:{kind:"DRIVING_LICENSE",isVisible:true,deletedAt:null,AND:[
      {OR:[{startsAt:null},{startsAt:{lte:now}}]},
      {OR:[{endsAt:null},{endsAt:{gte:now}}]},
    ]},
    orderBy:[{sortOrder:"asc"},{createdAt:"desc"}],
    select:{bannerUrl:true,updatedAt:true},
  }).catch(()=>null);
  if(!offer?.bannerUrl?.startsWith("/api/media?pathname="))return null;
  const path=new URLSearchParams(offer.bannerUrl.split("?")[1]).get("pathname");
  if(!path||!/^transport-offers\/DRIVING_LICENSE\/[a-f0-9-]+\.(png|jpg|webp)$/.test(path))return null;
  return {path,version:offer.updatedAt.getTime()};
}

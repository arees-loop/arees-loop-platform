import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { get } from "@vercel/blob";
import sharp from "sharp";
import { latestLicenseImage } from "@/lib/license-share";

export const dynamic="force-dynamic";

async function jpeg(input:Buffer){
  return sharp(input,{limitInputPixels:16000000}).rotate()
    .resize(1200,1200,{fit:"contain",background:"white"})
    .flatten({background:"white"}).jpeg({quality:90,mozjpeg:true}).toBuffer();
}

async function offerImage(){
  const active=await latestLicenseImage();
  if(!active)return null;
  const blob=await get(active.path,{access:"private"});
  if(!blob||blob.statusCode!==200)return null;
  return jpeg(Buffer.from(await new Response(blob.stream).arrayBuffer()));
}

export async function GET(){
  const image=await offerImage().catch(()=>null)
    ?? await jpeg(await readFile(join(process.cwd(),"public/Image/social/arees-license-share.webp")));
  return new Response(new Uint8Array(image),{headers:{
    "Content-Type":"image/jpeg","Cache-Control":"public, max-age=60, s-maxage=300",
    "X-Content-Type-Options":"nosniff",
  }});
}

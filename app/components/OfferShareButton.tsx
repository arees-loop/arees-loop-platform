"use client";

import {useState} from "react";

type Props={title:string;imageUrl?:string|null;text?:string;url?:string;className?:string};

export default function OfferShareButton({title,imageUrl,text,url,className=""}:Props){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  async function share(){
    if(busy)return;
    setBusy(true);
    setMessage("");
    try{
      const link=new URL(url||window.location.pathname,window.location.origin).href;
      const caption=[title,text,link].filter(Boolean).join("\n");
      if(imageUrl&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"){
        try{
          const response=await fetch(imageUrl);
          if(!response.ok)throw Error();
          const blob=await response.blob();
          const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp"} as Record<string,string>)[blob.type];
          if(!ext||!blob.size)throw Error();
          const file=new File([blob],"arees-offer."+ext,{type:blob.type});
          const data={title,text:caption,files:[file]};
          if(navigator.canShare(data)){
            await navigator.share(data);
            return;
          }
        }catch(error){
          if(error instanceof Error&&error.name==="AbortError")return;
        }
      }
      if(navigator.share){
        try{
          await navigator.share({title,url:link});
          if(imageUrl)setMessage("تمت مشاركة الرابط فقط.");
          return;
        }catch(error){
          if(error instanceof Error&&error.name==="AbortError")return;
        }
      }
      try{
        await navigator.clipboard.writeText(link);
        setMessage("تم نسخ رابط العرض.");
      }catch{
        window.prompt("انسخ رابط العرض",link);
        setMessage("رابط العرض");
      }
    }finally{setBusy(false);}
  }

  return <div className={`flex flex-wrap items-center gap-2 ${className}`}>
    <button type="button" onClick={()=>void share()} disabled={busy} aria-busy={busy}
      aria-label="مشاركة العرض" title="مشاركة العرض"
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-[#B99124]/40 bg-white text-[#0D3B34] hover:bg-[#FFF4D4] focus-visible:outline-2 disabled:opacity-50">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <path d="M8.6 10.5 15.4 6.5M8.6 13.5 15.4 17.5"/>
      </svg>
    </button>
    <span role="status" className="text-xs">{message}</span>
    {imageUrl&&message&&<a href={imageUrl} download className="text-xs font-bold underline">تنزيل الصورة</a>}
  </div>;
}

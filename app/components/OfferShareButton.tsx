"use client";

import { useState } from "react";

type Props = {
  title: string;
  imageUrl?: string | null;
  text?: string;
  url?: string;
  className?: string;
  compact?: boolean;
};

function absoluteUrl(value: string) {
  try { return new URL(value, window.location.origin).toString(); }
  catch { return value; }
}

function fileNameFor(url: string, type: string) {
  const extension = type.split("/")[1]?.split("+")[0] || url.split(".").pop()?.split(/[?#]/)[0] || "jpg";
  return `arees-offer.${extension === "jpeg" ? "jpg" : extension}`;
}

export default function OfferShareButton({ title, imageUrl, text, url, compact=false, className = "" }: Props) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function fallbackToWhatsApp(caption: string) {
    const body = caption;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(body)}`;
    const opened = window.open(whatsappUrl, "_blank");
    if (opened) opened.opener = null;
    else window.location.assign(whatsappUrl);
    setMessage("فتحنا واتساب بنص العرض ورابطه. أرفق صورة العرض من جهازك إذا لم تكن المشاركة المباشرة متاحة.");
  }

  async function share() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const shareUrl = url ? absoluteUrl(url) : window.location.href;
    const caption = [title, text, shareUrl].filter(Boolean).join("\n");

    try {
      const image = imageUrl ? absoluteUrl(imageUrl) : "";
      const probe = image ? new File([], "arees-offer.jpg", { type: "image/jpeg" }) : null;
      const canShareImage = Boolean(
        image && navigator.canShare?.({ files: [probe!] }),
      );

      if (canShareImage && typeof navigator.share==="function") {
        try {
          const response = await fetch(image);
          if (!response.ok) throw new Error("تعذر تحميل صورة العرض.");
          const blob = await response.blob();
          if (!blob.type.startsWith("image/")) throw new Error("رابط العرض لا يعيد ملف صورة.");
          const file = new File([blob], fileNameFor(image, blob.type), { type: blob.type });
          const payload = { title, text: caption, files: [file] };
          if (navigator.canShare?.(payload)) {
            await navigator.share(payload);
            if(!compact)setMessage("تم فتح مشاركة صورة العرض مع تفاصيلها ورابطها.");
            return;
          }
        } catch(error) {
          if(!compact || (error instanceof Error && error.name==="AbortError")) throw error;
        }
      }

      if(compact){
        if(image) setMessage("لم تُرفق الصورة.");
        if(navigator.share){
          try{await navigator.share({title,url:shareUrl});return;}
          catch(error){if(error instanceof Error&&error.name==="AbortError")return;}
        }
        try{await navigator.clipboard.writeText(shareUrl);setMessage(image?"تم نسخ الرابط فقط.":"تم نسخ رابط العرض");}
        catch{window.prompt("انسخ رابط العرض",shareUrl);}
        return;
      }

      if (!image && "share" in navigator) {
        await navigator.share({ title, text: caption });
        setMessage("تم فتح خيارات مشاركة العرض.");
        return;
      }

      fallbackToWhatsApp(caption);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("تم إلغاء المشاركة.");
      } else {
        setMessage(error instanceof Error ? error.message : "تعذرت مشاركة العرض.");
      }
    } finally {
      setBusy(false);
    }
  }

  if(compact)return (
    <div className="flex items-center gap-2">
      <span role="status" className="text-xs text-[#0D3B34]">{message}</span>
      {imageUrl&&message&&message!=="تم إلغاء المشاركة."&&(
        <a href={imageUrl} download="arees-offer" className="text-xs font-bold underline">تنزيل الصورة</a>
      )}
      <button type="button" onClick={()=>void share()} disabled={busy}
        aria-label="مشاركة العرض" title="مشاركة العرض"
        className="grid size-10 cursor-pointer place-items-center rounded-full border border-[#B99124]/40 bg-white text-[#0D3B34] hover:bg-[#FFF4D4] focus-visible:outline-2 disabled:opacity-50">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
          <path d="M8.6 10.5 15.4 6.5M8.6 13.5 15.4 17.5"/>
        </svg>
      </button>
    </div>
  );

  return (
    <div className={className}>
      <button type="button" onClick={() => void share()} disabled={busy} className="rounded-xl border border-[#B99124]/40 bg-white px-4 py-2 text-sm font-bold text-[#0D3B34] disabled:opacity-50">
        {busy ? "جارٍ تجهيز المشاركة…" : "↗ مشاركة العرض"}
      </button>
      {message && <span role="status" className="ms-2 text-xs text-[#0D3B34]">{message}</span>}
    </div>
  );
}

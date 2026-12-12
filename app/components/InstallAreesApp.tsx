"use client";
import { useEffect, useState } from "react";

const travelOrigin = "https://www.areestravel-ksa.com";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallAreesApp() {
  const [official, setOfficial] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 900);
    setMobile(isMobile);
    const isStandalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(isStandalone());
    const isTravel = window.location.origin === travelOrigin;
    setOfficial(isTravel);
    if (!isTravel || !isMobile || isStandalone()) return;
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      setShowHelp(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!mobile || installed) return null;

  const install = async () => {
    if (window.location.origin !== travelOrigin) {
      window.location.assign(travelOrigin + "/");
      return;
    }
    if (promptEvent) {
      setPromptEvent(null);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") setShowHelp(false);
      } catch {
        setShowHelp(true);
      }
    } else {
      setShowHelp((value) => !value);
    }
  };

  return (
    <div dir="rtl" className="fixed right-3 bottom-[calc(18px+env(safe-area-inset-bottom,0px))] z-[110] max-[360px]:bottom-[calc(84px+env(safe-area-inset-bottom,0px))]">
      <button
        type="button"
        onClick={install}
        className="min-h-11 cursor-pointer rounded-full border border-[#D4AF37]/40 bg-[#0D3B34] px-3 py-2.5 text-xs font-bold text-white shadow-lg"
        aria-expanded={showHelp}
      >
        {official ? "📲 تثبيت أريس للسفر" : "فتح موقع أريس للتثبيت"}
      </button>
      {showHelp && (
        <div className="absolute bottom-full right-0 mb-3 max-h-[60dvh] w-[min(340px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-[#D4AF37]/30 bg-white p-4 text-sm text-[#0D3B34] shadow-xl">
          <p className="mb-2 font-bold">تثبيت أريس للسفر على الشاشة الرئيسية</p>
          <p className="mb-2">تأكد أن العنوان هو <bdi dir="ltr">www.areestravel-ksa.com</bdi></p>
          <p>على iPhone: افتح الموقع في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية.</p>
          <p className="mt-2">على Android: افتح قائمة Chrome ⋮ واختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</p>
          <p className="mt-2 text-xs">إذا كان التطبيق مثبتاً سابقاً، فقد يلزم حذف اختصاره القديم وإعادة تثبيته لتحديث الاسم والأيقونة.</p>
          <button type="button" className="mt-3 text-xs underline" onClick={() => setShowHelp(false)}>
            إغلاق
          </button>
        </div>
      )}
    </div>
  );
}

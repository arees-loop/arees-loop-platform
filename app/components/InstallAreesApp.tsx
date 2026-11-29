"use client";
import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallAreesApp() {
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
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") setShowHelp(false);
      setPromptEvent(null);
    } else {
      setShowHelp((value) => !value);
    }
  };

  return (
    <div dir="rtl" className="fixed bottom-5 left-4 z-[110] max-w-[min(340px,calc(100vw-32px))]">
      <button
        type="button"
        onClick={install}
        className="rounded-full border border-[#D4AF37]/40 bg-[#0D3B34] px-4 py-2.5 text-xs font-bold text-white shadow-lg"
        aria-expanded={showHelp}
      >
        📲 تثبيت Arees Travel
      </button>
      {showHelp && (
        <div className="mt-2 rounded-2xl border border-[#D4AF37]/30 bg-white p-4 text-sm text-[#0D3B34] shadow-xl">
          <p className="mb-2 font-bold">أضف Arees Travel إلى الشاشة الرئيسية</p>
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

"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./InstallAreesApp.module.css";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const browserModeQuery = "(display-mode: browser)";

function getInstallPlatform() {
  if (!window.matchMedia(browserModeQuery).matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true ||
      document.referrer.startsWith("android-app://")) {
    return null;
  }
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  return /Android/i.test(navigator.userAgent) ? "android" : null;
}

function subscribeToDisplayMode(notify: () => void) {
  const mode = window.matchMedia(browserModeQuery);
  mode.addEventListener("change", notify);
  return () => mode.removeEventListener("change", notify);
}

export default function InstallAreesApp() {
  const platform = useSyncExternalStore(subscribeToDisplayMode, getInstallPlatform, () => null);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      if (getInstallPlatform() !== "android") return;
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

  // On Android, no prompt can also mean the app is already installed.
  // Do not replace that missing signal with unconditional instructions.
  if (!platform || installed || (platform === "android" && !promptEvent)) return null;

  const install = async () => {
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          setInstalled(true);
          setShowHelp(false);
        }
      } catch {
        // A stale prompt may no longer be available. Keep the native browser menu usable.
      } finally {
        setPromptEvent(null);
      }
    } else if (platform === "ios") {
      setShowHelp((value) => !value);
    }
  };

  return (
    <div dir="rtl" className={`${styles.browserOnly} fixed bottom-5 left-4 z-[110] max-w-[min(340px,calc(100vw-32px))]`}>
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
          <button type="button" className="mt-3 text-xs underline" onClick={() => setShowHelp(false)}>
            إغلاق
          </button>
        </div>
      )}
    </div>
  );
}

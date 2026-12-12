"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

const INTRO_SEEN = "arees-travel-ksa-intro-seen-v1";
const ENTRY_ROUTES = new Set(["/", "/app-launch"]);

export default function InitialSplash() {
  const pathname = usePathname();
  const [entryPath] = useState(pathname);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!ENTRY_ROUTES.has(entryPath)) return;

    try {
      if (window.sessionStorage.getItem(INTRO_SEEN) === "1") return;
    } catch {
      // The short timeout still dismisses the splash if storage is disabled.
    }

    const enter = window.setTimeout(() => {
      setShow(true);
      try {
        window.sessionStorage.setItem(INTRO_SEEN, "1");
      } catch { /* Viewing the splash does not require storage. */ }
    }, 0);
    const leave = window.setTimeout(() => setShow(false), 700);
    return () => {
      window.clearTimeout(enter);
      window.clearTimeout(leave);
    };
  }, [entryPath]);

  if (!show || pathname !== entryPath) return null;

  return (
    <div
      aria-hidden="true"
      data-arees-travel-splash
      className="pointer-events-none fixed inset-0 z-[100000] grid place-items-center bg-white"
    >
      <Image
        src="/icons/arees-company-app-icon-192.png"
        width={112}
        height={112}
        loading="eager"
        unoptimized
        alt=""
      />
    </div>
  );
}

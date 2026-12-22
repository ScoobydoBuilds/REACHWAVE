"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const BlobCursor = dynamic(() => import("./BlobCursor"), {
  ssr: false,
});

const CURSOR_ACTIVE_CLASS = "rw-custom-cursor";

/**
 * Mounts the ReactBits Three.js BlobCursor across public marketing pages on
 * fine-pointer desktop devices when motion is not reduced, and restores the
 * native browser cursor on `/dashboard`, `/sign-in`, `/sign-up`, and `/sso-callback`.
 */
export function ReachwaveCursor() {
  const pathname = usePathname();
  const useNativeCursor = Boolean(
    pathname &&
      (pathname.startsWith("/dashboard") ||
        pathname.startsWith("/docs") ||
        pathname.startsWith("/blog") ||
        pathname.startsWith("/hi") ||
        pathname.startsWith("/features") ||
        pathname.startsWith("/free") ||
        pathname.startsWith("/manychat-alternative") ||
        pathname.startsWith("/support") ||
        pathname.startsWith("/privacy") ||
        pathname.startsWith("/terms") ||
        pathname.startsWith("/data-deletion") ||
        pathname.startsWith("/refund") ||
        pathname.startsWith("/contact") ||
        pathname.startsWith("/sign-in") ||
        pathname.startsWith("/sign-up") ||
        pathname.startsWith("/sso-callback")),
  );
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (useNativeCursor) {
      setEnabled(false);
      document.documentElement.classList.remove(CURSOR_ACTIVE_CLASS);
      return;
    }

    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      const active = pointerQuery.matches && !motionQuery.matches;
      setEnabled(active);
      document.documentElement.classList.toggle(CURSOR_ACTIVE_CLASS, active);
    };

    sync();
    pointerQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);

    return () => {
      pointerQuery.removeEventListener("change", sync);
      motionQuery.removeEventListener("change", sync);
      document.documentElement.classList.remove(CURSOR_ACTIVE_CLASS);
    };
  }, [useNativeCursor]);

  if (useNativeCursor || !enabled) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      aria-hidden="true"
    >
      <BlobCursor
        material="jelly"
        color="#0d3896"
        size={24}
        morph={0.16}
        morphSpeed={0.35}
        depth={0.95}
        trail={10}
        lag={0.14}
        goo={0.85}
        stretch={0.5}
        wobble={0.8}
        drip={0}
        splash={true}
        splashCount={5}
        splashSpeed={0.45}
        splashSize={0.45}
        regrow={0.6}
        shine={1}
        shadow={false}
        blend="normal"
        hideCursor={true}
        style={undefined}
      />
    </div>
  );
}

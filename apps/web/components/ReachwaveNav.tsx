"use client";

import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { Suspense, useState } from "react";
import { CUBE_TRIGGER_CLASS, CubeFlipLabel } from "./CubeFlipLabel";
import { ReachwaveLogoMark } from "./ReachwaveVisuals";
import styles from "../app/page.module.css";

export function ReachwaveNav() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className={styles.navWrapper} aria-label="Primary Navigation">
      <div className={styles.navBar}>
        {/* Left: Reachwave Logo */}
        <Link href="/" className={styles.brandGroup}>
          <ReachwaveLogoMark size={38} />
          <span className={styles.brandPill}>REACHWAVE</span>
        </Link>

        {/* Center: Pill Navigation Links */}
        <div className={styles.navCenter}>
          <a
            href="#how-it-works"
            className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}
          >
            <CubeFlipLabel label="How it works" />
          </a>
          <a href="#product" className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}>
            <CubeFlipLabel label="Product" />
          </a>
          <a href="#features" className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}>
            <CubeFlipLabel label="Features" />
          </a>
          <a href="#faq" className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}>
            <CubeFlipLabel label="FAQ" />
          </a>
          <button
            type="button"
            className={`${styles.plusBtn} ${CUBE_TRIGGER_CLASS}`}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <CubeFlipLabel label={menuOpen ? "−" : "+"} />
          </button>
        </div>

        {/* Right: Clerk-aware Auth CTAs (Login & Get Started always; signed-in clicks go straight to Dashboard) */}
        <div className={styles.navActions}>
          <Suspense
            fallback={
              <>
                <Link
                  href="/sign-in"
                  className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Login" />
                </Link>
                <Link
                  href="/sign-up"
                  className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
                >
                  <CubeFlipLabel label="Get Started" />
                </Link>
              </>
            }
          >
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
              >
                <CubeFlipLabel label="Login" />
              </Link>
              <Link
                href="/sign-up"
                className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
              >
                <CubeFlipLabel label="Get Started" />
              </Link>
            </Show>
            <Show when="signed-in">
              <Link
                href="/dashboard"
                className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
              >
                <CubeFlipLabel label="Login" />
              </Link>
              <Link
                href="/dashboard"
                className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
              >
                <CubeFlipLabel label="Get Started" />
              </Link>
            </Show>
          </Suspense>
        </div>
      </div>

      {/* Responsive Mobile Menu Drawer */}
      {menuOpen && (
        <div className={styles.mobileDrawer}>
          <a
            href="#how-it-works"
            className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}
            onClick={() => setMenuOpen(false)}
          >
            <CubeFlipLabel label="How it works" />
          </a>
          <a
            href="#product"
            className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}
            onClick={() => setMenuOpen(false)}
          >
            <CubeFlipLabel label="Product" />
          </a>
          <a
            href="#features"
            className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}
            onClick={() => setMenuOpen(false)}
          >
            <CubeFlipLabel label="Features" />
          </a>
          <a
            href="#faq"
            className={`${styles.pillNavLink} ${CUBE_TRIGGER_CLASS}`}
            onClick={() => setMenuOpen(false)}
          >
            <CubeFlipLabel label="FAQ" />
          </a>
          <Suspense>
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                onClick={() => setMenuOpen(false)}
              >
                <CubeFlipLabel label="Login" />
              </Link>
              <Link
                href="/sign-up"
                className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
                onClick={() => setMenuOpen(false)}
              >
                <CubeFlipLabel label="Get Started" />
              </Link>
            </Show>
            <Show when="signed-in">
              <Link
                href="/dashboard"
                className={`${styles.ghostPillBtn} ${CUBE_TRIGGER_CLASS}`}
                onClick={() => setMenuOpen(false)}
              >
                <CubeFlipLabel label="Login" />
              </Link>
              <Link
                href="/dashboard"
                className={`${styles.filledCtaBtn} ${CUBE_TRIGGER_CLASS}`}
                onClick={() => setMenuOpen(false)}
              >
                <CubeFlipLabel label="Get Started" />
              </Link>
            </Show>
          </Suspense>
        </div>
      )}
    </nav>
  );
}

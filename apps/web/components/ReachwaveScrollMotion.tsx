"use client";

import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import Lenis from "lenis";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

const PARALLAX_SPRING = {
  stiffness: 120,
  damping: 26,
  mass: 0.35,
  restDelta: 0.001,
} as const;

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/**
 * Enables weighted wheel inertia via Lenis across the homepage while
 * leaving reduced-motion users and native touch scrolling untouched.
 */
export function ReachwaveSmoothScroll() {
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;

    const sync = () => {
      if (motionQuery.matches) {
        lenis?.destroy();
        lenis = null;
        return;
      }
      if (!lenis) {
        lenis = new Lenis({
          autoRaf: true,
          anchors: true,
          smoothWheel: true,
          lerp: 0.085,
        });
      }
    };

    sync();
    motionQuery.addEventListener("change", sync);

    return () => {
      motionQuery.removeEventListener("change", sync);
      lenis?.destroy();
    };
  }, []);

  return null;
}

interface ScrollParallaxProps {
  children: ReactNode;
  fromY?: number;
  toY?: number;
  className?: string;
}

/**
 * Spring-smoothed vertical parallax driven by element progress across the viewport.
 */
export function ScrollParallax({
  children,
  fromY = 18,
  toY = -18,
  className = "",
}: ScrollParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, PARALLAX_SPRING);
  const y = useTransform(smoothProgress, [0, 1], [fromY, toY]);

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { y }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

/**
 * Clean upward card & headline reveal on viewport entry (fires once).
 */
export function ScrollReveal({
  children,
  delay = 0,
  y = 26,
  className = "",
}: ScrollRevealProps) {
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y, scale: 0.985 }}
      whileInView={reducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.56, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ScrollMotionBoxProps {
  children: ReactNode;
  className?: string;
}

/**
 * Subtly recedes the hero stage downward as the first sheet rises over it.
 */
export function ScrollHeroStage({ children, className = "" }: ScrollMotionBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, PARALLAX_SPRING);
  const y = useTransform(smoothProgress, [0, 1], [0, 42]);
  const scale = useTransform(smoothProgress, [0, 1], [1, 0.972]);
  const opacity = useTransform(smoothProgress, [0, 0.85, 1], [1, 0.92, 0.78]);

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { y, scale, opacity }}
      className={`origin-top will-change-transform ${className}`.trim()}
    >
      {children}
    </motion.div>
  );
}

/**
 * Gives rounded band sheets subtle physical card-stack lift as each section enters view.
 */
export function ScrollSheet({ children, className = "" }: ScrollMotionBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.35"],
  });
  const smoothProgress = useSpring(scrollYProgress, PARALLAX_SPRING);
  const y = useTransform(smoothProgress, [0, 1], [22, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.982, 1]);

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { y, scale }}
      className={`origin-top will-change-transform ${className}`.trim()}
    >
      {children}
    </motion.div>
  );
}

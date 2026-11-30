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

/**
 * Enables weighted wheel inertia via Lenis on fine-pointer desktop viewports
 * while leaving native mobile touch scrolling and reduced-motion users untouched.
 */
export function ReachwaveSmoothScroll() {
  useEffect(() => {
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;

    const sync = () => {
      if (!pointerQuery.matches || motionQuery.matches) {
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
    pointerQuery.addEventListener("change", sync);
    motionQuery.addEventListener("change", sync);

    return () => {
      pointerQuery.removeEventListener("change", sync);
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
 * Scroll-linked vertical lift and micro-scale reveal without hiding elements at opacity 0
 * so tall mobile sections never remain blank if viewport thresholds lag.
 */
export function ScrollReveal({
  children,
  y: travelY = 22,
  className = "",
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.72"],
  });
  const smoothProgress = useSpring(scrollYProgress, PARALLAX_SPRING);
  const y = useTransform(smoothProgress, [0, 1], [travelY, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.985, 1]);

  return (
    <motion.div
      ref={ref}
      style={reducedMotion ? undefined : { y, scale }}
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
  const y = useTransform(smoothProgress, [0, 1], [16, 0]);
  const scale = useTransform(smoothProgress, [0, 1], [0.988, 1]);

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

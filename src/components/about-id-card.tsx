"use client";

import { messages } from "@/data/translations";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ComponentType, type KeyboardEvent, type PointerEvent, type RefObject } from "react";
import { animate, motion, useInView, useMotionValue, useSpring, useTransform } from "motion/react";
import styles from "./about-id-card.module.css";
import { useContent } from "./content-provider";
import { PortraitCardBack } from "./portrait-card-back";
import type { PhysicsLanyardController, PhysicsLanyardProps } from "./about-id-card-physics";

const followSpring = { stiffness: 850, damping: 42, mass: .5, restDelta: .01, restSpeed: .1 };
const returnSpring = { type: "spring", stiffness: 180, damping: 23, mass: .8, velocity: 0, restDelta: .01, restSpeed: .1 } as const;
const ropeSpring = { stiffness: 150, damping: 16, mass: .7, restDelta: .05 };
const dragTop = 28;
const dragBottom = 64;
const clipRestY = 84;
const dropHeight = 182;
const entranceDuration = 2.1;

function entrancePose(progress: number) {
  const dropTime = .48;
  const time = Math.max(0, progress * entranceDuration - .08);
  if (time < dropTime) {
    const fall = time / dropTime;
    const flip = Math.max(0, (fall - .16) / .84);
    return {
      x: -24 * Math.sin(Math.PI * fall),
      y: (fall ** 2 - 1) * dropHeight,
      pitch: 178 * (1 - flip ** 2 * (3 - 2 * flip)),
      roll: 9 * Math.sin(Math.PI * fall),
    };
  }

  const recoil = time - dropTime;
  const rest = Math.min(1, (1 - progress) * entranceDuration / .35);
  const fade = rest ** 2 * (3 - 2 * rest);
  const horizontalDecay = Math.exp(-2.7 * recoil) * fade;
  const verticalDecay = Math.exp(-3.7 * recoil) * fade;
  // The strap takes the velocity from the fall and releases it in smaller bounces.
  return {
    x: 24 * Math.PI / dropTime / 10 * Math.sin(10 * recoil) * horizontalDecay,
    y: 2 * dropHeight / dropTime / 18 * Math.sin(18 * recoil) * verticalDecay,
    pitch: -30 * Math.sin(12 * recoil) * verticalDecay,
    roll: -13 * Math.sin(10 * recoil) * horizontalDecay,
  };
}

// Ease into the edge continuously instead of hitting a hard drag boundary.
function constrain(value: number, negativeLimit: number, positiveLimit = negativeLimit) {
  const limit = value < 0 ? negativeLimit : positiveLimit;
  return limit * Math.tanh(value / limit);
}

function unconstrain(value: number, negativeLimit: number, positiveLimit = negativeLimit) {
  const limit = value < 0 ? negativeLimit : positiveLimit;
  return limit * Math.atanh(Math.max(-.999, Math.min(.999, value / limit)));
}

function subscribeToMotionPreference(callback: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", callback);
  return () => preference.removeEventListener("change", callback);
}

function getMotionPreference() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AboutIdCard({ src, alt, section }: { src: string; alt: string; section: RefObject<HTMLElement | null> }) {
  const copy = messages.en;
  const { profile } = useContent();
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, getMotionPreference, () => true);
  const stage = useRef<HTMLElement>(null);
  const entered = useRef(false);
  const physicsShown = useRef(false);
  const hasDragged = useRef(false);
  const gesture = useRef<{ id: number; startX: number; startY: number; offsetX: number; offsetY: number; physics?: boolean } | null>(null);
  const animations = useRef<ReturnType<typeof animate>[]>([]);
  const [dragLimit, setDragLimit] = useState(40);
  const [dragging, setDragging] = useState(false);
  const [PhysicsScene, setPhysicsScene] = useState<ComponentType<PhysicsLanyardProps> | null>(null);
  const [physicsReady, setPhysicsReady] = useState(false);
  const [physicsUnavailable, setPhysicsUnavailable] = useState(false);
  const physicsController = useRef<PhysicsLanyardController>(null);
  const cardElement = useRef<HTMLButtonElement>(null);
  const markPhysicsReady = useCallback(() => setPhysicsReady(true), []);
  const markPhysicsUnavailable = useCallback(() => setPhysicsUnavailable(true), []);
  const id = useId();
  const inView = useInView(stage, { once: true });
  const preparePhysics = useInView(section, { once: true, margin: "0px 0px 700px 0px" });
  const nearSection = useInView(section, { margin: "100px 0px" });
  const allowPhysics = !reducedMotion && !physicsUnavailable;
  const usingPhysics = allowPhysics && physicsReady && inView;
  const entrance = useMotionValue(0);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  // One smoothed position drives both the card and its lanyard each frame.
  const x = useSpring(targetX, followSpring);
  const y = useSpring(targetY, followSpring);
  const stageWidth = useMotionValue(420);
  const angle = useTransform(x, [-100, 0, 100], [10, -4, -15]);
  const rotate = useSpring(angle, { stiffness: 170, damping: 24, mass: .65 });
  const pose = useTransform(() => {
    const drop = entrancePose(entrance.get());
    return {
      x: x.get() + drop.x,
      y: y.get() + drop.y,
      pitch: drop.pitch,
      roll: rotate.get() + drop.roll,
      fold: Math.max(0, -drop.y / dropHeight),
    };
  });
  const cardX = useTransform(pose, position => position.x);
  const cardY = useTransform(pose, position => position.y);
  const cardPitch = useTransform(pose, position => position.pitch);
  const cardRoll = useTransform(pose, position => position.roll);
  const ropeMiddleX = useSpring(cardX, ropeSpring);
  const ropeMiddleY = useSpring(cardY, ropeSpring);
  const opacity = useTransform(entrance, [0, .045], [0, 1]);
  const faceOpacity = usingPhysics ? 1 : opacity;
  const pointerEvents = useTransform(() => entrance.get() < 1 ? "none" : "auto");
  const rope = useTransform(() => {
    const center = stageWidth.get() / 2;
    const { x, y, fold } = pose.get();
    const endY = clipRestY + y;
    // Each curved strand shares the clip position. Its midpoint follows with inertia.
    const lagX = reducedMotion ? 0 : constrain(ropeMiddleX.get() - x, 36);
    const lagY = reducedMotion ? 0 : constrain(ropeMiddleY.get() - y, 46);
    return [-1, 1].map(side => {
      const startX = center + side * 30;
      const endX = center + x + side * 5;
      const dx = endX - startX;
      const dy = endY + 15;
      const middleX = startX + dx * .48 + side * (8 + fold * 20) + lagX * .6;
      const middleY = -15 + dy * .48 + fold * 30 + lagY * .44;
      return `M ${startX} -15 C ${startX + side * (10 + fold * 16)} ${17 + fold * 14}, ${middleX - dx * .14} ${middleY - dy * .16}, ${middleX} ${middleY} S ${endX + side * (12 + fold * 16)} ${endY - dy * .27 + fold * 28}, ${endX} ${endY}`;
    }).join(" ");
  });

  useEffect(() => {
    if (!preparePhysics || !allowPhysics || PhysicsScene) return;
    let current = true;
    const canRender3D = Boolean(document.createElement("canvas").getContext("webgl2"));
    const scene = canRender3D ? import("./about-id-card-physics") : Promise.resolve(null);
    scene.then(
      module => {
        if (!current) return;
        if (module) setPhysicsScene(() => module.default);
        else markPhysicsUnavailable();
      },
      error => { if (current) { console.warn("Lanyard physics could not load.", error); markPhysicsUnavailable(); } },
    );
    return () => { current = false; };
  }, [preparePhysics, allowPhysics, PhysicsScene, markPhysicsUnavailable]);

  useEffect(() => {
    if (!inView || !nearSection || !allowPhysics || physicsReady) return;
    // Start the lightweight drop promptly if the 3D scene is still loading.
    const timeout = window.setTimeout(markPhysicsUnavailable, 150);
    return () => window.clearTimeout(timeout);
  }, [inView, nearSection, allowPhysics, physicsReady, markPhysicsUnavailable]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (Math.abs(width - stageWidth.get()) < .5) return;
      stageWidth.set(width);
      // Keep the card inside its column, including its rotated corners.
      setDragLimit(Math.max(10, Math.min(85, (width - Math.min(width * .74, 286)) / 2 - 20)));
      animations.current.forEach(animation => animation.stop());
      targetX.set(0);
      targetY.set(0);
      x.jump(0);
      y.jump(0);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [stageWidth, targetX, targetY, x, y]);

  useEffect(() => () => animations.current.forEach(animation => animation.stop()), []);

  useEffect(() => {
    if (usingPhysics) physicsShown.current = true;
  }, [usingPhysics]);

  useEffect(() => {
    if (!inView || allowPhysics || entered.current) return;
    entered.current = true;
    if (reducedMotion || physicsShown.current) {
      entrance.jump(1);
      return;
    }

    let lastFrame = performance.now();
    let request = requestAnimationFrame(step);
    function step(now: number) {
      const progress = entrance.get();
      if (progress >= 1) return;
      // A long frame while the section loads must not skip the flip at the boundary.
      const elapsed = Math.min(32, Math.max(0, now - lastFrame));
      const next = Math.min(1, progress + elapsed / (entranceDuration * 1000));
      lastFrame = now;
      entrance.set(next);
      if (next < 1) request = requestAnimationFrame(step);
    }
    return () => cancelAnimationFrame(request);
  }, [inView, allowPhysics, reducedMotion, physicsReady, entrance]);

  useEffect(() => {
    if (!reducedMotion) return;
    if (entered.current) entrance.jump(1);
    physicsController.current?.reset();
    animations.current.forEach(animation => animation.stop());
    targetX.set(0);
    targetY.set(0);
    x.jump(0);
    y.jump(0);
  }, [reducedMotion, entrance, targetX, targetY, x, y]);

  function stopAnimations() {
    animations.current.forEach(animation => animation.stop());
    animations.current = [];
  }

  function play(direction: "x" | "y" = "x", distance = 25) {
    if (reducedMotion) return;
    if (usingPhysics) {
      physicsController.current?.nudge(direction, distance);
      return;
    }
    stopAnimations();
    const value = direction === "x" ? targetX : targetY;
    animations.current = [animate(value, [value.get(), distance, 0], { duration: .7, ease: "easeInOut" })];
  }

  function returnToRest(immediate = reducedMotion) {
    if (usingPhysics) {
      physicsController.current?.reset();
      return;
    }
    stopAnimations();
    if (immediate) {
      targetX.set(0);
      targetY.set(0);
      x.jump(0);
      y.jump(0);
    } else {
      animations.current = [animate(targetX, 0, returnSpring), animate(targetY, 0, returnSpring)];
    }
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    if (usingPhysics) {
      if (!physicsController.current?.grab(event.clientX, event.clientY)) return;
      hasDragged.current = false;
      gesture.current = {id: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: 0, offsetY: 0, physics: true};
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
      return;
    }
    stopAnimations();
    const currentX = x.get();
    const currentY = y.get();
    targetX.set(currentX);
    targetY.set(currentY);
    x.jump(currentX);
    y.jump(currentY);
    hasDragged.current = false;
    gesture.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: unconstrain(currentX, dragLimit),
      offsetY: unconstrain(currentY, dragTop, dragBottom),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = gesture.current;
    if (!current || event.pointerId !== current.id) return;
    const deltaX = event.clientX - current.startX;
    const deltaY = event.clientY - current.startY;
    if (Math.hypot(deltaX, deltaY) > 3) hasDragged.current = true;
    if (current.physics) {
      physicsController.current?.move(event.clientX, event.clientY);
      return;
    }
    // Pointer coordinates stay independent of the card's rotation and scale.
    // Motion batches these values; no layout measurements or React renders here.
    const nextX = constrain(current.offsetX + deltaX, dragLimit);
    const nextY = constrain(current.offsetY + deltaY, dragTop, dragBottom);
    targetX.set(nextX);
    targetY.set(nextY);
    if (reducedMotion) {
      x.jump(nextX);
      y.jump(nextY);
    }
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const current = gesture.current;
    if (current?.id !== event.pointerId) return;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragging(false);
    if (current.physics) physicsController.current?.release(event.type === "pointerup");
    else returnToRest();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const movement = { ArrowLeft: ["x", -30], ArrowRight: ["x", 30], ArrowUp: ["y", -22], ArrowDown: ["y", 38] } as const;
    if (event.key in movement) {
      event.preventDefault();
      const [axis, distance] = movement[event.key as keyof typeof movement];
      if (reducedMotion) {
        const value = axis === "x" ? targetX : targetY;
        const position = axis === "x" ? x : y;
        const limit = axis === "x" ? dragLimit : 28;
        const next = Math.max(-limit, Math.min(limit, position.get() + distance));
        value.set(next);
        position.jump(next);
      } else {
        play(axis, axis === "x" ? Math.sign(distance) * Math.min(Math.abs(distance), dragLimit) : distance);
      }
    }
    if (event.key === "Escape" || event.key === "Home") {
      event.preventDefault();
      returnToRest(true);
    }
  }

  return (
    <figure ref={stage} className={styles.stage} data-revealed={inView} data-lanyard-renderer={usingPhysics ? "physics" : "2d"} aria-label={copy.idCardFigure}>
      <div className={styles.halo} aria-hidden="true" />
      <div className={styles.scene}>
        {PhysicsScene && !physicsUnavailable && <PhysicsScene active={inView && !reducedMotion} visible={nearSection} dragLimit={dragLimit}
          controller={physicsController} cardElement={cardElement} onReady={markPhysicsReady} onUnavailable={markPhysicsUnavailable} />}
        {!usingPhysics && <motion.svg className={styles.lanyard} width="100%" height="100%" style={{ opacity }} aria-hidden="true">
          <defs>
            <motion.path id={`${id}-rope`} d={rope} />
            <linearGradient id={`${id}-strap`} x1="0" x2="1">
              <stop offset="0" stopColor="#00456f" />
              <stop offset=".4" stopColor="#169de4" />
              <stop offset=".65" stopColor="#38b4ff" />
              <stop offset="1" stopColor="#006199" />
            </linearGradient>
          </defs>
          <use href={`#${id}-rope`} fill="none" stroke="#003f68" strokeWidth="23" />
          <use href={`#${id}-rope`} fill="none" stroke={`url(#${id}-strap)`} strokeWidth="20" />
          <use href={`#${id}-rope`} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1" strokeDasharray="2 4" />
        </motion.svg>}
        <span className={styles.anchor} aria-hidden="true"><span /></span>
        <motion.button
          ref={cardElement}
          type="button"
          className={styles.card}
          aria-label={copy.idCardLabel}
          aria-describedby={`${id}-keyboard`}
          data-dragging={dragging}
          style={usingPhysics
            ? { transformOrigin: "50% -32px", pointerEvents: "auto" }
            : { x: cardX, y: cardY, rotateX: cardPitch, rotate: reducedMotion ? 0 : cardRoll, pointerEvents, transformOrigin: "50% -32px" }}
          onFocus={event => {
            if (allowPhysics || !event.currentTarget.matches(":focus-visible") || entrance.get() >= 1) return;
            entered.current = true;
            entrance.jump(1);
          }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onClick={event => { if (event.detail === 0 || !hasDragged.current) play("x", Math.min(25, dragLimit)); }}
          onKeyDown={handleKeyDown}
        >
          <motion.span className={styles.clip} style={{ opacity: faceOpacity }} aria-hidden="true"><span /></motion.span>
          <motion.span className={styles.face} style={{ opacity: faceOpacity }}>
            {profile.cardArtwork && <Image className={styles.artwork} src={profile.cardArtwork} alt="" fill sizes="286px" draggable={false} />}
            <span className={styles.topline}><span className={styles.wordmark}>{profile.name.toLowerCase()}<span>.</span></span><span>{copy.idCardTag}</span></span>
            <span className={styles.portrait}><Image src={src} alt={alt} fill sizes="(max-width: 650px) 75vw, 320px" draggable={false} /></span>
            <span className={styles.details}>
              <span className={styles.name}>{profile.fullName.split(" ").slice(0,2).join(" ")}<span>{profile.fullName.split(" ").slice(2).join(" ")}</span></span>
              <span className={styles.role}>{profile.role.includes("|") ? profile.role.split(/\s*\|\s*/).map(role => <span key={role}>{role}</span>) : <>{profile.role.split(/\s*&\s*/)[0]}{profile.role.includes("&") && <span>&amp; {profile.role.split(/\s*&\s*/).slice(1).join(" & ")}</span>}</>}</span>
              <span className={styles.university}>{profile.universityLogo && <Image src={profile.universityLogo} width={24} height={24} alt="" draggable={false} />}<span>{profile.university}</span></span>
            </span>
            <span className={styles.sheen} aria-hidden="true" />
          </motion.span>
          <PortraitCardBack className={styles.back} opacity={faceOpacity} />
        </motion.button>
      </div>
      <span className="sr-only" id={`${id}-keyboard`}>{copy.idCardKeyboard}</span>
    </figure>
  );
}

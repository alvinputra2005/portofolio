"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  BallCollider, CuboidCollider, Physics, RigidBody,
  useBeforePhysicsStep, useRapier, useRopeJoint, useSphericalJoint, useSpringJoint,
  type RapierRigidBody,
} from "@react-three/rapier";
import { MeshLineGeometry, MeshLineMaterial } from "meshline";
import { Component, Suspense, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { BufferAttribute, CatmullRomCurve3, Color, DynamicDrawUsage, Euler, Matrix4, Quaternion, Vector2, Vector3 } from "three";
import styles from "./about-id-card.module.css";

const pixelsPerUnit = 100;
const canvasOverhang = 130;
const clipRestY = 84;
const clipOffset = new Vector3(0, 2.16, 0);
const fixedPosition = [0, .15, 0] as const;
const initialLinks = [[-.14, .43, .08], [-.03, .72, .13], [.21, .88, .10]] as const;
const initialRotation = [2.85, -.14, .22] as const;
const initialQuaternion = new Quaternion().setFromEuler(new Euler(...initialRotation));
const initialCenter = new Vector3(...initialLinks[2]).sub(clipOffset.clone().applyQuaternion(initialQuaternion));
const restCenter = -(clipRestY / pixelsPerUnit) - clipOffset.y;
const hangingReach = fixedPosition[1] + clipRestY / pixelsPerUnit;
const timeStep = 1 / 120;
const maximumDragReach = 1.28;
const bandSamples = 25;
const ropeLinkProps = { linearDamping: 2.2, angularDamping: 1.8, colliders: false } as const;

function createPose() {
  return { points: Array.from({length: 4}, () => new Vector3()), rotation: new Quaternion() };
}

function createBandGeometry() {
  const vertices = new Float32Array(bandSamples * 3);
  for (let i = 0; i < bandSamples; i++) vertices[i * 3 + 1] = -i / (bandSamples - 1);
  const geometry = new MeshLineGeometry();
  geometry.setPoints(vertices);
  const position = (geometry.getAttribute("position") as BufferAttribute).setUsage(DynamicDrawUsage);
  const previous = (geometry.getAttribute("previous") as BufferAttribute).setUsage(DynamicDrawUsage);
  const next = (geometry.getAttribute("next") as BufferAttribute).setUsage(DynamicDrawUsage);
  return {geometry, position, previous, next};
}

function markBandPositionsDirty(...attributes: BufferAttribute[]) {
  for (const attribute of attributes) attribute.needsUpdate = true;
}

export type PhysicsLanyardController = {
  grab: (clientX: number, clientY: number) => boolean;
  move: (clientX: number, clientY: number) => void;
  release: (withMomentum: boolean) => void;
  nudge: (axis: "x" | "y", distance: number) => void;
  reset: () => void;
};

export type PhysicsLanyardProps = {
  active: boolean;
  visible: boolean;
  dragLimit: number;
  controller: RefObject<PhysicsLanyardController | null>;
  cardElement: RefObject<HTMLButtonElement | null>;
  onReady: () => void;
  onUnavailable: () => void;
};

class PhysicsBoundary extends Component<{children: ReactNode; onUnavailable: () => void}, {failed: boolean}> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error) {
    console.warn("Lanyard physics could not start.", error);
    this.props.onUnavailable();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

function Rig({ active, visible, dragLimit, controller, cardElement, onReady, onUnavailable }: PhysicsLanyardProps) {
  const fixed = useRef<RapierRigidBody>(null!);
  const first = useRef<RapierRigidBody>(null!);
  const second = useRef<RapierRigidBody>(null!);
  const last = useRef<RapierRigidBody>(null!);
  const card = useRef<RapierRigidBody>(null!);
  const ready = useRef(false);
  const { camera, gl, size, invalidate } = useThree();
  const { rapier, step } = useRapier();
  const grab = useRef<{clientX: number; clientY: number; origin: Vector3; target: Vector3; smoothed: Vector3; time: number} | null>(null);
  const tick = useRef({initialized: false, elapsed: 0});
  const projection = useMemo(() => ({
    clip: new Vector3(),
    heldClip: new Vector3(),
    straightPoint: new Vector3(),
    dragPoint: new Vector3(),
    releaseVelocity: new Vector3(),
    rotation: new Quaternion(),
    matrix: new Matrix4(),
    flipY: new Matrix4().makeScale(1, -1, 1),
    previous: createPose(),
    current: createPose(),
    points: Array.from({length: 4}, () => new Vector3()),
  }), []);
  const bands = useMemo(() => [-1, 1].map(side => {
    const points = Array.from({ length: 4 }, () => new Vector3());
    const stitching = new MeshLineMaterial({
      color: "#e4f7ff", opacity: .5, useDash: 1, dashArray: .065, dashRatio: .63, resolution: new Vector2(1, 1),
    });
    stitching.transparent = true;
    const edge = new MeshLineMaterial({color: "#03496f", resolution: new Vector2(1, 1)});
    const surface = new MeshLineMaterial({
      useGradient: 1,
      gradient: [new Color(side < 0 ? "#005d8b" : "#0a79b4"), new Color(side < 0 ? "#32abe8" : "#37a7db")],
      resolution: new Vector2(1, 1),
    });
    // The layers share a centerline, so depth testing would make their edges flicker.
    for (const material of [edge, surface, stitching]) {
      material.depthTest = false;
      material.depthWrite = false;
    }
    return {
      ...createBandGeometry(),
      side,
      curve: new CatmullRomCurve3(points),
      samples: Array.from({ length: bandSamples }, () => new Vector3()),
      edge,
      surface,
      stitching,
    };
  }), []);

  useRopeJoint(fixed, first, [[0, 0, 0], [0, 0, 0], .34]);
  useRopeJoint(first, second, [[0, 0, 0], [0, 0, 0], .32]);
  useSpringJoint(second, last, [[0, 0, 0], [0, 0, 0], .29, 340, 12]);
  useSphericalJoint(last, card, [[0, 0, 0], clipOffset.toArray()]);

  useLayoutEffect(() => {
    camera.position.set(0, (canvasOverhang - size.height / 2) / pixelsPerUnit, 14);
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, size.height]);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost);
    return () => canvas.removeEventListener("webglcontextlost", handleContextLost);
  }, [gl, onUnavailable]);

  useEffect(() => {
    if (active && visible) invalidate();
  }, [active, visible, invalidate]);

  useEffect(() => () => {
    for (const {geometry, edge, surface, stitching} of bands) {
      geometry.dispose();
      edge.dispose();
      surface.dispose();
      stitching.dispose();
    }
  }, [bands]);

  useImperativeHandle(controller, () => ({
    grab(clientX, clientY) {
      const body = card.current;
      if (!body || !active || grab.current) return false;
      const origin = new Vector3().copy(body.translation());
      grab.current = {clientX, clientY, origin, target: origin.clone(), smoothed: origin.clone(), time: performance.now()};
      body.setBodyType(rapier.RigidBodyType.KinematicPositionBased, true);
      body.setNextKinematicTranslation(origin);
      invalidate();
      return true;
    },
    move(clientX, clientY) {
      const held = grab.current;
      if (!held) return;
      const range = dragLimit / pixelsPerUnit;
      const next = projection.dragPoint.copy(held.origin);
      next.x += (clientX - held.clientX) / pixelsPerUnit;
      next.y -= (clientY - held.clientY) / pixelsPerUnit;
      next.x = Math.max(-range, Math.min(range, next.x));
      next.y = Math.max(restCenter - .62, Math.min(restCenter + .82, next.y));
      // Limit the clip, not the card center, so the pointer cannot overextend the strap.
      const offset = projection.heldClip.copy(clipOffset).applyQuaternion(card.current.rotation());
      held.target.copy(next).add(offset).sub(fixed.current.translation()).clampLength(0, maximumDragReach)
        .add(fixed.current.translation()).sub(offset);
      held.time = performance.now();
      invalidate();
    },
    release(withMomentum) {
      const body = card.current;
      const held = grab.current;
      if (!body || !held) return;
      const velocity = projection.releaseVelocity.copy(body.linvel()).clampLength(0, 3.5);
      if (!withMomentum || performance.now() - held.time > 100) velocity.set(0, 0, 0);
      grab.current = null;
      body.setBodyType(rapier.RigidBodyType.Dynamic, true);
      body.setLinvel(velocity, true);
      invalidate();
    },
    nudge(axis, distance) {
      if (grab.current) return;
      card.current?.applyImpulse({x: axis === "x" ? distance / 22 : 0, y: axis === "y" ? -distance / 22 : 0, z: 0}, true);
      invalidate();
    },
    reset() {
      grab.current = null;
      tick.current.initialized = false;
      tick.current.elapsed = 0;
      [first.current, second.current, last.current, card.current].forEach((body, index) => {
        if (!body) return;
        body.setBodyType(rapier.RigidBodyType.Dynamic, true);
        body.setTranslation({x: 0, y: [.15 - .34, .15 - .66, -.84, restCenter][index], z: 0}, true);
        body.setRotation({x: 0, y: 0, z: 0, w: 1}, true);
        body.setLinvel({x: 0, y: 0, z: 0}, true);
        body.setAngvel({x: 0, y: 0, z: 0}, true);
      });
      invalidate();
    },
  }));

  useBeforePhysicsStep(() => {
    const body = card.current;
    if (!body) return;
    const held = grab.current;
    if (held) {
      held.smoothed.lerp(held.target, 1 - Math.exp(-42 * timeStep));
      if (held.smoothed.distanceToSquared(held.target) < .000001) held.smoothed.copy(held.target);
      body.setNextKinematicTranslation(held.smoothed);
      return;
    }
    if (body.isSleeping()) return;

    // Guide the face back toward the viewer without removing the swing on the joint.
    const q = body.rotation();
    const sign = q.w >= 0 ? 1 : -1;
    const angular = body.angvel();
    body.resetTorques(false);
    body.addTorque({x: -q.x * sign * 1.7, y: -q.y * sign * 5 - angular.y * .65, z: 0}, false);
  });

  useFrame((_, delta) => {
    const body = card.current;
    const links = [fixed.current, first.current, second.current];
    if (!body || !links[0] || !links[1] || !links[2] || !last.current) return;
    const moving = active && visible && (
      !ready.current || grab.current || !body.isSleeping() || !links[1].isSleeping() ||
      !links[2].isSleeping() || !last.current.isSleeping()
    );
    const clock = tick.current;
    const { current, previous, points } = projection;
    function readPose(pose: ReturnType<typeof createPose>) {
      links.forEach((link, i) => pose.points[i].copy(link.translation()));
      pose.points[3].copy(body.translation());
      pose.rotation.copy(body.rotation());
    }
    if (!clock.initialized) {
      readPose(current);
      readPose(previous);
      clock.initialized = true;
    }
    // Integrate in fixed steps, then interpolate both visuals from the same two snapshots.
    if (ready.current && moving) {
      clock.elapsed += Math.min(delta, 4 * timeStep);
      while (clock.elapsed >= timeStep) {
        previous.points.forEach((point, i) => point.copy(current.points[i]));
        previous.rotation.copy(current.rotation);
        step(timeStep);
        readPose(current);
        clock.elapsed -= timeStep;
      }
    }
    const blend = moving ? clock.elapsed / timeStep : 1;
    points.forEach((point, i) => point.lerpVectors(previous.points[i], current.points[i], blend));

    const rotation = projection.rotation.slerpQuaternions(previous.rotation, current.rotation, blend);
    const clip = projection.clip.copy(clipOffset).applyQuaternion(rotation).add(points[3]);
    projection.matrix.makeRotationFromQuaternion(rotation).premultiply(projection.flipY).multiply(projection.flipY);
    projection.matrix.setPosition(clip.x * pixelsPerUnit, -clip.y * pixelsPerUnit - clipRestY, 0);
    cardElement.current?.style.setProperty("--lanyard-transform", `matrix3d(${projection.matrix.elements.join(",")})`);

    const tension = Math.max(0, Math.min(1, (clip.distanceTo(points[0]) - (hangingReach - .18)) / .14));
    const taut = tension * tension * (3 - 2 * tension);
    for (const { side, curve, samples, position, previous: back, next } of bands) {
      curve.points[0].copy(points[0]).x += side * .30;
      curve.points[0].setY(curve.points[0].y - fixedPosition[1]);
      curve.points[3].copy(clip).x += side * .05;
      // A taut strap straightens between its two ends, hiding slack-link corrections.
      curve.points[1].copy(points[1]).x += side * .25;
      curve.points[2].copy(points[2]).x += side * .15;
      for (let i = 1; i < 3; i++) {
        const straightPoint = projection.straightPoint.lerpVectors(curve.points[0], curve.points[3], i / 3);
        curve.points[i].lerp(straightPoint, taut);
      }
      for (let i = 0; i < bandSamples; i++) curve.getPoint(i / (bandSamples - 1), samples[i]);
      // The ribbon topology and stitch UVs stay fixed. Only update the sampled positions.
      for (let i = 0; i < bandSamples; i++) {
        const point = samples[i];
        const before = samples[Math.max(0, i - 1)];
        const after = samples[Math.min(bandSamples - 1, i + 1)];
        position.setXYZ(i * 2, point.x, point.y, point.z).setXYZ(i * 2 + 1, point.x, point.y, point.z);
        back.setXYZ(i * 2, before.x, before.y, before.z).setXYZ(i * 2 + 1, before.x, before.y, before.z);
        next.setXYZ(i * 2, after.x, after.y, after.z).setXYZ(i * 2 + 1, after.x, after.y, after.z);
      }
      markBandPositionsDirty(position, back, next);
    }

    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    if (moving) invalidate();
  });

  const resolution: [number, number] = [size.width, size.height];
  return <>
    <RigidBody ref={fixed} type="fixed" position={fixedPosition} colliders={false} />
    <RigidBody ref={first} position={initialLinks[0]} {...ropeLinkProps}><BallCollider args={[.08]} mass={.11} collisionGroups={0} /></RigidBody>
    <RigidBody ref={second} position={initialLinks[1]} {...ropeLinkProps}><BallCollider args={[.08]} mass={.11} collisionGroups={0} /></RigidBody>
    <RigidBody ref={last} position={initialLinks[2]} {...ropeLinkProps}><BallCollider args={[.08]} mass={.11} collisionGroups={0} /></RigidBody>
    <RigidBody ref={card} position={initialCenter} rotation={initialRotation} linearDamping={.72} angularDamping={.92} colliders={false}>
      <CuboidCollider args={[1.33, 1.83, .04]} mass={.72} collisionGroups={0} />
    </RigidBody>
    {bands.map(({ side, geometry, edge, surface, stitching }, index) => (
      <group key={side} renderOrder={index}>
        <mesh geometry={geometry} material={edge} material-resolution={resolution} material-lineWidth={46 / size.height} frustumCulled={false} />
        <mesh geometry={geometry} material={surface} material-resolution={resolution} material-lineWidth={39 / size.height} frustumCulled={false} position-z={.012} />
        <mesh geometry={geometry} material={stitching} material-resolution={resolution} material-lineWidth={2.4 / size.height} frustumCulled={false} position-z={.024} />
      </group>
    ))}
  </>;
}

export default function AboutIdCardPhysics(props: PhysicsLanyardProps) {
  return <div className={styles.physicsCanvas} style={{ visibility: props.active ? "visible" : "hidden" }} aria-hidden="true">
    <PhysicsBoundary onUnavailable={props.onUnavailable}>
      <Canvas orthographic camera={{zoom: pixelsPerUnit, position: [0, 0, 14], near: .1, far: 32}} dpr={[1, 1.5]}
        gl={{alpha: true, antialias: true, powerPreference: "low-power"}} frameloop="demand">
        <Suspense fallback={null}>
          <Physics gravity={[0, -15, 0]} timeStep="vary" numSolverIterations={8} paused interpolate={false}>
            <Rig {...props} />
          </Physics>
        </Suspense>
      </Canvas>
    </PhysicsBoundary>
  </div>;
}

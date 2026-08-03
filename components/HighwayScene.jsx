"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, KeyboardControls, useGLTF, useKeyboardControls, useProgress } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const WORLD_SIZE = 140;
const ROAD_MATERIALS = new Set(["highway", "nyc_road", "Cracked_Asphalt", "Intersection", "road_one_laner.001", "newer_road.001", "OFFICIAL_MARKINGS.", "bike_lane.001", "zebra_crossings_new"]);
const keyMap = [
  { name: "accelerate", keys: ["KeyW", "ArrowUp"] },
  { name: "brake", keys: ["KeyS", "ArrowDown"] },
  { name: "left", keys: ["KeyA", "ArrowLeft"] },
  { name: "right", keys: ["KeyD", "ArrowRight"] },
  { name: "handbrake", keys: ["Space"] },
  { name: "reset", keys: ["KeyR"] },
];

function findRoadSpawn(meshes) {
  const preferred = meshes.filter((mesh) => mesh.material?.name === "highway");
  const search = preferred.length ? preferred : meshes;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), bc = new THREE.Vector3();
  const normal = new THREE.Vector3(), center = new THREE.Vector3(), direction = new THREE.Vector3();
  let best = null, bestScore = Infinity;
  const candidates = [];
  for (const mesh of search) {
    const position = mesh.geometry.attributes.position;
    const index = mesh.geometry.index;
    const triangleCount = index ? index.count / 3 : position.count / 3;
    for (let i = 0; i < triangleCount; i += 1) {
      const ia = index ? index.getX(i * 3) : i * 3;
      const ib = index ? index.getX(i * 3 + 1) : i * 3 + 1;
      const ic = index ? index.getX(i * 3 + 2) : i * 3 + 2;
      a.fromBufferAttribute(position, ia).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(position, ib).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(position, ic).applyMatrix4(mesh.matrixWorld);
      ab.subVectors(b, a); ac.subVectors(c, a); normal.crossVectors(ab, ac).normalize();
      if (Math.abs(normal.y) < 0.78) continue;
      center.copy(a).add(b).add(c).multiplyScalar(1 / 3);
      bc.subVectors(c, b);
      const longest = [ab, ac, bc].sort((u, v) => v.lengthSq() - u.lengthSq())[0];
      direction.copy(longest); direction.y = 0;
      const area = new THREE.Vector3().crossVectors(ab, ac).length() * 0.5;
      if (area < 0.08 || direction.lengthSq() < 0.1) continue;
      candidates.push(center.clone());
      const score = center.x * center.x + center.z * center.z - Math.min(area, 8) * 3;
      if (score < bestScore) {
        bestScore = score;
        direction.normalize();
        best = { position: center.clone(), heading: Math.atan2(direction.x, -direction.z) };
      }
    }
  }
  const spawn = best || { position: new THREE.Vector3(), heading: 0 };
  const selected = [];
  for (const radius of [9, 18, 28, 40]) {
    let choice = null;
    let choiceScore = Infinity;
    for (const point of candidates) {
      const distance = point.distanceTo(spawn.position);
      if (selected.some((item) => item.distanceTo(point) < 6)) continue;
      const score = Math.abs(distance - radius);
      if (score < choiceScore) { choice = point; choiceScore = score; }
    }
    if (choice) selected.push(choice.clone());
  }
  return { ...spawn, stopPoints: selected };
}

function City({ onReady }) {
  const { scene } = useGLTF("/models/new-york-interstate-95.glb");
  const world = useMemo(() => {
    const model = scene.clone(true);
    const sourceBox = new THREE.Box3().setFromObject(model);
    const size = sourceBox.getSize(new THREE.Vector3());
    model.scale.setScalar(WORLD_SIZE / Math.max(size.x, size.z));
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -box.min.y, -center.z);
    model.updateMatrixWorld(true);
    const roads = [];
    model.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = false;
      child.receiveShadow = true;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      if (materials.some((material) => ROAD_MATERIALS.has(material?.name))) roads.push(child);
    });
    const spawn = findRoadSpawn(roads);
    const stopDetails = [
      { id: "about", index: "01", label: "About me", color: "#16e6d1" },
      { id: "experience", index: "02", label: "Experience", color: "#7c5cff" },
      { id: "projects", index: "03", label: "Projects", color: "#16e6d1" },
      { id: "stack", index: "04", label: "AI stack", color: "#7c5cff" },
    ];
    const stops = spawn.stopPoints.map((position, index) => ({ ...stopDetails[index], position }));
    return { model, roads, spawn, stops };
  }, [scene]);
  useEffect(() => onReady(world), [onReady, world]);
  return <primitive object={world.model} />;
}

function Rover() {
  const { scene } = useGLTF("/models/lprv-rover.glb");
  const rover = useMemo(() => {
    const model = scene.clone(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    model.scale.setScalar(0.75 / Math.max(size.x, size.z));
    const scaled = new THREE.Box3().setFromObject(model);
    const center = scaled.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -scaled.min.y + 0.08, -center.z);
    model.traverse((child) => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });
    return model;
  }, [scene]);
  return <primitive object={rover} rotation={[0, -Math.PI / 2, 0]} />;
}

function Loader() {
  const { progress } = useProgress();
  return <Html center><div className="w-60 border border-cyan-300/20 bg-[#07141d]/95 p-4 text-white shadow-2xl"><div className="mb-3 flex justify-between text-[8px] font-bold uppercase tracking-[.22em]"><span>Loading portfolio route</span><span>{Math.round(progress)}%</span></div><div className="h-1 bg-white/10"><div className="h-full bg-[#16e6d1]" style={{ width: `${progress}%` }} /></div></div></Html>;
}

function PortfolioMarkers({ stops = [] }) {
  return stops.map((stop) => (
    <group key={stop.id} position={[stop.position.x, stop.position.y + 0.08, stop.position.z]}>
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.3, 10]} />
        <meshBasicMaterial color={stop.color} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 1.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.025, 10, 32]} />
        <meshBasicMaterial color={stop.color} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.15, 0]} color={stop.color} intensity={1.8} distance={4} />
      <Html center position={[0, 1.75, 0]} distanceFactor={7}>
        <div className="checkpoint-label whitespace-nowrap rounded-full border border-cyan-200/25 bg-[#06131c]/90 px-3 py-1.5 text-[7px] font-black uppercase tracking-[.18em] text-white shadow-xl backdrop-blur-md">
          <span style={{ color: stop.color }}>{stop.index}</span><span className="mx-1.5 text-white/25">/</span>{stop.label}
        </div>
      </Html>
    </group>
  ));
}

function VehicleController({ worldRef, active, mobile, onUnlock, onTelemetry, onCheckpoint }) {
  const car = useRef();
  const bodyVisual = useRef();
  const { camera, gl } = useThree();
  const [, getKeys] = useKeyboardControls();
  const speed = useRef(0), steering = useRef(0), heading = useRef(0), spawned = useRef(false);
  const previousSpeed = useRef(0), suspensionOffset = useRef(0), suspensionVelocity = useRef(0);
  const lookYaw = useRef(0), lookPitch = useRef(0.18), lastLookInput = useRef(0), lastTelemetry = useRef(0);
  const downRay = useMemo(() => new THREE.Raycaster(), []), wallRay = useMemo(() => new THREE.Raycaster(), []), cameraRay = useMemo(() => new THREE.Raycaster(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []), forward = useMemo(() => new THREE.Vector3(), []);
  const candidate = useMemo(() => new THREE.Vector3(), []), normal = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const probe = useMemo(() => new THREE.Vector3(), []), side = useMemo(() => new THREE.Vector3(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []), xAxis = useMemo(() => new THREE.Vector3(), []), zAxis = useMemo(() => new THREE.Vector3(), []);
  const targetQuaternion = useMemo(() => new THREE.Quaternion(), []), cameraGoal = useMemo(() => new THREE.Vector3(), []), cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const cameraOrigin = useMemo(() => new THREE.Vector3(), []), cameraVector = useMemo(() => new THREE.Vector3(), []);
  const touch = useRef({ id: null, x: 0, y: 0, yaw: 0, pitch: 0 });
  const nearbyCheckpoint = useRef(null);

  useEffect(() => {
    const canvas = gl.domElement;
    const pauseOnEscape = (event) => { if (active && event.code === "Escape") onUnlock?.(); };
    const touchStart = (event) => {
      if (!active || event.pointerType !== "touch" || event.clientX < window.innerWidth * 0.42) return;
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw: lookYaw.current, pitch: lookPitch.current };
      canvas.setPointerCapture?.(event.pointerId);
    };
    const touchMove = (event) => {
      if (touch.current.id !== event.pointerId) return;
      event.preventDefault();
      lookYaw.current = touch.current.yaw - (event.clientX - touch.current.x) * 0.005;
      lookPitch.current = THREE.MathUtils.clamp(touch.current.pitch - (event.clientY - touch.current.y) * 0.004, -0.12, 0.72);
      lastLookInput.current = performance.now();
    };
    const touchEnd = (event) => { if (touch.current.id === event.pointerId) touch.current.id = null; };
    document.addEventListener("keydown", pauseOnEscape);
    canvas.addEventListener("pointerdown", touchStart, { passive: true });
    canvas.addEventListener("pointermove", touchMove, { passive: false });
    canvas.addEventListener("pointerup", touchEnd);
    canvas.addEventListener("pointercancel", touchEnd);
    return () => {
      document.removeEventListener("keydown", pauseOnEscape);
      canvas.removeEventListener("pointerdown", touchStart);
      canvas.removeEventListener("pointermove", touchMove);
      canvas.removeEventListener("pointerup", touchEnd);
      canvas.removeEventListener("pointercancel", touchEnd);
    };
  }, [active, gl, onUnlock]);

  const resetCar = (world) => {
    car.current.position.copy(world.spawn.position).add(new THREE.Vector3(0, 0.08, 0));
    heading.current = world.spawn.heading;
    speed.current = 0;
    previousSpeed.current = 0;
    steering.current = 0;
    suspensionOffset.current = 0;
    suspensionVelocity.current = 0;
    car.current.rotation.set(0, heading.current, 0);
    if (bodyVisual.current) { bodyVisual.current.position.y = 0; bodyVisual.current.rotation.set(0, 0, 0); }
  };

  useFrame((_, rawDelta) => {
    const world = worldRef.current;
    if (!world || !car.current) return;
    if (!spawned.current) { resetCar(world); spawned.current = true; }
    const delta = Math.min(rawDelta, 0.04);
    const keys = getKeys();
    if (keys.reset) resetCar(world);

    const accelerate = active && (keys.accelerate || mobile.accelerate);
    const brake = active && (keys.brake || mobile.brake);
    const steerLeft = active && (keys.left || mobile.left);
    const steerRight = active && (keys.right || mobile.right);
    const handbrake = active && keys.handbrake;

    // Longitudinal vehicle dynamics: engine force falls with speed while
    // rolling resistance and quadratic aerodynamic drag always oppose motion.
    const speedRatio = Math.min(1, Math.abs(speed.current) / 10);
    const engineAcceleration = accelerate ? 5.2 * (1 - speedRatio * 0.62) : 0;
    const brakeAcceleration = brake ? (speed.current > 0.2 ? -12 : -4.4) : 0;
    const rollingResistance = Math.abs(speed.current) > 0.02 ? -Math.sign(speed.current) * 0.34 : 0;
    const aerodynamicDrag = -0.018 * speed.current * Math.abs(speed.current);
    speed.current += (engineAcceleration + brakeAcceleration + rollingResistance + aerodynamicDrag) * delta;
    if (!accelerate && !brake && Math.abs(speed.current) < 0.035) speed.current = 0;
    if (handbrake) speed.current *= Math.exp(-7.5 * delta);
    speed.current = THREE.MathUtils.clamp(speed.current, -3.5, 10);
    const steerTarget = (Number(steerRight) - Number(steerLeft)) * 0.72;
    steering.current = THREE.MathUtils.lerp(steering.current, steerTarget, Math.min(1, delta * 14));
    if (!steerLeft && !steerRight) steering.current *= Math.exp(-9 * delta);

    if (Math.abs(speed.current) > 0.05) {
      // Bicycle-model yaw: turning depends on steering angle, wheelbase and velocity.
      const wheelbase = 0.72;
      const yawRate = THREE.MathUtils.clamp((speed.current / wheelbase) * Math.tan(steering.current) * 0.23, -1.9, 1.9);
      heading.current += yawRate * delta;
    }
    forward.set(Math.sin(heading.current), 0, -Math.cos(heading.current)).normalize();
    candidate.copy(car.current.position).addScaledVector(forward, speed.current * delta);
    side.set(-forward.z, 0, forward.x);

    // Probe close to the current road level. This prevents an overhead flyover
    // from being selected while still allowing ramps, slopes and small seams.
    const currentRoadY = car.current.position.y - 0.08;
    const probeOffsets = [
      [0, 0],
      [0.2, 0],
      [-0.2, 0],
      [0, 0.18],
      [0, -0.18],
    ];
    const probeHits = [];
    for (const [sideOffset, forwardOffset] of probeOffsets) {
      probe.copy(candidate).addScaledVector(side, sideOffset).addScaledVector(forward, forwardOffset);
      downRay.set(new THREE.Vector3(probe.x, currentRoadY + 0.48, probe.z), down);
      downRay.far = 1.5;
      const hit = downRay.intersectObjects(world.roads, false).find((item) => {
        const heightChange = item.point.y - currentRoadY;
        return heightChange <= 0.42 && heightChange >= -0.9;
      });
      probeHits.push(hit || null);
    }
    const centerHit = probeHits[0];
    const rightHit = probeHits[1];
    const leftHit = probeHits[2];
    const frontHit = probeHits[3];
    const rearHit = probeHits[4];
    // Require the vehicle footprint to remain on the road. A fully supported
    // cross-shaped fallback is allowed only for tiny gaps between road meshes.
    const roadHit = centerHit && rightHit && leftHit
      ? centerHit
      : (!centerHit && rightHit && leftHit && frontHit && rearHit ? frontHit : null);
    const travelDirection = speed.current >= 0 ? forward : forward.clone().negate();
    wallRay.set(new THREE.Vector3(car.current.position.x, car.current.position.y + 0.28, car.current.position.z), travelDirection);
    wallRay.far = 0.45 + Math.abs(speed.current * delta);
    const obstacle = Math.abs(speed.current) > 0.15 && wallRay.intersectObject(world.model, true).find((hit) => !world.roads.includes(hit.object));

    if (roadHit && !obstacle) {
      const roadDelta = roadHit.point.y + 0.08 - car.current.position.y;
      suspensionVelocity.current += roadDelta * 26 * delta;
      car.current.position.set(candidate.x, roadHit.point.y + 0.08, candidate.z);
      if (roadHit.face) normal.copy(roadHit.face.normal).transformDirection(roadHit.object.matrixWorld).normalize();
    } else if (obstacle && Math.abs(speed.current) > 0.15) {
      speed.current *= -0.16;
      suspensionVelocity.current += 0.6;
    } else if (!roadHit && Math.abs(speed.current) > 0.15) {
      // Road-edge assist turns toward the supported side instead of allowing
      // the car to cross the edge and become stranded outside the road mesh.
      const travelSign = Math.sign(speed.current);
      if (rightHit && !leftHit) heading.current += 1.15 * delta * travelSign;
      if (leftHit && !rightHit) heading.current -= 1.15 * delta * travelSign;
      speed.current *= Math.exp(-3.2 * delta);
    }

    const nearby = world.stops?.find((stop) => stop.position.distanceTo(car.current.position) < 2.1);
    if (nearby?.id !== nearbyCheckpoint.current) {
      nearbyCheckpoint.current = nearby?.id || null;
      if (nearby) onCheckpoint?.(nearby);
    }

    zAxis.copy(forward).projectOnPlane(normal).normalize().negate();
    xAxis.crossVectors(normal, zAxis).normalize();
    matrix.makeBasis(xAxis, normal, zAxis);
    targetQuaternion.setFromRotationMatrix(matrix);
    car.current.quaternion.slerp(targetQuaternion, Math.min(1, delta * 9));

    // Damped suspension plus acceleration pitch and cornering body roll.
    suspensionVelocity.current -= suspensionOffset.current * 38 * delta;
    suspensionVelocity.current *= Math.exp(-9 * delta);
    suspensionOffset.current = THREE.MathUtils.clamp(suspensionOffset.current + suspensionVelocity.current * delta, -0.055, 0.055);
    const longitudinalAcceleration = (speed.current - previousSpeed.current) / Math.max(delta, 0.001);
    previousSpeed.current = speed.current;
    if (bodyVisual.current) {
      bodyVisual.current.position.y = suspensionOffset.current;
      const pitchTarget = THREE.MathUtils.clamp(-longitudinalAcceleration * 0.012, -0.11, 0.11);
      const rollTarget = THREE.MathUtils.clamp(-steering.current * Math.abs(speed.current) * 0.018, -0.14, 0.14);
      bodyVisual.current.rotation.x = THREE.MathUtils.lerp(bodyVisual.current.rotation.x, pitchTarget, 1 - Math.exp(-7 * delta));
      bodyVisual.current.rotation.z = THREE.MathUtils.lerp(bodyVisual.current.rotation.z, rollTarget, 1 - Math.exp(-8 * delta));
    }

    // A standard chase camera: free-look briefly, then settle behind the car.
    if (performance.now() - lastLookInput.current > 1200) {
      lookYaw.current = THREE.MathUtils.lerp(lookYaw.current, 0, 1 - Math.exp(-2.8 * delta));
      lookPitch.current = THREE.MathUtils.lerp(lookPitch.current, 0.18, 1 - Math.exp(-2.8 * delta));
    }
    const viewHeading = heading.current + lookYaw.current;
    const viewDirection = new THREE.Vector3(Math.sin(viewHeading), 0, -Math.cos(viewHeading));
    cameraGoal.copy(car.current.position).addScaledVector(viewDirection, -3.6);
    cameraGoal.y += 1.45 + lookPitch.current * 1.5;
    cameraTarget.copy(car.current.position).addScaledVector(viewDirection, 2.2);
    cameraTarget.y += 0.38 + lookPitch.current * 0.8;

    // Keep the rover visible beneath bridges and inside tunnels. If geometry
    // blocks the desired chase-camera position, move the camera in front of it.
    cameraOrigin.copy(car.current.position);
    cameraOrigin.y += 0.32;
    cameraVector.subVectors(cameraGoal, cameraOrigin);
    const desiredCameraDistance = cameraVector.length();
    cameraVector.normalize();
    cameraRay.set(cameraOrigin, cameraVector);
    cameraRay.far = desiredCameraDistance;
    const cameraBlocker = cameraRay.intersectObject(world.model, true)[0];
    if (cameraBlocker && cameraBlocker.distance < desiredCameraDistance) {
      cameraGoal.copy(cameraOrigin).addScaledVector(cameraVector, Math.max(0.42, cameraBlocker.distance - 0.14));
    }
    camera.position.lerp(cameraGoal, 1 - Math.exp(-(cameraBlocker ? 18 : 7) * delta));
    camera.lookAt(cameraTarget);

    const now = performance.now();
    if (now - lastTelemetry.current > 90) {
      lastTelemetry.current = now;
      onTelemetry?.({ speed: Math.round(Math.abs(speed.current) * 3.6), reverse: speed.current < -0.1 });
    }
  });

  return <group ref={car}><group ref={bodyVisual}><Rover /></group></group>;
}

function GameWorld(props) {
  const worldRef = useRef(null);
  const [world, setWorldState] = useState(null);
  const setWorld = (value) => { worldRef.current = value; setWorldState(value); };
  return <><Suspense fallback={<Loader />}><City onReady={setWorld} /><PortfolioMarkers stops={world?.stops || []} /><VehicleController worldRef={worldRef} {...props} /></Suspense></>;
}

export default function HighwayScene(props) {
  return <div className="absolute inset-0"><KeyboardControls map={keyMap}><Canvas shadows dpr={[1, 1.35]} camera={{ position: [0, 5, 12], fov: 58, near: 0.08, far: 280 }} gl={{ antialias: true, powerPreference: "high-performance" }}><color attach="background" args={["#071821"]} /><fog attach="fog" args={["#071821", 85, 210]} /><ambientLight intensity={0.95} color="#b9f5f1" /><hemisphereLight args={["#78d8df", "#071014", 1.7]} /><directionalLight castShadow position={[45, 75, 35]} intensity={2.8} color="#d9fffb" shadow-mapSize={[1024, 1024]} /><directionalLight position={[-30, 25, -35]} intensity={0.65} color="#7c5cff" /><GameWorld {...props} /></Canvas></KeyboardControls></div>;
}

useGLTF.preload("/models/new-york-interstate-95.glb");
useGLTF.preload("/models/lprv-rover.glb");

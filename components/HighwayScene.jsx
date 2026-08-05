"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Html, KeyboardControls, useGLTF, useKeyboardControls, useProgress } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Model as FantasyKnightModel } from "./models/FantasyKnightModel";
import { Model as HoverBikeModel } from "./models/HoverBikeModel";
import { Model as IsometricRoomModel } from "./models/IsometricRoomModel";

const WORLD_SIZE = 52;
const HOVER_HEIGHT = 0.65;
const CITY_BOUNDARY_MARGIN = 1;
const HOVER_BIKE_SCALE = 1.9 / 845.51309;
const FANTASY_KNIGHT_SCALE = 1.6;
const ISOMETRIC_ROOM_SCALE = 2.8 / 4.26833;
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
      const score = center.x * center.x + center.z * center.z - Math.min(area, 8) * 3;
      if (score < bestScore) {
        bestScore = score;
        direction.normalize();
        best = { position: center.clone(), heading: Math.atan2(direction.x, -direction.z) };
      }
    }
  }
  const spawn = best || { position: new THREE.Vector3(), heading: 0 };
  const routeForward = new THREE.Vector3(Math.sin(spawn.heading), 0, -Math.cos(spawn.heading));
  const routeSide = new THREE.Vector3(-routeForward.z, 0, routeForward.x);
  const roadAnchor = spawn.position.clone().addScaledVector(routeForward, 6.5);
  const encounterPosition = roadAnchor.clone().addScaledVector(routeSide, -5.4);
  encounterPosition.y += 0.14;
  const faceRoad = roadAnchor.clone().sub(encounterPosition).normalize();
  const experienceAnchor = spawn.position.clone().addScaledVector(routeForward, 8.5);
  const experiencePosition = experienceAnchor.clone().addScaledVector(routeSide, -21);
  experiencePosition.y += 0.08;
  const experienceFaceRoad = experienceAnchor.clone().sub(experiencePosition).normalize();
  return {
    ...spawn,
    encounter: {
      position: encounterPosition,
      heading: Math.atan2(faceRoad.x, faceRoad.z) + (3 * Math.PI) / 4,
    },
    experience: {
      position: experiencePosition,
      heading: Math.atan2(experienceFaceRoad.x, experienceFaceRoad.z) + Math.PI / 2,
    },
  };
}

function prepareModel(root) {
  if (!root) return;
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.filter(Boolean).forEach((material) => {
      if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
      if (material.emissiveMap) material.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      material.needsUpdate = true;
    });
  });
}

function CityBoundary({ bounds, quality }) {
  const layout = useMemo(() => {
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    return {
      center,
      size,
      wallY: bounds.min.y + 4,
      railY: bounds.min.y + 7.85,
    };
  }, [bounds]);
  const { center, size, wallY, railY } = layout;
  const wallMaterial = <meshStandardMaterial color="#020b11" emissive="#062028" emissiveIntensity={0.55} roughness={0.92} side={THREE.DoubleSide} />;

  return (
    <group>
      <mesh position={[center.x, wallY, bounds.min.z]} receiveShadow><boxGeometry args={[size.x + 0.3, 8, 0.22]} />{wallMaterial}</mesh>
      <mesh position={[center.x, wallY, bounds.max.z]} receiveShadow><boxGeometry args={[size.x + 0.3, 8, 0.22]} />{wallMaterial}</mesh>
      <mesh position={[bounds.min.x, wallY, center.z]} receiveShadow><boxGeometry args={[0.22, 8, size.z + 0.3]} />{wallMaterial}</mesh>
      <mesh position={[bounds.max.x, wallY, center.z]} receiveShadow><boxGeometry args={[0.22, 8, size.z + 0.3]} />{wallMaterial}</mesh>

      <mesh position={[center.x, railY, bounds.min.z + 0.13]}><boxGeometry args={[size.x, 0.09, 0.09]} /><meshBasicMaterial color="#16e6d1" toneMapped={false} /></mesh>
      <mesh position={[center.x, railY, bounds.max.z - 0.13]}><boxGeometry args={[size.x, 0.09, 0.09]} /><meshBasicMaterial color="#7c5cff" toneMapped={false} /></mesh>
      <mesh position={[bounds.min.x + 0.13, railY, center.z]}><boxGeometry args={[0.09, 0.09, size.z]} /><meshBasicMaterial color="#7c5cff" toneMapped={false} /></mesh>
      <mesh position={[bounds.max.x - 0.13, railY, center.z]}><boxGeometry args={[0.09, 0.09, size.z]} /><meshBasicMaterial color="#16e6d1" toneMapped={false} /></mesh>

      {[
        [bounds.min.x, bounds.min.z, "#16e6d1"],
        [bounds.max.x, bounds.min.z, "#7c5cff"],
        [bounds.min.x, bounds.max.z, "#7c5cff"],
        [bounds.max.x, bounds.max.z, "#16e6d1"],
      ].map(([x, z, color]) => (
        <group key={`${x}-${z}`} position={[x, bounds.min.y, z]}>
          <mesh position={[0, 4, 0]}><cylinderGeometry args={[0.08, 0.08, 8.2, 8]} /><meshBasicMaterial color={color} toneMapped={false} /></mesh>
          {quality.shadows && <pointLight position={[0, 5.5, 0]} color={color} intensity={2.2} distance={7} decay={2} />}
        </group>
      ))}
    </group>
  );
}

function City({ onReady, quality }) {
  const { scene } = useGLTF("/models/neighbourhood_city_modular_lowpoly.glb");
  const world = useMemo(() => {
    const model = scene.clone(true);
    const sourceBox = new THREE.Box3().setFromObject(model);
    const size = sourceBox.getSize(new THREE.Vector3());
    model.scale.setScalar(WORLD_SIZE / Math.max(size.x, size.z));
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.set(-center.x, -box.min.y, -center.z);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const roads = [];
    const obstacles = [];
    const colliders = [];
    model.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = false;
      child.receiveShadow = true;
      child.frustumCulled = true;
      let ancestor = child;
      let isRoad = false;
      while (ancestor && ancestor !== model) {
        if (/road_/i.test(ancestor.name || "")) { isRoad = true; break; }
        ancestor = ancestor.parent;
      }
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      const collider = { mesh: child, box: child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld) };
      colliders.push(collider);
      if (isRoad) roads.push(child);
      else obstacles.push(collider);
    });
    const spawn = findRoadSpawn(roads);
    return { model, roads, obstacles, colliders, spawn, bounds };
  }, [scene]);
  useEffect(() => onReady(world), [onReady, world]);
  return <><primitive object={world.model} /><CityBoundary bounds={world.bounds} quality={quality} /><FantasyKnight encounter={world.spawn.encounter} quality={quality} /><IsometricRoom encounter={world.spawn.experience} quality={quality} /></>;
}

function FantasyKnight({ encounter, quality }) {
  const modelRoot = useRef();
  useEffect(() => prepareModel(modelRoot.current), []);

  return (
    <group position={encounter.position} rotation={[0, encounter.heading, 0]}>
      <group ref={modelRoot} position={[0, FANTASY_KNIGHT_SCALE * 0.5, 0]} scale={FANTASY_KNIGHT_SCALE}>
        <FantasyKnightModel />
      </group>
      {quality.shadows && <pointLight position={[0, 1.25, 0.35]} color="#b9fff8" intensity={2.5} distance={5} decay={2} />}
      <Html center position={[0, 2.2, 0]} distanceFactor={8}>
        <div className="whitespace-nowrap rounded-full border border-[#16e6d1]/35 bg-[#031017]/90 px-3 py-1.5 text-[7px] font-black uppercase tracking-[.18em] text-[#b9fff8] shadow-xl backdrop-blur-md">Approach · About Isuru</div>
      </Html>
    </group>
  );
}

function IsometricRoom({ encounter, quality }) {
  const modelRoot = useRef();
  useEffect(() => prepareModel(modelRoot.current), []);

  return (
    <group position={encounter.position} rotation={[0, encounter.heading + Math.PI, 0]}>
      <group ref={modelRoot} position={[0, ISOMETRIC_ROOM_SCALE * 0.04046, 0]} scale={ISOMETRIC_ROOM_SCALE}>
        <IsometricRoomModel />
      </group>
      {quality.shadows && <pointLight position={[0, 1.1, 0]} color="#7c5cff" intensity={20} distance={4.5} decay={2} />}
      <Html center position={[0, 1.75, 0]} distanceFactor={8}>
        <div className="whitespace-nowrap rounded-full border border-[#7c5cff]/40 bg-[#08051a]/90 px-3 py-1.5 text-[7px] font-black uppercase tracking-[.18em] text-[#d6d0ff] shadow-xl backdrop-blur-md">Approach · Experience</div>
      </Html>
    </group>
  );
}

function HoverBike() {
  const modelRoot = useRef();
  useEffect(() => prepareModel(modelRoot.current), []);
  return (
    <group ref={modelRoot} rotation={[0, Math.PI / 2, 0]} position={[-20.85391 * HOVER_BIKE_SCALE, -17.04044 * HOVER_BIKE_SCALE, 0]} scale={HOVER_BIKE_SCALE}>
      <HoverBikeModel />
    </group>
  );
}

function Loader() {
  const { progress } = useProgress();
  return <Html center><div className="w-60 border border-cyan-300/20 bg-[#07141d]/95 p-4 text-white shadow-2xl"><div className="mb-3 flex justify-between text-[8px] font-bold uppercase tracking-[.22em]"><span>Loading city</span><span>{Math.round(progress)}%</span></div><div className="h-1 bg-white/10"><div className="h-full bg-[#16e6d1]" style={{ width: `${progress}%` }} /></div></div></Html>;
}

function VehicleController({ worldRef, active, mobile, quality, onUnlock, onTelemetry, onProfileProximity, onExperienceProximity }) {
  const car = useRef();
  const bodyVisual = useRef();
  const { camera, gl } = useThree();
  const [, getKeys] = useKeyboardControls();
  const speed = useRef(0), steering = useRef(0), heading = useRef(0), spawned = useRef(false);
  const lookYaw = useRef(0), lookPitch = useRef(0.18), lastLookInput = useRef(0), lastTelemetry = useRef(0);
  const cameraDistance = useRef(4);
  const downRay = useMemo(() => new THREE.Raycaster(), []), wallRay = useMemo(() => new THREE.Raycaster(), []), cameraRay = useMemo(() => new THREE.Raycaster(), []);
  const down = useMemo(() => new THREE.Vector3(0, -1, 0), []), forward = useMemo(() => new THREE.Vector3(), []);
  const candidate = useMemo(() => new THREE.Vector3(), []), normal = useMemo(() => new THREE.Vector3(0, 1, 0), []), surfaceNormal = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const rayOrigin = useMemo(() => new THREE.Vector3(), []), travelDirection = useMemo(() => new THREE.Vector3(), []), viewDirection = useMemo(() => new THREE.Vector3(), []);
  const matrix = useMemo(() => new THREE.Matrix4(), []), xAxis = useMemo(() => new THREE.Vector3(), []), zAxis = useMemo(() => new THREE.Vector3(), []);
  const targetQuaternion = useMemo(() => new THREE.Quaternion(), []), cameraGoal = useMemo(() => new THREE.Vector3(), []), cameraTarget = useMemo(() => new THREE.Vector3(), []);
  const cameraOrigin = useMemo(() => new THREE.Vector3(), []), cameraVector = useMemo(() => new THREE.Vector3(), []);
  const nearbyObstacles = useRef([]), cameraObstacles = useRef([]);
  const profileNearby = useRef(false);
  const experienceNearby = useRef(false);
  const touch = useRef({ id: null, x: 0, y: 0, yaw: 0, pitch: 0 });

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
    car.current.position.copy(world.spawn.position).add(new THREE.Vector3(0, HOVER_HEIGHT, 0));
    heading.current = world.spawn.heading;
    normal.set(0, 1, 0);
    speed.current = 0;
    steering.current = 0;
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
    if (!active) speed.current = 0;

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
    candidate.x = THREE.MathUtils.clamp(
      candidate.x,
      world.bounds.min.x + CITY_BOUNDARY_MARGIN,
      world.bounds.max.x - CITY_BOUNDARY_MARGIN,
    );
    candidate.z = THREE.MathUtils.clamp(
      candidate.z,
      world.bounds.min.z + CITY_BOUNDARY_MARGIN,
      world.bounds.max.z - CITY_BOUNDARY_MARGIN,
    );

    // One center probe is sufficient for an airborne vehicle and avoids five
    // full road-mesh raycasts every frame.
    const currentRoadY = car.current.position.y - HOVER_HEIGHT;
    rayOrigin.set(candidate.x, currentRoadY + 0.48, candidate.z);
    downRay.set(rayOrigin, down);
    downRay.far = 1.5;
    const roadHit = downRay.intersectObjects(world.roads, false).find((item) => {
      const heightChange = item.point.y - currentRoadY;
      return heightChange <= 0.42 && heightChange >= -0.9;
    });

    travelDirection.copy(forward).multiplyScalar(speed.current >= 0 ? 1 : -1);
    rayOrigin.set(car.current.position.x, car.current.position.y + 0.28, car.current.position.z);
    wallRay.set(rayOrigin, travelDirection);
    wallRay.far = 0.45 + Math.abs(speed.current * delta);
    nearbyObstacles.current.length = 0;
    if (Math.abs(speed.current) > 0.15) {
      const padding = wallRay.far + 0.7;
      for (const item of world.obstacles) {
        if (item.box.max.x < car.current.position.x - padding || item.box.min.x > car.current.position.x + padding || item.box.max.z < car.current.position.z - padding || item.box.min.z > car.current.position.z + padding) continue;
        nearbyObstacles.current.push(item.mesh);
      }
    }
    const obstacle = nearbyObstacles.current.length > 0 && wallRay.intersectObjects(nearbyObstacles.current, false)[0];

    if (obstacle && Math.abs(speed.current) > 0.15) {
      // Air braking avoids the abrupt reverse impulse that made the drone buck.
      speed.current *= Math.exp(-10 * delta);
    } else {
      let nextY = car.current.position.y;
      if (roadHit) {
        const targetHoverY = roadHit.point.y + HOVER_HEIGHT;
        nextY = THREE.MathUtils.lerp(nextY, targetHoverY, 1 - Math.exp(-5 * delta));
        if (roadHit.face) {
          surfaceNormal.copy(roadHit.face.normal).transformDirection(roadHit.object.matrixWorld).normalize();
          // Some road meshes have reversed triangle winding. Always use the
          // upward hemisphere and ignore wall-like normals so the orientation
          // basis can never flip by 180 degrees.
          if (surfaceNormal.y < 0) surfaceNormal.negate();
          if (surfaceNormal.y >= 0.55) {
            normal.lerp(surfaceNormal, 1 - Math.exp(-6 * delta)).normalize();
          }
        }
      } else {
        normal.lerp(THREE.Object3D.DEFAULT_UP, 1 - Math.exp(-4 * delta)).normalize();
      }
      // Horizontal flight never depends on road contact.
      car.current.position.set(candidate.x, nextY, candidate.z);
    }

    // Hard safety boundary: keep the complete drone model inside the city
    // while allowing it to slide along the edge and steer back inward.
    car.current.position.x = THREE.MathUtils.clamp(car.current.position.x, world.bounds.min.x + CITY_BOUNDARY_MARGIN, world.bounds.max.x - CITY_BOUNDARY_MARGIN);
    car.current.position.z = THREE.MathUtils.clamp(car.current.position.z, world.bounds.min.z + CITY_BOUNDARY_MARGIN, world.bounds.max.z - CITY_BOUNDARY_MARGIN);

    const profileDx = car.current.position.x - world.spawn.encounter.position.x;
    const profileDz = car.current.position.z - world.spawn.encounter.position.z;
    const isProfileNearby = profileDx * profileDx + profileDz * profileDz < 2.5 * 2.5;
    if (isProfileNearby !== profileNearby.current) {
      profileNearby.current = isProfileNearby;
      onProfileProximity?.(isProfileNearby);
    }
    const experienceDx = car.current.position.x - world.spawn.experience.position.x;
    const experienceDz = car.current.position.z - world.spawn.experience.position.z;
    const isExperienceNearby = experienceDx * experienceDx + experienceDz * experienceDz < 2.8 * 2.8;
    if (isExperienceNearby !== experienceNearby.current) {
      experienceNearby.current = isExperienceNearby;
      onExperienceProximity?.(isExperienceNearby);
    }

    if (normal.y < 0.55) normal.lerp(THREE.Object3D.DEFAULT_UP, 1 - Math.exp(-10 * delta)).normalize();
    zAxis.copy(forward).projectOnPlane(normal);
    if (zAxis.lengthSq() < 0.0001) zAxis.copy(forward);
    zAxis.normalize().negate();
    xAxis.crossVectors(normal, zAxis).normalize();
    matrix.makeBasis(xAxis, normal, zAxis);
    targetQuaternion.setFromRotationMatrix(matrix);
    car.current.quaternion.rotateTowards(targetQuaternion, 4.5 * delta);

    // Keep smooth banking only; speed changes must not pitch or buck the drone.
    if (bodyVisual.current) {
      bodyVisual.current.position.y = 0;
      const rollTarget = THREE.MathUtils.clamp(-steering.current * Math.abs(speed.current) * 0.018, -0.14, 0.14);
      bodyVisual.current.rotation.x = THREE.MathUtils.lerp(bodyVisual.current.rotation.x, 0, 1 - Math.exp(-7 * delta));
      bodyVisual.current.rotation.z = THREE.MathUtils.lerp(bodyVisual.current.rotation.z, rollTarget, 1 - Math.exp(-8 * delta));
    }

    // A standard chase camera: free-look briefly, then settle behind the car.
    if (performance.now() - lastLookInput.current > 1200) {
      lookYaw.current = THREE.MathUtils.lerp(lookYaw.current, 0, 1 - Math.exp(-2.8 * delta));
      lookPitch.current = THREE.MathUtils.lerp(lookPitch.current, 0.18, 1 - Math.exp(-2.8 * delta));
    }
    const viewHeading = heading.current + lookYaw.current;
    viewDirection.set(Math.sin(viewHeading), 0, -Math.cos(viewHeading));
    cameraGoal.copy(car.current.position).addScaledVector(viewDirection, -3.6);
    cameraGoal.y += 1.45 + lookPitch.current * 1.5;
    cameraTarget.copy(car.current.position).addScaledVector(viewDirection, 2.2);
    cameraTarget.y += 0.38 + lookPitch.current * 0.8;

    // Keep the drone visible beneath bridges and inside tunnels.
    cameraOrigin.copy(car.current.position);
    cameraOrigin.y += 0.32;
    cameraVector.subVectors(cameraGoal, cameraOrigin);
    const desiredCameraDistance = cameraVector.length();
    cameraVector.normalize();
    cameraRay.set(cameraOrigin, cameraVector);
    cameraRay.far = desiredCameraDistance;
    cameraObstacles.current.length = 0;
    for (const item of world.colliders) {
      if (cameraRay.ray.intersectsBox(item.box)) cameraObstacles.current.push(item.mesh);
    }
    const cameraBlocker = cameraObstacles.current.length > 0 && cameraRay.intersectObjects(cameraObstacles.current, false)[0];
    const clearDistance = cameraBlocker && cameraBlocker.distance < desiredCameraDistance
      ? Math.max(0.55, cameraBlocker.distance - 0.14)
      : desiredCameraDistance;
    cameraDistance.current = THREE.MathUtils.lerp(cameraDistance.current, clearDistance, 1 - Math.exp(-6 * delta));
    cameraGoal.copy(cameraOrigin).addScaledVector(cameraVector, Math.min(desiredCameraDistance, cameraDistance.current));
    camera.position.lerp(cameraGoal, 1 - Math.exp(-7 * delta));
    camera.lookAt(cameraTarget);

    const now = performance.now();
    if (now - lastTelemetry.current > 90) {
      lastTelemetry.current = now;
      onTelemetry?.({ speed: Math.round(Math.abs(speed.current) * 3.6), reverse: speed.current < -0.1 });
    }
  });

  return <group ref={car}>{quality.contactShadows && <ContactShadows position={[0, -HOVER_HEIGHT + 0.015, 0]} opacity={0.55} scale={2.25} blur={1.8} far={1.6} resolution={quality.shadowMapSize >= 1024 ? 512 : 256} color="#020609" frames={1} />}<group ref={bodyVisual}><HoverBike /></group></group>;
}

function GameWorld(props) {
  const worldRef = useRef(null);
  const setWorld = (value) => { worldRef.current = value; };
  return <Suspense fallback={<Loader />}><City onReady={setWorld} quality={props.quality} /><VehicleController worldRef={worldRef} {...props} /></Suspense>;
}

function CanvasRuntime({ onContextLost, onContextRestored }) {
  const { gl } = useThree();
  const lastLog = useRef(0);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event) => {
      event.preventDefault();
      console.warn("WebGL context lost.");
      onContextLost?.();
    };
    const handleRestored = () => {
      console.info("WebGL context restored.");
      onContextRestored?.();
    };
    canvas.addEventListener("webglcontextlost", handleLost, false);
    canvas.addEventListener("webglcontextrestored", handleRestored, false);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
    };
  }, [gl, onContextLost, onContextRestored]);

  useFrame(() => {
    if (process.env.NODE_ENV !== "development") return;
    const now = performance.now();
    if (now - lastLog.current < 5000) return;
    lastLog.current = now;
    console.debug("Renderer info", {
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
    });
  });

  return null;
}

export default function HighwayScene(props) {
  const quality = props.quality || { dpr: [1, 1.35], antialias: true, shadows: true, contactShadows: true, shadowMapSize: 1024 };
  return <div className="absolute inset-0"><KeyboardControls map={keyMap}><Canvas shadows={quality.shadows} dpr={quality.dpr} camera={{ position: [0, 5, 12], fov: 58, near: 0.08, far: 280 }} gl={{ alpha: true, antialias: quality.antialias, powerPreference: "high-performance", preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: false }} onCreated={({ gl }) => { gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatio || 1.35)); }}><CanvasRuntime onContextLost={props.onContextLost} onContextRestored={props.onContextRestored} /><color attach="background" args={["#071821"]} /><fog attach="fog" args={["#071821", 85, 210]} /><ambientLight intensity={0.62} color="#b9f5f1" /><hemisphereLight args={["#78d8df", "#071014", 1.25]} />{quality.shadows && <directionalLight castShadow position={[25, 45, 20]} intensity={2.8} color="#d9fffb" shadow-mapSize={[quality.shadowMapSize, quality.shadowMapSize]} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={1} shadow-camera-far={110} shadow-bias={-0.0003} shadow-normalBias={0.025} />}<directionalLight position={[-30, 25, -35]} intensity={quality.shadows ? 0.55 : 0.35} color="#7c5cff" /><GameWorld {...props} quality={quality} /></Canvas></KeyboardControls></div>;
}

useGLTF.preload("/models/neighbourhood_city_modular_lowpoly.glb");

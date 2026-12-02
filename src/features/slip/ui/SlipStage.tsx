import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { FormDraft, SlipPlan, SlipSimulation } from "@/shared/types";
import { latheProfile } from "@/features/form";
import {
  buildBeadPaths,
  buildHoles,
  buildPuddles,
  variableTube,
  type BeadPath,
} from "../lib/sceneParts";

interface Props {
  form: FormDraft;
  plan: SlipPlan;
  sim: SlipSimulation;
  vesselColor: string;
  /** 仅展示到第几笔之后，用于回看细孔闭合 */
  afterOrder?: number;
  showWetEdge?: boolean;
  showNominal?: boolean;
  shrinkage?: number;
}

function addBead(
  group: THREE.Group,
  path: BeadPath,
  showWetEdge: boolean,
  showNominal: boolean,
): THREE.BufferGeometry[] {
  const geometries: THREE.BufferGeometry[] = [];
  const actual = path.actual.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  const tube = variableTube(actual, path.beadRadius);
  const tubeMaterial = new THREE.MeshPhysicalMaterial({
    color: path.color,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  group.add(new THREE.Mesh(tube, tubeMaterial));
  geometries.push(tube);

  if (showWetEdge) {
    const haloGeo = variableTube(actual, path.wetRadius.map((r) => r * 0.62), 8);
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: path.color,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    group.add(halo);
    geometries.push(haloGeo);
  }
  if (showNominal) {
    const nominalGeo = new THREE.BufferGeometry().setFromPoints(
      path.nominal.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    );
    const nominal = new THREE.Line(
      nominalGeo,
      new THREE.LineDashedMaterial({
        color: "#c9c2b2",
        dashSize: 3,
        gapSize: 2.4,
      }),
    );
    nominal.computeLineDistances();
    group.add(nominal);
    geometries.push(nominalGeo);
  }
  return geometries;
}

export function SlipStage({
  form,
  plan,
  sim,
  vesselColor,
  afterOrder,
  showWetEdge = true,
  showNominal = true,
  shrinkage = 0,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setUnavailable(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 1, 3000);
    camera.position.set(250, 190, 380);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, form.height * 0.44, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 160;
    controls.maxDistance = 760;
    controls.maxPolarAngle = Math.PI * 0.52;

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = (plan.settings.tiltDeg * Math.PI) / 180;
    scene.add(tiltGroup);

    const vesselGeo = new THREE.LatheGeometry(
      latheProfile(form, shrinkage).map(([x, y]) => new THREE.Vector2(x, y)),
      112,
    );
    const vessel = new THREE.Mesh(
      vesselGeo,
      new THREE.MeshPhysicalMaterial({
        color: vesselColor,
        roughness: 0.55,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    vessel.castShadow = true;
    vessel.receiveShadow = true;
    tiltGroup.add(vessel);

    const allPaths = buildBeadPaths(form, plan, sim, shrinkage);
    const visibleOrders = new Set(
      plan.strokes
        .filter((s) => afterOrder === undefined || s.order <= afterOrder)
        .map((s) => s.id),
    );
    for (const path of allPaths) {
      if (!visibleOrders.has(path.strokeId)) continue;
      addBead(tiltGroup, path, showWetEdge, showNominal);
    }

    // 交叉积液
    for (const puddle of buildPuddles(form, sim, shrinkage)) {
      if (afterOrder !== undefined && puddle.topOrder > afterOrder) continue;
      const geo = new THREE.CylinderGeometry(
        puddle.radius,
        puddle.radius * 0.92,
        Math.max(0.5, puddle.height),
        24,
      );
      const mesh = new THREE.Mesh(
        geo,
        new THREE.MeshPhysicalMaterial({
          color: puddle.conflict ? "#c0492f" : "#8d5738",
          roughness: 0.35,
          clearcoat: 0.55,
          transparent: true,
          opacity: puddle.conflict ? 0.92 : 0.85,
        }),
      );
      mesh.position.copy(
        new THREE.Vector3(
          puddle.position.x,
          puddle.position.y,
          puddle.position.z,
        ),
      );
      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(
          puddle.normal.x,
          puddle.normal.y,
          puddle.normal.z,
        ).normalize(),
      );
      tiltGroup.add(mesh);
    }

    // 细孔：深色孔口 + 状态色圆环
    for (const marker of buildHoles(form, plan, sim, afterOrder, shrinkage)) {
      const ringColor =
        marker.status === "sealed"
          ? "#c0492f"
          : marker.status === "threatened"
            ? "#d19a3a"
            : "#4f8a7d";
      const discGeo = new THREE.CircleGeometry(marker.radiusMm, 22);
      const disc = new THREE.Mesh(
        discGeo,
        new THREE.MeshBasicMaterial({ color: "#3a3128" }),
      );
      disc.position.copy(
        new THREE.Vector3(
          marker.position.x,
          marker.position.y,
          marker.position.z,
        ),
      );
      disc.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        new THREE.Vector3(
          marker.normal.x,
          marker.normal.y,
          marker.normal.z,
        ).normalize(),
      );
      tiltGroup.add(disc);
      const ringGeo = new THREE.TorusGeometry(marker.radiusMm * 1.08, 0.35, 8, 26);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: ringColor }),
      );
      ring.position.copy(disc.position);
      ring.quaternion.copy(disc.quaternion);
      tiltGroup.add(ring);
    }

    scene.add(new THREE.HemisphereLight("#fff8e9", "#8d8878", 3));
    const light = new THREE.DirectionalLight("#fff5df", 3.4);
    light.position.set(-170, 340, 220);
    light.castShadow = true;
    scene.add(light);
    const rim = new THREE.DirectionalLight("#cbe2e6", 1.8);
    rim.position.set(160, 170, -160);
    scene.add(rim);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(100, 102, 9, 96),
      new THREE.MeshStandardMaterial({ color: "#ded6c8", roughness: 0.95 }),
    );
    pedestal.position.y = -5;
    scene.add(pedestal);

    const resize = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    let frame = 0;
    const render = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      // 逐笔回看会频繁重建场景，统一释放所有几何与材质，避免 GPU 资源泄漏
      scene.traverse((obj) => {
        const maybeMesh = obj as THREE.Mesh;
        if (maybeMesh.geometry) maybeMesh.geometry.dispose();
        const mat = (maybeMesh as THREE.Mesh).material as
          | THREE.Material
          | THREE.Material[]
          | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [
    form,
    plan,
    sim,
    vesselColor,
    afterOrder,
    showWetEdge,
    showNominal,
    shrinkage,
  ]);

  return (
    <div
      ref={host}
      className="vessel-scene"
      role="img"
      aria-label="沥浆凸线在曲面器壁上的三维预览，含实际落点、湿边与细孔状态"
    >
      {unavailable && (
        <p className="scene-error">
          此设备未启用 WebGL。仍可使用展开图、参数与走壶步骤。
        </p>
      )}
    </div>
  );
}

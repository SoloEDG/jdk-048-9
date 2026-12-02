import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { FormDraft, SlipPlan, SlipSimulation } from "@/shared/types";
import { latheProfile, radiusAt } from "../lib/geometry";
import { buildBeadPaths, buildHoles, variableTube } from "@/features/slip";
interface Props {
  form: FormDraft;
  color: string;
  shrinkage?: number;
  distortion?: number;
  cracking?: number;
  flow?: number;
  compact?: boolean;
  /** 已确认并入器形的沥浆凸线 */
  slipPlan?: SlipPlan;
  slipSim?: SlipSimulation;
}
export function VesselScene({
  form,
  color,
  shrinkage = 0,
  distortion = 0,
  cracking = 0,
  flow = 0,
  compact = false,
  slipPlan,
  slipSim,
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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 1, 3000);
    camera.position.set(280, 205, 400);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, form.height * 0.42, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 180;
    controls.maxDistance = 750;
    controls.maxPolarAngle = Math.PI * 0.49;
    const material = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.26,
      metalness: 0,
      clearcoat: 0.68,
      clearcoatRoughness: 0.18,
      side: THREE.DoubleSide,
    });
    const geometry = new THREE.LatheGeometry(
      latheProfile(form, shrinkage, distortion).map(
        ([x, y]) => new THREE.Vector2(x, y),
      ),
      112,
    );
    const vessel = new THREE.Mesh(geometry, material);
    vessel.castShadow = true;
    vessel.receiveShadow = true;
    scene.add(vessel);

    // 已确认的沥浆凸线是器形的一部分：随器身一起收缩，不是平面花纹
    const slipGeometries: THREE.BufferGeometry[] = [];
    if (slipPlan && slipSim) {
      for (const path of buildBeadPaths(form, slipPlan, slipSim, shrinkage)) {
        const points = path.actual.map(
          (p) => new THREE.Vector3(p.x, p.y, p.z),
        );
        const beadGeo = variableTube(points, path.beadRadius);
        const bead = new THREE.Mesh(
          beadGeo,
          new THREE.MeshPhysicalMaterial({
            color: path.color,
            roughness: 0.4,
            clearcoat: 0.4,
            clearcoatRoughness: 0.3,
          }),
        );
        bead.castShadow = true;
        scene.add(bead);
        slipGeometries.push(beadGeo);
      }
      for (const marker of buildHoles(form, slipPlan, slipSim, undefined, shrinkage)) {
        const n = new THREE.Vector3(
          marker.normal.x,
          marker.normal.y,
          marker.normal.z,
        ).normalize();
        const discGeo = new THREE.CircleGeometry(marker.radiusMm, 20);
        const disc = new THREE.Mesh(
          discGeo,
          new THREE.MeshBasicMaterial({ color: "#3a3128" }),
        );
        disc.position.set(
          marker.position.x,
          marker.position.y,
          marker.position.z,
        );
        disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        scene.add(disc);
        slipGeometries.push(discGeo);
      }
    }
    const lines: THREE.Line[] = [];
    const scale = 1 - shrinkage;
    // Defect marks follow the fired surface; identical inputs yield identical marks.
    const crackMaterial = new THREE.LineBasicMaterial({
      color: "#473e33",
      transparent: true,
      opacity: 0.65,
    });
    for (let k = 0; k < Math.floor(cracking * 22); k++) {
      const vertices = [];
      const angle = k * 2.3999;
      for (let j = 0; j < 15; j++) {
        const h = Math.min(0.96, 0.12 + (k % 5) * 0.13 + j * 0.017);
        const theta = angle + Math.sin(j * 1.7 + k) * 0.025;
        const r =
          radiusAt(form, h) * scale * (1 + distortion * Math.sin(h * Math.PI)) +
          0.25;
        vertices.push(
          new THREE.Vector3(
            Math.sin(theta) * r,
            h * form.height * scale,
            Math.cos(theta) * r,
          ),
        );
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(vertices),
        crackMaterial,
      );
      scene.add(line);
      lines.push(line);
    }
    const dripMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(0.65),
      transparent: true,
      opacity: 0.65,
    });
    for (let k = 0; k < Math.floor(flow * 16); k++) {
      const vertices = [];
      for (let j = 0; j < 28; j++) {
        const h = 0.8 - j * (0.008 + flow * 0.009);
        const theta = k * 2.3999 + Math.sin(j / 6) * 0.02;
        const r =
          radiusAt(form, h) * scale * (1 + distortion * Math.sin(h * Math.PI)) +
          0.5;
        vertices.push(
          new THREE.Vector3(
            Math.sin(theta) * r,
            h * form.height * scale,
            Math.cos(theta) * r,
          ),
        );
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(vertices),
        dripMaterial,
      );
      scene.add(line);
      lines.push(line);
    }
    scene.add(new THREE.HemisphereLight("#fff8e9", "#8d8878", 3));
    const light = new THREE.DirectionalLight("#fff5df", 4);
    light.position.set(-180, 350, 220);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.camera.left = -250;
    light.shadow.camera.right = 250;
    light.shadow.camera.top = 250;
    light.shadow.camera.bottom = -250;
    scene.add(light);
    const rim = new THREE.DirectionalLight("#cbe2e6", 2);
    rim.position.set(150, 180, -150);
    scene.add(rim);
    const pedestalGeometry = new THREE.CylinderGeometry(100, 102, 9, 96);
    const pedestalMaterial = new THREE.MeshStandardMaterial({
      color: "#ded6c8",
      roughness: 0.95,
    });
    const pedestal = new THREE.Mesh(pedestalGeometry, pedestalMaterial);
    pedestal.position.y = -5;
    pedestal.receiveShadow = true;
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
      geometry.dispose();
      material.dispose();
      pedestalGeometry.dispose();
      pedestalMaterial.dispose();
      lines.forEach((line) => line.geometry.dispose());
      crackMaterial.dispose();
      dripMaterial.dispose();
      slipGeometries.forEach((g) => g.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [
    form,
    color,
    shrinkage,
    distortion,
    cracking,
    flow,
    slipPlan,
    slipSim,
  ]);
  return (
    <div
      ref={host}
      className={`vessel-scene ${compact ? "compact" : ""}`}
      role="img"
      aria-label="可拖动旋转的陶瓷三维预览"
    >
      {unavailable && (
        <p className="scene-error">
          此设备未启用 WebGL。仍可使用剖面、参数与烧成记录。
        </p>
      )}
    </div>
  );
}

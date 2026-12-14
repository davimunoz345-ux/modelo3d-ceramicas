import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import Superficie, { Lisa } from './Superficie.jsx';
import Aberturas from './Aberturas.jsx';
import Muebles from './Muebles.jsx';
import { crearMuebles, HABITACIONES } from '../lib/habitaciones.js';
import { useStore } from '../store/useStore.js';
import { useMaterial } from '../store/useCatalogo.js';
import { useDebounced } from '../lib/useDebounced.js';

function Pared({
  id,
  largo,
  alto,
  position,
  rotY,
  material,
  revestida,
  juntaDeb,
  giro,
  aberturas,
  original,
}) {
  const zocalo = useStore((s) => s.zocalo);
  const pintura = useStore((s) => s.pintura);
  const enchape = useStore((s) => s.enchape);
  const z = Math.min(zocalo.cm / 100, alto - 0.02);
  const he = enchape.completo ? alto : Math.min(Math.max(enchape.m, z + 0.05), alto);
  const tramos = [];
  if (z > 0.001) tramos.push({ y0: 0, y1: z, tipo: 'zocalo' });
  if (revestida && material && !original) {
    tramos.push({ y0: z, y1: he, tipo: 'ceramica' });
    if (he < alto - 0.001) tramos.push({ y0: he, y1: alto, tipo: 'pintura' });
  } else {
    tramos.push({ y0: z, y1: alto, tipo: 'pintura' });
  }
  const interior = id === 'frente' ? -1 : 1;

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {tramos.map((tramo) => {
        const h = tramo.y1 - tramo.y0;
        const pos = [0, (tramo.y0 + tramo.y1) / 2, 0];
        if (tramo.tipo === 'ceramica') {
          return <Superficie key={`${id}-c`} material={material} ancho={largo} alto={h} position={pos} side={THREE.DoubleSide} giro={giro} junta={juntaDeb} />;
        }
        return <Lisa key={`${id}-${tramo.tipo}`} ancho={largo} alto={h} position={pos} side={THREE.DoubleSide}
          color={tramo.tipo === 'zocalo' ? zocalo.color : pintura} texturaPbr={tramo.tipo === 'pintura' && !original} />;
      })}
      <Aberturas aberturas={aberturas} pared={id} interior={interior} />
    </group>
  );
}

function Controles({ ancho, largo, alto, vista }) {
  const controls = useRef(null);
  const { camera, invalidate } = useThree();

  useEffect(() => {
    const control = controls.current;
    if (!control) return;
    const objetivo = new THREE.Vector3(0, alto * 0.4, 0);
    let posicion;
    if (vista === 'frontal') {
      objetivo.set(0, alto * 0.52, -largo / 2);
      posicion = new THREE.Vector3(0, alto * 0.55, largo / 2 + 1.4);
    } else if (vista === 'cenital') {
      objetivo.set(0, 0, 0);
      posicion = new THREE.Vector3(0, Math.max(ancho, largo) * 1.7 + alto, 0);
      camera.up.set(0, 0, -1);
    } else {
      const d = (ancho + largo) * 0.65 + 1.4;
      posicion = new THREE.Vector3(d * 0.55, objetivo.y + d * 0.75, d * 0.7);
      camera.up.set(0, 1, 0);
    }
    camera.position.copy(posicion);
    camera.lookAt(objetivo);
    control.target.copy(objetivo);
    control.update();
    invalidate();
  }, [ancho, largo, alto, vista, camera, invalidate]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={false}
      minDistance={1.2}
      maxDistance={35}
      minPolarAngle={vista === 'cenital' ? 0 : 0.08}
      maxPolarAngle={vista === 'cenital' ? 0.15 : Math.PI / 2 - 0.03}
      minAzimuthAngle={vista === 'frontal' ? -0.18 : -Infinity}
      maxAzimuthAngle={vista === 'frontal' ? 0.18 : Infinity}
    />
  );
}

export default function Cuarto() {
  const room = useStore((s) => s.room);
  const presetId = useStore((s) => s.habitacionId);
  const ambiente = useStore((s) => s.ambiente);
  const vista = useStore((s) => s.vista);
  const junta = useStore((s) => s.junta);
  const revestidas = useStore((s) => s.revestidas);
  const aberturas = useStore((s) => s.aberturas);
  const iluminacion = useStore((s) => s.iluminacion);
  const compararOriginal = useStore((s) => s.compararOriginal);
  const giroPiso = useStore((s) => s.giroPiso);
  const giroPared = useStore((s) => s.giroPared);
  const pisoElegido = useMaterial(useStore((s) => s.pisoId));
  const paredElegida = useMaterial(useStore((s) => s.paredId));
  const piso = compararOriginal ? null : pisoElegido;
  const pared = compararOriginal ? null : paredElegida;
  const juntaDeb = useDebounced(junta, 120);
  const { ancho, largo, alto } = room;
  const preset = HABITACIONES[presetId];
  const variante = preset ? Number(preset.id.slice(-1)) - 1 : 1;
  const muebles = crearMuebles(ambiente, ancho, largo, variante, preset?.ventana, preset?.ventanas[0]?.offset);

  const ladosVisibles = useMemo(() => (
    vista === 'frontal' ? ['fondo'] : vista === 'cenital' ? [] : ['fondo', 'izquierda']
  ), [vista]);
  const paredes = [
    { id: 'fondo', largo: ancho, position: [0, 0, -largo / 2], rotY: 0 },
    { id: 'izquierda', largo, position: [-ancho / 2, 0, 0], rotY: Math.PI / 2 },
    { id: 'derecha', largo, position: [ancho / 2, 0, 0], rotY: -Math.PI / 2 },
    { id: 'frente', largo: ancho, position: [0, 0, largo / 2], rotY: Math.PI },
  ];

  const dia = iluminacion === 'dia';
  return (
    <>
      <color attach="background" args={[dia ? '#e9e2d7' : '#1a2233']} />
      <hemisphereLight args={[dia ? '#fffaf0' : '#9eb6e2', dia ? '#aaa49a' : '#20283b', dia ? 1.05 : 0.32]} />
      <directionalLight
        castShadow
        position={[ancho * 0.8, alto * 2.2, largo * 0.7]}
        intensity={dia ? 2 : 0.35}
        color={dia ? '#fff8f0' : '#9fb9ef'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.1}
        shadow-camera-far={40}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.00015}
      />
      {!dia && <pointLight position={[0, alto - 0.15, 0]} intensity={1.5} color="#f4c985" distance={12} decay={2} />}

      <mesh position={[0, -0.052, 0]} receiveShadow castShadow>
        <boxGeometry args={[ancho + 0.08, 0.1, largo + 0.08]} />
        <meshStandardMaterial color={compararOriginal ? '#c2b9a9' : '#928575'} roughness={0.9} />
      </mesh>
      {piso
        ? <Superficie material={piso} ancho={ancho} alto={largo} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} side={THREE.DoubleSide} giro={giroPiso} junta={juntaDeb} />
        : <Lisa ancho={ancho} alto={largo} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} color={compararOriginal ? '#cfc6b4' : '#d0c5b5'} side={THREE.DoubleSide} rugosidad={0.82} />}

      {paredes.filter((paredConfig) => ladosVisibles.includes(paredConfig.id)).map((paredConfig) => (
        <Pared key={paredConfig.id} {...paredConfig} alto={alto} material={pared} revestida={revestidas[paredConfig.id]}
          juntaDeb={juntaDeb} giro={giroPared} aberturas={aberturas} original={compararOriginal} />
      ))}
      <Muebles muebles={muebles} />
      <Controles ancho={ancho} largo={largo} alto={alto} vista={vista} />
    </>
  );
}

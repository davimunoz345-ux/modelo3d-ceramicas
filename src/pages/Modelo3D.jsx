import { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Link } from 'react-router-dom';
import Cuarto from '../components/Cuarto.jsx';
import PanelMateriales from '../components/PanelMateriales.jsx';
import PanelControles from '../components/PanelControles.jsx';
import SelectorHabitacion from '../components/SelectorHabitacion.jsx';
import Plano2D from '../components/Plano2D.jsx';
import PaletaMateriales from '../components/PaletaMateriales.jsx';
import CombinacionesSugeridas from '../components/CombinacionesSugeridas.jsx';
import SeccionCotizacion from '../components/SeccionCotizacion.jsx';
import { HABITACIONES } from '../lib/habitaciones.js';
import { generarConcepto } from '../lib/conceptoDiseno.js';
import { useStore } from '../store/useStore.js';
import { useMaterial } from '../store/useCatalogo.js';
import { etiquetaMedida } from '../lib/medidas.js';
import { calcularInforme } from '../lib/calculos.js';

const TABS = [
  ['espacio', 'Espacio'],
  ['dibujo', 'Dibujo'],
  ['plano', 'Plano 2D'],
  ['paleta', 'Paleta'],
  ['combinaciones', 'Combinaciones'],
  ['cotizacion', 'Cotización'],
];

const numero = (value) => Number(value || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dinero = (value) => `S/ ${numero(value)}`;

function EncabezadoSeccion({ etiqueta, titulo, descripcion }) {
  return (
    <header className="board-section-header">
      <div className="section-eyebrow">{etiqueta}</div>
      <h2 className="board-section-title">{titulo}</h2>
      {descripcion && <p className="board-copy">{descripcion}</p>}
    </header>
  );
}

function desplazarA(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function Modelo3D() {
  const ctx = useRef(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [aviso, setAviso] = useState('');
  const s = useStore();
  const { room } = s;
  const setCaptura = useStore((state) => state.setCaptura);
  const piso = useMaterial(s.pisoId);
  const pared = useMaterial(s.paredId);
  const preset = HABITACIONES[s.habitacionId];
  const informe = useMemo(() => calcularInforme({
    room, piso, pared, revestidas: s.revestidas, zocalo: s.zocalo, enchape: s.enchape,
    aberturas: s.aberturas, calc: s.calc, junta: s.junta,
  }), [room, piso, pared, s.revestidas, s.zocalo, s.enchape, s.aberturas, s.calc, s.junta]);
  const areaParedNeta = informe.superficies.find((superficie) => superficie.tipoSuperficie === 'pared')?.areaNetaM2 || 0;
  const anchoEscena = Math.max(room.ancho, 0.1);
  const largoEscena = Math.max(room.largo, 0.1);
  const altoEscena = Math.max(room.alto, 0.1);
  const distancia = (anchoEscena + largoEscena) * 0.55;
  const camara = { position: [(distancia + 1) * 1.2, altoEscena * 1.2 + 1.2, (distancia + 1.6) * 1.2], fov: 42, near: 0.05, far: 200 };
  const concepto = generarConcepto(s.ambiente, preset, piso, pared);

  const capturar = () => {
    if (!ctx.current) throw new Error('La vista 3D aún no está lista para capturar.');
    const { gl, scene, camera } = ctx.current;
    gl.render(scene, camera);
    const imagen = gl.domElement.toDataURL('image/jpeg', 0.9);
    setCaptura(imagen);
    setAviso('Vista guardada para la cotización.');
    window.setTimeout(() => setAviso(''), 3500);
    return imagen;
  };

  return (
    <div className="board-page">
      <div className="board-shell">
        <header className="board-hero">
          <div className="board-hero-mark">E&amp;K Rojitas · Propuesta de interiores</div>
          <h1 className="board-hero-title">Diseño de tu espacio</h1>
          <p className="board-hero-copy">
            Una lámina interactiva para explorar acabados, medidas y costos. Elige un ambiente,
            prueba los materiales y guarda tu propuesta para cotizar.
          </p>
        </header>
      </div>

      <nav className="board-anchor-nav board-shell" aria-label="Secciones de la propuesta">
        {TABS.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={(event) => { event.preventDefault(); desplazarA(id); }}>{label}</a>
        ))}
      </nav>

      <main className="board-shell">
        <section id="espacio" className="board-section">
          <SelectorHabitacion />
        </section>

        <section id="dibujo" className="board-section">
          <EncabezadoSeccion
            etiqueta="02 · Drawings"
            titulo="Visualiza el diseño"
            descripcion="Acabados aplicados en una vista axonométrica estática, con iluminación y cámara ajustables."
          />
          <div className="drawing-layout">
            <div className="drawing-stage">
              <Canvas
                frameloop="demand"
                dpr={[1, 1.5]}
                shadows
                camera={camara}
                gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, outputColorSpace: THREE.SRGBColorSpace }}
                onCreated={(state) => {
                  ctx.current = state;
                  state.gl.shadowMap.enabled = true;
                  state.gl.shadowMap.type = THREE.PCFSoftShadowMap;
                  setCanvasReady(true);
                }}
              >
                <Suspense fallback={null}><Cuarto /></Suspense>
              </Canvas>
              {!canvasReady && <div className="stage-skeleton" role="status">Preparando visualización 3D…</div>}
              <div className="drawing-tools" role="group" aria-label="Vistas del modelo">
                {[
                  ['axo', 'Axonométrica 3D'],
                  ['frontal', 'Pared frontal'],
                  ['cenital', 'Cenital piso'],
                ].map(([vista, texto]) => (
                  <button key={vista} type="button" aria-pressed={s.vista === vista} onClick={() => s.setVista(vista)}>{texto}</button>
                ))}
              </div>
              <div className="stage-actions">
                <button type="button" className="btn" title="Luz de día aproximada a 5500 K" onClick={() => s.setIluminacion(s.iluminacion === 'dia' ? 'noche' : 'dia')}>
                  {s.iluminacion === 'dia' ? 'Día · 5500 K' : 'Noche'}
                </button>
                <button type="button" className="btn" aria-label="Comparar con original" aria-pressed={s.compararOriginal} onClick={() => s.setCompararOriginal(!s.compararOriginal)}>
                  {s.compararOriginal ? 'Ver propuesta' : 'Comparar'}
                </button>
              </div>
              <div className="drawing-labels">
                <div className="drawing-label"><strong>Piso seleccionado</strong>{piso ? `${piso.nombre} · ${etiquetaMedida(piso)}` : 'Sin selección'}</div>
                <div className="drawing-label"><strong>Pared seleccionada</strong>{pared ? `${pared.nombre} · ${etiquetaMedida(pared)}` : 'Sin selección'}</div>
              </div>
              <div className="drawing-area">
                <strong>ÁREA NETA</strong><br />
                Piso · {numero(informe.areaPisoM2)} m²<br />
                Pared revestida · {numero(areaParedNeta)} m²
              </div>
              {aviso && <div role="status" className="stage-toast">{aviso}</div>}
            </div>
            <PanelMateriales />
          </div>
          <details className="stage-settings">
            <summary>Medidas, revestimientos y detalles de instalación</summary>
            <div className="stage-settings-content"><PanelControles /></div>
          </details>
          <div className="model-shortcuts">
            <button type="button" className="btn" onClick={() => capturar()}>Guardar vista</button>
            <Link className="btn" to="/costos">Abrir calculadora</Link>
            <button type="button" className="btn btn-primario" onClick={() => desplazarA('cotizacion')}>Preparar cotización</button>
          </div>
        </section>

        <section id="plano" className="board-section">
          <EncabezadoSeccion
            etiqueta="03 · Floor plan"
            titulo="Plano 2D"
            descripcion={`Planta esquemática de ${room.largo.toFixed(2)} × ${room.ancho.toFixed(2)} m, con vanos y mobiliario del espacio elegido.`}
          />
          <Plano2D />
        </section>

        <section id="paleta" className="board-section">
          <EncabezadoSeccion
            etiqueta="04 · Material selection"
            titulo="Paleta de materiales"
            descripcion="Tonos tomados de los colores base de los productos seleccionados."
          />
          <PaletaMateriales />
        </section>

        <section id="combinaciones" className="board-section">
          <EncabezadoSeccion
            etiqueta="05 · Curated combinations"
            titulo="Combinaciones sugeridas"
            descripcion="Tres propuestas filtradas por ambiente y clasificadas por precio, con un puntaje transparente de armonía."
          />
          <CombinacionesSugeridas />
        </section>

        <section id="cotizacion" className="board-section">
          <EncabezadoSeccion
            etiqueta="06 · Project estimate"
            titulo="Cotización"
            descripcion="Prepara un presupuesto en PDF con la habitación y los acabados seleccionados."
          />
          <SeccionCotizacion capturar={capturar} />
        </section>

        <section id="concepto" className="board-section">
          <div className="concept-card">
            <div>
              <div className="section-eyebrow">Design concept</div>
              <h2 className="concept-title">Concepto de diseño</h2>
              <p className="concept-copy">{concepto}</p>
            </div>
            <div className="concept-signature" aria-label="E y K Rojitas">E&amp;K<br />ROJITAS</div>
          </div>
        </section>
        <footer className="board-footer">E&amp;K Rojitas · Propuesta referencial de acabados. Las medidas y precios deben confirmarse en tienda.</footer>
      </main>
    </div>
  );
}

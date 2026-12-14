import { useEffect, useState } from 'react';
import { AREA_PISO_PRESET, PRESETS_POR_AMBIENTE, TIPOS_HABITACION } from '../lib/habitaciones.js';
import { useStore } from '../store/useStore.js';

const numero = (valor) => valor.toLocaleString('es-PE', { maximumFractionDigits: 2 });

function MiniPlano({ preset }) {
  const colores = ['#e5d7c6', '#d7d1c7', '#dce4d8'];
  return (
    <svg viewBox="0 0 100 76" role="img" aria-label={`Plano de ${preset.nombre}`}>
      <rect x="11" y="9" width="78" height="58" rx="3" fill="#fbf8f3" stroke="#796b5b" strokeWidth="2" />
      {preset.muebles.map((mueble, index) => {
        const ancho = Math.max(5, Math.min(42, (mueble.ancho / preset.ancho) * 76));
        const alto = Math.max(4, Math.min(32, (mueble.fondo / preset.largo) * 56));
        const x = Math.max(13, Math.min(87 - ancho, 50 + (mueble.x / preset.ancho) * 76 - ancho / 2));
        const y = Math.max(11, Math.min(65 - alto, 38 + (mueble.z / preset.largo) * 56 - alto / 2));
        return <rect key={`${mueble.tipo}-${index}`} x={x} y={y} width={ancho} height={alto} rx="2" fill={colores[index % colores.length]} stroke="#887763" strokeWidth="1" />;
      })}
      <path d="M47 67h12M53 67v-5" fill="none" stroke="#8b6934" strokeWidth="2" />
      <text x="50" y="75" textAnchor="middle" fontSize="5" fill="#625e57">PLANTA</text>
    </svg>
  );
}

export default function SelectorHabitacion() {
  const ambienteActual = useStore((s) => s.ambiente);
  const habitacionId = useStore((s) => s.habitacionId);
  const setAmbiente = useStore((s) => s.setAmbiente);
  const setHabitacion = useStore((s) => s.setHabitacion);
  const [ambiente, setAmbienteLocal] = useState(ambienteActual);
  const presets = PRESETS_POR_AMBIENTE(ambiente);

  useEffect(() => { setAmbienteLocal(ambienteActual); }, [ambienteActual]);

  const elegirAmbiente = (nuevo) => {
    setAmbienteLocal(nuevo);
    setAmbiente(nuevo);
  };

  return (
    <section className="space-selector">
      <div className="section-eyebrow">01 · Fitment selection</div>
      <h2 className="board-heading">Elige tu espacio</h2>
      <p className="board-copy">Selecciona una habitación y ajusta la escala de la propuesta.</p>
      <p className="selector-step">1. Tipo de ambiente</p>
      <div className="room-types">
        {TIPOS_HABITACION.map((tipo) => (
          <button key={tipo} type="button" aria-pressed={ambiente === tipo} onClick={() => elegirAmbiente(tipo)}
            className={`room-type-card ${ambiente === tipo ? 'is-selected' : ''}`}>
            {tipo}
          </button>
        ))}
      </div>
      <p className="selector-step">2. Elige una medida · {ambiente}</p>
      <div className="preset-grid">
        {presets.map((preset) => {
          const seleccionado = habitacionId === preset.id;
          return (
            <button key={preset.id} type="button" aria-pressed={seleccionado} onClick={() => setHabitacion(preset.id)}
              className={`preset-card ${seleccionado ? 'is-selected' : ''}`}>
              <span className="preset-miniature"><MiniPlano preset={preset} /></span>
              <span className="preset-name">{preset.id} · {preset.nombre}</span>
              <span className="preset-dimensions">
                {numero(preset.largo)} × {numero(preset.ancho)} × {numero(preset.alto)} m
              </span>
              <span className="preset-area">{numero(AREA_PISO_PRESET(preset))} m² de piso</span>
            </button>
          );
        })}
      </div>
      <button type="button" aria-pressed={habitacionId === 'personalizado'} onClick={() => setHabitacion('personalizado')}
        className={`custom-room-button ${habitacionId === 'personalizado' ? 'is-selected' : ''}`}>
        Personalizado · ingresar medidas libres
      </button>
    </section>
  );
}

import { useMaterial } from '../store/useCatalogo.js';
import { useStore } from '../store/useStore.js';

function Muestra({ tipo, id }) {
  const material = useMaterial(id);
  if (!material) return null;
  const color = /^#[\da-f]{6}$/i.test(material.colorHex || '') ? material.colorHex : '#d8d1c5';
  return (
    <li className="palette-item">
      <span className="palette-swatch" style={{ backgroundColor: color }} role="img" aria-label={`Color ${material.colorBase || 'neutro'}`} />
      <span className="palette-copy">
        <span className="palette-type">{tipo}</span>
        <span className="palette-name">{material.nombre}</span>
        <span className="palette-color">{material.colorBase || material.estilo || 'Tono neutro'} · {color.toUpperCase()}</span>
      </span>
    </li>
  );
}

export default function PaletaMateriales() {
  const pisoId = useStore((s) => s.pisoId);
  const paredId = useStore((s) => s.paredId);
  return (
    <ul className="palette-list">
      <Muestra tipo="Piso" id={pisoId} />
      <Muestra tipo="Pared" id={paredId} />
    </ul>
  );
}

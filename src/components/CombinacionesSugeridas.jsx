import { useEffect, useMemo, useState } from 'react';
import { calcularInforme } from '../lib/calculos.js';
import { generarCombinaciones } from '../lib/combinaciones.js';
import { precioM2 } from '../lib/medidas.js';
import { useMateriales, useCatalogo } from '../store/useCatalogo.js';
import { useStore } from '../store/useStore.js';

const niveles = [
  ['economica', 'Económica', 'Inversión inicial contenida'],
  ['equilibrada', 'Equilibrada', 'Armonía entre costo y diseño'],
  ['premium', 'Premium', 'Acabados de mayor valor por m²'],
];

const dinero = (valor) => `S/ ${Number(valor || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const color = (material) => /^#[\da-f]{6}$/i.test(material.colorHex || '') ? material.colorHex : '#d8d1c5';

function TarjetaCombinacion({ nivel, titulo, descripcion, combo, onUsar }) {
  const aplicar = (yDesplazar) => {
    onUsar(combo);
    if (yDesplazar) document.getElementById('dibujo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <article className="combo-card">
      <header className="combo-card-header">
        <div>
          <span className="combo-tier">{nivel}</span>
          <h3>{titulo}</h3>
          <p>{descripcion}</p>
        </div>
        <span className="combo-score" aria-label={`Puntaje de armonía ${combo.score} de 100`}>{combo.score}<small>/100</small></span>
      </header>
      <div className="combo-swatches" aria-label={`Paleta de ${combo.piso.colorBase || 'neutro'} y ${combo.pared.colorBase || 'neutro'}`}>
        <span style={{ backgroundColor: color(combo.piso) }}><small>Piso</small></span>
        <span style={{ backgroundColor: color(combo.pared) }}><small>Pared</small></span>
      </div>
      <dl className="combo-products">
        <div>
          <dt>Piso · {combo.piso.formatoCm || 'formato'}</dt>
          <dd>{combo.piso.nombre}</dd>
          <small>{combo.piso.codigo} · {dinero(precioM2(combo.piso))}/m²</small>
        </div>
        <div>
          <dt>Pared · {combo.pared.formatoCm || 'formato'}</dt>
          <dd>{combo.pared.nombre}</dd>
          <small>{combo.pared.codigo} · {dinero(precioM2(combo.pared))}/m²</small>
        </div>
      </dl>
      <p className="combo-total"><span>Total estimado del ambiente</span><strong>{dinero(combo.totalEstimado)}</strong></p>
      <ul className="combo-reasons">{combo.razones.map((razon) => <li key={razon}>{razon}</li>)}</ul>
      <div className="combo-actions">
        <button type="button" className="btn" onClick={() => aplicar(true)}>Ver en 3D</button>
        <button type="button" className="btn btn-primario" onClick={() => aplicar(false)}>Usar esta combinación</button>
      </div>
    </article>
  );
}

export default function CombinacionesSugeridas() {
  const materiales = useMateriales();
  const cargando = useCatalogo((state) => state.cargando);
  const errorCatalogo = useCatalogo((state) => state.error);
  const store = useStore();
  const setPiso = useStore((state) => state.setPiso);
  const setPared = useStore((state) => state.setPared);
  const [desplazamiento, setDesplazamiento] = useState(0);
  const entradaCalculo = useMemo(() => ({
    room: store.room,
    revestidas: store.revestidas,
    zocalo: store.zocalo,
    enchape: store.enchape,
    aberturas: store.aberturas,
    calc: store.calc,
    junta: store.junta,
  }), [store.room, store.revestidas, store.zocalo, store.enchape, store.aberturas, store.calc, store.junta]);

  const resultados = useMemo(() => {
    if (cargando || materiales.length === 0) return { economica: [], equilibrada: [], premium: [] };
    const compatibles = materiales.filter((material) => (
      material.origen === 'producto' && material.ambientes?.some((nombre) => (
        nombre.toLocaleLowerCase('es') === store.ambiente.toLocaleLowerCase('es')
      ))
    ));
    const costos = new Map();
    for (const material of compatibles) {
      const esPiso = material.tipo === 'piso';
      const informe = calcularInforme({
        ...entradaCalculo,
        piso: esPiso ? material : null,
        pared: esPiso ? null : material,
      });
      costos.set(material.id, informe.total);
    }
    return generarCombinaciones(compatibles, store.ambiente, costos);
  }, [cargando, materiales, store.ambiente, entradaCalculo]);

  useEffect(() => { setDesplazamiento(0); }, [store.ambiente, store.habitacionId]);

  const grupos = niveles.map(([id, titulo, descripcion]) => ({
    id,
    titulo,
    descripcion,
    opciones: resultados[id],
    combo: resultados[id][desplazamiento],
  }));
  const aplicar = (combo) => {
    setPiso(combo.piso.id);
    setPared(combo.pared.id);
  };
  const hayParedRevestida = Object.values(store.revestidas).some(Boolean);
  const haySiguiente = grupos.every((grupo) => grupo.opciones.length > desplazamiento + 1);

  return (
    <div className="suggestions">
      {cargando && <p className="board-copy" role="status">Cargando materiales compatibles…</p>}
      {errorCatalogo && <p className="suggestion-error" role="alert">No se pudo cargar el catálogo: {errorCatalogo}</p>}
      {!cargando && !errorCatalogo && grupos.some((grupo) => grupo.opciones.length === 0) && (
        <p className="suggestion-error" role="status">No hay suficientes productos de piso y pared compatibles con {store.ambiente} para armar las tres combinaciones.</p>
      )}
      {!cargando && grupos.every((grupo) => grupo.combo) && (
        <>
          <div className="combo-grid">
            {grupos.map((grupo) => (
              <TarjetaCombinacion
                key={`${grupo.id}-${desplazamiento}-${store.habitacionId}`}
                nivel={grupo.id}
                titulo={grupo.titulo}
                descripcion={grupo.descripcion}
                combo={grupo.combo}
                onUsar={aplicar}
              />
            ))}
          </div>
          <p className="suggestion-note">
            El precio se ordena por terciles de S/ por m² y el puntaje pondera subtonos, contraste, estilo, formato y acabado.
            {hayParedRevestida
              ? ' El total usa las áreas revestidas y la merma configuradas en el cálculo actual.'
              : ' Actualmente solo se incluye el piso: activa el revestimiento de paredes en los detalles del ambiente para sumar la pared.'}
          </p>
          <button type="button" className="btn another-combination" disabled={!haySiguiente} onClick={() => setDesplazamiento((actual) => actual + 1)}>
            {haySiguiente ? 'Otra combinación' : 'No hay más combinaciones distintas'}
          </button>
        </>
      )}
    </div>
  );
}

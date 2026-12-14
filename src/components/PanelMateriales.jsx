// Selección y aplicación directa de materiales en el tablero.
import { useEffect, useMemo, useState } from 'react';
import Miniatura from './Miniatura.jsx';
import { useStore } from '../store/useStore.js';
import { useMateriales, useCatalogo } from '../store/useCatalogo.js';
import { etiquetaMedida, precioM2 } from '../lib/medidas.js';
import { MONEDA } from '../config.js';
import { compatibleConAmbiente } from '../lib/productos.js';

export default function PanelMateriales() {
  const [tipo, setTipo] = useState('piso');
  const [q, setQ] = useState('');
  const materiales = useMateriales();
  const cargando = useCatalogo((s) => s.cargando);
  const pisoId = useStore((s) => s.pisoId);
  const paredId = useStore((s) => s.paredId);
  const setPiso = useStore((s) => s.setPiso);
  const setPared = useStore((s) => s.setPared);
  const ambiente = useStore((s) => s.ambiente);
  const [verTodos, setVerTodos] = useState(false);
  const [limite, setLimite] = useState(8);
  const elegido = tipo === 'piso' ? pisoId : paredId;

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    const encontrados = materiales.filter((m) => m.tipo === tipo && (
      !t || `${m.nombre} ${m.codigo || ''} ${m.marca || ''}`.toLowerCase().includes(t)
    ));
    const recomendados = encontrados.filter((m) => compatibleConAmbiente(m, ambiente));
    const otros = encontrados.filter((m) => !compatibleConAmbiente(m, ambiente));
    return { recomendados, otros, visibles: verTodos ? [...recomendados, ...otros] : recomendados };
  }, [materiales, tipo, q, ambiente, verTodos]);

  useEffect(() => { setLimite(8); }, [tipo, q, ambiente, verTodos]);

  return (
    <div className="material-panel">
      <div className="material-panel-header">
        <div className="section-eyebrow">Material selection</div>
        <h3 className="board-heading">Selección de materiales</h3>
        <div className="material-type-tabs" role="tablist" aria-label="Tipo de material">
          {['piso', 'pared'].map((t) => (
            <button
              key={t} role="tab" aria-selected={tipo === t} onClick={() => setTipo(t)}
              className={`material-type-tab ${tipo === t ? 'is-selected' : ''}`}
            >
              {t === 'piso' ? 'Pisos' : 'Paredes'}
            </button>
          ))}
        </div>
        <input className="campo material-search" placeholder="Buscar nombre, código o marca" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar material" />
        <div className="material-list-meta">
          <span>{cargando ? 'Cargando…' : `${lista.visibles.length} modelos para ${ambiente}`}</span>
          <button type="button" className="text-link" onClick={() => setVerTodos((value) => !value)}>
            {verTodos ? 'Solo recomendados' : `Ver todos (${lista.recomendados.length + lista.otros.length})`}
          </button>
        </div>
      </div>
      <div className="material-list-scroll">
        {lista.visibles.length === 0 && <p className="py-6 text-center text-sm text-plano-500">No hay materiales recomendados para {ambiente}. Usa «Ver todos» para explorar el catálogo completo.</p>}
        <ul className="material-list">
          {lista.visibles.slice(0, limite).map((m) => {
            const sel = m.id === elegido;
            return (
              <li key={m.id}>
                <div className={`material-option ${sel ? 'is-selected' : ''}`}>
                  <button
                    onClick={() => (tipo === 'piso' ? setPiso(m.id) : setPared(m.id))}
                    aria-pressed={sel}
                    className="material-card"
                  >
                    <Miniatura material={m} />
                    <div className="material-card-copy">
                      <div className="material-card-name">{m.nombre}</div>
                      <div className="material-card-format">
                        {m.colorHex && <span className="h-3 w-3 rounded-full border border-plano-300" style={{ backgroundColor: m.colorHex }} aria-label={`Color ${m.colorBase}`} />}
                        {m.formatoCm || etiquetaMedida(m)}
                      </div>
                      <div className="material-card-meta">{m.rendimientoM2Caja ? `${m.rendimientoM2Caja.toFixed(2)} m²/caja` : 'Rendimiento por caja no indicado'}</div>
                      {m.precioCaja > 0 && <div className="material-card-price">{MONEDA} {precioM2(m).toFixed(2)}/m²</div>}
                    </div>
                  </button>
                  <button
                    type="button"
                    className="material-apply-one"
                    onClick={() => (tipo === 'piso' ? setPiso(m.id) : setPared(m.id))}
                    aria-label={`Aplicar ${m.nombre} a ${tipo}`}
                  >
                    Aplicar a {tipo}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {lista.visibles.length > limite && (
          <button type="button" className="btn material-more-button" onClick={() => setLimite((actual) => actual + 8)}>
            Mostrar más materiales ({lista.visibles.length - limite} restantes)
          </button>
        )}
      </div>
    </div>
  );
}

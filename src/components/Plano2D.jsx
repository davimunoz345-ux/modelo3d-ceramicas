import { HABITACIONES } from '../lib/habitaciones.js';
import { useStore } from '../store/useStore.js';

const COLORES_MUEBLE = {
  cama: '#c7ad99',
  sofa: '#a99a88',
  ducha: '#c5d9d8',
  lavatorio: '#b59a7e',
  inodoro: '#e8e4dc',
  refrigerador: '#c8c9c4',
  'mueble-cocina': '#b89470',
  isla: '#b89470',
  mesa: '#bba486',
  'mueble-tv': '#aa8d6e',
  ropero: '#b39b81',
  velador: '#b39b81',
};

function Cota({ x1, y1, x2, y2, texto, vertical = false }) {
  const centroX = (x1 + x2) / 2;
  const centroY = (y1 + y2) / 2;
  return (
    <g className="plan-dimension">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 - (vertical ? 5 : 0)} y1={y1 - (vertical ? 0 : 5)} x2={x1 + (vertical ? 5 : 0)} y2={y1 + (vertical ? 0 : 5)} />
      <line x1={x2 - (vertical ? 5 : 0)} y1={y2 - (vertical ? 0 : 5)} x2={x2 + (vertical ? 5 : 0)} y2={y2 + (vertical ? 0 : 5)} />
      <text
        x={centroX}
        y={centroY}
        textAnchor="middle"
        transform={vertical ? `rotate(-90 ${centroX} ${centroY})` : undefined}
      >
        {texto}
      </text>
    </g>
  );
}

function AberturaPlano({ abertura, x0, y0, ancho, largo, escala }) {
  const esPuerta = abertura.tipo === 'puerta';
  const horizontal = abertura.pared === 'fondo' || abertura.pared === 'frente';
  const centro = abertura.offset || 0;
  const anchoAbertura = abertura.ancho * escala;
  const px = horizontal ? x0 + (ancho / 2 + centro) * escala : (abertura.pared === 'izquierda' ? x0 : x0 + ancho * escala);
  const py = horizontal ? (abertura.pared === 'fondo' ? y0 : y0 + largo * escala) : y0 + (largo / 2 + centro) * escala;
  const paredFondo = abertura.pared === 'fondo';
  const paredIzquierda = abertura.pared === 'izquierda';
  const color = esPuerta ? '#9a7857' : '#718c87';

  if (horizontal) {
    const y = py;
    const direccion = paredFondo ? 1 : -1;
    return (
      <g key={abertura.id} className={esPuerta ? 'plan-door' : 'plan-window'}>
        <line x1={px - anchoAbertura / 2} y1={y} x2={px + anchoAbertura / 2} y2={y} stroke="#fbf8f3" strokeWidth="8" />
        {esPuerta ? (
          <>
            <line x1={px - anchoAbertura / 2} y1={y} x2={px - anchoAbertura / 2} y2={y + direccion * anchoAbertura} stroke={color} strokeWidth="2" />
            <path d={`M ${px - anchoAbertura / 2} ${y + direccion * anchoAbertura} A ${anchoAbertura} ${anchoAbertura} 0 0 ${paredFondo ? 1 : 0} ${px + anchoAbertura / 2} ${y}`} fill="none" stroke={color} strokeWidth="1.25" strokeDasharray="3 2" />
          </>
        ) : (
          <>
            <line x1={px - anchoAbertura / 2} y1={y - 2} x2={px + anchoAbertura / 2} y2={y - 2} stroke={color} strokeWidth="1.5" />
            <line x1={px - anchoAbertura / 2} y1={y + 2} x2={px + anchoAbertura / 2} y2={y + 2} stroke={color} strokeWidth="1.5" />
          </>
        )}
      </g>
    );
  }

  const x = px;
  const direccion = paredIzquierda ? 1 : -1;
  return (
    <g key={abertura.id} className={esPuerta ? 'plan-door' : 'plan-window'}>
      <line x1={x} y1={py - anchoAbertura / 2} x2={x} y2={py + anchoAbertura / 2} stroke="#fbf8f3" strokeWidth="8" />
      {esPuerta ? (
        <>
          <line x1={x} y1={py - anchoAbertura / 2} x2={x + direccion * anchoAbertura} y2={py - anchoAbertura / 2} stroke={color} strokeWidth="2" />
          <path d={`M ${x + direccion * anchoAbertura} ${py - anchoAbertura / 2} A ${anchoAbertura} ${anchoAbertura} 0 0 ${paredIzquierda ? 0 : 1} ${x} ${py + anchoAbertura / 2}`} fill="none" stroke={color} strokeWidth="1.25" strokeDasharray="3 2" />
        </>
      ) : (
        <>
          <line x1={x - 2} y1={py - anchoAbertura / 2} x2={x - 2} y2={py + anchoAbertura / 2} stroke={color} strokeWidth="1.5" />
          <line x1={x + 2} y1={py - anchoAbertura / 2} x2={x + 2} y2={py + anchoAbertura / 2} stroke={color} strokeWidth="1.5" />
        </>
      )}
      <title>{`${abertura.tipo}: ${abertura.ancho} × ${abertura.alto} m`}</title>
      <desc>{`${abertura.tipo} de ${abertura.ancho} por ${abertura.alto} metros.`}</desc>
    </g>
  );
}

export default function Plano2D() {
  const room = useStore((s) => s.room);
  const preset = useStore((s) => HABITACIONES[s.habitacionId]);
  const aberturas = useStore((s) => s.aberturas);
  const ambiente = useStore((s) => s.ambiente);
  const ancho = Math.max(room.ancho, 0.1);
  const largo = Math.max(room.largo, 0.1);
  const escala = Math.min(430 / ancho, 310 / largo);
  const anchoPx = ancho * escala;
  const largoPx = largo * escala;
  const x0 = (600 - anchoPx) / 2;
  const y0 = 56;
  const muebles = preset?.muebles || [];
  const barraMetros = Math.min(1, 115 / escala);

  return (
    <div className="plan-card">
      <div className="plan-legend">
        <span><i className="plan-legend-door" /> Puerta</span>
        <span><i className="plan-legend-window" /> Ventana</span>
        <span><i className="plan-legend-furniture" /> Mobiliario</span>
        <span className="plan-scale">Escala gráfica · {barraMetros.toFixed(1)} m</span>
      </div>
      <svg viewBox="0 0 600 440" className="plan-svg" role="img" aria-labelledby="plan-title plan-description">
        <title id="plan-title">Plano cenital de {ambiente}</title>
        <desc id="plan-description">{`Ambiente de ${room.largo.toFixed(2)} por ${room.ancho.toFixed(2)} metros con puertas, ventanas y mobiliario.`}</desc>
        <defs>
          <pattern id="plan-grid" width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#e9e1d6" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="600" height="440" fill="url(#plan-grid)" />
        <Cota x1={x0} y1={y0 - 20} x2={x0 + anchoPx} y2={y0 - 20} texto={`${room.ancho.toFixed(2)} m`} />
        <Cota x1={x0 - 28} y1={y0} x2={x0 - 28} y2={y0 + largoPx} texto={`${room.largo.toFixed(2)} m`} vertical />
        <rect x={x0} y={y0} width={anchoPx} height={largoPx} fill="#f3eee6" stroke="#34322f" strokeWidth="7" />
        {muebles.map((mueble, index) => {
          const w = Math.min(mueble.ancho, ancho) * escala;
          const h = Math.min(mueble.fondo, largo) * escala;
          const x = x0 + (ancho / 2 + mueble.x) * escala - w / 2;
          const y = y0 + (largo / 2 + mueble.z) * escala - h / 2;
          const esCama = mueble.tipo === 'cama';
          return (
            <g key={`${mueble.tipo}-${index}`}>
              <rect x={x} y={y} width={w} height={h} rx={esCama ? 7 : 3} fill={COLORES_MUEBLE[mueble.tipo] || '#b9aa96'} stroke="#806e5b" strokeWidth="1.3" />
              {esCama && <line x1={x + 3} y1={y + h * 0.25} x2={x + w - 3} y2={y + h * 0.25} stroke="#f4eee5" strokeWidth={Math.max(3, h * 0.12)} />}
              {mueble.tipo === 'mesa' && <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) * 0.12} fill="#efe9dd" />}
              <title>{mueble.tipo}</title>
            </g>
          );
        })}
        {aberturas.map((abertura) => (
          <AberturaPlano key={abertura.id} abertura={abertura} x0={x0} y0={y0} ancho={ancho} largo={largo} escala={escala} />
        ))}
        <line x1="455" y1="408" x2={455 + barraMetros * escala} y2="408" stroke="#34322f" strokeWidth="3" />
        <line x1="455" y1="403" x2="455" y2="413" stroke="#34322f" strokeWidth="2" />
        <line x1={455 + barraMetros * escala} y1="403" x2={455 + barraMetros * escala} y2="413" stroke="#34322f" strokeWidth="2" />
      </svg>
    </div>
  );
}

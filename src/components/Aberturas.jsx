function Pieza({ ancho, alto, fondo, x = 0, y, z, color, roughness = 0.58 }) {
  return (
    <mesh position={[x, y, z]} castShadow receiveShadow>
      <boxGeometry args={[ancho, alto, fondo]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function Abertura({ abertura, interior }) {
  const { tipo, ancho, alto, alzado, offset = 0 } = abertura;
  const centroY = alzado + alto / 2;
  const z = interior * 0.04;
  if (tipo === 'puerta') {
    const marco = 0.065;
    return (
      <group position={[offset, 0, z]}>
        <Pieza ancho={ancho + marco * 2} alto={alto + marco} fondo={0.05} y={centroY} z={0} color="#493b30" />
        <Pieza ancho={ancho - 0.1} alto={alto - 0.08} fondo={0.025} y={centroY} z={interior * 0.04} color="#9b7856" />
        <Pieza ancho={0.035} alto={alto * 0.72} fondo={0.025} x={ancho * 0.28} y={centroY} z={interior * 0.06} color="#d5bd98" />
        <Pieza ancho={marco} alto={alto} fondo={0.09} x={-ancho / 2 - marco / 2} y={alzado + alto / 2} z={0} color="#745b43" />
        <Pieza ancho={marco} alto={alto} fondo={0.09} x={ancho / 2 + marco / 2} y={alzado + alto / 2} z={0} color="#745b43" />
        <Pieza ancho={ancho + marco * 2} alto={marco} fondo={0.09} y={alzado + alto + marco / 2} z={0} color="#745b43" />
        <mesh position={[ancho * 0.34, centroY, interior * 0.075]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <sphereGeometry args={[0.035, 12, 8]} />
          <meshStandardMaterial color="#c7a86c" metalness={0.7} roughness={0.25} />
        </mesh>
      </group>
    );
  }
  const marco = 0.055;
  return (
    <group position={[offset, 0, z]}>
      <Pieza ancho={ancho + marco * 2} alto={alto + marco * 2} fondo={0.05} y={centroY} z={0} color="#f4f1e9" />
      <Pieza ancho={ancho - 0.08} alto={alto - 0.08} fondo={0.018} y={centroY} z={interior * 0.04} color="#9fc6d7" roughness={0.18} />
      <Pieza ancho={marco} alto={alto + marco * 2} fondo={0.08} x={-ancho / 2 - marco / 2} y={centroY} z={0} color="#f7f4ed" />
      <Pieza ancho={marco} alto={alto + marco * 2} fondo={0.08} x={ancho / 2 + marco / 2} y={centroY} z={0} color="#f7f4ed" />
      <Pieza ancho={ancho + marco * 2} alto={marco} fondo={0.08} y={alzado + alto + marco / 2} z={0} color="#f7f4ed" />
      <Pieza ancho={ancho + marco * 2} alto={marco} fondo={0.1} y={alzado - marco / 2} z={interior * 0.025} color="#e8e3d8" />
      <Pieza ancho={0.025} alto={alto - 0.08} fondo={0.025} y={centroY} z={interior * 0.06} color="#e9f4f5" />
    </group>
  );
}

export default function Aberturas({ aberturas = [], pared, interior }) {
  return (
    <group>
      {aberturas.filter((abertura) => abertura.pared === pared).map((abertura) => (
        <Abertura key={abertura.id} abertura={abertura} interior={interior} />
      ))}
    </group>
  );
}

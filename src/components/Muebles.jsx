function Caja({ ancho, alto, fondo, x = 0, y, z = 0, color = '#b9a489', roughness = 0.72 }) {
  return (
    <mesh position={[x, y, z]} castShadow receiveShadow>
      <boxGeometry args={[ancho, alto, fondo]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

function Cilindro({ radio, alto, x = 0, y, z = 0, color = '#f1f0eb' }) {
  return (
    <mesh position={[x, y, z]} castShadow receiveShadow>
      <cylinderGeometry args={[radio, radio, alto, 20]} />
      <meshStandardMaterial color={color} roughness={0.28} />
    </mesh>
  );
}

function Hoja({ x, y, z, giro = 0, color = '#7f9274' }) {
  return (
    <mesh position={[x, y, z]} rotation={[0.5, 0, giro]} scale={[0.055, 0.18, 0.025]} castShadow>
      <sphereGeometry args={[1, 10, 8]} />
      <meshStandardMaterial color={color} roughness={0.78} />
    </mesh>
  );
}

function Planta({ ancho, alto, fondo }) {
  const hojas = [
    [-0.12, alto * 0.62, 0, -0.5], [0.12, alto * 0.72, 0, 0.55],
    [0, alto * 0.85, -0.1, 0], [-0.14, alto * 0.92, 0.06, -0.7],
    [0.13, alto * 0.98, 0.04, 0.7], [0.03, alto * 0.67, 0.12, 0.35],
  ];
  return (
    <group>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[ancho * 0.45, ancho * 0.34, 0.3, 18]} />
        <meshStandardMaterial color="#b69d81" roughness={0.82} />
      </mesh>
      <Cilindro radio={ancho * 0.31} alto={0.035} y={0.32} color="#55483b" />
      <Cilindro radio={0.018} alto={alto * 0.58} y={0.3 + alto * 0.29} color="#62765c" />
      {hojas.map(([x, y, z, giro], index) => (
        <Hoja key={index} x={x} y={y} z={z} giro={giro} color={index % 2 ? '#829777' : '#687f63'} />
      ))}
      <mesh position={[0, 0.31 + alto * 0.54, 0]} castShadow>
        <sphereGeometry args={[0.075, 10, 8]} />
        <meshStandardMaterial color="#718866" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Mueble({ mueble }) {
  const { tipo, x, z, ancho, fondo, alto } = mueble;
  const madera = '#92765b';
  const blanco = '#eeeae2';
  const piedra = '#d7d2c8';

  if (tipo === 'sofa') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho - 0.08} alto={0.2} fondo={fondo - 0.07} y={0.37} color="#9c8977" />
        <Caja ancho={ancho} alto={0.17} fondo={0.22} y={alto * 0.6} z={-fondo * 0.38} color="#a28d7a" />
        {[-1, 1].map((lado) => <Caja key={lado} ancho={0.18} alto={0.45} fondo={fondo} x={lado * (ancho / 2 - 0.09)} y={0.4} color="#907a66" />)}
        {[-1, 0, 1].map((parte) => (
          <Caja key={`asiento-${parte}`} ancho={ancho * 0.29} alto={0.14} fondo={fondo * 0.62} x={parte * ancho * 0.31} y={0.52} z={fondo * 0.08} color={parte ? '#b5a28f' : '#bdac9c'} roughness={0.92} />
        ))}
        {[-1, 0, 1].map((parte) => (
          <Caja key={`respaldo-${parte}`} ancho={ancho * 0.29} alto={alto * 0.36} fondo={0.12} x={parte * ancho * 0.31} y={alto * 0.67} z={-fondo * 0.34} color="#b5a28f" roughness={0.93} />
        ))}
        {[-1, 1].map((lado) => (
          <Caja key={`pata-${lado}`} ancho={0.055} alto={0.16} fondo={0.055} x={lado * (ancho * 0.42)} y={0.08} z={fondo * 0.36} color="#654a36" />
        ))}
        <Caja ancho={0.24} alto={0.12} fondo={0.18} x={ancho * 0.21} y={0.78} z={-fondo * 0.28} color="#c6a998" roughness={0.95} />
      </group>
    );
  }
  if (tipo === 'cama') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho + 0.06} alto={0.24} fondo={fondo + 0.08} y={0.25} color={madera} />
        <Caja ancho={ancho - 0.08} alto={0.19} fondo={fondo - 0.12} y={0.46} color="#eee8dd" roughness={0.95} />
        <Caja ancho={ancho + 0.04} alto={alto * 0.66} fondo={0.11} y={alto * 0.48} z={-fondo * 0.52} color="#8b7159" />
        <Caja ancho={ancho - 0.13} alto={0.13} fondo={fondo * 0.67} y={0.61} z={fondo * 0.02} color="#d3c4b5" roughness={0.96} />
        <Caja ancho={ancho - 0.13} alto={0.075} fondo={fondo * 0.27} y={0.66} z={fondo * 0.3} color="#92745d" roughness={0.96} />
        {[-1, 1].map((lado) => (
          <Caja key={`almohada-${lado}`} ancho={ancho * 0.38} alto={0.13} fondo={0.31} x={lado * ancho * 0.23} y={0.66} z={-fondo * 0.32} color="#f7f3eb" roughness={0.98} />
        ))}
        {[-1, 1].flatMap((lado) => [-1, 1].map((extremo) => (
          <Caja key={`pata-${lado}-${extremo}`} ancho={0.075} alto={0.19} fondo={0.075} x={lado * (ancho / 2 - 0.1)} y={0.095} z={extremo * (fondo / 2 - 0.12)} color="#604934" />
        )))}
      </group>
    );
  }
  if (tipo === 'mesa') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho + 0.03} alto={0.075} fondo={fondo + 0.03} y={alto - 0.04} color={piedra} />
        {[-1, 1].flatMap((a) => [-1, 1].map((b) => (
          <Caja key={`${a}-${b}`} ancho={0.055} alto={alto - 0.08} fondo={0.055} x={a * (ancho / 2 - 0.08)} y={(alto - 0.08) / 2} z={b * (fondo / 2 - 0.08)} color={madera} />
        )))}
      </group>
    );
  }
  if (tipo === 'silla' || tipo === 'taburete') {
    const asientoY = tipo === 'taburete' ? alto - 0.09 : 0.46;
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho} alto={0.09} fondo={fondo} y={asientoY} color="#b79b7d" />
        {[-1, 1].flatMap((lado) => [-1, 1].map((extremo) => (
          <Caja key={`${lado}-${extremo}`} ancho={0.045} alto={asientoY - 0.04} fondo={0.045} x={lado * (ancho * 0.38)} y={(asientoY - 0.04) / 2} z={extremo * (fondo * 0.38)} color="#604934" />
        )))}
        {tipo === 'silla' && <Caja ancho={ancho} alto={0.5} fondo={0.055} y={0.73} z={-fondo * 0.43} color="#92775d" />}
      </group>
    );
  }
  if (tipo === 'planta') {
    return <group position={[x, 0, z]}><Planta ancho={ancho} alto={alto} fondo={fondo} /></group>;
  }
  if (tipo === 'lampara-pie') {
    return (
      <group position={[x, 0, z]}>
        <Cilindro radio={0.2} alto={0.035} y={0.02} color="#54483d" />
        <Cilindro radio={0.018} alto={alto * 0.8} y={alto * 0.4} color="#796950" />
        <mesh position={[0, alto * 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.12, 0.3, 20]} />
          <meshStandardMaterial color="#eee5d7" roughness={0.82} />
        </mesh>
      </group>
    );
  }
  if (tipo === 'cortina') {
    const anchoTela = Math.max(0.18, ancho * 0.22);
    const altoTela = Math.min(alto * 0.72, 1.9);
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho + 0.18} alto={0.025} fondo={0.035} y={altoTela + 0.16} color="#786f61" />
        {[-1, 1].map((lado) => (
          <group key={lado} position={[lado * (ancho * 0.31), 0, 0]}>
            <Caja ancho={anchoTela} alto={altoTela} fondo={0.035} y={altoTela / 2 + 0.05} color="#eee8dd" roughness={0.96} />
            {[-1, 0, 1].map((pliegue) => (
              <Caja key={pliegue} ancho={0.012} alto={altoTela * 0.94} fondo={0.012} x={pliegue * anchoTela * 0.27} y={altoTela / 2 + 0.05} z={0.022} color="#d5c9b8" roughness={0.96} />
            ))}
          </group>
        ))}
      </group>
    );
  }
  if (tipo === 'ducha') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho} alto={0.1} fondo={fondo} y={0.05} color="#f5f3ed" />
        <Caja ancho={0.035} alto={alto} fondo={fondo} x={ancho / 2} y={alto / 2} color="#b6c4ca" />
        <Caja ancho={ancho} alto={alto} fondo={0.035} z={-fondo / 2} y={alto / 2} color="#b6c4ca" />
        <Caja ancho={ancho - 0.05} alto={alto - 0.06} fondo={0.012} z={-fondo / 2 + 0.025} y={alto / 2} color="#c6e0e9" roughness={0.18} />
        <Cilindro radio={0.035} alto={0.06} x={ancho * 0.3} y={1.05} z={-fondo * 0.43} color="#9ba6a8" />
      </group>
    );
  }
  if (tipo === 'lavatorio') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho} alto={0.69} fondo={fondo} y={0.35} color={madera} />
        <Caja ancho={ancho + 0.08} alto={0.065} fondo={fondo + 0.06} y={0.72} color={piedra} roughness={0.26} />
        <mesh position={[0, 0.77, 0.02]} scale={[Math.min(ancho * 0.38, 0.21), 0.07, Math.min(fondo * 0.32, 0.16)]} castShadow>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color={blanco} roughness={0.2} />
        </mesh>
        <Cilindro radio={0.018} alto={0.23} x={ancho * 0.31} y={0.88} z={-fondo * 0.22} color="#8f8d86" />
        <Cilindro radio={0.025} alto={0.035} x={ancho * 0.31} y={1.005} z={-fondo * 0.22} color="#b08d57" />
        <Caja ancho={0.025} alto={0.015} fondo={0.16} x={ancho * 0.12} y={0.42} z={fondo / 2 + 0.012} color="#d6c3a9" />
        <Caja ancho={0.025} alto={0.015} fondo={0.16} x={-ancho * 0.12} y={0.42} z={fondo / 2 + 0.012} color="#d6c3a9" />
      </group>
    );
  }
  if (tipo === 'inodoro') {
    return (
      <group position={[x, 0, z]}>
        <mesh position={[0, 0.22, fondo * 0.12]} scale={[ancho * 0.46, 0.22, fondo * 0.49]} castShadow>
          <sphereGeometry args={[1, 20, 14]} />
          <meshStandardMaterial color="#f0eee8" roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.34, fondo * 0.08]} scale={[ancho * 0.44, 0.055, fondo * 0.47]} castShadow>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#faf9f5" roughness={0.2} />
        </mesh>
        <Caja ancho={ancho * 0.82} alto={0.58} fondo={0.17} y={0.42} z={-fondo * 0.35} color="#f1f0eb" roughness={0.23} />
        <Caja ancho={ancho * 0.7} alto={0.025} fondo={0.035} y={0.45} z={-fondo * 0.24} color="#dedbd4" />
      </group>
    );
  }
  if (tipo === 'refrigerador') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho} alto={alto} fondo={fondo} y={alto / 2} color="#c7c9c7" roughness={0.24} />
        <Caja ancho={ancho * 0.88} alto={alto * 0.52} fondo={0.02} y={alto * 0.73} z={fondo / 2 + 0.012} color="#d8dad7" roughness={0.22} />
        <Caja ancho={ancho * 0.88} alto={alto * 0.38} fondo={0.02} y={alto * 0.23} z={fondo / 2 + 0.012} color="#d0d2cf" roughness={0.22} />
        <Caja ancho={0.022} alto={alto * 0.33} fondo={0.035} x={ancho * 0.34} y={alto * 0.73} z={fondo / 2 + 0.04} color="#747875" roughness={0.28} />
        <Caja ancho={0.022} alto={alto * 0.24} fondo={0.035} x={ancho * 0.34} y={alto * 0.23} z={fondo / 2 + 0.04} color="#747875" roughness={0.28} />
        <Caja ancho={ancho * 0.88} alto={0.018} fondo={0.035} y={alto * 0.49} z={fondo / 2 + 0.03} color="#a5a7a4" />
      </group>
    );
  }
  if (tipo === 'mueble-cocina' || tipo === 'isla' || tipo === 'mueble-tv' || tipo === 'ropero' || tipo === 'velador') {
    return (
      <group position={[x, 0, z]}>
        <Caja ancho={ancho} alto={alto} fondo={fondo} y={alto / 2} color={tipo === 'ropero' ? '#aa987f' : madera} />
        {tipo !== 'ropero' && <Caja ancho={ancho + 0.04} alto={0.055} fondo={fondo + 0.04} y={alto + 0.025} color={piedra} />}
        {(tipo === 'mueble-cocina' || tipo === 'isla') && (
          <>
            {[-1, 0, 1].map((posicion) => (
              <Caja key={`puerta-${posicion}`} ancho={ancho * 0.27} alto={0.57} fondo={0.018} x={posicion * ancho * 0.31} y={0.42} z={fondo / 2 + 0.012} color="#c6b59d" />
            ))}
            {[-1, 0, 1].map((posicion) => (
              <Caja key={`tirador-${posicion}`} ancho={0.018} alto={0.12} fondo={0.025} x={posicion * ancho * 0.31 + ancho * 0.08} y={0.43} z={fondo / 2 + 0.035} color="#8b6934" />
            ))}
            <Caja ancho={ancho * 0.26} alto={0.035} fondo={fondo * 0.56} x={-ancho * 0.29} y={alto + 0.07} z={-fondo * 0.05} color="#333431" roughness={0.28} />
            <Caja ancho={ancho * 0.24} alto={0.035} fondo={fondo * 0.5} x={ancho * 0.28} y={alto + 0.07} z={-fondo * 0.05} color="#e8e4dc" roughness={0.22} />
            <Cilindro radio={0.11} alto={0.025} x={-ancho * 0.29} y={alto + 0.095} z={-fondo * 0.05} color="#6e716c" />
          </>
        )}
        {tipo === 'mueble-tv' && (
          <>
            <Caja ancho={ancho * 0.78} alto={0.29} fondo={0.025} y={0.2} z={fondo / 2 + 0.012} color="#a98968" />
            <Caja ancho={0.018} alto={0.2} fondo={0.03} x={ancho * 0.3} y={0.2} z={fondo / 2 + 0.04} color="#d1bb9d" />
            <Caja ancho={0.018} alto={0.2} fondo={0.03} x={-ancho * 0.3} y={0.2} z={fondo / 2 + 0.04} color="#d1bb9d" />
          </>
        )}
        {tipo === 'ropero' && [-1, 1].map((lado) => (
          <Caja key={`tirador-${lado}`} ancho={0.025} alto={0.3} fondo={0.025} x={lado * 0.055} y={alto * 0.52} z={fondo / 2 + 0.02} color="#8b6934" />
        ))}
      </group>
    );
  }
  return null;
}

export default function Muebles({ muebles = [] }) {
  return <group>{muebles.map((mueble, index) => <Mueble key={`${mueble.tipo}-${index}`} mueble={mueble} />)}</group>;
}

export function crearMuebles(ambiente, ancho, largo, variante, ventana, offsetVentana = 0) {
  const escala = [0.92, 1, 1.08][variante];
  const limitar = (valor, maximo) => Math.min(valor, maximo);
  const conCortinas = (muebles) => {
    if (ventana && ambiente !== 'Baño' && ambiente !== 'Cocina') {
      muebles.push({
        tipo: 'cortina',
        x: offsetVentana,
        z: -largo / 2 + 0.06,
        ancho: ventana.ancho,
        fondo: 0.06,
        alto: ventana.alto,
      });
    }
    return muebles;
  };
  if (ambiente === 'Sala') {
    return conCortinas([
      { tipo: 'sofa', x: 0, z: largo * 0.2, ancho: limitar(2.05 * escala, ancho * 0.72), fondo: 0.82, alto: 0.76 },
      { tipo: 'mesa', x: 0, z: -largo * 0.08, ancho: 0.95 * escala, fondo: 0.58, alto: 0.42 },
      { tipo: 'mueble-tv', x: 0, z: -largo * 0.38, ancho: limitar(1.35 * escala, ancho * 0.65), fondo: 0.36, alto: 0.55 },
      { tipo: 'planta', x: -ancho * 0.39, z: -largo * 0.33, ancho: 0.48, fondo: 0.48, alto: 1.35 },
      { tipo: 'lampara-pie', x: ancho * 0.39, z: largo * 0.15, ancho: 0.3, fondo: 0.3, alto: 1.7 },
    ]);
  }
  if (ambiente === 'Baño') {
    return [
      { tipo: 'ducha', x: -ancho * 0.28, z: -largo * 0.28, ancho: limitar(0.82 * escala, ancho * 0.42), fondo: limitar(0.82 * escala, largo * 0.42), alto: 2.1 },
      { tipo: 'lavatorio', x: ancho * 0.25, z: -largo * 0.28, ancho: limitar(0.68 * escala, ancho * 0.38), fondo: 0.48, alto: 0.82 },
      { tipo: 'inodoro', x: ancho * 0.22, z: largo * 0.22, ancho: 0.38, fondo: 0.64, alto: 0.76 },
    ];
  }
  if (ambiente === 'Cocina') {
    const muebles = [
      { tipo: 'mueble-cocina', x: -ancho * 0.28, z: -largo * 0.32, ancho: limitar(ancho * 0.72, 2.6), fondo: 0.62, alto: 0.9 },
      { tipo: 'refrigerador', x: ancho * 0.32, z: -largo * 0.3, ancho: 0.64, fondo: 0.68, alto: 1.82 },
      { tipo: 'mesa', x: ancho * 0.2, z: largo * 0.22, ancho: 0.95, fondo: 0.72, alto: 0.9 },
    ];
    if (variante === 2) {
      muebles.push({ tipo: 'isla', x: -ancho * 0.12, z: largo * 0.12, ancho: 1.55, fondo: 0.78, alto: 0.9 });
      muebles.push({ tipo: 'taburete', x: -ancho * 0.12, z: largo * 0.12 + 0.62, ancho: 0.34, fondo: 0.34, alto: 0.68 });
    }
    return muebles;
  }
  return conCortinas([
    { tipo: 'cama', x: 0, z: -largo * 0.08, ancho: limitar(1.55 * escala, ancho * 0.54), fondo: limitar(2.05 * escala, largo * 0.56), alto: 0.58 },
    { tipo: 'velador', x: -ancho * 0.34, z: -largo * 0.08, ancho: 0.42, fondo: 0.42, alto: 0.52 },
    { tipo: 'velador', x: ancho * 0.34, z: -largo * 0.08, ancho: 0.42, fondo: 0.42, alto: 0.52 },
    { tipo: 'ropero', x: 0, z: largo * 0.38, ancho: limitar(1.45 * escala, ancho * 0.58), fondo: 0.58, alto: 2.05 },
    { tipo: 'silla', x: ancho * 0.36, z: largo * 0.16, ancho: 0.48, fondo: 0.48, alto: 0.8 },
    { tipo: 'planta', x: -ancho * 0.38, z: largo * 0.34, ancho: 0.38, fondo: 0.38, alto: 1.15 },
  ]);
}

const definiciones = [
  { id: 'S1', ambiente: 'Sala', nombre: 'Compacta', largo: 3.5, ancho: 3, alto: 2.5, ventana: { ancho: 1.4, alto: 1.1, alzado: 0.9 }, alturaRevestimiento: 0, revestidas: false },
  { id: 'S2', ambiente: 'Sala', nombre: 'Estándar', largo: 4.5, ancho: 3.8, alto: 2.6, ventana: { ancho: 1.8, alto: 1.2, alzado: 0.9 }, alturaRevestimiento: 0, revestidas: false },
  { id: 'S3', ambiente: 'Sala', nombre: 'Amplia', largo: 6, ancho: 4.5, alto: 2.7, ventana: { ancho: 2.2, alto: 1.4, alzado: 0.85 }, alturaRevestimiento: 0, revestidas: false },
  { id: 'B1', ambiente: 'Baño', nombre: 'Baño de visita', largo: 1.6, ancho: 1.5, alto: 2.4, ventana: { ancho: 0.45, alto: 0.55, alzado: 1.55 }, alturaRevestimiento: 2.1, revestidas: true },
  { id: 'B2', ambiente: 'Baño', nombre: 'Baño completo', largo: 2.4, ancho: 1.8, alto: 2.4, ventana: { ancho: 0.6, alto: 0.6, alzado: 1.5 }, alturaRevestimiento: 2.1, revestidas: true },
  { id: 'B3', ambiente: 'Baño', nombre: 'Baño principal', largo: 3.6, ancho: 2.4, alto: 2.6, ventana: { ancho: 0.8, alto: 0.7, alzado: 1.55 }, alturaRevestimiento: 2.6, revestimientoCompleto: true, revestidas: true },
  { id: 'C1', ambiente: 'Cocina', nombre: 'Kitchenette', largo: 2.4, ancho: 2, alto: 2.5, ventana: { ancho: 0.9, alto: 0.9, alzado: 1.05 }, alturaRevestimiento: 0.6, revestidas: true },
  { id: 'C2', ambiente: 'Cocina', nombre: 'Cocina en L', largo: 3.2, ancho: 2.8, alto: 2.5, ventana: { ancho: 1.2, alto: 1, alzado: 1 }, alturaRevestimiento: 0.6, revestidas: true },
  { id: 'C3', ambiente: 'Cocina', nombre: 'Cocina amplia con isla', largo: 4.5, ancho: 3.5, alto: 2.6, ventana: { ancho: 1.6, alto: 1.1, alzado: 0.95 }, alturaRevestimiento: 0.6, revestidas: true },
  { id: 'D1', ambiente: 'Dormitorio', nombre: 'Secundario', largo: 3, ancho: 2.8, alto: 2.5, ventana: { ancho: 1.2, alto: 1, alzado: 0.9 }, alturaRevestimiento: 0, revestidas: false },
  { id: 'D2', ambiente: 'Dormitorio', nombre: 'Matrimonial', largo: 4, ancho: 3.5, alto: 2.6, ventana: { ancho: 1.6, alto: 1.2, alzado: 0.9 }, alturaRevestimiento: 0, revestidas: false },
  { id: 'D3', ambiente: 'Dormitorio', nombre: 'Principal', largo: 5, ancho: 4, alto: 2.7, ventana: { ancho: 1.8, alto: 1.3, alzado: 0.9 }, alturaRevestimiento: 0, revestidas: false },
];

export const HABITACIONES = Object.fromEntries(definiciones.map((preset, index) => {
  const variante = index % 3;
  return [preset.id, {
    ...preset,
    puertas: [{ tipo: 'puerta', pared: 'frente', ancho: 0.9, alto: 2.1, alzado: 0, cantidad: 1, offset: -preset.ancho * 0.28 }],
    ventanas: [{ tipo: 'ventana', pared: 'fondo', ...preset.ventana, cantidad: 1, offset: preset.ancho * 0.18 }],
    muebles: crearMuebles(preset.ambiente, preset.ancho, preset.largo, variante),
    revestidas: Object.fromEntries(['fondo', 'izquierda', 'derecha', 'frente'].map((pared) => [
      pared,
      preset.revestidas && (preset.ambiente !== 'Cocina' || pared === 'fondo' || pared === 'izquierda'),
    ])),
  }];
}));

export const TIPOS_HABITACION = ['Sala', 'Baño', 'Cocina', 'Dormitorio'];
export const PRESETS_POR_AMBIENTE = (ambiente) => Object.values(HABITACIONES).filter((preset) => preset.ambiente === ambiente);
export const AREA_PISO_PRESET = (preset) => preset.largo * preset.ancho;

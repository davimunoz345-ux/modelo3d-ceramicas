import { tono } from './texturas/util.js';

const familiaPorEstilo = {
  Madera: 'madera',
  'Mármol': 'marmol',
  Cemento: 'cemento',
  Piedra: 'piedra',
  'Liso/Diseño': 'liso',
};

function paletaPorEstilo(familia, color) {
  if (familia === 'madera') {
    return { claro: tono(color, 0.12), oscuro: tono(color, -0.18), veta: tono(color, -0.48) };
  }
  if (familia === 'marmol') {
    return {
      base1: tono(color, 0.12), base2: tono(color, -0.1), vein: tono(color, -0.38),
      veinAlpha: 0.62, veinScale: 0.8, veinPow: 8, warp: 0.8,
    };
  }
  if (familia === 'piedra') {
    return { c1: tono(color, 0.12), c2: tono(color, -0.2), c3: tono(color, -0.38) };
  }
  if (familia === 'cemento') {
    return { c1: tono(color, 0.1), c2: tono(color, -0.12) };
  }
  return { color, estilo: 'liso' };
}

function acabadoPorNombre(nombre) {
  if (/BRILL/i.test(nombre)) return 'Brillante';
  if (/MATE/i.test(nombre)) return 'Mate';
  if (/SATIN/i.test(nombre)) return 'Satinado';
  return 'Satinado';
}

export function adaptarProducto(producto) {
  const familia = familiaPorEstilo[producto.estilo] || 'liso';
  const areaPiezaM2 = (producto.ancho_cm * producto.largo_cm) / 10000;
  return {
    id: `producto-${producto.codigo.toLowerCase()}`,
    codigo: producto.codigo,
    nombre: producto.nombre,
    tipo: producto.tipo.toLowerCase(),
    categoria: producto.categoria,
    marca: producto.marca,
    formatoCm: producto.formato_cm,
    rendimientoM2Caja: producto.rendimiento_m2_caja,
    precioM2Catalogo: producto.precio_m2,
    colorBase: producto.color_base,
    colorHex: producto.color_hex,
    estilo: producto.estilo,
    ambientes: producto.ambientes,
    origen: 'producto',
    familia,
    paleta: paletaPorEstilo(familia, producto.color_hex),
    pieza: { ancho: producto.ancho_cm, largo: producto.largo_cm },
    modulo: { cols: 1, filas: 1 },
    piezasPorCaja: Math.max(1, Math.round(producto.rendimiento_m2_caja / areaPiezaM2)),
    precioCaja: producto.precio_caja,
    acabado: acabadoPorNombre(producto.nombre),
    calculo: 'grilla',
  };
}

export function compatibleConAmbiente(material, ambiente) {
  return Array.isArray(material.ambientes)
    && material.ambientes.some((item) => item.toLocaleLowerCase('es') === ambiente.toLocaleLowerCase('es'));
}

import { compatibleConAmbiente } from './productos.js';
import { precioM2 } from './medidas.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function colorRgb(hex) {
  const normalizado = /^#[\da-f]{6}$/i.test(hex || '') ? hex.slice(1) : 'b8b2a8';
  return [0, 2, 4].map((inicio) => Number.parseInt(normalizado.slice(inicio, inicio + 2), 16) / 255);
}

function luminancia(hex) {
  const [r, g, b] = colorRgb(hex).map((value) => (
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  ));
  return (0.2126 * r) + (0.7152 * g) + (0.0722 * b);
}

function subtono(hex) {
  const [rojo, , azul] = colorRgb(hex);
  if (rojo - azul > 0.08) return 'cálido';
  if (azul - rojo > 0.08) return 'frío';
  return 'neutro';
}

function esClaro(material) {
  return luminancia(material.colorHex) >= 0.54
    || /blanco|hueso|perla|beige|greige/i.test(material.colorBase || '');
}

function estilo(material) {
  return (material.estilo || '').toLocaleLowerCase('es');
}

function tieneAcabadoAntideslizante(material) {
  return material.acabado === 'Mate'
    || /antidesliz|grip|r[uú]stic|mate/i.test(material.nombre || '');
}

function brillante(material) {
  return material.acabado === 'Brillante'
    || /\bbr\b|brill|pulid/i.test(material.nombre || '');
}

function formato(material) {
  return (material.formatoCm || '').replace(/\s/g, '').toLowerCase();
}

function explicaPar(piso, pared, ambiente) {
  const razones = [];
  const subtonoPiso = subtono(piso.colorHex);
  const subtonoPared = subtono(pared.colorHex);
  if (subtonoPiso === subtonoPared) {
    razones.push(subtonoPiso === 'neutro'
      ? 'Los dos tonos neutros mantienen una paleta serena.'
      : `Subtonos ${subtonoPiso}s en ambos materiales.`);
  } else if (subtonoPiso === 'neutro' || subtonoPared === 'neutro') {
    razones.push('Un subtono neutro ayuda a equilibrar la combinación.');
  } else {
    razones.push('El contraste entre subtonos da más carácter al espacio.');
  }

  const diferencia = (luminancia(pared.colorHex) - luminancia(piso.colorHex))
    / Math.max(luminancia(pared.colorHex), 0.12);
  if (diferencia >= 0.1 && diferencia <= 0.4) {
    razones.push(`El piso es ${Math.round(diferencia * 100)} % más oscuro que la pared.`);
  } else if (diferencia < 0.1) {
    razones.push('Los tonos son cercanos; el contraste visual será suave.');
  } else if (diferencia > 0.4) {
    razones.push('La pared clara destaca frente a un piso más profundo.');
  } else {
    razones.push('El piso queda más claro que la pared y aporta un contraste marcado.');
  }

  const estiloPiso = estilo(piso);
  const estiloPared = estilo(pared);
  const paredClara = esClaro(pared);
  if (estiloPiso.includes('madera') && paredClara) {
    razones.push('La pared clara equilibra la veta cálida de la madera.');
  } else if (estiloPiso.includes('mármol') && (estiloPared.includes('liso') || paredClara)) {
    razones.push('Una pared clara y discreta deja destacar el mármol.');
  } else if (estiloPiso.includes('cemento') && /blanco|gris/i.test(pared.colorBase || '')) {
    razones.push('El cemento y los tonos blancos o grises comparten una estética sobria.');
  } else if ((estiloPiso.includes('mármol') && estiloPared.includes('madera'))
    || (estiloPiso.includes('madera') && estiloPared.includes('mármol'))) {
    razones.push('Se evita mezclar dos vetas protagonistas.');
  } else {
    razones.push('Las texturas mantienen un equilibrio entre piso y pared.');
  }

  const formatoPiso = formato(piso);
  const formatoPared = formato(pared);
  if (['60x60', '45x45'].includes(formatoPiso) && ['30x60', '30x90'].includes(formatoPared)) {
    razones.push(`Formato recomendado: piso ${piso.formatoCm} y pared ${pared.formatoCm}.`);
  }

  if (ambiente === 'Baño' || ambiente === 'Cocina') {
    if (tieneAcabadoAntideslizante(piso) && esClaro(pared) && brillante(pared)) {
      razones.push('Piso mate o antideslizante y pared clara brillante, adecuados para esta zona.');
    } else if (tieneAcabadoAntideslizante(piso) || (esClaro(pared) && brillante(pared))) {
      razones.push('Incluye un acabado práctico y luminoso para una zona húmeda.');
    }
  }
  return razones.slice(0, 4);
}

export function puntuarCombinacion(piso, pared, ambiente) {
  const luzPiso = luminancia(piso.colorHex);
  const luzPared = luminancia(pared.colorHex);
  const contraste = (luzPared - luzPiso) / Math.max(luzPared, 0.12);
  const subtonoPiso = subtono(piso.colorHex);
  const subtonoPared = subtono(pared.colorHex);
  let score = 20;

  if (subtonoPiso === subtonoPared) score += 15;
  else if (subtonoPiso === 'neutro' || subtonoPared === 'neutro') score += 8;
  else score -= 4;

  if (contraste >= 0.1 && contraste <= 0.4) score += 25;
  else if (contraste >= 0.04 && contraste < 0.1) score += 8;
  else if (contraste < 0) score -= 8;
  else if (contraste < 0.04) score -= 15;
  else score -= 7;

  const estiloPiso = estilo(piso);
  const estiloPared = estilo(pared);
  const vetaPiso = ['madera', 'mármol', 'piedra'].some((veta) => estiloPiso.includes(veta));
  const vetaPared = ['madera', 'mármol', 'piedra'].some((veta) => estiloPared.includes(veta));
  if ((estiloPiso.includes('mármol') && estiloPared.includes('madera'))
    || (estiloPiso.includes('madera') && estiloPared.includes('mármol'))) {
    score -= 14;
  } else if ((estiloPiso.includes('madera') && esClaro(pared))
    || (estiloPiso.includes('mármol') && (estiloPared.includes('liso') || esClaro(pared)))
    || (estiloPiso.includes('cemento') && /blanco|gris/i.test(pared.colorBase || ''))) {
    score += 18;
  } else if (!vetaPared || !vetaPiso) {
    score += 9;
  } else {
    score -= 5;
  }

  if (['60x60', '45x45'].includes(formato(piso)) && ['30x60', '30x90'].includes(formato(pared))) {
    score += 10;
  }

  if (ambiente === 'Baño' || ambiente === 'Cocina') {
    if (tieneAcabadoAntideslizante(piso) && esClaro(pared) && brillante(pared)) score += 12;
    else if (tieneAcabadoAntideslizante(piso) || (esClaro(pared) && brillante(pared))) score += 5;
  }

  return clamp(Math.round(score), 0, 100);
}

export function generarCombinaciones(materiales, ambiente, costosPorMaterial = new Map()) {
  const recomendables = materiales.filter((material) => (
    material.origen === 'producto' && compatibleConAmbiente(material, ambiente)
  ));
  const pisos = recomendables.filter((material) => material.tipo === 'piso' && precioM2(material) > 0);
  const paredes = recomendables.filter((material) => material.tipo === 'pared' && precioM2(material) > 0);
  const pares = [];

  for (const piso of pisos) {
    for (const pared of paredes) {
      pares.push({
        piso,
        pared,
        score: puntuarCombinacion(piso, pared, ambiente),
        precioM2Combinado: precioM2(piso) + precioM2(pared),
        totalEstimado: (costosPorMaterial.get(piso.id) || 0) + (costosPorMaterial.get(pared.id) || 0),
        razones: explicaPar(piso, pared, ambiente),
      });
    }
  }

  pares.sort((a, b) => a.precioM2Combinado - b.precioM2Combinado);
  if (pares.length === 0) return { economica: [], equilibrada: [], premium: [] };
  const tercio = Math.ceil(pares.length / 3);
  const grupos = [
    pares.slice(0, tercio),
    pares.slice(tercio, tercio * 2),
    pares.slice(tercio * 2),
  ];
  return Object.fromEntries(['economica', 'equilibrada', 'premium'].map((nivel, index) => [
    nivel,
    grupos[index].sort((a, b) => b.score - a.score || a.precioM2Combinado - b.precioM2Combinado),
  ]));
}

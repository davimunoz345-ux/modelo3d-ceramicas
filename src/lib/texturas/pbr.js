import manifest from '../../../assets/texturas/manifest.json';

const urls = import.meta.glob('../../../assets/texturas/**/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url',
});

const familias = {
  madera: 'madera',
  marmol: 'marmol',
  cemento: 'cemento',
  piedra: 'piedra',
  subway: 'ceramica',
};

function colorRgb(value) {
  const match = /^#?([\da-f]{6})$/i.exec(String(value || ''));
  if (!match) return [255, 255, 255];
  return [0, 2, 4].map((index) => parseInt(match[1].slice(index, index + 2), 16));
}

function colorMaterial(material) {
  return material?.colorHex
    || material?.paleta?.color
    || material?.paleta?.claro
    || material?.paleta?.base1
    || material?.paleta?.c1
    || material?.paleta?.colores?.[0]
    || null;
}

function canalLineal(value) {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function factorTinte(colorObjetivo, colorTextura) {
  if (!colorObjetivo) return [1, 1, 1];
  const objetivo = colorRgb(colorObjetivo);
  const base = colorRgb(colorTextura);
  return objetivo.map((channel, index) => canalLineal(channel) / Math.max(canalLineal(base[index]), 0.0001));
}

function nearestTexture(textures, colorHex) {
  const target = colorRgb(colorHex);
  return textures.reduce((closest, candidate) => {
    const color = colorRgb(candidate.tintHex);
    const distance = color.reduce((sum, channel, index) => sum + ((channel - target[index]) ** 2), 0);
    return !closest || distance < closest.distance ? { texture: candidate, distance } : closest;
  }, null)?.texture;
}

function texturaAzulejoPorNombre(material, textures) {
  const nombre = `${material?.nombre || ''} ${material?.colorBase || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const variante = /\b(verde|menta)\b/.test(nombre)
    ? 'subway-verde'
    : /\bazul\b/.test(nombre)
      ? 'subway-azul'
      : /\b(blanco|hueso)\b/.test(nombre)
        ? 'subway-blanco'
        : null;
  return textures.find((texture) => texture.name === variante);
}

export function perfilPbr(material, familyOverride) {
  const family = familyOverride
    || familias[material?.familia]
    || familias[material?.estilo];
  const candidates = manifest.textures.filter((texture) => texture.family === family);
  const targetColor = colorMaterial(material);
  const selected = family === 'ceramica'
    ? texturaAzulejoPorNombre(material, candidates)
      || nearestTexture(candidates, targetColor)
    : nearestTexture(candidates, targetColor);
  if (!selected) return null;

  const mapUrl = (file) => urls[`../../../assets/texturas/${file}`];
  const color = mapUrl(selected.files.color);
  const normal = mapUrl(selected.files.normal);
  const roughness = mapUrl(selected.files.roughness);
  if (!color || !normal || !roughness) return null;
  return {
    ...selected,
    tint: factorTinte(targetColor, selected.tintHex),
    maps: { color, normal, roughness },
  };
}

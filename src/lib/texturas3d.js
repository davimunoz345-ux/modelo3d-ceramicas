// Convierte los lienzos en texturas de three.js (con caché para no regenerar).
import * as THREE from 'three';
import { componerMaterial, claveMaterial, moduloCm } from './texturas/render.js';
import { perfilPbr } from './texturas/pbr.js';

const cache = new Map();
const MAX = 18;
const loader = new THREE.TextureLoader();

export const TEXTURA_BLANCA = (() => {
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
})();

export function obtenerTextura(mat, junta, anisotropia = 8) {
  const clave = `${claveMaterial(mat)}|${mat.colorHex || ''}|${mat.familia || ''}|${junta.mm}|${junta.color}`;
  if (cache.has(clave)) {
    const p = cache.get(clave);
    cache.delete(clave); cache.set(clave, p);
    return p;
  }
  const promesa = (async () => {
    const perfil = perfilPbr(mat);
    if (perfil) {
      try {
        const mapas = await cargarMapasPbr(perfil, anisotropia);
        return { mapas, modulo: moduloCm(mat), pbr: true, tint: perfil.tint };
      } catch (error) {
        console.error(`No se pudieron cargar los mapas PBR de ${perfil.label}; se usará la textura procedural:`, error);
      }
    }
    const r = await componerMaterial(mat, { juntaMm: junta.mm, juntaColor: junta.color, maxPx: 1024 });
    const tex = new THREE.CanvasTexture(r.lienzo);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropia;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return { tex, modulo: r.modulo, pbr: false };
  })();
  cache.set(clave, promesa);
  promesa.catch(() => cache.delete(clave));
  if (cache.size > MAX) {
    const vieja = cache.keys().next().value;
    const p = cache.get(vieja);
    cache.delete(vieja);
    p.then((v) => {
      if (v.tex) v.tex.dispose();
      if (v.mapas) Object.values(v.mapas).forEach((texture) => texture.dispose());
    }).catch(() => {});
  }
  return promesa;
}

function cargarMapa(url, colorSpace, anisotropia) {
  return new Promise((resolve, reject) => {
    loader.load(url, (texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.colorSpace = colorSpace;
      texture.anisotropy = anisotropia;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.needsUpdate = true;
      resolve(texture);
    }, undefined, reject);
  });
}

export function cargarMapasPbr(perfil, anisotropia = 8) {
  return Promise.all([
    cargarMapa(perfil.maps.color, THREE.SRGBColorSpace, anisotropia),
    cargarMapa(perfil.maps.normal, THREE.NoColorSpace, anisotropia),
    cargarMapa(perfil.maps.roughness, THREE.NoColorSpace, anisotropia),
  ]).then(([color, normal, roughness]) => ({ color, normal, roughness }));
}

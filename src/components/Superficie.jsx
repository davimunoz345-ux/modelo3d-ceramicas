import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { cargarMapasPbr, obtenerTextura, TEXTURA_BLANCA } from '../lib/texturas3d.js';
import { claveMaterial } from '../lib/texturas/render.js';
import { perfilPbr } from '../lib/texturas/pbr.js';
import { ACABADOS } from '../config.js';

function actualizarRepeticion(uniforms, modulo, ancho, alto, giro, juntaMm) {
  if (!modulo) return;
  const anchoCm = ancho * 100;
  const altoCm = alto * 100;
  uniforms.uSwap.value = giro ? 1 : 0;
  if (giro) uniforms.uRepeat.value.set(altoCm / modulo.ancho, anchoCm / modulo.largo);
  else uniforms.uRepeat.value.set(anchoCm / modulo.ancho, altoCm / modulo.largo);
  const junta = Math.max(0.1, juntaMm) / 10;
  if (giro) uniforms.uJointWidth.value.set(junta / modulo.largo, junta / modulo.ancho);
  else uniforms.uJointWidth.value.set(junta / modulo.ancho, junta / modulo.largo);
}

export default function Superficie({
  material,
  ancho,
  alto,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  side = THREE.FrontSide,
  giro = false,
  junta,
}) {
  const { gl, invalidate } = useThree();
  const maxAnisotropia = Math.min(16, gl.capabilities.getMaxAnisotropy());
  const textura = useRef(null);
  const uniforms = useMemo(() => ({
    uRepeat: { value: new THREE.Vector2(1, 1) },
    uSwap: { value: 0 },
    uPbrMode: { value: 0 },
    uJointWidth: { value: new THREE.Vector2(0.005, 0.005) },
    uGroutColor: { value: new THREE.Color('#d8d4cc') },
  }), []);
  const mat3 = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: TEXTURA_BLANCA,
      roughness: 0.5,
      metalness: 0,
      envMapIntensity: 0.6,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec2 uRepeat;
uniform float uSwap;`)
        .replace('#include <map_fragment>', `
vec2 uvTile = mix(vMapUv, vMapUv.yx, uSwap) * uRepeat;
float edgeX = min(fract(uvTile.x), 1.0 - fract(uvTile.x));
float edgeY = min(fract(uvTile.y), 1.0 - fract(uvTile.y));
float groutX = 1.0 - smoothstep(uJointWidth.x * 0.25, uJointWidth.x * 0.75, edgeX);
float groutY = 1.0 - smoothstep(uJointWidth.y * 0.25, uJointWidth.y * 0.75, edgeY);
vec4 tileColor = texture2D(map, uvTile);
diffuseColor *= tileColor;
diffuseColor.rgb = mix(diffuseColor.rgb, uGroutColor, max(groutX, groutY) * uPbrMode);`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/vNormalMapUv/g, 'uvTile'))
        .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace(/vRoughnessMapUv/g, 'uvTile'));
      shader.fragmentShader = shader.fragmentShader.replace(
        'uniform float uSwap;',
        'uniform float uSwap;\nuniform float uPbrMode;\nuniform vec2 uJointWidth;\nuniform vec3 uGroutColor;',
      );
    };
    m.customProgramCacheKey = () => 'ceramica-pbr-estatica-v2';
    return m;
  }, [uniforms]);

  useEffect(() => () => mat3.dispose(), [mat3]);

  useEffect(() => {
    mat3.side = side;
    mat3.needsUpdate = true;
    invalidate();
  }, [side, mat3, invalidate]);

  useEffect(() => {
    const acabado = ACABADOS[material?.acabado] || ACABADOS.Satinado;
    mat3.roughness = acabado.rugosidad;
    mat3.envMapIntensity = acabado.env;
    invalidate();
  }, [material?.acabado, mat3, invalidate]);

  const clave = material ? claveMaterial(material) : '';
  useEffect(() => {
    if (!material) return undefined;
    let cancelado = false;
    obtenerTextura(material, junta, maxAnisotropia).then(({ tex, mapas, modulo, pbr, tint }) => {
      if (cancelado) return;
      textura.current = { tex, modulo, pbr };
      mat3.map = pbr ? mapas.color : tex;
      mat3.normalMap = pbr ? mapas.normal : null;
      mat3.roughnessMap = pbr ? mapas.roughness : null;
      if (pbr && tint) mat3.color.setRGB(tint[0], tint[1], tint[2], THREE.LinearSRGBColorSpace);
      else mat3.color.set('#ffffff');
      uniforms.uPbrMode.value = pbr ? 1 : 0;
      uniforms.uGroutColor.value.set(junta.color);
      mat3.needsUpdate = true;
      actualizarRepeticion(uniforms, modulo, ancho, alto, giro, junta.mm);
      invalidate();
    }).catch((error) => console.error('No se pudo crear la textura del material:', error));
    return () => { cancelado = true; };
  }, [clave, material?.colorHex, material?.familia, junta.mm, junta.color, maxAnisotropia, mat3, uniforms, invalidate]);

  useEffect(() => {
    actualizarRepeticion(uniforms, textura.current?.modulo, ancho, alto, giro, junta.mm);
    invalidate();
  }, [ancho, alto, giro, junta.mm, uniforms, invalidate]);

  return (
    <mesh position={position} rotation={rotation} material={mat3} castShadow receiveShadow>
      <planeGeometry args={[ancho, alto]} />
    </mesh>
  );
}

export function Lisa({
  ancho,
  alto,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  side = THREE.FrontSide,
  rugosidad = 0.9,
  texturaPbr = false,
}) {
  const { gl, invalidate } = useThree();
  const maxAnisotropia = Math.min(16, gl.capabilities.getMaxAnisotropy());
  const material3d = useMemo(() => new THREE.MeshStandardMaterial({
    color,
    roughness: rugosidad,
    metalness: 0,
    side,
    envMapIntensity: 0.35,
  }), []);

  useEffect(() => () => material3d.dispose(), [material3d]);

  useEffect(() => {
    material3d.color.set(color);
    material3d.roughness = rugosidad;
    material3d.side = side;
    material3d.needsUpdate = true;
    invalidate();
  }, [color, rugosidad, side, material3d, invalidate]);

  useEffect(() => {
    if (!texturaPbr) {
      material3d.map = null;
      material3d.normalMap = null;
      material3d.roughnessMap = null;
      material3d.needsUpdate = true;
      invalidate();
      return undefined;
    }

    let cancelado = false;
    let mapasClonados;
    const perfil = perfilPbr({ familia: 'pintura', colorHex: color }, 'pintura');
    if (!perfil) return undefined;

    cargarMapasPbr(perfil, maxAnisotropia).then((mapasOriginales) => {
      const mapas = Object.fromEntries(
        Object.entries(mapasOriginales).map(([key, texture]) => [key, texture.clone()]),
      );
      Object.values(mapasOriginales).forEach((texture) => texture.dispose());
      mapasClonados = mapas;
      if (cancelado) {
        Object.values(mapas).forEach((texture) => texture.dispose());
        return;
      }
      for (const texture of Object.values(mapas)) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(Math.max(0.001, ancho), Math.max(0.001, alto));
        texture.needsUpdate = true;
      }
      material3d.map = mapas.color;
      material3d.normalMap = mapas.normal;
      material3d.roughnessMap = mapas.roughness;
      material3d.color.setRGB(perfil.tint[0], perfil.tint[1], perfil.tint[2], THREE.LinearSRGBColorSpace);
      material3d.needsUpdate = true;
      invalidate();
    }).catch((error) => console.error('No se pudieron cargar las texturas PBR del enlucido:', error));

    return () => {
      cancelado = true;
      if (mapasClonados) Object.values(mapasClonados).forEach((texture) => texture.dispose());
    };
  }, [texturaPbr, color, ancho, alto, maxAnisotropia, material3d, invalidate]);

  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={[ancho, alto]} />
      <primitive object={material3d} attach="material" />
    </mesh>
  );
}

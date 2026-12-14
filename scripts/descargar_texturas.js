import fs from 'node:fs/promises';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUTPUT_DIR = path.join(ROOT, 'assets', 'texturas');
const MAX_BYTES = 25 * 1000 * 1000;
const USER_AGENT = 'EKRojitasPBRImporter/1.0 (CC0 asset downloader)';
const QUALITY = 78;
const CONCURRENCY = 3;

const TEXTURES = [
  { id: 'WoodFloor051', provider: 'ambientCG', folder: 'madera', name: 'roble-claro', label: 'Roble claro', family: 'madera', tintHex: '#C8A373' },
  { id: 'WoodFloor064', provider: 'ambientCG', folder: 'madera', name: 'nogal', label: 'Nogal', family: 'madera', tintHex: '#765136' },
  { id: 'Planks037A', provider: 'ambientCG', folder: 'madera', name: 'tablas-anchas', label: 'Tablas anchas', family: 'madera', tintHex: '#AA8055' },
  { id: 'Marble021', provider: 'ambientCG', folder: 'marmol', name: 'blanco-veteado', label: 'Mármol blanco veteado', family: 'marmol', tintHex: '#DDDCD6' },
  { id: 'Marble014', provider: 'ambientCG', folder: 'marmol', name: 'beige', label: 'Mármol beige', family: 'marmol', tintHex: '#C8B58C' },
  { id: 'Marble012', provider: 'ambientCG', folder: 'marmol', name: 'gris', label: 'Mármol gris', family: 'marmol', tintHex: '#9B9B9B' },
  { id: 'Concrete034', provider: 'ambientCG', folder: 'cemento', name: 'gris-claro', label: 'Cemento gris claro', family: 'cemento', tintHex: '#B9B9B9' },
  { id: 'Concrete017', provider: 'ambientCG', folder: 'cemento', name: 'gris-oscuro', label: 'Cemento gris oscuro', family: 'cemento', tintHex: '#646464' },
  { id: 'Concrete048', provider: 'ambientCG', folder: 'cemento', name: 'gris-medio', label: 'Cemento pulido gris medio', family: 'cemento', tintHex: '#91918E' },
  { id: 'slate_floor', provider: 'Poly Haven', folder: 'piedra', name: 'pizarra-pulida', label: 'Pizarra pulida', family: 'piedra', tintHex: '#717779' },
  { id: 'slate_floor_03', provider: 'Poly Haven', folder: 'piedra', name: 'pizarra-rustica', label: 'Pizarra rústica', family: 'piedra', tintHex: '#68645F' },
  { id: 'stone_tiles_02', provider: 'Poly Haven', folder: 'piedra', name: 'piedra-natural', label: 'Piedra natural', family: 'piedra', tintHex: '#B3A68E' },
  { id: 'Tiles010', provider: 'ambientCG', folder: 'azulejo', name: 'subway-blanco', label: 'Azulejo subway blanco', family: 'ceramica', tintHex: '#E4E0D7' },
  { id: 'Tiles032', provider: 'ambientCG', folder: 'azulejo', name: 'subway-verde', label: 'Azulejo subway verde', family: 'ceramica', tintHex: '#74877A' },
  { id: 'Tiles029', provider: 'ambientCG', folder: 'azulejo', name: 'subway-azul', label: 'Azulejo subway azul', family: 'ceramica', tintHex: '#6C8491' },
  { id: 'Plaster001', provider: 'ambientCG', folder: 'enlucido', name: 'estuco-blanco', label: 'Enlucido blanco mate', family: 'pintura', tintHex: '#E1DDD2' },
  { id: 'Plaster002', provider: 'ambientCG', folder: 'enlucido', name: 'enlucido-suave', label: 'Enlucido liso', family: 'pintura', tintHex: '#DDD3C1' },
  { id: 'PaintedPlaster017', provider: 'ambientCG', folder: 'enlucido', name: 'pintura-mate', label: 'Muro pintado mate', family: 'pintura', tintHex: '#B7B6B2' },
];

const headers = { 'User-Agent': USER_AGENT };
const slug = (value) => String(value).replace(/[^a-zA-Z0-9._-]+/g, '-');

async function fetchJson(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response.json();
}

async function fetchBuffer(url) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

function unzipJpgMaps(zipBuffer, assetId) {
  const eocd = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const eocdOffset = zipBuffer.lastIndexOf(eocd);
  if (eocdOffset < 0) throw new Error('El archivo descargado no es un ZIP válido');

  const entryCount = zipBuffer.readUInt16LE(eocdOffset + 10);
  let cursor = zipBuffer.readUInt32LE(eocdOffset + 16);
  const maps = {};
  const wanted = {
    color: /_Color\.jpg$/i,
    normal: /_NormalGL\.jpg$/i,
    roughness: /_Roughness\.jpg$/i,
  };

  for (let index = 0; index < entryCount; index += 1) {
    if (zipBuffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Directorio ZIP inválido');
    const method = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const filenameLength = zipBuffer.readUInt16LE(cursor + 28);
    const extraLength = zipBuffer.readUInt16LE(cursor + 30);
    const commentLength = zipBuffer.readUInt16LE(cursor + 32);
    const localOffset = zipBuffer.readUInt32LE(cursor + 42);
    const filename = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + filenameLength);
    cursor += 46 + filenameLength + extraLength + commentLength;

    const mapName = Object.entries(wanted).find(([, pattern]) => pattern.test(filename))?.[0];
    if (!mapName) continue;

    if (zipBuffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error(`Cabecera ZIP inválida: ${filename}`);
    const localNameLength = zipBuffer.readUInt16LE(localOffset + 26);
    const localExtraLength = zipBuffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = zipBuffer.subarray(dataStart, dataStart + compressedSize);
    if (method === 0) maps[mapName] = Buffer.from(compressed);
    else if (method === 8) maps[mapName] = inflateRawSync(compressed);
    else throw new Error(`Compresión ZIP no compatible (${method}): ${filename}`);
  }

  for (const mapName of Object.keys(wanted)) {
    if (!maps[mapName]) throw new Error(`Falta mapa ${mapName} en ZIP de ${assetId}`);
  }
  return maps;
}

async function getAmbientCgMaps(asset) {
  const result = await fetchJson(`https://ambientcg.com/api/v3/assets?id=${encodeURIComponent(asset.id)}&include=title,url,downloads,maps`);
  const metadata = result.assets?.[0];
  if (!metadata) throw new Error(`ambientCG no encontró el recurso ${asset.id}`);
  if (!metadata.maps?.includes('color') || !metadata.maps?.includes('normal') || !metadata.maps?.includes('roughness')) {
    throw new Error(`ambientCG no ofrece los tres mapas requeridos para ${asset.id}`);
  }
  const download = metadata.downloads?.find((item) => item.attributes === '1K-JPG');
  if (!download?.url) throw new Error(`ambientCG no ofrece 1K-JPG para ${asset.id}`);
  const zip = await fetchBuffer(download.url);
  return {
    maps: unzipJpgMaps(zip, asset.id),
    sourceUrl: metadata.url,
    title: metadata.title,
    credit: 'ambientCG (el API de recursos no expone autor individual)',
  };
}

async function getPolyHavenMaps(asset) {
  const [files, info] = await Promise.all([
    fetchJson(`https://api.polyhaven.com/files/${encodeURIComponent(asset.id)}`),
    fetchJson(`https://api.polyhaven.com/info/${encodeURIComponent(asset.id)}`),
  ]);
  const sources = {
    color: files.Diffuse?.['1k']?.jpg,
    normal: files.nor_gl?.['1k']?.jpg,
    roughness: files.Rough?.['1k']?.jpg,
  };
  for (const [mapName, source] of Object.entries(sources)) {
    if (!source?.url) throw new Error(`Poly Haven no ofrece mapa ${mapName} 1K-JPG para ${asset.id}`);
  }
  const entries = await Promise.all(Object.entries(sources).map(async ([name, source]) => [name, await fetchBuffer(source.url)]));
  const authors = Object.keys(info.authors || {});
  return {
    maps: Object.fromEntries(entries),
    sourceUrl: `https://polyhaven.com/a/${asset.id}`,
    title: info.name || asset.id,
    credit: authors.length ? authors.join(', ') : 'Poly Haven',
  };
}

async function encodeMap(buffer) {
  return sharp(buffer, { failOn: 'error' })
    .jpeg({ quality: QUALITY, mozjpeg: true, progressive: true })
    .toBuffer();
}

async function prepareAsset(asset) {
  const metadata = asset.provider === 'ambientCG'
    ? await getAmbientCgMaps(asset)
    : await getPolyHavenMaps(asset);
  const maps = {};
  for (const [type, source] of Object.entries(metadata.maps)) maps[type] = await encodeMap(source);
  const files = Object.fromEntries(Object.entries(maps).map(([type]) => [
    type,
    path.posix.join(asset.folder, `${slug(asset.name)}_${type}.jpg`),
  ]));
  return {
    asset,
    ...metadata,
    maps,
    files,
    bytes: Object.values(maps).reduce((sum, buffer) => sum + buffer.length, 0),
  };
}

async function listJpgFiles(dir, prefix = '') {
  let result = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return result;
    throw error;
  }
  for (const entry of entries) {
    const relative = path.posix.join(prefix, entry.name);
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) result = result.concat(await listJpgFiles(absolute, relative));
    else if (entry.isFile() && /\.jpe?g$/i.test(entry.name)) result.push({ relative, absolute, size: (await fs.stat(absolute)).size });
  }
  return result;
}

function renderCredits(textures) {
  const lines = [
    '# Créditos de texturas PBR',
    '',
    'Todos los mapas fueron descargados localmente en 1K-JPG y se distribuyen bajo CC0 1.0. No se cargan imágenes desde la web al ejecutar el simulador.',
    '',
    '| Textura | Autor / crédito | Origen | Enlace |',
    '| --- | --- | --- | --- |',
  ];
  for (const texture of textures) {
    lines.push(`| ${texture.label} | ${texture.credit} | ${texture.provider} | [${texture.sourceId}](${texture.sourceUrl}) |`);
  }
  lines.push('', 'Licencia: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).', '');
  return lines.join('\n');
}

async function main() {
  const prepared = [];
  const failed = [];
  const pending = [...TEXTURES];
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (pending.length) {
      const asset = pending.shift();
      try {
        console.log(`Descargando ${asset.provider}: ${asset.id}`);
        const result = await prepareAsset(asset);
        prepared.push(result);
        console.log(`  listo (${(result.bytes / 1024 / 1024).toFixed(2)} MiB comprimidos)`);
      } catch (error) {
        failed.push({ asset, reason: error.message });
        console.error(`  faltó ${asset.id}: ${error.message}`);
      }
    }
  });
  await Promise.all(workers);
  const textureOrder = new Map(TEXTURES.map((asset, index) => [asset.id, index]));
  prepared.sort((left, right) => textureOrder.get(left.asset.id) - textureOrder.get(right.asset.id));
  failed.sort((left, right) => textureOrder.get(left.asset.id) - textureOrder.get(right.asset.id));

  const replacedPaths = new Set(prepared.flatMap((item) => Object.values(item.files)));
  const existing = await listJpgFiles(OUTPUT_DIR);
  const otherBytes = existing
    .filter((file) => !replacedPaths.has(file.relative))
    .reduce((sum, file) => sum + file.size, 0);
  const accepted = [];
  const overBudget = [];
  let totalBytes = otherBytes;
  for (const item of prepared) {
    if (totalBytes + item.bytes > MAX_BYTES) {
      overBudget.push(item);
      continue;
    }
    accepted.push(item);
    totalBytes += item.bytes;
  }

  for (const item of accepted) {
    for (const [type, buffer] of Object.entries(item.maps)) {
      const output = path.join(OUTPUT_DIR, item.files[type]);
      await fs.mkdir(path.dirname(output), { recursive: true });
      await fs.writeFile(output, buffer);
    }
  }

  const manifestTextures = accepted.map(({ asset, sourceUrl, title, credit, files }) => ({
    key: `${asset.folder}-${asset.name}`,
    name: asset.name,
    label: asset.label,
    family: asset.family,
    tintHex: asset.tintHex,
    provider: asset.provider,
    sourceId: asset.id,
    sourceTitle: title,
    sourceUrl,
    credit,
    files,
  }));
  const manifest = {
    license: 'CC0 1.0',
    textureLimitBytes: MAX_BYTES,
    textures: manifestTextures,
  };
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  await fs.writeFile(path.join(OUTPUT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  await fs.writeFile(path.join(OUTPUT_DIR, 'CREDITOS.md'), renderCredits(manifestTextures));

  const saved = await listJpgFiles(OUTPUT_DIR);
  const savedBytes = saved.reduce((sum, file) => sum + file.size, 0);
  console.log(`\nResumen: ${accepted.length}/${TEXTURES.length} texturas listas; ${(savedBytes / 1024 / 1024).toFixed(2)} / 25 MiB en mapas JPG.`);
  if (failed.length || overBudget.length || savedBytes > MAX_BYTES) {
    if (failed.length) {
      console.error('Fallos de descarga:');
      failed.forEach(({ asset, reason }) => console.error(`  - ${asset.id}: ${reason}`));
    }
    if (overBudget.length) {
      console.error(`Omitidas por superar el límite de 25 MiB: ${overBudget.map((item) => item.asset.id).join(', ')}`);
    }
    if (savedBytes > MAX_BYTES) console.error(`Los archivos JPG existentes exceden el límite por ${savedBytes - MAX_BYTES} bytes.`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('No se pudieron preparar las texturas PBR:', error);
  process.exitCode = 1;
});

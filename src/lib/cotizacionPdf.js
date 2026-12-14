const LIBRERIA_JSPDF = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const LIBRERIA_TABLA = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js';
const INTEGRIDAD_JSPDF = 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk';
const INTEGRIDAD_TABLA = 'sha384-fCAW/rDWORTbQXSiB7mOg0QtQ5c+r0f544y6XoKjuVva0nMBlCpNUjiFeG5iMdS3';
const promesasScripts = new Map();

function cargarScript(url, integrity, estaDisponible) {
  if (estaDisponible()) return Promise.resolve();
  if (promesasScripts.has(url)) return promesasScripts.get(url);
  const promesa = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.integrity = integrity;
    script.crossOrigin = 'anonymous';
    script.async = true;
    script.onload = () => (estaDisponible()
      ? resolve()
      : reject(new Error(`El script cargado no expuso la biblioteca esperada: ${url}`)));
    script.onerror = () => reject(new Error(`No se pudo cargar la biblioteca PDF desde cdnjs: ${url}`));
    document.head.appendChild(script);
  }).catch((error) => {
    promesasScripts.delete(url);
    throw error;
  });
  promesasScripts.set(url, promesa);
  return promesa;
}

async function cargarDependencias() {
  await cargarScript(LIBRERIA_JSPDF, INTEGRIDAD_JSPDF, () => Boolean(window.jspdf?.jsPDF));
  await cargarScript(LIBRERIA_TABLA, INTEGRIDAD_TABLA, () => Boolean(window.jspdf?.jsPDF?.API?.autoTable));
  if (!window.jspdf?.jsPDF?.API?.autoTable) {
    throw new Error('jsPDF AutoTable no quedó disponible. Revisa la conexión y vuelve a intentarlo.');
  }
}

function colorRgb(hex) {
  const seguro = /^#[\da-f]{6}$/i.test(hex || '') ? hex.slice(1) : 'd8d1c5';
  return [0, 2, 4].map((inicio) => Number.parseInt(seguro.slice(inicio, inicio + 2), 16));
}

function moneda(valor) {
  return `S/ ${Number(valor || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fechaLocal(fecha) {
  const año = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const día = String(fecha.getDate()).padStart(2, '0');
  return `${año}${mes}${día}`;
}

function fechaLegible(fecha) {
  return fecha.toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' });
}

function textoRecortado(pdf, texto, ancho) {
  const lineas = pdf.splitTextToSize(String(texto || '—'), ancho);
  return lineas.length > 2 ? `${lineas[0]} ${lineas[1].slice(0, 60)}…` : lineas.join(' ');
}

export function crearNumeroCotizacion(fecha, secuencia) {
  return `COT-${fechaLocal(fecha)}-${String(secuencia).padStart(3, '0')}`;
}

export function crearNombreArchivo(cliente, fecha) {
  const nombre = String(cliente || 'Cliente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Cliente';
  return `Cotizacion_${nombre}_${fechaLocal(fecha)}.pdf`;
}

export function calcularTotalesCotizacion(subtotal, preciosIncluyenIgv) {
  const base = Math.max(0, Number(subtotal) || 0);
  const igv = preciosIncluyenIgv ? base - (base / 1.18) : base * 0.18;
  return {
    subtotal: base,
    igv,
    total: preciosIncluyenIgv ? base : base + igv,
    preciosIncluyenIgv,
  };
}

export async function generarPdfCotizacion(datos, filasTabla = datos.informe.superficies) {
  if (!datos.captura) throw new Error('Guarda una vista del modelo antes de generar la cotización.');
  await cargarDependencias();

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const anchoPagina = pdf.internal.pageSize.getWidth();
  const totales = calcularTotalesCotizacion(datos.informe.total, datos.preciosIncluyenIgv);
  const fecha = fechaLegible(datos.fecha);
  const vence = fechaLegible(datos.vigencia);
  const cliente = datos.cliente;

  pdf.setProperties({
    title: `Cotización ${datos.folio} · E&K Rojitas`,
    subject: `Propuesta de materiales para ${datos.ambiente}`,
    author: 'E&K Rojitas',
  });
  pdf.setFillColor(239, 231, 220);
  pdf.rect(0, 0, anchoPagina, 36, 'F');
  pdf.setFillColor(107, 74, 58);
  pdf.circle(21, 17, 7, 'F');
  pdf.setTextColor(243, 238, 230);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text('E&K', 21, 18, { align: 'center' });
  pdf.setTextColor(52, 50, 47);
  pdf.setFont('times', 'bold');
  pdf.setFontSize(19);
  pdf.text('E&K Rojitas', 33, 16);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text('REVESTIMIENTOS · DISEÑO DE INTERIORES', 33, 22);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.text(datos.folio, anchoPagina - 14, 13, { align: 'right' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(`Emitida: ${fecha}`, anchoPagina - 14, 21, { align: 'right' });
  pdf.text(`Válida hasta: ${vence}`, anchoPagina - 14, 27, { align: 'right' });

  pdf.setTextColor(107, 74, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('CLIENTE', 14, 45);
  pdf.setTextColor(52, 50, 47);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(`Nombre: ${cliente.nombre.trim()}`, 14, 52);
  pdf.text(`Teléfono: ${cliente.telefono.trim()}`, 14, 58);
  if (cliente.documento.trim()) pdf.text(`DNI / RUC: ${cliente.documento.trim()}`, 14, 64);
  pdf.text(`Contacto de tienda: ${datos.contactoTienda.trim() || 'No indicado'}`, 110, 52);
  pdf.text(`Precios ${datos.preciosIncluyenIgv ? 'incluyen' : 'no incluyen'} IGV`, 110, 58);

  pdf.setTextColor(107, 74, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('AMBIENTE Y MEDIDAS', 14, 73);
  pdf.setTextColor(52, 50, 47);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(`${datos.ambiente} · ${datos.nombrePreset}`, 14, 80);
  pdf.text(`Largo ${datos.room.largo.toFixed(2)} m · Ancho ${datos.room.ancho.toFixed(2)} m · Alto ${datos.room.alto.toFixed(2)} m`, 14, 86);
  const areaPared = datos.informe.superficies.find((superficie) => superficie.tipoSuperficie === 'pared')?.areaNetaM2 || 0;
  pdf.text(`Área de piso: ${datos.informe.areaPisoM2.toFixed(2)} m² · Pared neta revestida: ${areaPared.toFixed(2)} m²`, 14, 92);

  pdf.setDrawColor(217, 207, 192);
  pdf.roundedRect(14, 98, 102, 57, 1.5, 1.5, 'S');
  pdf.addImage(datos.captura, 'JPEG', 15, 99, 100, 55, undefined, 'FAST');
  pdf.setTextColor(107, 74, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7);
  pdf.text('VISTA DEL DISEÑO', 14, 160);

  pdf.setTextColor(107, 74, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8);
  pdf.text('PALETA SELECCIONADA', 126, 104);
  const muestras = [
    { tipo: 'Piso', material: datos.piso },
    { tipo: 'Pared', material: datos.pared },
  ];
  muestras.forEach(({ tipo, material }, index) => {
    const y = 116 + index * 24;
    const [r, g, b] = colorRgb(material?.colorHex);
    pdf.setFillColor(r, g, b);
    pdf.setDrawColor(190, 180, 165);
    pdf.circle(133, y, 7, 'FD');
    pdf.setTextColor(52, 50, 47);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7);
    pdf.text(tipo, 145, y - 2);
    pdf.setFont('helvetica', 'normal');
    pdf.text(textoRecortado(pdf, material?.nombre, 49), 145, y + 3);
    pdf.text((material?.colorBase || 'Neutro').slice(0, 40), 145, y + 7);
  });

  const filas = filasTabla.map((superficie) => [
    superficie.mat.codigo || '—',
    superficie.mat.nombre,
    superficie.mat.formatoCm || `${superficie.mat.pieza.ancho}x${superficie.mat.pieza.largo}`,
    `${superficie.areaNetaM2.toFixed(2)} m²`,
    `${superficie.mermaPct}%`,
    String(superficie.cajas),
    moneda(superficie.mat.precioCaja),
    moneda(superficie.costo),
  ]);
  pdf.autoTable({
    startY: 165,
    margin: { left: 14, right: 14 },
    head: [['Código', 'Descripción', 'Formato', 'm² requeridos', 'Merma', 'Cajas', 'Precio caja', 'Subtotal']],
    body: filas,
    theme: 'grid',
    headStyles: { fillColor: [107, 74, 58], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7 },
    styles: { font: 'helvetica', fontSize: 6.7, cellPadding: 2, textColor: [52, 50, 47], lineColor: [217, 207, 192], lineWidth: 0.15, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 17 },
      1: { cellWidth: 53 },
      2: { cellWidth: 18 },
      3: { cellWidth: 20, halign: 'right' },
      4: { cellWidth: 12, halign: 'right' },
      5: { cellWidth: 12, halign: 'right' },
      6: { cellWidth: 25, halign: 'right' },
      7: { cellWidth: 25, halign: 'right' },
    },
    showHead: 'everyPage',
  });

  let y = pdf.lastAutoTable.finalY + 9;
  if (y > 258) {
    pdf.addPage();
    y = 22;
  }
  const x = anchoPagina - 75;
  pdf.setTextColor(52, 50, 47);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.text(datos.preciosIncluyenIgv ? 'Subtotal materiales (precios incluyen IGV)' : 'Subtotal de materiales', x, y);
  pdf.text(moneda(totales.subtotal), anchoPagina - 14, y, { align: 'right' });
  pdf.text(datos.preciosIncluyenIgv ? 'IGV incluido (18 %)' : 'IGV (18 %)', x, y + 6);
  pdf.text(moneda(totales.igv), anchoPagina - 14, y + 6, { align: 'right' });
  pdf.setDrawColor(176, 141, 87);
  pdf.line(x, y + 9, anchoPagina - 14, y + 9);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('TOTAL', x, y + 16);
  pdf.text(moneda(totales.total), anchoPagina - 14, y + 16, { align: 'right' });

  let notasY = y + 26;
  if (notasY > 268) {
    pdf.addPage();
    notasY = 20;
  }
  pdf.setTextColor(107, 74, 58);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7);
  pdf.text('NOTAS', 14, notasY);
  pdf.setTextColor(82, 77, 69);
  pdf.setFont('helvetica', 'normal');
  pdf.text('Cotización referencial; el stock y el precio pueden variar.', 14, notasY + 5);
  pdf.text('Compra por cajas completas. Confirma existencias, formato y tono antes de comprar.', 14, notasY + 10);
  pdf.text(`Contacto de tienda: ${datos.contactoTienda.trim() || 'Solicitar en tienda E&K Rojitas'}`, 14, notasY + 15);

  const paginas = pdf.internal.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina += 1) {
    pdf.setPage(pagina);
    pdf.setDrawColor(217, 207, 192);
    pdf.line(14, 285, anchoPagina - 14, 285);
    pdf.setTextColor(98, 94, 87);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.text('Cotización referencial · E&K Rojitas', 14, 290);
    pdf.text(`Página ${pagina} de ${paginas}`, anchoPagina - 14, 290, { align: 'right' });
  }
  const archivo = crearNombreArchivo(cliente.nombre, datos.fecha);
  const blob = pdf.output('blob');
  return { folio: datos.folio, archivo, paginas, blob };
}

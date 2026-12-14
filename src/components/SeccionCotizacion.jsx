import { useMemo, useState } from 'react';
import { calcularInforme } from '../lib/calculos.js';
import {
  calcularTotalesCotizacion,
  crearNumeroCotizacion,
  generarPdfCotizacion,
} from '../lib/cotizacionPdf.js';
import { HABITACIONES } from '../lib/habitaciones.js';
import { useCatalogo, useMaterial } from '../store/useCatalogo.js';
import { useStore } from '../store/useStore.js';

const moneda = (valor) => `S/ ${Number(valor || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fechaCodigo = (fecha) => `${fecha.getFullYear()}${String(fecha.getMonth() + 1).padStart(2, '0')}${String(fecha.getDate()).padStart(2, '0')}`;

function sumarDias(fecha, dias) {
  const vencimiento = new Date(fecha);
  vencimiento.setDate(vencimiento.getDate() + dias);
  return vencimiento;
}

function siguienteFolio(fecha) {
  const clave = `ek-cotizacion-${fechaCodigo(fecha)}`;
  const guardada = localStorage.getItem(clave);
  const ultimaSecuencia = guardada === null ? 0 : Number(guardada);
  if (!Number.isSafeInteger(ultimaSecuencia) || ultimaSecuencia < 0) {
    throw new Error('El contador local de cotizaciones no es válido. Borra el dato de cotización diaria del navegador y vuelve a intentar.');
  }
  const secuencia = ultimaSecuencia + 1;
  if (!Number.isSafeInteger(secuencia)) throw new Error('Se alcanzó el límite del contador diario de cotizaciones.');
  localStorage.setItem(clave, String(secuencia));
  return crearNumeroCotizacion(fecha, secuencia);
}

export default function SeccionCotizacion({ capturar }) {
  const store = useStore();
  const cargando = useCatalogo((state) => state.cargando);
  const piso = useMaterial(store.pisoId);
  const pared = useMaterial(store.paredId);
  const [cliente, setCliente] = useState({ nombre: '', telefono: '', documento: '' });
  const [contactoTienda, setContactoTienda] = useState('');
  const [vigenciaDias, setVigenciaDias] = useState('7');
  const [preciosIncluyenIgv, setPreciosIncluyenIgv] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [resultado, setResultado] = useState(null);

  const informe = useMemo(() => calcularInforme({
    room: store.room, piso, pared, revestidas: store.revestidas, zocalo: store.zocalo, enchape: store.enchape,
    aberturas: store.aberturas, calc: store.calc, junta: store.junta,
  }), [store.room, piso, pared, store.revestidas, store.zocalo, store.enchape, store.aberturas, store.calc, store.junta]);
  const totales = calcularTotalesCotizacion(informe.total, preciosIncluyenIgv);
  const areaPared = informe.superficies.find((superficie) => superficie.tipoSuperficie === 'pared')?.areaNetaM2 || 0;
  const preset = HABITACIONES[store.habitacionId];
  const textoWhatsApp = [
    `¡Hola, ${cliente.nombre.trim() || 'qué tal'}! 😊`,
    'Te compartimos la cotización que hemos preparado para tu proyecto.',
    'En el PDF de la cotización encontrarás los materiales seleccionados, las cantidades necesarias y el detalle de los precios.',
    'Esperamos que nuestra propuesta sea de tu agrado. Si tienes alguna consulta, estamos a tu disposición.',
    '¡Muchas gracias por considerar a E&K Rojitas!',
  ].join('\n\n');

  const cambiarCliente = (campo, valor) => setCliente((actual) => ({ ...actual, [campo]: valor }));

  const generar = async (event) => {
    event.preventDefault();
    setError('');
    setAviso('');
    setResultado(null);
    if (!cliente.nombre.trim() || !cliente.telefono.trim()) {
      setError('Completa el nombre y el teléfono del cliente para generar la cotización.');
      return;
    }
    if (!Number.isInteger(Number(vigenciaDias)) || Number(vigenciaDias) < 1 || Number(vigenciaDias) > 365) {
      setError('La vigencia debe ser un número entero entre 1 y 365 días.');
      return;
    }
    if (!piso || !pared) {
      setError('Espera a que el catálogo termine de cargar para incluir los materiales seleccionados.');
      return;
    }
    if (informe.superficies.length === 0) {
      setError('El cálculo no tiene superficies con material. Selecciona un piso y revisa el revestimiento de las paredes.');
      return;
    }

    setGenerando(true);
    try {
      const capturaModelo = capturar();
      const fechaEmision = new Date();
      const dias = Number(vigenciaDias);
      const folio = siguienteFolio(fechaEmision);
      const pdf = await generarPdfCotizacion({
        cliente,
        contactoTienda,
        folio,
        fecha: fechaEmision,
        vigencia: sumarDias(fechaEmision, dias),
        vigenciaDias: dias,
        ambiente: store.ambiente,
        nombrePreset: preset?.nombre || 'Personalizado',
        room: store.room,
        informe,
        captura: capturaModelo,
        piso,
        pared,
        preciosIncluyenIgv,
      });
      setResultado(pdf);
    } catch (generacionError) {
      setError(generacionError.message || 'No se pudo generar la cotización PDF.');
    } finally {
      setGenerando(false);
    }
  };

  const descargarPdf = () => {
    const url = URL.createObjectURL(resultado.blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = resultado.archivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  // Perú: 9 dígitos => antepone 51. Si el número no es válido, abre WhatsApp sin destinatario.
  const numeroWhatsApp = () => {
    const digitos = cliente.telefono.replace(/\D/g, '');
    if (digitos.length === 9) return `51${digitos}`;
    if (digitos.length === 11 && digitos.startsWith('51')) return digitos;
    return '';
  };

  const compartirWhatsApp = async () => {
    setError('');
    setAviso('');
    if (!resultado?.blob) {
      setError('Primero genera la cotización PDF.');
      return;
    }

    const archivo = new File([resultado.blob], resultado.archivo, { type: 'application/pdf' });
    const puedeCompartirArchivo = Boolean(navigator.share) && Boolean(navigator.canShare?.({ files: [archivo] }));

    // Chrome, Edge, Safari y móviles: se comparte el PDF junto con el mensaje.
    if (puedeCompartirArchivo) {
      try {
        await navigator.share({
          files: [archivo],
          title: `Cotización ${resultado.folio} · E&K Rojitas`,
          text: textoWhatsApp,
        });
      } catch (errorCompartir) {
        if (errorCompartir?.name !== 'AbortError') {
          setError('No se pudo abrir la ventana para compartir. Inténtalo nuevamente.');
        }
      }
      return;
    }

    // Plan B (Firefox y otros): descarga el PDF y abre WhatsApp con el mensaje.
    // Todo es síncrono (sin await) para que el navegador no bloquee la ventana emergente.
    descargarPdf();
    const ventana = window.open(`https://wa.me/${numeroWhatsApp()}?text=${encodeURIComponent(textoWhatsApp)}`, '_blank', 'noopener');
    setAviso(ventana === null
      ? 'El PDF se descargó, pero el navegador bloqueó la ventana de WhatsApp. Permite las ventanas emergentes e inténtalo de nuevo.'
      : 'Tu navegador no permite adjuntar archivos automáticamente. El PDF se descargó: adjúntalo (o arrástralo) en el chat de WhatsApp.');
  };

  return (
    <div className="quote-layout">
      <form className="quote-form" onSubmit={generar}>
        <div className="quote-fields">
          <label className="quote-field">
            <span>Nombre del cliente</span>
            <input className="campo" autoComplete="name" required maxLength={100} value={cliente.nombre} onChange={(event) => cambiarCliente('nombre', event.target.value)} />
          </label>
          <label className="quote-field">
            <span>Teléfono del cliente</span>
            <input className="campo" type="tel" autoComplete="tel" required maxLength={30} value={cliente.telefono} onChange={(event) => cambiarCliente('telefono', event.target.value)} />
          </label>
          <label className="quote-field">
            <span>DNI / RUC <small>Opcional</small></span>
            <input className="campo" inputMode="numeric" maxLength={20} value={cliente.documento} onChange={(event) => cambiarCliente('documento', event.target.value)} />
          </label>
          <label className="quote-field">
            <span>WhatsApp / contacto de tienda <small>Opcional</small></span>
            <input className="campo" type="tel" autoComplete="tel" maxLength={30} value={contactoTienda} onChange={(event) => setContactoTienda(event.target.value)} />
          </label>
          <label className="quote-field">
            <span>Vigencia de la cotización · días</span>
            <input className="campo" type="number" min="1" max="365" step="1" required value={vigenciaDias} onChange={(event) => setVigenciaDias(event.target.value)} />
          </label>
        </div>
        <label className="quote-switch">
          <input type="checkbox" checked={preciosIncluyenIgv} onChange={(event) => setPreciosIncluyenIgv(event.target.checked)} />
          <span>Los precios por caja ya incluyen IGV (18 %)</span>
        </label>
        <p className="quote-tax-note">
          Por defecto se asume que los precios no incluyen IGV. El PDF mostrará claramente la opción elegida.
        </p>
        <div className="quote-live-summary">
          <div><span>Área de piso</span><strong>{informe.areaPisoM2.toFixed(2)} m²</strong></div>
          <div><span>Pared revestida neta</span><strong>{areaPared.toFixed(2)} m²</strong></div>
          <div><span>Costo de materiales</span><strong>{moneda(informe.total)}</strong></div>
          <div><span>{preciosIncluyenIgv ? 'Total (IGV incluido)' : 'Total con IGV'}</span><strong>{moneda(totales.total)}</strong></div>
        </div>
        <div className="quote-lines">
          {informe.superficies.map((superficie) => (
            <div key={superficie.nombre}>
              <span>{superficie.nombre} · {superficie.mat.nombre}</span>
              <strong>{superficie.areaNetaM2.toFixed(2)} m² · {superficie.cajas} cajas · {moneda(superficie.costo)}</strong>
            </div>
          ))}
        </div>
        {error && <p className="quote-error" role="alert">{error}</p>}
        {aviso && <p className="quote-success" role="status">{aviso}</p>}
        {resultado && <p className="quote-success" role="status">Cotización preparada: {resultado.folio} · {resultado.paginas} página(s). El PDF está listo para compartir.</p>}
        <div className="quote-actions">
          <button type="submit" className="btn btn-primario" disabled={generando || cargando}>
            {generando ? 'Generando PDF…' : 'Generar cotización PDF'}
          </button>
          <button type="button" className="btn" onClick={compartirWhatsApp} disabled={!resultado || generando}>
            Compartir PDF y mensaje
          </button>
        </div>
        <p className="quote-disclaimer">
          Cotización referencial; el stock y el precio pueden variar. Compra por cajas completas. La cotización se genera en este navegador.
        </p>
        {resultado && <p className="quote-filename">Archivo preparado: {resultado.archivo}</p>}
      </form>

      <aside className="quote-side-note">
        <div className="section-eyebrow">Incluido en el documento</div>
        <ul>
          <li>Identificador consecutivo y vigencia configurable.</li>
          <li>Datos del cliente, habitación y superficies actuales.</li>
          <li>Captura del modelo 3D y paleta de los materiales.</li>
          <li>Rendimiento, merma, cajas, precio por caja y subtotales.</li>
          <li>Resumen de IGV y total calculado a partir del informe actual.</li>
        </ul>
        <p>La cotización refleja el mismo número de cajas y subtotales de la calculadora. Los datos permanecen en el navegador; el PDF se crea localmente.</p>
      </aside>
    </div>
  );
}

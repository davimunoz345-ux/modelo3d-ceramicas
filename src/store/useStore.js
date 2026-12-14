// Estado compartido entre las 3 páginas: lo elegido en el modelo 3D llega directo a Costos.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { HABITACIONES } from '../lib/habitaciones.js';

export const PAREDES = ['fondo', 'izquierda', 'derecha', 'frente'];
export const NOMBRE_PARED = { fondo: 'Fondo', izquierda: 'Izquierda', derecha: 'Derecha', frente: 'Frente' };

function aberturasDePreset(id, preset) {
  return [...preset.puertas, ...preset.ventanas].map((abertura, index) => ({
    ...abertura,
    id: `${id}-${abertura.tipo}-${index + 1}`,
  }));
}

export const useStore = create(
  persist(
    (set) => ({
      room: { ancho: 3.8, largo: 4.5, alto: 2.6 }, // metros
      ambiente: 'Sala',
      habitacionId: 'S2',
      vista: 'axo',
      iluminacion: 'dia',
      compararOriginal: false,
      pisoId: 'producto-cer0021',
      paredId: 'producto-cer0223',
      junta: { mm: 3, color: '#d9d5cd' },
      zocalo: { cm: 10, color: '#f1eee8' },
      pintura: '#ece6da',
      enchape: { completo: false, m: 0.6 },
      giroPiso: false,
      giroPared: false,
      revestidas: { fondo: false, izquierda: false, derecha: false, frente: false },
      calc: { margen: 5, reutilizar: true, girar: false },
      aberturas: aberturasDePreset('S2', HABITACIONES.S2), // {id, tipo, pared, ancho, alto, alzado, cantidad}
      captura: null,

      setRoom: (p) => set((s) => ({ room: { ...s.room, ...p }, habitacionId: 'personalizado' })),
      setAmbiente: (ambiente) => set({ ambiente }),
      setHabitacion: (id) => {
        if (id === 'personalizado') {
          set({ habitacionId: id });
          return;
        }
        const preset = HABITACIONES[id];
        if (!preset) throw new Error(`No existe el preset de habitación "${id}".`);
        set({
          habitacionId: id,
          ambiente: preset.ambiente,
          room: { ancho: preset.ancho, largo: preset.largo, alto: preset.alto },
          aberturas: aberturasDePreset(id, preset),
          enchape: { completo: Boolean(preset.revestimientoCompleto), m: preset.alturaRevestimiento },
          revestidas: preset.revestidas,
        });
      },
      setVista: (vista) => set({ vista }),
      setIluminacion: (iluminacion) => set({ iluminacion }),
      setCompararOriginal: (compararOriginal) => set({ compararOriginal }),
      setPiso: (pisoId) => set({ pisoId }),
      setPared: (paredId) => set({ paredId }),
      setJunta: (p) => set((s) => ({ junta: { ...s.junta, ...p } })),
      setZocalo: (p) => set((s) => ({ zocalo: { ...s.zocalo, ...p } })),
      setPintura: (pintura) => set({ pintura }),
      setEnchape: (p) => set((s) => ({ enchape: { ...s.enchape, ...p } })),
      setGiroPiso: (giroPiso) => set({ giroPiso }),
      setGiroPared: (giroPared) => set({ giroPared }),
      setRevestida: (pared, v) => set((s) => ({ revestidas: { ...s.revestidas, [pared]: v } })),
      setCalc: (p) => set((s) => ({ calc: { ...s.calc, ...p } })),
      setCaptura: (captura) => set({ captura }),
      agregarAbertura: (tipo) => set((s) => ({
        aberturas: [...s.aberturas, {
          id: `ab-${Date.now().toString(36)}`, tipo, pared: 'frente',
          ancho: tipo === 'puerta' ? 0.9 : 1.2, alto: tipo === 'puerta' ? 2.1 : 1.0,
          alzado: tipo === 'puerta' ? 0 : 1.0, cantidad: 1,
        }],
      })),
      editarAbertura: (id, p) => set((s) => ({ aberturas: s.aberturas.map((a) => (a.id === id ? { ...a, ...p } : a)) })),
      quitarAbertura: (id) => set((s) => ({ aberturas: s.aberturas.filter((a) => a.id !== id) })),
    }),
    {
      name: 'modelo3d-config-v1',
      version: 3,
      migrate: (persistido, version) => {
        let estado = persistido;
        if (version < 2) {
          estado = {
            ...estado,
            habitacionId: 'personalizado',
            ambiente: estado.ambiente || 'Sala',
            vista: ['2', '4'].includes(estado.vista) ? 'axo' : estado.vista || 'axo',
            iluminacion: 'dia',
            compararOriginal: false,
          };
        }
        if (version < 3) {
          const margenGuardado = Number(estado.calc && estado.calc.margen);
          const opciones = [5, 10, 15];
          const margen = opciones.includes(margenGuardado)
            ? margenGuardado
            : opciones.reduce((cercano, opcion) => (
              Math.abs(opcion - (Number.isFinite(margenGuardado) ? margenGuardado : 5))
                < Math.abs(cercano - (Number.isFinite(margenGuardado) ? margenGuardado : 5))
                ? opcion
                : cercano
            ), 5);
          estado = {
            ...estado,
            calc: { reutilizar: true, girar: false, ...(estado.calc || {}), margen },
          };
        }
        return estado;
      },
      partialize: (s) => {
        const { captura, ...resto } = s;
        return Object.fromEntries(Object.entries(resto).filter(([, v]) => typeof v !== 'function'));
      },
    },
  ),
);

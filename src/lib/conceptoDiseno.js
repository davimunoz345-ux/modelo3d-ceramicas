const DESCRIPTORES = {
  Madera: 'la calidez de la madera',
  'Mármol': 'vetas elegantes de inspiración marmórea',
  Cemento: 'una textura serena de cemento',
  Piedra: 'una textura natural de piedra',
  'Liso/Diseño': 'superficies limpias y equilibradas',
};

function nombreEstilo(material) {
  return DESCRIPTORES[material?.estilo] || 'tonos neutros y atemporales';
}

export function generarConcepto(ambiente, preset, piso, pared) {
  const nombreEspacio = preset?.nombre
    ? `«${preset.nombre}»`
    : `personalizada para ${ambiente.toLocaleLowerCase('es')}`;
  const ambientePiso = nombreEstilo(piso);
  const ambientePared = nombreEstilo(pared);
  const tonoPared = pared?.colorBase ? ` en tonos ${pared.colorBase.toLocaleLowerCase('es')}` : '';
  return [
    `Una propuesta ${nombreEspacio}, diseñada para sentirse serena, cómoda y luminosa.`,
    `El piso aporta ${ambientePiso}; la pared suma ${ambientePared}${tonoPared}, en una composición equilibrada para el uso diario.`,
  ].join(' ');
}

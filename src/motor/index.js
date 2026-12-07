// Puerta de entrada al motor. No toca la pantalla ni el reloj real:
// por eso se puede usar igual con pantalla que sin ella.
export { crearAzar, UNA_VUELTA } from './azar.js';
export { PARAMS_LUGAR, L, VERSION_MODELO, METROS_POR_UNIDAD, aMetros, aUnidades, alMotor, puntoDeEntrada, xDelAviso, ESCENARIO } from './lugar.js';
export { definirEspecie, variarEspecie } from './especie.js';
export { RANA_COMUN } from '../especies/rana-comun.js';
export { CULEBRA_VIPERINA } from '../especies/culebra-viperina.js';
export { llegadaDeDepredadores, pasoCulebra } from './depredador.js';
export { llegadaDeForasteros } from './inmigracion.js';
export { SERIES_HISTORIA, diaDe, nuevaHistoria, contarRanas, superficieDeAgua, apuntarCenso, aniosDeUnaGeneracion, resumenDelMundo } from './historia.js';
export { MIN_DIA, MESES, INICIO, fecha, esDeDia, estacionDe, diasDelMes, textoFecha } from './calendario.js';
export { LLUVIA_MM, TEMPERATURA, TEMP_MAXIMA, TEMP_MINIMA, HUMEDAD, temperaturaDe, presionDeSaturacion, sequedadDelAire, sequedadMediaDelDia, ponerElAire, llueve, climaDelDia, caerLluvia, radioSegunNivel } from './clima.js';
export { ANCHO, ALTO, balanceDeAgua, gastarEnergia, calcularPesos, peligroCerca, aSalvo, decidir, rendimiento, buscar, deambular, masCercana, nuevaRana, edad, adultosQueCaben, masaDe, perdidaPorLaPiel } from './rana.js';
export { crearMundo, conectar, poner, quitar, tic, huella } from './mundo.js';
export { ESPECIES } from '../especies/todas.js';
export { FORMATO_GUARDADO, exportarMundo, importarMundo } from './guardado.js';

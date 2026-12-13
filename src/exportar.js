// Exporta la pizarra como imagen PNG. Dibuja todo en un lienzo (canvas), sin depender de la pantalla:
// el resultado es siempre igual, sin importar el zoom, el scroll o el tamaño de la ventana.
// Sirve tanto para la pizarra en curso como para un partido guardado (misma forma de datos).
import { MARCA } from "./config.js";
import { formatoNota, nombreCorto } from "./utils.js";
import { mediaPartido } from "./stats.js";

const ANCHO = 1600;
const MARGEN = 40;
const RADIO = 38; // radio de los círculos de jugador
const FUENTE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const COLOR_TEXTO = "#e8eef0";
const COLOR_SUAVE = "#8b999f";
const COLOR_FONDO = "#0e1316";
const COLOR_TARJETA = "#1c252a";

// ---------- Utilidades de dibujo ----------
function cargarImagen(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); // si una foto falla, se exporta sin ella
    img.src = src;
  });
}

function rectRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function texto(ctx, t, x, y, { tam = 24, peso = 400, color = COLOR_TEXTO, alinear = "left", max } = {}) {
  ctx.font = `${peso} ${tam}px ${FUENTE}`;
  while (max && ctx.measureText(t).width > max && tam > 14) {
    tam -= 1; // si no cabe, se reduce la letra
    ctx.font = `${peso} ${tam}px ${FUENTE}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = alinear;
  ctx.textBaseline = "middle";
  ctx.fillText(t, x, y);
}

// Etiqueta ovalada centrada en cx (para la nota y el nombre)
function pildora(ctx, t, cx, cy, { tam, color, fondo }) {
  ctx.font = `500 ${tam}px ${FUENTE}`;
  const w = ctx.measureText(t).width + 22;
  const h = tam + 12;
  rectRedondeado(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = fondo;
  ctx.fill();
  texto(ctx, t, cx, cy + 1, { tam, peso: 500, color, alinear: "center" });
}

// ---------- Piezas de la imagen ----------
function dibujarCampo(ctx, x, y, w, h) {
  ctx.save();
  rectRedondeado(ctx, x, y, w, h, 18);
  ctx.clip();
  for (let i = 0; x + i * w * 0.095 < x + w; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#2c6b4a" : "#2f7350";
    ctx.fillRect(x + i * w * 0.095, y, w * 0.095 + 1, h);
  }
  ctx.restore();

  // Líneas (mismas medidas que el campo de la pantalla: 105 x 68)
  const s = w / 105;
  ctx.strokeStyle = "rgba(255,255,255,.55)";
  ctx.lineWidth = 0.25 * s;
  const rect = (a, b, c, d) => ctx.strokeRect(x + a * s, y + b * s, c * s, d * s);
  rect(2, 2, 101, 64);
  rect(2, 13.8, 16.5, 40.3);
  rect(2, 24.8, 5.5, 18.3);
  rect(86.5, 13.8, 16.5, 40.3);
  rect(97.5, 24.8, 5.5, 18.3);
  ctx.beginPath();
  ctx.moveTo(x + 52.5 * s, y + 2 * s);
  ctx.lineTo(x + 52.5 * s, y + 66 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + 52.5 * s, y + 34 * s, 9 * s, 0, Math.PI * 2);
  ctx.stroke();
}

// Candado dibujado con formas (no depende de fuentes de emoji)
function dibujarCandado(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = COLOR_TEXTO;
  ctx.fillStyle = COLOR_TEXTO;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 9, Math.PI, 0);
  ctx.moveTo(cx + 9, cy - 4);
  ctx.lineTo(cx + 9, cy);
  ctx.moveTo(cx - 9, cy - 4);
  ctx.lineTo(cx - 9, cy);
  ctx.stroke();
  rectRedondeado(ctx, cx - 14, cy - 1, 28, 21, 4);
  ctx.fill();
  ctx.restore();
}

// Círculo del jugador con dorsal o foto, su nota y su nombre debajo
function dibujarFicha(ctx, j, foto, nota, cx, cy, colores, conBloqueo = false) {
  // El bloqueo es un estado actual: solo se muestra en la pizarra en curso (y solo si no tiene nota),
  // nunca en un partido ya guardado, para no reescribir el pasado.
  const bloqueado = conBloqueo && j.bloqueado && nota == null;
  const color = bloqueado ? "#5b6770" : j.posicion === "POR" ? colores.secundario : colores.principal;
  ctx.beginPath();
  ctx.arc(cx, cy, RADIO, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  if (bloqueado) {
    dibujarCandado(ctx, cx, cy);
  } else if (foto) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, RADIO, 0, Math.PI * 2);
    ctx.clip();
    const lado = Math.min(foto.width, foto.height); // recorte cuadrado centrado
    ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, cx - RADIO, cy - RADIO, RADIO * 2, RADIO * 2);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, RADIO, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.stroke();
    // El dorsal va en una insignia abajo a la derecha
    ctx.beginPath();
    ctx.arc(cx + RADIO * 0.7, cy + RADIO * 0.7, 16, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(10,15,18,.9)";
    ctx.fill();
    texto(ctx, String(j.dorsal), cx + RADIO * 0.7, cy + RADIO * 0.7 + 1, { tam: 17, peso: 700, color: "#fff", alinear: "center" });
  } else {
    texto(ctx, String(j.dorsal), cx, cy + 1, { tam: 30, peso: 700, color: COLOR_FONDO, alinear: "center" });
  }

  const etiqueta = bloqueado ? "bloqueado" : nota != null ? `${formatoNota(nota)}/10` : "—/10";
  pildora(ctx, etiqueta, cx, cy + RADIO + 20, { tam: 18, color: bloqueado ? COLOR_SUAVE : colores.principal, fondo: "rgba(10,15,18,.85)" });
  pildora(ctx, nombreCorto(j), cx, cy + RADIO + 52, { tam: 20, color: COLOR_TEXTO, fondo: "rgba(10,15,18,.85)" });
}

// Cuadro con el escudo de un equipo (o su inicial si no hay imagen)
function cuadroEscudo(ctx, imagen, nombre, x, y, colores) {
  rectRedondeado(ctx, x, y, 100, 100, 16);
  ctx.fillStyle = COLOR_TARJETA;
  ctx.fill();
  if (imagen) {
    const e = Math.min(80 / imagen.width, 80 / imagen.height);
    ctx.drawImage(imagen, x + 50 - (imagen.width * e) / 2, y + 50 - (imagen.height * e) / 2, imagen.width * e, imagen.height * e);
  } else {
    texto(ctx, (nombre[0] || "?").toUpperCase(), x + 50, y + 52, { tam: 56, peso: 700, color: colores.principal, alinear: "center" });
  }
}

// Círculo pequeño con foto o con una etiqueta (para el director técnico)
function dibujarCirculo(ctx, foto, etiqueta, cx, cy, r, color) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (foto) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    const lado = Math.min(foto.width, foto.height);
    ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    texto(ctx, etiqueta, cx, cy + 1, { tam: 20, peso: 700, color: COLOR_FONDO, alinear: "center" });
  }
}

// ---------- Función principal ----------
// club: el club activo · partido: { formacion, dt, rival, fecha, titulares, suplentes, notas }
export async function crearImagen({ club, partido, rivalEscudo }) {
  const colores = club.colores;
  const enCurso = !partido.id; // la pizarra en curso no tiene id; un partido guardado sí
  // La ficha actual del club o, si ya no está en la plantilla, la copia que guardó el partido (sin foto)
  const buscar = (id) => club.jugadores.find((j) => j.id === id) ?? (partido.jugadores?.[id] && { id, ...partido.jugadores[id] });
  const titulares = partido.titulares.map((t) => ({ ...t, j: buscar(t.id) })).filter((t) => t.j);
  const suplentes = partido.suplentes.map(buscar).filter(Boolean);

  // Cargar todas las imágenes antes de dibujar
  const fotos = {};
  await Promise.all([...titulares.map((t) => t.j), ...suplentes].map(async (j) => (fotos[j.id] = await cargarImagen(j.foto))));
  const escudo = await cargarImagen(club.escudo);
  const dt = club.dts?.find((d) => d.id === partido.dtId);
  const dtNombre = dt?.nombre || partido.dtNombre || "";
  const fotoDT = await cargarImagen(dt?.foto);
  const fotoRival = await cargarImagen(rivalEscudo ?? partido.rivalEscudo); // la de la pizarra o la de la biblioteca de rivales
  const rivalNombre = partido.rival || "";
  const aNumero = (v) => (v === "" || v == null || isNaN(Number(v)) ? null : Number(v));
  const gf = aNumero(partido.golesFavor);
  const gc = aNumero(partido.golesContra);
  const hayResultado = gf != null && gc != null;

  // Medidas
  const campoX = MARGEN;
  const campoY = 215;
  const campoAncho = ANCHO - MARGEN * 2;
  const campoAlto = Math.round((campoAncho * 68) / 105);
  const PASO = campoAncho / 8; // 8 suplentes por fila
  const filas = Math.ceil(suplentes.length / 8);
  const bancoY = campoY + campoAlto + 90;
  const alto = bancoY + (filas ? 50 + filas * 170 : 0) + 70;

  const canvas = document.createElement("canvas");
  canvas.width = ANCHO;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = COLOR_FONDO;
  ctx.fillRect(0, 0, ANCHO, alto);

  // ----- Cabecera: [fecha, formación y DT] · [escudo] marcador [escudo] · [media] -----
  // Centro: escudo del club, marcador y escudo del rival, con el nombre de cada equipo debajo
  const CX = 800;
  cuadroEscudo(ctx, escudo, club.nombre, CX - 255, 40, colores);
  cuadroEscudo(ctx, fotoRival, rivalNombre || "?", CX + 155, 40, colores);
  if (hayResultado) texto(ctx, `${gf}  –  ${gc}`, CX, 92, { tam: 84, peso: 700, alinear: "center", max: 230 });
  else texto(ctx, "vs", CX, 92, { tam: 40, color: COLOR_SUAVE, alinear: "center" });
  texto(ctx, club.nombre, CX - 205, 164, { tam: 28, peso: 700, alinear: "center", max: 230 });
  texto(ctx, rivalNombre, CX + 205, 164, { tam: 28, peso: 700, alinear: "center", max: 230 });

  // Izquierda: datos del partido y director técnico
  texto(ctx, partido.fecha || "", MARGEN, 66, { tam: 34, peso: 700, max: 440 });
  texto(ctx, [partido.formacion, partido.competicion].filter(Boolean).join("  ·  "), MARGEN, 106, { tam: 22, color: COLOR_SUAVE, max: 440 });
  if (dtNombre) {
    const cy = 158;
    const notaDT = partido.notas[partido.dtId];
    dibujarCirculo(ctx, fotoDT, "DT", MARGEN + 26, cy, 26, colores.principal);
    texto(ctx, dtNombre, MARGEN + 70, cy - 11, { tam: 26, peso: 700, max: 360 });
    texto(ctx, `Director técnico  ·  ${notaDT != null ? `${formatoNota(notaDT)}/10` : "sin nota"}`, MARGEN + 70, cy + 17, { tam: 20, color: COLOR_SUAVE, max: 360 });
  }

  // Derecha: media del partido
  const media = mediaPartido(partido); // incluye (o no) al DT según DT_SUMA_AL_GLOBAL
  texto(ctx, "Media del partido", ANCHO - MARGEN, 66, { tam: 22, color: COLOR_SUAVE, alinear: "right" });
  if (media == null) texto(ctx, "sin notas", ANCHO - MARGEN, 112, { tam: 30, color: COLOR_SUAVE, alinear: "right" });
  else texto(ctx, formatoNota(media), ANCHO - MARGEN, 118, { tam: 72, peso: 700, color: colores.principal, alinear: "right" });

  // Campo y titulares
  dibujarCampo(ctx, campoX, campoY, campoAncho, campoAlto);
  titulares.forEach((t) => {
    dibujarFicha(ctx, t.j, fotos[t.j.id], partido.notas[t.j.id], campoX + (t.x / 100) * campoAncho, campoY + (t.y / 100) * campoAlto, colores, enCurso);
  });

  // Banquillo
  if (suplentes.length) {
    texto(ctx, "Banquillo", MARGEN, bancoY, { tam: 30, peso: 700 });
    suplentes.forEach((j, i) => {
      const cx = MARGEN + PASO / 2 + (i % 8) * PASO;
      const cy = bancoY + 50 + RADIO + 10 + Math.floor(i / 8) * 170;
      dibujarFicha(ctx, j, fotos[j.id], partido.notas[j.id], cx, cy, colores, enCurso);
    });
  }

  texto(ctx, `${MARCA.nombre} · ${MARCA.subtitulo}`, ANCHO - MARGEN, alto - 34, { tam: 20, color: COLOR_SUAVE, alinear: "right" });

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo generar la imagen"))), "image/png")
  );
}

// Nombre de archivo: "river-plate-vs-boca-2026-10-10.png"
export function nombreArchivo(club, partido) {
  const base = [club.nombre, partido.rival && `vs ${partido.rival}`, partido.fecha].filter(Boolean).join(" ");
  const limpio = base.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
  return `${limpio}.png`;
}

export function descargarImagen(blob, nombre) {
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

// Copia la imagen al portapapeles para pegarla con Ctrl+V (WhatsApp Web, Discord, documentos...).
// Recibe la PROMESA de la imagen (no la imagen ya lista): así el navegador mantiene el permiso
// del clic mientras se dibuja, lo que Safari exige.
export function copiarImagen(promesaBlob) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    return Promise.reject(new Error("Este navegador no permite copiar imágenes"));
  }
  return navigator.clipboard.write([new ClipboardItem({ "image/png": promesaBlob })]);
}

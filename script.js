"use strict";

document.documentElement.classList.add("js");

const portada = document.getElementById("portada");
const boton = document.getElementById("abrir");
const contenido = document.getElementById("contenido");
let reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Apertura del sobre ---------- */
document.body.classList.add("cerrada");

function revelarParrafos() {
  const parrafos = document.querySelectorAll(".revelar");

  if (!("IntersectionObserver" in window)) {
    parrafos.forEach((p) => p.classList.add("en-vista"));
    return;
  }

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;
      entrada.target.classList.add("en-vista");
      observador.unobserve(entrada.target);
    });
  }, { threshold: 0.15 });

  parrafos.forEach((p) => observador.observe(p));
}

boton.addEventListener("click", () => {
  boton.disabled = true;
  portada.classList.add("abriendo");

  setTimeout(() => {
    document.body.classList.remove("cerrada");
    window.scrollTo(0, 0);
    contenido.classList.add("visible");
    document.getElementById("saludo").focus({ preventScroll: true });
    revelarParrafos();
  }, reducirMovimiento ? 0 : 1300);
});

/* ---------- Escena nocturna ---------- */
const lienzo = document.getElementById("escena");
const ctx = lienzo.getContext("2d");
const TAU = Math.PI * 2;
let ancho = 0;
let alto = 0;
let escala = 1;
let fondo, luna, estrellas, flores, hierbas, luces, fugaz;
let animacion = null;
let ultimo = 0;
let reloj = 0;
let proximaFugaz = 0.4;

const azar = (min, max) => min + Math.random() * (max - min);

function capa(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * escala);
  c.height = Math.ceil(h * escala);
  const g = c.getContext("2d");
  g.scale(escala, escala);
  return [c, g];
}

function brillo(g, x, y, radio, color, alfa) {
  const d = g.createRadialGradient(x, y, 0, x, y, radio);
  d.addColorStop(0, `rgba(${color}, ${alfa})`);
  d.addColorStop(1, `rgba(${color}, 0)`);
  g.fillStyle = d;
  g.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

/* Cielo, montañas, bosque y niebla: se dibujan una sola vez */
function pintarFondo() {
  const [c, g] = capa(ancho, alto);
  const montanas = [
    { base: 0.62, alturaMax: 0.09, color: "#232a5c" },
    { base: 0.69, alturaMax: 0.07, color: "#171d43" },
    { base: 0.76, alturaMax: 0.05, color: "#0e132d" }
  ];
  montanas.forEach((m, n) => {
    g.fillStyle = m.color;
    g.beginPath();
    g.moveTo(0, alto);
    for (let x = 0; x <= ancho + 6; x += 6) {
      const onda = Math.sin(x * 0.011 + n * 2) * 0.6 + Math.sin(x * 0.029 + n * 5) * 0.3 + Math.sin(x * 0.083) * 0.08;
      g.lineTo(x, alto * (m.base - onda * m.alturaMax));
    }
    g.lineTo(ancho, alto);
    g.fill();

    const niebla = g.createLinearGradient(0, alto * (m.base - 0.04), 0, alto * (m.base + 0.07));
    niebla.addColorStop(0, "rgba(140, 160, 230, 0)");
    niebla.addColorStop(0.6, "rgba(140, 160, 230, 0.13)");
    niebla.addColorStop(1, "rgba(140, 160, 230, 0)");
    g.fillStyle = niebla;
    g.fillRect(0, alto * (m.base - 0.04), ancho, alto * 0.11);
  });

  // Siluetas de pinos
  g.fillStyle = "#070b18";
  for (let x = 0; x < ancho + 20; x += azar(9, 18)) {
    const h = alto * azar(0.05, 0.12);
    const y = alto * 0.84;
    g.beginPath();
    g.moveTo(x, y - h);
    for (let i = 1; i <= 4; i++) {
      g.lineTo(x + h * 0.07 * i, y - h + (h * i) / 4);
      g.lineTo(x + h * 0.02 * i, y - h + (h * i) / 4);
    }
    for (let i = 4; i >= 1; i--) {
      g.lineTo(x - h * 0.02 * i, y - h + (h * i) / 4);
      g.lineTo(x - h * 0.07 * i, y - h + (h * i) / 4);
    }
    g.fill();
  }
  g.fillRect(0, alto * 0.838, ancho, alto * 0.17);
  return c;
}

/* Luna con cráteres y halo: se pinta una vez y luego solo se mueve */
function pintarLuna() {
  const r = Math.max(22, Math.min(ancho, alto) * 0.065);
  const lado = r * 12;
  const [c, g] = capa(lado, lado);
  const m = lado / 2;
  brillo(g, m, m, r * 6, "150, 175, 255", 0.3);
  brillo(g, m, m, r * 2.2, "230, 235, 255", 0.5);
  const disco = g.createRadialGradient(m - r * 0.3, m - r * 0.3, 0, m, m, r);
  disco.addColorStop(0, "#ffffff");
  disco.addColorStop(1, "#c4cdea");
  g.fillStyle = disco;
  g.beginPath();
  g.arc(m, m, r, 0, TAU);
  g.fill();
  g.fillStyle = "rgba(110, 125, 175, 0.25)";
  for (const [x, y, t] of [[-0.35, -0.15, 0.2], [0.25, 0.3, 0.26], [0.35, -0.38, 0.12], [-0.2, 0.48, 0.1], [0.05, -0.05, 0.08]]) {
    g.beginPath();
    g.arc(m + x * r, m + y * r, t * r, 0, TAU);
    g.fill();
  }
  return { imagen: c, lado };
}

function dibujarCielo() {
  const cielo = ctx.createLinearGradient(0, 0, 0, alto);
  cielo.addColorStop(0, "#03040f");
  cielo.addColorStop(0.5, "#101a45");
  cielo.addColorStop(0.75, "#2b2352");
  cielo.addColorStop(1, "#05070f");
  ctx.fillStyle = cielo;
  ctx.fillRect(0, 0, ancho, alto);
}

function dibujarLuna() {
  // Recorre un arco suave de lado a lado (ida y vuelta en unos 50 segundos)
  const paso = Math.sin(reloj * 0.125);
  const x = ancho * (0.5 + paso * 0.36);
  const y = alto * (0.14 + paso * paso * 0.09) + Math.sin(reloj * 0.9) * 5;

  for (let i = 0; i < 4; i++) {
    const destino = x + (i - 1.5) * ancho * 0.22 + Math.sin(reloj * 0.4 + i) * 20;
    const haz = ctx.createLinearGradient(x, y, destino, alto * 0.85);
    haz.addColorStop(0, "rgba(180, 200, 255, 0.09)");
    haz.addColorStop(1, "rgba(180, 200, 255, 0)");
    ctx.fillStyle = haz;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(destino - ancho * 0.05, alto * 0.85);
    ctx.lineTo(destino + ancho * 0.05, alto * 0.85);
    ctx.fill();
  }
  ctx.drawImage(luna.imagen, x - luna.lado / 2, y - luna.lado / 2, luna.lado, luna.lado);
}

/* Cabeza de flor con volumen, luz a través del pétalo, nervaduras y rocío */
function pintarFlor(radio, tonos) {
  const lado = radio * 2.4;
  const [c, g] = capa(lado, lado);
  g.translate(lado / 2, lado / 2);
  const anillos = [[1, 7, 0], [0.74, 6, 0.4], [0.48, 5, 0.1]];

  anillos.forEach(([tam, total, giro]) => {
    const l = radio * tam;
    for (let i = 0; i < total; i++) {
      g.save();
      g.rotate(giro + (i * TAU) / total + azar(-0.08, 0.08));
      const color = g.createRadialGradient(0, 0, 0, 0, -l * 0.25, l);
      color.addColorStop(0, tonos[0]);
      color.addColorStop(0.62, tonos[1]);
      color.addColorStop(1, tonos[2]);
      g.fillStyle = color;
      g.shadowColor = "rgba(0, 0, 0, 0.5)";
      g.shadowBlur = radio * 0.16 * escala;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-l * 0.7, -l * 0.3, -l * 0.55, -l * 1.08, -l * 0.08, -l * 0.96);
      g.quadraticCurveTo(0, -l * 0.88, l * 0.08, -l * 0.98);
      g.bezierCurveTo(l * 0.55, -l * 1.08, l * 0.7, -l * 0.3, 0, 0);
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(255, 225, 235, 0.2)";
      g.lineWidth = 0.7;
      for (const v of [-0.22, -0.08, 0.08, 0.22]) {
        g.beginPath();
        g.moveTo(0, -l * 0.12);
        g.quadraticCurveTo(v * l * 0.6, -l * 0.5, v * l, -l * 0.82);
        g.stroke();
      }
      g.restore();
    }
  });

  brillo(g, 0, 0, radio * 0.3, "255, 200, 110", 0.9);
  g.fillStyle = "#ffe2a8";
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const d = radio * 0.035 * Math.sqrt(i);
    g.beginPath();
    g.arc(Math.cos(a) * d, Math.sin(a) * d, radio * 0.025, 0, TAU);
    g.fill();
  }

  for (let i = 0; i < 7; i++) {
    const a = azar(0, TAU);
    const d = radio * azar(0.35, 0.8);
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    const t = radio * azar(0.018, 0.04);
    g.fillStyle = "rgba(215, 230, 255, 0.4)";
    g.beginPath();
    g.arc(x, y, t, 0, TAU);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x - t * 0.35, y - t * 0.35, t * 0.35, 0, TAU);
    g.fill();
  }
  return [c, lado];
}

function crearEscena() {
  fondo = pintarFondo();
  luna = pintarLuna();

  const total = Math.min(220, Math.round((ancho * alto) / 3500));
  estrellas = Array.from({ length: total }, () => ({
    x: azar(0, ancho), y: azar(0, alto * 0.58), r: azar(0.3, 1.4), f: azar(0, TAU), v: azar(0.6, 2.2)
  }));

  const rojo = ["#3d0310", "#bd1238", "#ff8198"];
  const azul = ["#070f42", "#2442c4", "#8fb0ff"];
  const base = Math.max(24, Math.min(ancho * 0.1, alto * 0.065, 78));
  const cantidad = Math.max(7, Math.min(16, Math.round(ancho / 90)));

  flores = Array.from({ length: cantidad }, (_, i) => {
    const posicion = (i + 0.5) / cantidad;
    const borde = Math.abs(posicion - 0.5) * 2; // más altas en los costados
    const radio = base * azar(0.65, 1.1);
    const [imagen, lado] = pintarFlor(radio, i % 2 ? azul : rojo);
    return {
      x: posicion * ancho + azar(-18, 18),
      largo: alto * (0.06 + borde * 0.12 + azar(0, 0.05)),
      inclinacion: azar(-30, 30),
      fase: azar(0, TAU),
      imagen, lado, radio
    };
  }).sort((a, b) => b.largo - a.largo);

  hierbas = Array.from({ length: Math.min(150, Math.round(ancho / 7)) }, () => ({
    x: azar(0, ancho), h: alto * azar(0.05, 0.17), curva: azar(-25, 25), grosor: azar(3, 8),
    fase: azar(0, TAU), color: `hsl(${azar(155, 190)}, 45%, ${azar(6, 17)}%)`
  }));

  const colores = ["255, 214, 120", "255, 214, 120", "224, 64, 95", "100, 135, 255"];
  luces = Array.from({ length: Math.min(55, Math.round(ancho / 17)) }, (_, i) => ({
    x: azar(0, ancho), y: azar(alto * 0.3, alto), r: i % 9 === 0 ? azar(5, 9) : azar(0.9, 2.3),
    fase: azar(0, TAU), v: azar(6, 18), color: colores[i % colores.length]
  }));
  fugaz = [];
}

const viento = (x) => Math.sin(reloj * 1.6 - x * 0.007) + Math.sin(reloj * 2.9 - x * 0.015) * 0.4;

function dibujarVegetacion() {
  ctx.lineCap = "round";
  for (const h of hierbas) {
    const empuje = viento(h.x + h.fase * 20) * h.h * 0.17;
    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.moveTo(h.x - h.grosor, alto + 4);
    ctx.quadraticCurveTo(h.x, alto - h.h * 0.7, h.x + h.curva + empuje, alto - h.h);
    ctx.quadraticCurveTo(h.x + h.grosor, alto - h.h * 0.5, h.x + h.grosor, alto + 4);
    ctx.fill();
  }

  for (const f of flores) {
    const empuje = viento(f.x + f.fase * 12) * f.largo * 0.17;
    const x = f.x + f.inclinacion + empuje;
    const y = alto - f.largo;
    const cx = f.x;
    const cy = alto - f.largo * 0.6;

    ctx.strokeStyle = "#1c4a3d";
    ctx.lineWidth = Math.max(2.5, f.radio * 0.09);
    ctx.beginPath();
    ctx.moveTo(f.x, alto + 10);
    ctx.quadraticCurveTo(cx, cy, x, y);
    ctx.stroke();

    // Hojas ancladas a mitad del tallo
    const hx = 0.25 * f.x + 0.5 * cx + 0.25 * x;
    const hy = 0.25 * (alto + 10) + 0.5 * cy + 0.25 * y;
    for (const lado of [-1, 1]) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(lado, 1);
      ctx.rotate(-0.55 + viento(f.x) * 0.18 * lado);
      ctx.fillStyle = lado < 0 ? "#143c33" : "#215646";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(f.radio * 0.6, -f.radio * 0.45, f.radio * 1.3, 0);
      ctx.quadraticCurveTo(f.radio * 0.6, f.radio * 0.35, 0, 0);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((f.inclinacion + empuje) * 0.01 + Math.sin(reloj * 0.8 + f.fase) * 0.18);
    const pulso = 1 + Math.sin(reloj * 1.4 + f.fase) * 0.05;
    ctx.scale(pulso, 0.84 * pulso);
    ctx.drawImage(f.imagen, -f.lado / 2, -f.lado / 2, f.lado, f.lado);
    ctx.restore();
  }
}

function dibujarFugaces(dt) {
  proximaFugaz -= dt;
  if (proximaFugaz <= 0) {
    fugaz.push({ x: azar(ancho * 0.3, ancho * 1.15), y: azar(0, alto * 0.35), vida: 0, cola: azar(110, 230) });
    proximaFugaz = azar(0.5, 1.6);
  }
  fugaz = fugaz.filter((s) => s.vida < 1);
  for (const s of fugaz) {
    s.vida += dt / 1.2;
    s.x -= 420 * dt;
    s.y += 190 * dt;
    const alfa = Math.max(0, Math.sin(Math.min(s.vida, 1) * Math.PI));
    const fx = s.x + s.cola;
    const fy = s.y - s.cola * 0.45;
    const estela = ctx.createLinearGradient(s.x, s.y, fx, fy);
    estela.addColorStop(0, `rgba(255, 255, 255, ${alfa})`);
    estela.addColorStop(1, "rgba(120, 150, 255, 0)");
    ctx.strokeStyle = estela;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    brillo(ctx, s.x, s.y, 14, "220, 230, 255", alfa);
  }
}

function dibujar(dt) {
  reloj += dt;
  dibujarCielo();

  ctx.fillStyle = "#ffffff";
  for (const e of estrellas) {
    ctx.globalAlpha = 0.55 + Math.sin(reloj * e.v + e.f) * 0.4;
    ctx.fillRect(e.x, e.y, e.r, e.r);
  }
  ctx.globalAlpha = 1;

  // Orden de profundidad: la luna pasa por detrás de las montañas
  dibujarLuna();
  ctx.drawImage(fondo, 0, 0, ancho, alto);
  dibujarFugaces(dt);
  dibujarVegetacion();

  // Luciérnagas y motas; las grandes simulan profundidad de campo
  for (const p of luces) {
    p.y -= p.v * dt;
    p.x += Math.sin(reloj * 0.7 + p.fase) * p.v * dt;
    if (p.y < alto * 0.2) {
      p.y = alto + 10;
      p.x = azar(0, ancho);
    }
    const pulso = 0.55 + Math.sin(reloj * 2 + p.fase) * 0.35;
    const grande = p.r > 4;
    brillo(ctx, p.x, p.y, p.r * (grande ? 2.2 : 5), p.color, pulso * (grande ? 0.28 : 0.55));
    if (!grande) {
      ctx.fillStyle = `rgba(255, 244, 220, ${pulso})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.7, 0, TAU);
      ctx.fill();
    }
  }
}

function cuadro(ahora) {
  animacion = requestAnimationFrame(cuadro);
  // 30 cuadros por segundo bastan y gastan menos batería
  if (ahora - ultimo < 32) return;
  const dt = Math.min((ahora - ultimo) / 1000, 0.05);
  ultimo = ahora;
  dibujar(dt);
}

function reiniciar() {
  cancelAnimationFrame(animacion);
  if (reducirMovimiento) dibujar(0);
  else if (!document.hidden) animacion = requestAnimationFrame(cuadro);
}

function ajustarLienzo() {
  const nuevoAncho = window.innerWidth;
  const nuevoAlto = window.innerHeight;
  // En móvil la barra del navegador cambia un poco el alto: no se regenera por eso
  if (nuevoAncho === ancho && Math.abs(nuevoAlto - alto) < 120) return;

  ancho = nuevoAncho;
  alto = nuevoAlto;
  escala = Math.min(window.devicePixelRatio || 1, 1.5);
  lienzo.width = ancho * escala;
  lienzo.height = alto * escala;
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  crearEscena();
  reiniciar();
}

window.addEventListener("resize", ajustarLienzo);
document.addEventListener("visibilitychange", reiniciar);

ajustarLienzo();

/* Si el equipo pide reducir movimiento, quien lo ve decide si activarlo */
const botonMover = document.getElementById("mover");
botonMover.hidden = !reducirMovimiento;
botonMover.addEventListener("click", () => {
  reducirMovimiento = false;
  document.documentElement.classList.add("con-movimiento");
  botonMover.hidden = true;
  reiniciar();
});
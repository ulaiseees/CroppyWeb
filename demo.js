// Demo de «Cortar Fotos»: mismas reglas que el programa, con fotos de muestra. No guarda nada.
{
  const $ = (id) => document.getElementById(id);
  // Lados en cm: las medidas exactas del programa, que los botones muestran redondeadas.
  const sizes = [[10.2, 15], [12.7, 18], [15.2, 21], [20.3, 30]];
  const STEP = 1.1;
  const MAX_ZOOM = 10;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  const photos = [
    ["globos", "Globos", 1200, 750],
    ["playa", "Playa", 900, 1200],
    ["flores", "Flores", 1200, 900],
    ["otono", "Otoño", 900, 1200],
    ["lago", "Lago", 1200, 800],
    ["ciudad", "Ciudad", 1200, 800],
  ].map(([file, name, W, H]) => ({ src: `img/demo-${file}.webp`, name, W, H, tall: H > W, border: false, zoom: 1, cx: W / 2, cy: H / 2 }));

  let p = photos[0];
  let size = 0;

  const ratio = (s) => (p.tall ? sizes[s][0] / sizes[s][1] : sizes[s][1] / sizes[s][0]);
  /** El marco más ancho que entra en la foto. */
  const maxWidth = (s) => Math.min(p.W, p.H * ratio(s));

  /** Parte de la foto que va al papel. Con borde, el papel es más grande que la foto. */
  function area(s) {
    const r = ratio(s);
    if (p.border) {
      const w = Math.max(p.W, p.H * r);
      return { x: (p.W - w) / 2, y: (p.H - w / r) / 2, w, h: w / r };
    }
    const w = maxWidth(s) / p.zoom;
    const h = w / r;
    return { x: clamp(p.cx - w / 2, 0, p.W - w), y: clamp(p.cy - h / 2, 0, p.H - h), w, h };
  }

  function place(x, y, w) {
    p.zoom = clamp(maxWidth(size) / w, 1, MAX_ZOOM);
    const real = maxWidth(size) / p.zoom;
    const h = real / ratio(size);
    p.cx = clamp(x, real / 2, p.W - real / 2);
    p.cy = clamp(y, h / 2, p.H - h / 2);
  }

  const frame = $("demo-marco");
  const stage = $("demo-foto");
  const minus = $("demo-menos");
  const plus = $("demo-mas");

  const thumbs = photos.map((photo) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<img src="${photo.src}" alt="${photo.name}" width="${photo.W}" height="${photo.H}" loading="lazy">`;
    b.onclick = () => { p = photo; draw(); };
    $("demo-fotos").append(b);
    return b;
  });

  const papers = sizes.map((cm, s) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span class="papel"><img alt=""></span><span>${cm.map(Math.round).join("x")}</span>`;
    b.onclick = () => { size = s; place(p.cx, p.cy, maxWidth(s) / p.zoom); draw(); };
    $("demo-papeles").append(b);
    return b;
  });

  /** Ubica la foto dentro de una caja que muestra solo la parte `a`. */
  function show(img, a) {
    if (img.getAttribute("src") !== p.src) img.src = p.src;
    img.style.cssText = `left:${(-a.x / a.w) * 100}%;top:${(-a.y / a.h) * 100}%;width:${(p.W / a.w) * 100}%;height:${(p.H / a.h) * 100}%`;
  }

  function draw() {
    const a = area(size);
    const seen = p.border ? a : { x: 0, y: 0, w: p.W, h: p.H };
    stage.style.setProperty("--r", seen.w / seen.h);
    const photo = stage.querySelector("img");
    show(photo, seen);
    photo.alt = `Foto de muestra: ${p.name}`;
    frame.hidden = p.border;
    frame.style.cssText = `left:${(a.x / p.W) * 100}%;top:${(a.y / p.H) * 100}%;width:${(a.w / p.W) * 100}%;height:${(a.h / p.H) * 100}%`;
    // En el celular, si el marco no puede subir ni bajar, el dedo sigue moviendo la página.
    frame.style.touchAction = p.H - a.h < 1 ? "pan-y" : "none";

    papers.forEach((b, s) => {
      const [w, h] = p.tall ? sizes[s] : [sizes[s][1], sizes[s][0]];
      const paper = b.firstChild;
      paper.style.setProperty("--w", w);
      paper.style.setProperty("--h", h);
      show(paper.firstChild, area(s));
      b.setAttribute("aria-pressed", s === size);
    });
    thumbs.forEach((b, i) => b.setAttribute("aria-pressed", photos[i] === p));

    const zoomed = p.zoom > 1.005;
    $("demo-estado").textContent = p.border ? "Entera, con borde" : zoomed ? `Recorte, ${Math.round(p.zoom * 100)} %` : "Recorte";
    minus.disabled = p.border;
    plus.disabled = !p.border && p.zoom > MAX_ZOOM - 0.01;
    const lost = Math.round((1 - (a.w * a.h) / (p.W * p.H)) * 100);
    const cm = sizes[size].join(" × ").replaceAll(".", ",");
    $("demo-dato").textContent = `Papel de ${cm} cm. ` + (p.border ? "La foto sale entera, con borde blanco." : lost ? `Queda afuera el ${lost} % de la foto.` : "Entra casi toda la foto.");
  }

  function zoomIn() {
    if (p.border) p.border = false;
    else place(p.cx, p.cy, maxWidth(size) / p.zoom / STEP);
    draw();
  }

  /** Con el marco al máximo, un paso más deja la foto entera con borde. */
  function zoomOut() {
    if (p.border) return;
    if (p.zoom > 1.005) place(p.cx, p.cy, (maxWidth(size) / p.zoom) * STEP);
    else p.border = true;
    draw();
  }

  minus.onclick = () => { zoomOut(); if (p.border) plus.focus(); };
  plus.onclick = zoomIn;
  $("demo-girar").onclick = () => {
    p.tall = !p.tall;
    p.zoom = 1;
    place(p.cx, p.cy, maxWidth(size));
    draw();
  };

  let drag = null;
  frame.onpointerdown = (e) => {
    if (e.button !== 0) return;
    const { x, y } = e.target.dataset;
    drag = { x: e.clientX, y: e.clientY, corner: x && [+x, +y], k: p.W / stage.getBoundingClientRect().width, from: area(size) };
    frame.setPointerCapture(e.pointerId);
  };
  frame.onpointermove = (e) => {
    if (!drag) return;
    const { from, corner, k } = drag;
    const dx = (e.clientX - drag.x) * k;
    const dy = (e.clientY - drag.y) * k;
    if (corner) {
      // La esquina opuesta queda fija.
      const [right, bottom] = corner;
      const r = ratio(size);
      const ax = right ? from.x : from.x + from.w;
      const ay = bottom ? from.y : from.y + from.h;
      const room = Math.min(right ? p.W - ax : ax, (bottom ? p.H - ay : ay) * r);
      const wanted = Math.max(from.w + (right ? dx : -dx), (from.h + (bottom ? dy : -dy)) * r);
      const w = Math.min(room, Math.max(maxWidth(size) / MAX_ZOOM, wanted));
      place(ax + (right ? w : -w) / 2, ay + ((bottom ? w : -w) / r) / 2, w);
    } else {
      place(from.x + from.w / 2 + dx, from.y + from.h / 2 + dy, from.w);
    }
    draw();
  };
  frame.onpointerup = frame.onpointercancel = () => (drag = null);

  $("demo-editor").onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+") { const was = p.border; zoomIn(); if (was) frame.focus(); return; }
    if (e.key === "-") { zoomOut(); if (p.border) plus.focus(); return; }
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!move || e.target !== frame) return;
    e.preventDefault();
    const step = maxWidth(size) * (e.shiftKey ? 0.05 : 0.01);
    place(p.cx + move[0] * step, p.cy + move[1] * step, maxWidth(size) / p.zoom);
    draw();
  };

  draw();
  $("probar").hidden = $("ir-a-probar").hidden = false;
}

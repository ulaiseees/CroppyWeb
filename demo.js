// Demo de «Cortar fotos»: mismas reglas que el programa, con fotos de muestra. No guarda nada.
// En computadora es una réplica con tres fotos; en celular, una foto por vez en tres pasos.
{
  const $ = (id) => document.getElementById(id);
  // Lados en cm: las medidas exactas del programa, que los botones muestran redondeadas.
  const sizes = [[10.2, 15], [12.7, 18], [15.2, 21], [20.3, 30]];
  const label = (s) => sizes[s].map(Math.round).join("x");
  const exact = (s) => sizes[s].join(" × ").replaceAll(".", ",");
  const STEP = 1.1;
  const MAX_ZOOM = 10;
  // Las muestras van achicadas para que la página cargue rápido; la calidad se calcula como si midieran 3600 px.
  const ORIGINAL = 3;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  const files = {
    globos: ["Globos", 1200, 750],
    playa: ["Playa", 900, 1200],
    flores: ["Flores", 1200, 900],
    otono: ["Otoño", 900, 1200],
    lago: ["Lago", 1200, 800],
    ciudad: ["Ciudad", 1200, 800],
  };
  const newPhoto = (file, size = 0, more = {}) => {
    const [name, W, H] = files[file];
    return { src: `img/demo-${file}.webp`, name, W, H, size, turns: 0, tall: H > W, border: false, zoom: 1, cx: W / 2, cy: H / 2, cut: false, ...more };
  };

  /* ---------- Geometría ---------- */

  const ratio = (p, s = p.size) => (p.tall ? sizes[s][0] / sizes[s][1] : sizes[s][1] / sizes[s][0]);
  /** El marco más ancho que entra en la foto. */
  const maxWidth = (p, s = p.size) => Math.min(p.W, p.H * ratio(p, s));

  /** Parte de la foto que va al papel. Con borde, el papel es más grande que la foto. */
  function area(p, s = p.size) {
    const r = ratio(p, s);
    if (p.border) {
      const w = Math.max(p.W, p.H * r);
      return { x: (p.W - w) / 2, y: (p.H - w / r) / 2, w, h: w / r };
    }
    const w = maxWidth(p, s) / p.zoom;
    const h = w / r;
    return { x: clamp(p.cx - w / 2, 0, p.W - w), y: clamp(p.cy - h / 2, 0, p.H - h), w, h };
  }

  function place(p, x, y, w) {
    p.zoom = clamp(maxWidth(p) / w, 1, MAX_ZOOM);
    const real = maxWidth(p) / p.zoom;
    const h = real / ratio(p);
    p.cx = clamp(x, real / 2, p.W - real / 2);
    p.cy = clamp(y, h / 2, p.H - h / 2);
  }

  function setSize(p, s) {
    p.size = s;
    place(p, p.cx, p.cy, maxWidth(p) / p.zoom);
  }

  function flip(p) {
    p.tall = !p.tall;
    p.zoom = 1;
    place(p, p.cx, p.cy, maxWidth(p));
  }

  /** Un cuarto de vuelta a la derecha: el marco gira con la foto. */
  function turn(p) {
    [p.cx, p.cy] = [p.H - p.cy, p.cx];
    [p.W, p.H] = [p.H, p.W];
    p.tall = !p.tall;
    p.turns = (p.turns + 1) % 4;
  }

  function zoomIn(p) {
    if (p.border) p.border = false;
    else place(p, p.cx, p.cy, maxWidth(p) / p.zoom / STEP);
  }

  /** Con el marco al máximo, un paso más deja la foto entera con borde. */
  function zoomOut(p) {
    if (p.zoom > 1.005) place(p, p.cx, p.cy, (maxWidth(p) / p.zoom) * STEP);
    else p.border = true;
  }

  const lost = (p) => {
    const a = area(p);
    return Math.round((1 - (a.w * a.h) / (p.W * p.H)) * 100);
  };
  const outcome = (p) => (p.border ? "La foto sale entera, con borde blanco." : lost(p) ? `Queda afuera el ${lost(p)}\u00a0% de la foto.` : "Entra casi toda la foto.");

  /* ---------- Dibujo ---------- */

  /** Ubica la foto dentro de una caja que muestra solo la parte `a`. */
  function show(box, p, a) {
    const sheet = box.querySelector(".lamina");
    const img = sheet.firstElementChild;
    if (img.getAttribute("src") !== p.src) img.src = p.src;
    sheet.classList.toggle("acostada", p.turns % 2 === 1);
    sheet.style.cssText = `left:${(-a.x / a.w) * 100}%;top:${(-a.y / a.h) * 100}%;width:${(p.W / a.w) * 100}%;height:${(p.H / a.h) * 100}%`;
    img.style.rotate = `${p.turns * 90}deg`;
    return img;
  }

  function showPaper(paper, p, s) {
    const [w, h] = p.tall ? sizes[s] : [sizes[s][1], sizes[s][0]];
    paper.style.setProperty("--w", w);
    paper.style.setProperty("--h", h);
    return show(paper, p, area(p, s));
  }

  function sizeButtons(box, pick) {
    return sizes.map((_, s) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label(s);
      b.title = `Corta a ${exact(s)} cm`;
      b.onclick = () => pick(s);
      box.append(b);
      return b;
    });
  }

  /** La foto con su marco y los botones −, + y Girar marco. `get` da la foto que se está editando. */
  function editor(root, get, changed) {
    const q = (s) => root.querySelector(s);
    const stage = q(".demo-foto");
    const frame = q(".demo-marco");
    const minus = q(".menos");
    const plus = q(".mas");
    const act = (change) => { change(get()); changed(); };

    minus.onclick = () => { act(zoomOut); if (get().border) plus.focus(); };
    plus.onclick = () => act(zoomIn);
    q(".girar").onclick = () => act(flip);

    let drag = null;
    frame.onpointerdown = (e) => {
      if (e.button !== 0) return;
      const p = get();
      const { x, y } = e.target.dataset;
      drag = { x: e.clientX, y: e.clientY, corner: x && [+x, +y], k: p.W / stage.getBoundingClientRect().width, from: area(p) };
      frame.setPointerCapture(e.pointerId);
    };
    frame.onpointermove = (e) => {
      if (!drag) return;
      const p = get();
      const { from, corner, k } = drag;
      const dx = (e.clientX - drag.x) * k;
      const dy = (e.clientY - drag.y) * k;
      if (corner) {
        // La esquina opuesta queda fija.
        const [right, bottom] = corner;
        const r = ratio(p);
        const ax = right ? from.x : from.x + from.w;
        const ay = bottom ? from.y : from.y + from.h;
        const room = Math.min(right ? p.W - ax : ax, (bottom ? p.H - ay : ay) * r);
        const wanted = Math.max(from.w + (right ? dx : -dx), (from.h + (bottom ? dy : -dy)) * r);
        const w = Math.min(room, Math.max(maxWidth(p) / MAX_ZOOM, wanted));
        place(p, ax + (right ? w : -w) / 2, ay + ((bottom ? w : -w) / r) / 2, w);
      } else {
        place(p, from.x + from.w / 2 + dx, from.y + from.h / 2 + dy, from.w);
      }
      changed();
    };
    frame.onpointerup = frame.onpointercancel = () => (drag = null);

    root.addEventListener("keydown", (e) => {
      const p = get();
      if (p.cut || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "+") { const was = p.border; act(zoomIn); if (was) frame.focus(); return; }
      if (e.key === "-") { if (!p.border) act(zoomOut); if (p.border) plus.focus(); return; }
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!move || e.target !== frame) return;
      e.preventDefault();
      const step = maxWidth(p) * (e.shiftKey ? 0.05 : 0.01);
      act(() => place(p, p.cx + move[0] * step, p.cy + move[1] * step, maxWidth(p) / p.zoom));
    });

    return () => {
      const p = get();
      const a = area(p);
      const seen = p.border ? a : { x: 0, y: 0, w: p.W, h: p.H };
      stage.style.setProperty("--r", seen.w / seen.h);
      stage.classList.toggle("con-borde", p.border);
      show(stage, p, seen).alt = `Foto de muestra: ${p.name}`;
      frame.hidden = p.border;
      frame.style.cssText = `left:${(a.x / p.W) * 100}%;top:${(a.y / p.H) * 100}%;width:${(a.w / p.W) * 100}%;height:${(a.h / p.H) * 100}%`;
      // En el celular, si el marco no puede subir ni bajar, el dedo sigue moviendo la página.
      frame.style.touchAction = p.H - a.h < 1 ? "pan-y" : "none";
      q(".estado").textContent = p.border ? "Entera, con borde" : p.zoom > 1.005 ? `Recorte, ${Math.round(p.zoom * 100)} %` : "Recorte";
      minus.disabled = p.border;
      plus.disabled = !p.border && p.zoom > MAX_ZOOM - 0.01;
    };
  }

  /* ---------- Computadora: el programa con tres fotos ---------- */
  {
    const start = () => [
      newPhoto("lago", 0),
      newPhoto("playa", 2),
      newPhoto("globos", 3, { zoom: 1.33, cx: 540, cy: 330 }),
    ];
    let photos = start();

    const cards = photos.map((_, i) => {
      const el = $("tarjeta").content.firstElementChild.cloneNode(true);
      const q = (s) => el.querySelector(s);
      const get = () => photos[i];
      const change = (f) => () => { f(get()); draw(); };
      const drawEditor = editor(el, get, () => draw());
      const title = document.createElement("span");
      title.textContent = "Tamaño";
      q(".tamanos").append(title);
      const buttons = sizeButtons(q(".tamanos"), (s) => { setSize(get(), s); draw(); });
      q(".derecha").onclick = change(turn);
      q(".izquierda").onclick = change((p) => { turn(p); turn(p); turn(p); });
      q(".cortar").onclick = change((p) => (p.cut = !p.cut));
      $("tarjetas").append(el);

      return () => {
        const p = get();
        drawEditor();
        q(".nombre").textContent = `${p.name}.jpg`;
        buttons.forEach((b, s) => b.setAttribute("aria-pressed", s === p.size));

        const dpi = Math.round((area(p).w * ORIGINAL) / (sizes[p.size][p.tall ? 0 : 1] / 2.54));
        const level = dpi >= 250 ? "buena" : dpi >= 150 ? "justa" : "baja";
        q(".calidad").className = `calidad ${level}`;
        q(".calidad").textContent = `Calidad ${level} (${dpi} ppp)`;

        el.classList.toggle("cortada", p.cut);
        q(".demo-foto").hidden = p.cut;
        q(".corte").hidden = !p.cut;
        showPaper(q(".papel"), p, p.size).alt = `${p.name}, cortada en ${label(p.size)}`;
        if (p.cut) {
          q(".estado").textContent = "Cortada";
          for (const s of [".menos", ".mas"]) q(s).disabled = true;
        }
        for (const s of [".izquierda", ".derecha", ".girar"]) q(s).disabled = p.cut;
        q(".cortar svg").style.display = p.cut ? "none" : "";
        q(".cortar span").textContent = p.cut ? "Volver" : "Cortar";
        q(".nota").textContent = p.cut ? `✓ Así sale, en ${exact(p.size)} cm` : outcome(p);
      };
    });

    const title = document.createElement("span");
    title.textContent = "Tamaño";
    $("todas").append(title);
    const all = sizeButtons($("todas"), (s) => { photos.forEach((p) => setSize(p, s)); draw(); });
    $("cortar-todas").onclick = () => {
      if (photos.every((p) => p.cut)) photos = start();
      else photos.forEach((p) => (p.cut = true));
      draw();
    };

    function draw() {
      cards.forEach((d) => d());
      all.forEach((b, s) => b.setAttribute("aria-pressed", photos.every((p) => p.size === s)));
      const left = photos.filter((p) => !p.cut).length;
      $("cortar-todas").firstElementChild.style.display = left ? "" : "none";
      $("cortar-todas").lastElementChild.textContent =
        left === photos.length ? `Cortar fotos (${left})` : left ? `Cortar las que faltan (${left})` : "Empezar de nuevo";
    }
    draw();
  }

  /* ---------- Celular: una foto por vez ---------- */
  {
    const photos = Object.keys(files).map((f) => newPhoto(f));
    let p = photos[0];
    const drawEditor = editor($("guia"), () => p, () => draw());

    const thumbs = photos.map((photo) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `<img alt="${photo.name}" width="${photo.W}" height="${photo.H}" loading="lazy" src="${photo.src}">`;
      b.onclick = () => { const { size } = p; p = photo; setSize(p, size); draw(); };
      $("guia-fotos").append(b);
      return b;
    });
    const buttons = sizeButtons($("guia-tamanos"), (s) => { setSize(p, s); draw(); });
    const papers = sizes.map((_, s) => {
      const f = document.createElement("figure");
      f.innerHTML = `<span class="papel"><span class="lamina"><img alt="" loading="lazy" draggable="false"></span></span><span>${label(s)}</span>`;
      $("guia-papeles").append(f);
      return f;
    });

    function draw() {
      drawEditor();
      thumbs.forEach((b, i) => b.setAttribute("aria-pressed", photos[i] === p));
      buttons.forEach((b, s) => b.setAttribute("aria-pressed", s === p.size));
      papers.forEach((f, s) => {
        showPaper(f.firstElementChild, p, s);
        f.classList.toggle("elegido", s === p.size);
      });
      $("guia").querySelector(".nota").textContent = `En ${label(p.size)}: ${outcome(p).replace(/^./, (c) => c.toLowerCase())}`;
    }
    draw();
  }

  $("probar").hidden = $("ir-a-probar").hidden = false;
}

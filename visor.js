// Visor: las capturas se abren en grande, para verlas de cerca.
{
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const LENS = "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6";
  const box = document.createElement("dialog");
  box.className = "visor";
  box.setAttribute("aria-label", "Visor de capturas");
  box.innerHTML = `
    <div class="visor-barra">
      <span class="visor-cuenta" role="status"></span>
      <button type="button" class="visor-zoom">${icon(LENS)}<span></span></button>
      <button type="button" class="visor-cerrar">${icon("M5 5l14 14M19 5 5 19")}Cerrar</button>
    </div>
    <div class="visor-foto" tabindex="0" aria-label="Captura. Con la foto acercada, muévela con las flechas."><img alt="" draggable="false"></div>
    <button type="button" class="visor-lado antes" aria-label="Captura anterior">${icon("M15 4 7 12l8 8")}</button>
    <button type="button" class="visor-lado despues" aria-label="Captura siguiente">${icon("M9 4l8 8-8 8")}</button>`;
  document.body.append(box);
  const q = (s) => box.querySelector(s);
  const view = q(".visor-foto");
  const big = view.firstElementChild;
  const all = [...document.querySelectorAll(".captura img")];
  let shots = all;
  let now = 0;

  const isNear = () => box.classList.contains("cerca");

  /** Acerca o vuelve a la foto entera. `at` es el punto de la foto, de 0 a 1, que queda en el centro. */
  function zoom(near, at = [0.5, 0.5]) {
    box.classList.remove("cerca");
    if (near) {
      // Por lo menos el doble de como se veía entera.
      big.style.setProperty("--ancho", `${Math.max(big.naturalWidth, big.clientWidth * 2)}px`);
      box.classList.add("cerca");
      view.scrollTo(at[0] * big.offsetWidth - view.clientWidth / 2, at[1] * big.offsetHeight - view.clientHeight / 2);
    }
    q(".visor-zoom span").textContent = near ? "Alejar" : "Acercar";
    q(".visor-zoom path").setAttribute("d", near ? LENS.replace("M10.5 7.5v6", "") : LENS);
  }

  function show(i) {
    now = (i + shots.length) % shots.length;
    const shot = shots[now];
    zoom(false);
    // En la página se ve una parte; acá, la pantalla entera.
    const { grande, grandeMovil } = shot.dataset;
    big.src = (matchMedia("(max-width: 700px)").matches ? grandeMovil : grande) || shot.currentSrc || shot.src;
    big.alt = shot.alt;
    q(".visor-cuenta").textContent = `${now + 1} de ${shots.length}`;
  }

  for (const shot of all) {
    const target = shot.closest("picture") ?? shot;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ampliar";
    target.replaceWith(b);
    b.append(target);
    b.insertAdjacentHTML("beforeend", `<span class="lupa">${icon(LENS)}<span>${shot.dataset.grande ? "Ver la pantalla completa" : "Ver más grande"}</span></span>`);
    b.onclick = () => {
      // La de Cortar fotos solo está en el celular: en la computadora se ve la demo.
      shots = all.filter((s) => s.offsetWidth);
      show(shots.indexOf(shot));
      box.showModal();
      view.focus();
    };
  }

  q(".visor-cerrar").onclick = () => box.close();
  q(".visor-zoom").onclick = () => zoom(!isNear());
  q(".antes").onclick = () => show(now - 1);
  q(".despues").onclick = () => show(now + 1);

  // Con el mouse, la foto acercada se arrastra; un clic sin arrastrar acerca o aleja.
  let drag = null;
  view.onpointerdown = (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop, moved: false };
    if (e.pointerType === "mouse") { e.preventDefault(); view.focus(); view.setPointerCapture(e.pointerId); }
  };
  view.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (e.pointerType === "mouse" && isNear()) view.scrollTo(drag.left - dx, drag.top - dy);
  };
  view.onpointercancel = () => (drag = null);
  view.onpointerup = (e) => {
    const tap = drag && !drag.moved;
    drag = null;
    if (!tap) return;
    const r = big.getBoundingClientRect();
    const at = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
    if (at.every((n) => n >= 0 && n <= 1)) zoom(!isNear(), at);
    else if (!isNear()) box.close();
  };

  box.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+") zoom(true);
    else if (e.key === "-") zoom(false);
    else if (!isNear() && e.key === "ArrowLeft") show(now - 1);
    else if (!isNear() && e.key === "ArrowRight") show(now + 1);
  };
}

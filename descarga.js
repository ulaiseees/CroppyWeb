// Descargar: en la computadora explica el aviso de Windows; en el celular, envía el enlace a la PC.
{
  const mobile = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const buttons = document.querySelectorAll(".boton[download]");

  if (mobile) {
    document.documentElement.classList.add("movil");
    const url = document.querySelector("link[rel=canonical]").href;
    const label = "Enviarme el enlace";
    for (const a of buttons) {
      a.removeAttribute("download");
      a.href = `mailto:?subject=Croppy%20para%20Windows&body=${encodeURIComponent(url)}`;
      a.textContent = label;
      a.setAttribute("aria-live", "polite");
      a.onclick = async (e) => {
        // Sin "compartir" ni "copiar", queda el enlace de correo.
        if (navigator.share) {
          e.preventDefault();
          navigator.share({ title: "Croppy para Windows", url }).catch(() => {});
        } else if (navigator.clipboard) {
          e.preventDefault();
          try {
            await navigator.clipboard.writeText(url);
            a.textContent = "Enlace copiado";
            setTimeout(() => (a.textContent = label), 2500);
          } catch {
            location.href = a.href;
          }
        }
      };
    }
  } else {
    const box = document.getElementById("al-descargar");
    for (const a of buttons) a.addEventListener("click", () => box.showModal());
    box.querySelector("button").onclick = () => box.close();
    box.onclick = (e) => { if (e.target === box) box.close(); };
  }

  // Un enlace a una pregunta también la abre.
  const openTarget = () => {
    const d = location.hash && document.getElementById(location.hash.slice(1));
    if (d?.tagName === "DETAILS") d.open = true;
  };
  addEventListener("hashchange", openTarget);
  openTarget();
  document.querySelectorAll('a[href="#originales"]').forEach((a) => a.addEventListener("click", () => (document.getElementById("originales").open = true)));
}

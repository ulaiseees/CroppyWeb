{
  // Un enlace a una pregunta también la abre.
  const openTarget = () => {
    const d = location.hash && document.getElementById(location.hash.slice(1));
    if (d?.tagName === "DETAILS") d.open = true;
  };
  addEventListener("hashchange", openTarget);
  openTarget();
  document.querySelectorAll('a[href="#originales"]').forEach((a) => a.addEventListener("click", () => (document.getElementById("originales").open = true)));
}

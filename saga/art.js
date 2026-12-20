/* Realistic per-page paintings, with a dark fallback if an image fails. */
(function (root) {
  const preloaded = new Set();

  function src(id) {
    return "./art/" + id + ".webp";
  }

  function paint(container, sceneId) {
    container.innerHTML = "";
    container.setAttribute("data-scene", sceneId);
    const img = document.createElement("img");
    img.className = "scene-art";
    img.alt = "Illustration of this moment in the saga";
    img.loading = "eager";
    img.decoding = "async";
    img.src = src(sceneId);
    img.addEventListener("load", function () {
      img.classList.add("is-in");
    });
    img.addEventListener("error", function () {
      img.remove();
      const fallback = document.createElement("div");
      fallback.className = "scene-fallback";
      fallback.setAttribute("aria-hidden", "true");
      container.appendChild(fallback);
    });
    container.appendChild(img);
    if (img.complete && img.naturalWidth > 0) img.classList.add("is-in");
  }

  function preload(ids) {
    (ids || []).forEach(function (id) {
      if (!id || preloaded.has(id)) return;
      preloaded.add(id);
      const img = new Image();
      img.decoding = "async";
      img.src = src(id);
    });
  }

  root.SagaArt = { paint: paint, preload: preload, src: src };
})(window);

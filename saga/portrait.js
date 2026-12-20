/* Painted Viking portraits for the creator, gear sheet, and HUD. */
(function (root) {
  const FALLBACK = [
    { file: "portrait_m1.webp", id: "m1", build: "Shield-Brother", label: "Ashen Housecarl", traits: "Weathered ash-blonde housecarl with a full braided beard." },
    { file: "portrait_f1.webp", id: "f1", build: "Shield-Maiden", label: "Ashen Shield-Maiden", traits: "Fierce ash-blonde shield-maiden with intricate side braids." },
  ];

  let portraits = FALLBACK.slice();
  let ready = null;

  function src(id) {
    const p = get(id);
    return "./art/portraits/" + (p ? p.file : "portrait_f1.webp");
  }

  function get(id) {
    return portraits.find(function (p) { return p.id === id; }) || portraits[0];
  }

  function isMaiden(p) {
    return String(p.build || "").toLowerCase().indexOf("maiden") >= 0;
  }

  function list(build) {
    const maiden = build === "maiden";
    return portraits.filter(function (p) { return isMaiden(p) === maiden; });
  }

  function defaultId(build) {
    const pool = list(build);
    return (pool[0] && pool[0].id) || (build === "maiden" ? "f1" : "m1");
  }

  function load() {
    if (ready) return ready;
    ready = fetch("./art/portraits/manifest.json")
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.portraits) && data.portraits.length) {
          portraits = data.portraits;
        }
        return portraits;
      })
      .catch(function () { return portraits; });
    return ready;
  }

  function mount(img, id) {
    if (!img) return;
    const p = get(id);
    img.src = src(p.id);
    img.alt = p.label;
    img.dataset.portrait = p.id;
  }

  root.SagaPortrait = {
    load: load,
    list: list,
    get: get,
    src: src,
    defaultId: defaultId,
    mount: mount,
    all: function () { return portraits.slice(); },
  };
})(window);

// LuxVault — gestion des stands par l'organisateur.
// La page lit et écrit data/stands.json dans le dépôt du site, avec la clé d'accès de l'organisateur.
(() => {
  const S = window.LuxvaultStands;
  const DEPOT = "riklho19/luxvault", FICHIER = "data/stands.json", BRANCHE = "main";
  const API = `https://api.github.com/repos/${DEPOT}/contents/${FICHIER}`;
  const $ = (s) => document.querySelector(s);
  const acces = $("[data-acces]"), gestion = $("[data-gestion]"), plan = $("[data-plan]");
  let cle = "", sha = "", depart = new Set(), pris = new Set();
  try { cle = localStorage.getItem("luxvault-cle") || ""; } catch {}

  const entetes = () => ({ Accept: "application/vnd.github+json", Authorization: `Bearer ${cle}`, "X-GitHub-Api-Version": "2022-11-28" });
  const decoder = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const encoder = (texte) => btoa(String.fromCharCode(...new TextEncoder().encode(texte)));
  const differences = () => S.STANDS.filter((s) => depart.has(s.n) !== pris.has(s.n)).map((s) => s.n);

  const afficher = () => {
    S.dessiner(plan, { pris, tout: true });
    const d = differences();
    $("[data-resume]").textContent = `${S.STANDS.length - pris.size} libres · ${pris.size} réservés` + (d.length ? ` · ${d.length} changement${d.length > 1 ? "s" : ""} à enregistrer` : "");
    $("[data-enregistrer]").disabled = !d.length;
    const libres = S.STANDS.filter((s) => !pris.has(s.n));
    $("[data-liste]").textContent = "Stands libres : " + ([1, 2, 3, 4].map((t) => { const l = libres.filter((s) => s.t === t).map((s) => s.n); return `${t} table${t > 1 ? "s" : ""} (${l.length}) : ${l.join(", ") || "aucun"}`; }).join(" · "));
  };

  const lire = async () => {
    const r = await fetch(`${API}?ref=${BRANCHE}&t=${Date.now()}`, { headers: entetes(), cache: "no-store" });
    if (r.status === 401 || r.status === 403 || r.status === 404) throw new Error("cle");
    if (!r.ok) throw new Error("reseau");
    const j = await r.json(); sha = j.sha;
    const d = JSON.parse(decoder(j.content));
    depart = new Set(d.pris || []); pris = new Set(depart);
  };

  const ouvrir = async () => {
    try { await lire(); acces.hidden = true; gestion.hidden = false; afficher(); }
    catch (e) {
      gestion.hidden = true; acces.hidden = false;
      const m = $("[data-erreur-cle]");
      if (cle) { m.textContent = e.message === "cle" ? "Cette clé n'est pas acceptée. Vérifiez qu'elle est complète et qu'elle n'a pas expiré." : "Connexion impossible pour l'instant. Réessayez dans un moment."; m.hidden = false; }
    }
  };

  acces.addEventListener("submit", (e) => { e.preventDefault(); cle = $("#cle").value.trim(); try { localStorage.setItem("luxvault-cle", cle); } catch {} ouvrir(); });
  plan.addEventListener("click", (e) => { const g = e.target.closest("[data-stand]"); if (!g) return; const n = Number(g.dataset.stand); pris.has(n) ? pris.delete(n) : pris.add(n); afficher(); $("[data-message]").textContent = ""; });
  plan.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const g = e.target.closest("[data-stand]"); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
  $("[data-annuler]").addEventListener("click", () => { pris = new Set(depart); afficher(); });
  $("[data-oublier]").addEventListener("click", () => { try { localStorage.removeItem("luxvault-cle"); } catch {} cle = ""; gestion.hidden = true; acces.hidden = false; $("#cle").value = ""; });
  $("[data-enregistrer]").addEventListener("click", async () => {
    const bouton = $("[data-enregistrer]"), message = $("[data-message]"), d = differences();
    bouton.disabled = true; message.textContent = "Enregistrement…";
    const contenu = `{\n  "maj": "${new Date().toISOString().slice(0, 10)}",\n  "pris": [${[...pris].sort((x, y) => x - y).join(", ")}]\n}\n`;
    try {
      const r = await fetch(API, { method: "PUT", headers: { ...entetes(), "Content-Type": "application/json" },
        body: JSON.stringify({ message: `Stands : ${d.length} changement${d.length > 1 ? "s" : ""} (${d.join(", ")})`, content: encoder(contenu), sha, branch: BRANCHE }) });
      if (r.status === 409 || r.status === 422) { await lire(); afficher(); message.textContent = "Le plan avait changé entre-temps : il vient d'être rechargé. Refaites vos changements."; return; }
      if (!r.ok) throw new Error(r.status);
      sha = (await r.json()).content.sha; depart = new Set(pris); afficher();
      message.textContent = "Enregistré. Le plan public se met à jour d'ici une à deux minutes.";
    } catch { message.textContent = "L'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez."; bouton.disabled = false; }
  });

  if (cle) ouvrir(); else acces.hidden = false;
})();

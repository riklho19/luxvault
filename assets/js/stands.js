// LuxVault — plan des stands de la Salle Europe
// Les stands réservés sont listés dans data/stands.json ("pris") : c'est le seul fichier à changer
// quand un stand est confirmé. La géométrie ci-dessous reprend le plan du formulaire d'inscription.
(() => {
  const ETOILES = new Set([2, 3, 6, 7, 11, 12, 16, 17, 20, 21, 25, 26, 30, 31, 34, 35, 41, 43, 45, 47, 50]);
  // Une rangée : salle (G = gauche, D = droite), x et y de départ en mètres, côté des tables, puis [numéro, nombre de tables]
  const rangee = (salle, x0, y, tables, liste) => {
    let x = x0;
    return liste.map(([n, t]) => { const s = { n, t, salle, x, y, tables, etoile: ETOILES.has(n) }; x += t * 1.5; return s; });
  };
  const STANDS = [
    ...rangee("G", 0, 0, "bas", [[1, 3], [2, 2]]), ...rangee("G", 11.45, 0, "bas", [[3, 2], [4, 3]]),
    ...rangee("G", 0, 6.4, "haut", [[5, 2], [8, 2], [6, 1]]), ...rangee("G", 11.45, 6.4, "haut", [[7, 4], [9, 1]]),
    ...rangee("G", 0, 8.9, "bas", [[10, 1], [11, 4]]), ...rangee("G", 11.45, 8.9, "bas", [[12, 2], [13, 1], [14, 2]]),
    ...rangee("G", 0, 15.3, "haut", [[15, 3], [16, 2]]), ...rangee("G", 11.45, 15.3, "haut", [[17, 2], [18, 3]]),
    ...rangee("G", 0, 17.8, "bas", [[19, 4], [20, 1]]), ...rangee("G", 11.45, 17.8, "bas", [[21, 2], [22, 2], [23, 1]]),
    ...rangee("G", 0, 24.2, "haut", [[24, 1], [25, 4]]), ...rangee("G", 11.45, 24.2, "haut", [[26, 2], [27, 1], [28, 2]]),
    ...rangee("G", 0, 26.7, "bas", [[29, 3], [30, 2]]), ...rangee("G", 11.45, 26.7, "bas", [[31, 2], [32, 3]]),
    ...rangee("G", 0, 33.15, "haut", [[33, 4], [34, 1]]), ...rangee("G", 11.45, 33.15, "haut", [[35, 1], [36, 1]]),
    ...rangee("D", 0, 5.5, "haut", [[39, 2], [40, 1], [41, 2]]), ...rangee("D", 0, 8, "bas", [[42, 3], [43, 2]]),
    ...rangee("D", 0, 13.3, "haut", [[44, 2], [45, 3]]), ...rangee("D", 0, 15.8, "bas", [[46, 4], [47, 1]]),
    ...rangee("D", 0, 21.3, "haut", [[48, 2], [49, 2], [50, 1]]),
  ].sort((a, b) => a.n - b.n);

  const PRIX = { 1: 230, 2: 400, 3: 540, 4: 640 }; // hors TVA, pour les deux jours
  const SALLES = { G: { x: 0, l: 18.95, h: 35.65 }, D: { x: 19.6, l: 16.8, h: 23.8 } };
  const U = 10; // unités de dessin par mètre
  const f = (v) => Math.round(v * U * 10) / 10;

  const charger = async () => {
    try {
      const r = await fetch(`data/stands.json?t=${Date.now()}`, { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      return { pris: new Set(d.pris || []), maj: d.maj || "" };
    } catch { return null; }
  };

  // Dessine le plan dans `cible`. options : pris (Set), choix (liste ordonnée), tout (true = tous les stands cliquables, pour la gestion), tr (traduction)
  const dessiner = (cible, { pris = new Set(), choix = [], tout = false, tr = (s) => s, taille = null } = {}) => {
    const o = [];
    o.push(`<svg viewBox="-6 -18 376 386" role="group" aria-label="${tr("Plan des stands")}" xmlns="http://www.w3.org/2000/svg">`);
    for (const [cle, s] of Object.entries(SALLES)) {
      o.push(`<rect class="salle" x="${f(s.x)}" y="0" width="${f(s.l)}" height="${f(s.h)}"/>`);
      o.push(`<text class="nom-salle" x="${f(s.x)}" y="-6">${tr(cle === "G" ? "Salle gauche" : "Salle droite")}</text>`);
    }
    // Zones de la salle droite, bar et portes
    const xd = SALLES.D.x;
    o.push(`<rect class="zone" x="${f(xd + 10.9)}" y="${f(0.3)}" width="${f(5.6)}" height="${f(11)}"/><text class="nom-zone" x="${f(xd + 13.7)}" y="${f(5.6)}">${tr("Tournois")}</text>`);
    o.push(`<rect class="zone" x="${f(xd + 10.9)}" y="${f(12.4)}" width="${f(5.6)}" height="${f(11.1)}"/><text class="nom-zone" x="${f(xd + 13.7)}" y="${f(18)}">${tr("Échanges")}</text>`);
    o.push(`<rect class="hors" x="${f(xd)}" y="${f(24.3)}" width="${f(16.8)}" height="${f(11.35)}"/><text class="nom-zone" x="${f(xd + 8.4)}" y="${f(30.2)}">${tr("Bar · accueil · sanitaires")}</text>`);
    o.push(`<line class="porte" x1="${f(15.9)}" y1="${f(35.65)}" x2="${f(18.1)}" y2="${f(35.65)}"/><line class="porte" x1="${f(xd + 6.1)}" y1="0" x2="${f(xd + 8.6)}" y2="0"/>`);
    for (const s of STANDS) {
      if (taille && s.t !== taille && !choix.includes(s.n) && !pris.has(s.n) && !tout) { /* autre taille : affiché mais non sélectionnable */ }
      const x = SALLES[s.salle].x + s.x, l = s.t * 1.5;
      const estPris = pris.has(s.n), rang = choix.indexOf(s.n);
      const inactif = !tout && (estPris || (taille && s.t !== taille && rang < 0));
      const etat = rang >= 0 ? "choisi" : estPris ? "pris" : inactif ? "autre" : "libre";
      const yTables = s.tables === "haut" ? s.y : s.y + 2.5 - 0.85, yCorps = s.tables === "haut" ? s.y + 0.85 : s.y;
      const nom = `${tr("Stand")} ${s.n}, ${s.t === 1 ? tr("1 table") : tr(`${s.t} tables`)}, ${estPris ? tr("réservé") : tr("libre")}${s.etoile ? ", " + tr("côté ouvert supplémentaire") : ""}`;
      o.push(`<g class="stand ${etat}" data-stand="${s.n}"${inactif ? ' aria-disabled="true"' : ' tabindex="0"'} role="button" aria-pressed="${rang >= 0}" aria-label="${nom}"><title>${nom}</title>`);
      o.push(`<rect class="fond" x="${f(x)}" y="${f(s.y)}" width="${f(l)}" height="25" rx="1.6"/>`);
      for (let i = 0; i < s.t; i++) o.push(`<rect class="table" x="${f(x + i * 1.5 + 0.05)}" y="${f(yTables + 0.03)}" width="14" height="7.9" rx="0.8"/>`);
      o.push(`<text class="numero" x="${f(x + l / 2)}" y="${f(yCorps + 0.825) + 3.1}">${s.n}</text>`);
      if (s.etoile) {
        const versDroite = s.salle === "D" || s.x < 9;
        o.push(`<text class="etoile" x="${f(versDroite ? x + l - 0.42 : x + 0.42)}" y="${f(yTables + 0.42) + 1.9}">★</text>`);
      }
      if (rang >= 0) o.push(`<circle class="rang" cx="${f(x + 0.5)}" cy="${f(yCorps + 0.45)}" r="3.4"/><text class="rang-texte" x="${f(x + 0.5)}" y="${f(yCorps + 0.45) + 1.9}">${rang + 1}</text>`);
      o.push(`</g>`);
    }
    o.push(`</svg>`);
    cible.innerHTML = o.join("");
  };

  window.LuxvaultStands = { STANDS, PRIX, OPTION: 30, TVA: 0.17, charger, dessiner, stand: (n) => STANDS.find((s) => s.n === Number(n)) };
})();

// LuxVault — inscription exposant : plan cliquable, calcul du prix, signature, formulaire officiel rempli en PDF.
// Rien n'est envoyé ni enregistré par le site : le PDF est fabriqué dans le navigateur, l'exposant l'envoie par e-mail.
(() => {
  const S = window.LuxvaultStands;
  const form = document.querySelector("#inscription");
  const plan = document.querySelector("[data-plan]");
  if (!S || !plan) return;
  const EMAIL = "Pokebubul1@gmail.com";
  const MODELE = "assets/docs/exhibitor-registration-form-EN.pdf";
  const tr = (s) => (window.luxvaultTr ? window.luxvaultTr(s) : s);
  const $ = (sel, racine = document) => racine.querySelector(sel);
  const euros = (n) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;

  let pris = new Set(), charge = false;
  const selects = form ? [1, 2, 3].map((i) => $(`#choix${i}`, form)) : [];
  const choix = () => selects.map((s) => Number(s.value)).filter(Boolean);
  const taille = () => { const c = choix(); return c.length ? S.stand(c[0]).t : null; };

  const remplirSelects = () => {
    const t = taille(), actuels = selects.map((s) => s.value);
    selects.forEach((sel, i) => {
      const autres = actuels.filter((v, j) => j !== i && v);
      const options = S.STANDS.filter((s) => !pris.has(s.n) && !autres.includes(String(s.n)) && (i === 0 || !t || s.t === t));
      sel.innerHTML = `<option value="">${tr(i === 0 ? "Choisir un stand" : "Aucun")}</option>` +
        options.map((s) => `<option value="${s.n}">${tr("Stand")} ${s.n} · ${s.t === 1 ? tr("1 table") : tr(`${s.t} tables`)}${s.etoile ? " ★" : ""}</option>`).join("");
      sel.value = options.some((s) => String(s.n) === actuels[i]) ? actuels[i] : "";
      sel.disabled = i > 0 && !selects[0].value;
    });
  };

  const dessiner = () => {
    S.dessiner(plan, { pris, choix: choix(), taille: taille(), tr });
    const info = $("[data-plan-etat]");
    if (info) info.textContent = charge ? `${S.STANDS.length - pris.size} ${tr("stands libres sur")} ${S.STANDS.length}` : tr("Disponibilités en cours de chargement…");
  };

  const recap = () => {
    const zone = $("[data-recap]"); if (!zone) return;
    const c = choix();
    if (!c.length) { zone.innerHTML = `<p class="note">${tr("Choisissez un stand sur le plan pour voir son prix.")}</p>`; return; }
    const s = S.stand(c[0]), base = S.PRIX[s.t];
    const optionPossible = c.some((n) => S.stand(n).etoile);
    const caseOption = $("#option-table", form), ligneOption = $("[data-ligne-option]", form);
    ligneOption.hidden = !optionPossible; if (!optionPossible) caseOption.checked = false;
    const option = caseOption.checked ? S.OPTION : 0;
    const statut = form.elements.statut.value, pays = $("#pays", form).value, tva = $("#tva", form).value.trim();
    const autoliquidation = statut === "tva" && pays && pays !== "LU" && tva.length > 3;
    const ht = base + option, montantTva = autoliquidation ? 0 : Math.round(ht * S.TVA * 100) / 100;
    zone.innerHTML = `<dl class="lignes">
      <div><dt>${tr("Stand")} ${s.t === 1 ? tr("1 table") : tr(`${s.t} tables`)} · ${tr("prix hors TVA")}</dt><dd>${euros(base)}</dd></div>
      ${option ? `<div><dt>${tr("Table supplémentaire (stand à étoile)")}</dt><dd>${euros(option)}</dd></div>` : ""}
      <div><dt>${autoliquidation ? tr("TVA : autoliquidation, sous réserve de vérification") : tr("TVA luxembourgeoise 17 %")}</dt><dd>${euros(montantTva)}</dd></div>
      <div class="total"><dt>${tr("Total indicatif")}</dt><dd>${euros(ht + montantTva)}</dd></div>
    </dl><p class="note">${tr("Montant indicatif pour les deux jours. La facture de l'organisateur fait foi.")}</p>`;
  };

  const tout = () => { if (form) { remplirSelects(); recap(); } dessiner(); };

  const basculer = (n) => {
    if (!form || pris.has(n)) return;
    const c = choix(), i = c.indexOf(n);
    if (i >= 0) c.splice(i, 1);
    else { const t = taille(); if (t && S.stand(n).t !== t) return; if (c.length >= 3) c.pop(); c.push(n); }
    remplirSelects();
    selects.forEach((sel, j) => { sel.value = c[j] ? String(c[j]) : ""; });
    tout();
    const cible = plan.querySelector(`[data-stand="${n}"]`); if (cible && cible.hasAttribute("tabindex")) cible.focus({ preventScroll: true });
  };
  plan.addEventListener("click", (e) => { const g = e.target.closest("[data-stand]"); if (g && !g.hasAttribute("aria-disabled")) basculer(Number(g.dataset.stand)); });
  plan.addEventListener("keydown", (e) => { if (e.key !== "Enter" && e.key !== " ") return; const g = e.target.closest("[data-stand]"); if (g && !g.hasAttribute("aria-disabled")) { e.preventDefault(); basculer(Number(g.dataset.stand)); } });

  S.charger().then((etat) => { if (etat) { pris = etat.pris; charge = true; } tout(); });
  document.addEventListener("luxvault:langue", tout);
  tout();
  if (!form) return;

  selects.forEach((sel) => sel.addEventListener("change", tout));
  form.addEventListener("input", recap);
  form.addEventListener("change", recap);
  const pays = $("#pays", form), paysAutre = $("[data-pays-autre]", form);
  pays.addEventListener("change", () => { paysAutre.hidden = pays.value !== "autre"; $("#pays-autre", form).required = pays.value === "autre"; });

  // ---------- Signature à l'écran
  const toile = $("#signature", form), ctx = toile.getContext("2d");
  let trace = false, signe = false, dernier = null;
  const preparer = () => {
    const r = toile.getBoundingClientRect(), k = Math.max(1, window.devicePixelRatio || 1);
    if (toile.width === Math.round(r.width * k)) return;
    toile.width = Math.round(r.width * k); toile.height = Math.round(r.height * k);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#101a66"; signe = false;
  };
  const point = (e) => { const r = toile.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  toile.addEventListener("pointerdown", (e) => { preparer(); trace = true; dernier = point(e); toile.setPointerCapture(e.pointerId); e.preventDefault(); });
  toile.addEventListener("pointermove", (e) => { if (!trace) return; const p = point(e); ctx.beginPath(); ctx.moveTo(...dernier); ctx.lineTo(...p); ctx.stroke(); dernier = p; signe = true; });
  ["pointerup", "pointercancel"].forEach((n) => toile.addEventListener(n, () => { trace = false; }));
  $("[data-effacer]", form).addEventListener("click", () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, toile.width, toile.height); ctx.restore(); signe = false; });

  // ---------- Fabrication du PDF
  const charger = (src) => new Promise((ok, ko) => { if (window.PDFLib) return ok(); const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  const fabriquer = async (d) => {
    await charger("assets/js/vendor/pdf-lib.min.js");
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdf = await PDFDocument.load(await (await fetch(MODELE)).arrayBuffer());
    const police = await pdf.embedFont(StandardFonts.Helvetica);
    const [p1, p2] = pdf.getPages();
    const encre = rgb(0.06, 0.1, 0.4);
    const REMPL = { "œ": "oe", "Œ": "OE", "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-", "…": "...", " ": " ", "ł": "l", "Ł": "L", "ß": "ss" };
    const net = (texte) => [...String(texte || "").replace(/\s+/g, " ").trim()].map((ch) => {
      const c = REMPL[ch] ?? ch;
      try { police.encodeText(c); return c; } catch { const sans = c.normalize("NFD").replace(/[̀-ͯ]/g, ""); try { police.encodeText(sans); return sans; } catch { return "?"; } }
    }).join("");
    const ecrire = (page, texte, x, y, xmax, corps = 10) => {
      let t = net(texte), c = corps; if (!t) return;
      while (c > 6.5 && police.widthOfTextAtSize(t, c) > xmax - x) c -= 0.5;
      while (t.length > 1 && police.widthOfTextAtSize(t, c) > xmax - x) t = t.slice(0, -1);
      page.drawText(t, { x, y, size: c, font: police, color: encre });
    };
    const cocher = (page, x, y) => { const r = 3.3;
      page.drawLine({ start: { x: x - r, y: y - r }, end: { x: x + r, y: y + r }, thickness: 1.4, color: encre });
      page.drawLine({ start: { x: x - r, y: y + r }, end: { x: x + r, y: y - r }, thickness: 1.4, color: encre }); };

    // Page 1 · exposant, facturation, activité, hébergement
    ecrire(p1, d.nom, 87, 610.4, 281); ecrire(p1, d.marque, 362, 610.4, 549);
    ecrire(p1, d.telephone, 75, 572.4, 281); ecrire(p1, d.email, 332, 572.4, 549);
    ecrire(p1, d.site, 137, 534.4, 549);
    const xStatut = { tva: 99, sanstva: 216.8, particulier: 391.9, association: 484.2 }[d.statut]; if (xStatut) cocher(p1, xStatut, 457.5);
    ecrire(p1, d.facture, 226, 422.4, 549); ecrire(p1, d.adresse, 154, 384.4, 549);
    ecrire(p1, d.codePostal, 85, 346.4, 156); ecrire(p1, d.ville, 201, 346.4, 371); ecrire(p1, d.pays, 431, 346.4, 549);
    ecrire(p1, d.tva, 84, 308.4, 296);
    if (d.justificatif) cocher(p1, 51, 281.5);
    const xJeux = { pokemon: 133, onepiece: 201.4, yugioh: 271.9, magic: 341.7, lorcana: 397.3, autre: 459.7 }; d.jeux.forEach((j) => xJeux[j] && cocher(p1, xJeux[j], 205.5));
    const xProduits = { unite: 133, scelle: 210.2, accessoires: 303.2, autre: 379.4 }; d.produits.forEach((j) => xProduits[j] && cocher(p1, xProduits[j], 175.5));
    ecrire(p1, d.details, 172, 138.4, 549, 9);
    const nuit = (type, y) => { const n = d[`${type}Nuits`], q = d[`${type}Nombre`]; if (!n || !q) return; cocher(p1, n === "1" ? 205 : 310, y + 3.6); ecrire(p1, q, 503, y, 549); };
    nuit("simple", 84.3); nuit("double", 65.3);

    // Page 2 · stand, emplacement, besoins, signature
    const yTaille = { 1: 701, 2: 671, 3: 641, 4: 611 }[d.taille]; if (yTaille) cocher(p2, 63.5, yTaille);
    [[88, 200], [264, 375], [437, 549]].forEach(([x, max], i) => d.choix[i] && ecrire(p2, String(d.choix[i]), x, 471.4, max, 11));
    const mots = net(d.besoins).split(" "); const lignes = []; let ligne = "";
    for (const m of mots) { const essai = ligne ? `${ligne} ${m}` : m; if (police.widthOfTextAtSize(essai, 9) > 478) { lignes.push(ligne); ligne = m; } else ligne = essai; }
    if (ligne) lignes.push(ligne);
    lignes.slice(0, 3).forEach((l, i) => p2.drawText(l, { x: 58, y: 405 - i * 14.6, size: 9, font: police, color: encre }));
    ecrire(p2, d.signataire, 117, 173.4, 246); ecrire(p2, d.lieu, 293, 173.4, 368); ecrire(p2, d.date, 409, 173.4, 456, 9.5);
    ecrire(p2, d.mention, 262, 136, 380, 10.5);
    const image = await pdf.embedPng(d.signature); const k = Math.min(160 / image.width, 37 / image.height);
    p2.drawImage(image, { x: 384 + (160 - image.width * k) / 2, y: 116, width: image.width * k, height: image.height * k });
    pdf.setTitle(`Exhibitor registration form - ${net(d.marque || d.nom)}`); pdf.setAuthor(net(d.nom)); pdf.setCreator("luxtcgconvention.com");
    return new Blob([await pdf.save()], { type: "application/pdf" });
  };

  // ---------- Validation et envoi
  const alerte = $("[data-alerte]", form), pret = $("[data-pret]"), bouton = $("[data-fabriquer]", form);
  const dire = (m) => { alerte.textContent = m; alerte.hidden = !m; };
  const coches = (nom) => [...form.querySelectorAll(`input[name="${nom}"]:checked`)].map((i) => i.value);
  let lienActuel = null;

  form.addEventListener("submit", async (e) => {
    e.preventDefault(); dire("");
    const c = choix();
    if (!c.length) { dire(tr("Choisissez au moins un stand, sur le plan ou dans la liste.")); selects[0].focus(); return; }
    if (!form.checkValidity()) { dire(tr("Merci de compléter les champs obligatoires.")); form.reportValidity(); return; }
    if (!signe) { dire(tr("Il manque votre signature dans le cadre.")); toile.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    const v = (id) => $(`#${id}`, form).value.trim();
    const paysTexte = pays.value === "autre" ? v("pays-autre") : pays.selectedOptions[0].textContent;
    const autres = [v("jeux-autre") && `${tr("Autres jeux")} : ${v("jeux-autre")}`, v("details")].filter(Boolean).join(" · ");
    const besoins = [$("#option-table", form).checked && "Extra table option for a star stand (30 EUR excl. VAT): YES", v("besoins")].filter(Boolean).join(" - ");
    const d = {
      nom: v("nom"), marque: v("marque"), telephone: v("telephone"), email: v("email"), site: v("site"),
      statut: form.elements.statut.value, facture: v("facture"), adresse: v("adresse"), codePostal: v("code-postal"), ville: v("ville"), pays: paysTexte, tva: v("tva"),
      justificatif: $("#justificatif", form).checked, jeux: coches("jeux"), produits: coches("produits"), details: autres,
      simpleNuits: form.elements["simple-nuits"].value, simpleNombre: v("simple-nombre"), doubleNuits: form.elements["double-nuits"].value, doubleNombre: v("double-nombre"),
      taille: S.stand(c[0]).t, choix: c, besoins, signataire: v("signataire"), lieu: v("lieu"), date: new Date().toLocaleDateString("fr-FR"), mention: v("mention"),
      signature: toile.toDataURL("image/png"),
    };
    bouton.disabled = true; bouton.dataset.libelle = bouton.textContent; bouton.textContent = tr("Préparation du formulaire…");
    try {
      const blob = await fabriquer(d);
      const propre = (d.marque || d.nom).replace(/œ/gi, "oe").normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "exposant";
      const fichier = new File([blob], `lux-tcg-convention-${propre}.pdf`, { type: "application/pdf" });
      if (lienActuel) URL.revokeObjectURL(lienActuel); lienActuel = URL.createObjectURL(blob);
      const telecharger = $("[data-telecharger]", pret); telecharger.href = lienActuel; telecharger.download = fichier.name;
      const sujet = `Lux TCG Convention · ${tr("inscription exposant")} · ${d.marque || d.nom}`;
      const corps = [`${tr("Bonjour,")}`, "", `${tr("Veuillez trouver en pièce jointe mon formulaire d'inscription signé pour la Lux TCG Convention des 12 et 13 juin 2027.")}`, "",
        `${tr("Exposant")} : ${d.nom}${d.marque ? ` (${d.marque})` : ""}`, `${tr("Stands souhaités")} : ${c.join(", ")} · ${d.taille === 1 ? tr("1 table") : tr(`${d.taille} tables`)}`,
        d.justificatif ? tr("Je joins aussi mon extrait de registre ou mon attestation de TVA.") : "", "", d.nom].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
      $("[data-courriel]", pret).href = `mailto:${EMAIL}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
      const partager = $("[data-partager]", pret);
      const peutPartager = !!(navigator.canShare && navigator.canShare({ files: [fichier] }));
      partager.hidden = !peutPartager;
      partager.onclick = () => navigator.share({ files: [fichier], title: sujet, text: corps }).catch(() => {});
      $("[data-rappel-piece]", pret).hidden = !d.justificatif;
      pret.hidden = false; pret.scrollIntoView({ block: "center", behavior: "smooth" }); pret.focus({ preventScroll: true });
    } catch (err) {
      dire(tr("Le formulaire n'a pas pu être préparé. Réessayez, ou téléchargez la version à imprimer plus bas."));
    } finally { bouton.disabled = false; bouton.textContent = tr(bouton.dataset.libelle); }
  });
})();

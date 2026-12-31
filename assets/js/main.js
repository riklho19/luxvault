// LuxVault — interactions
// Adresse de contact de l'organisateur (utilisée par les formulaires).
const CONTACT_EMAIL = "Pokebubul1@gmail.com";
// Prochain événement (heure d'ouverture à confirmer).
const PROCHAIN = new Date("2027-01-17T09:00:00+01:00");

// Navigation : filet au défilement + menu mobile
const nav = document.querySelector(".nav");
const burger = document.querySelector(".burger");
const liens = document.querySelector(".nav-liens");
const surDefilement = () => nav && nav.classList.toggle("defile", window.scrollY > 8);
window.addEventListener("scroll", surDefilement, { passive: true });
surDefilement();

if (burger && liens) {
  const basculer = (ouvert) => {
    liens.classList.toggle("ouvert", ouvert);
    burger.setAttribute("aria-expanded", String(ouvert));
  };
  burger.addEventListener("click", () => basculer(!liens.classList.contains("ouvert")));
  liens.addEventListener("click", (e) => e.target.closest("a") && basculer(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && basculer(false));
}

// Apparition au défilement
const aReveler = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entrees) => entrees.forEach((e) => {
      if (!e.isIntersecting) return;
      // Les cartes d'une même rangée arrivent l'une après l'autre
      const el = e.target;
      const rang = el.parentElement.classList.contains("grille") ? [...el.parentElement.children].indexOf(el) : 0;
      if (rang) {
        el.style.transitionDelay = `${Math.min(rang, 3) * 70}ms`;
        setTimeout(() => (el.style.transitionDelay = ""), 1000);
      }
      el.classList.add("vu");
      io.unobserve(el);
    }),
    { rootMargin: "0px 0px -4% 0px", threshold: 0.05 }
  );
  aReveler.forEach((el) => io.observe(el));
} else {
  aReveler.forEach((el) => el.classList.add("vu"));
}

// Compte à rebours
const compte = document.querySelector("[data-compte]");
if (compte) {
  const z = (n) => String(n).padStart(2, "0");
  const maj = () => {
    const reste = PROCHAIN - Date.now();
    if (reste <= 0) { compte.hidden = true; return; }
    const s = Math.floor(reste / 1000);
    compte.querySelector("[data-j]").textContent = Math.floor(s / 86400);
    compte.querySelector("[data-h]").textContent = z(Math.floor((s % 86400) / 3600));
    compte.querySelector("[data-m]").textContent = z(Math.floor((s % 3600) / 60));
  };
  maj();
  setInterval(maj, 30000);
}

// Formulaires : ouvrent un e-mail pré-rempli. Si aucune messagerie ne s'ouvre, l'adresse et un lien Gmail s'affichent.
const dire = (t) => (window.luxvaultTr ? window.luxvaultTr(t) : t);
document.querySelectorAll("form[data-mailto]").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const donnees = new FormData(form);
    const corps = [...donnees.entries()].map(([k, v]) => `${k} : ${v}`).join("\n");
    const sujet = form.dataset.mailto;
    const suite = `subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
    let aide = form.querySelector(".secours");
    if (!aide) { aide = document.createElement("p"); aide.className = "note secours plein"; aide.setAttribute("role", "status"); form.appendChild(aide); }
    aide.innerHTML = `${dire("Votre messagerie ne s'ouvre pas ? Écrivez à")} <a class="courriel" href="mailto:${CONTACT_EMAIL}?${suite}">${CONTACT_EMAIL}</a> ${dire("ou")} <a class="courriel" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}">${dire("ouvrez le message dans Gmail")}</a>.`;
    window.location.href = `mailto:${CONTACT_EMAIL}?${suite}`;
  });
});

// Année du pied de page
document.querySelectorAll("[data-annee]").forEach((el) => (el.textContent = new Date().getFullYear()));

// Visionneuse de la galerie
const vis = document.querySelector(".visionneuse");
const photos = [...document.querySelectorAll(".galerie .photo")];
if (vis && photos.length) {
  const image = vis.querySelector("img");
  let courant = 0;
  const montrer = (i) => {
    courant = (i + photos.length) % photos.length;
    image.src = photos[courant].dataset.grand;
    image.alt = photos[courant].querySelector("img").alt;
  };
  photos.forEach((p, i) => p.addEventListener("click", () => { montrer(i); vis.showModal(); }));
  vis.querySelector(".v-prec").addEventListener("click", () => montrer(courant - 1));
  vis.querySelector(".v-suiv").addEventListener("click", () => montrer(courant + 1));
  vis.querySelector(".v-fermer").addEventListener("click", () => vis.close());
  vis.addEventListener("click", (e) => e.target === vis && vis.close());
  vis.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") montrer(courant - 1);
    if (e.key === "ArrowRight") montrer(courant + 1);
  });
}

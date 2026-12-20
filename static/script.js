
const app = document.querySelector("#app")

const state = {
  page: "login",
  reportStep: 1,
  category: "Éclairage public",
  modal: false,
  mobileMenu: false,
  filter: "Toutes",
  selectedMarker: 1,
  me: null, parties: [], zones: [], mapData: [], adm: { news: [], calls: [], fb: [] }, calls: [], signupRole: "citoyen", adminTab: "overview", sos: false, form: {}, detail: null, article: null, notifs: 0,
  adminStats: null, alertsList: [], banner: null, pendingUser: null,
  selectedCode: null, selectedNews: null, lastCode: "",
}

const iconPaths = {
  alert: '<path d="M12 9v4m0 4h.01"/><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  camera: '<path d="M14.5 4 16 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3l1.5-3h5Z"/><circle cx="12" cy="13" r="3"/>',
  chart: '<path d="M4 19V9m6 10V5m6 14v-7m4 7H2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  document: '<path d="M6 3h9l3 3v15H6z"/><path d="M14 3v4h4M9 12h6m-6 4h6"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/>',
  location: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15m6-12v15"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  news: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1A8 8 0 0 0 14.8 6L14.5 3h-5L9.2 6a8 8 0 0 0-1.7 1.1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1A8 8 0 0 0 9.2 18l.3 3h5l.3-3a8 8 0 0 0 1.7-1.1l2.4 1 2-3.4-2-1.5a7 7 0 0 0 .1-1Z"/>',
  shield: '<path d="M12 2 4 5v6c0 5.3 3.4 8.7 8 11 4.6-2.3 8-5.7 8-11V5Z"/><path d="m9 12 2 2 4-5"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 15v5h16v-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
}

const icon = (name, size = 20, className = "") =>
  `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.alert}</svg>`

const logo = (light = false) => `
  <button class="logo ${light ? "logo-light" : ""}" data-route="home" aria-label="Smart City">
    <span class="logo-mark"><span></span><span></span><span></span></span>
    <span><strong>Smart</strong> City<small>GOUVERNORAT CONNECTÉ</small></span>
  </button>`

const button = (label, options = {}) =>
  `<button type="${options.type || "button"}" class="btn btn-${options.variant || "primary"} ${options.className || ""}" ${options.route ? `data-route="${options.route}"` : ""} ${options.action ? `data-action="${options.action}"` : ""} ${options.do ? `data-do="${options.do}" ${options.attrs || ""}` : ""}>${options.icon ? icon(options.icon, 18) : ""}${label}</button>`

const badge = (label, tone = "blue") => `<span class="badge badge-${tone}">${label}</span>`

const field = (label, placeholder = "", type = "text", iconName = "", f = "") => `
  <label class="field"><span class="field-label">${label}</span>
    <span class="input-wrap">${iconName ? icon(iconName, 18) : ""}<input type="${type}" placeholder="${placeholder}" ${f ? `data-f="${f}"` : ""} /></span>
  </label>`

const reports = [
  { id: "DEC-2025-0842", title: "Lampadaire hors service", place: "Av. de l'Indépendance", date: "Aujourd'hui, 08:42", status: "En cours", tone: "blue", icon: "alert" },
  { id: "DEC-2025-0789", title: "Dépôt sauvage de déchets", place: "Quartier El Amal", date: "12 juin, 17:20", status: "En attente", tone: "orange", icon: "document" },
  { id: "DEC-2025-0712", title: "Nid-de-poule dangereux", place: "Route de l'Aéroport", date: "8 juin, 10:05", status: "Résolue", tone: "green", icon: "check" },
]

const news = [
  { image: "https://images.unsplash.com/photo-1702725542848-ab2f0b29ffae?auto=format&fit=crop&w=1200&q=80", tag: "SERVICES PUBLICS", title: "Une mobilité plus fluide au cœur de la ville", date: "14 juin 2025", excerpt: "Le gouvernorat déploie un nouveau plan de circulation et renforce les lignes de transport public." },
  { image: "https://images.unsplash.com/photo-1793296321374-3e7f6dad2d31?auto=format&fit=crop&w=1200&q=80", tag: "TRAVAUX", title: "Réaménagement de l'avenue Habib Bourguiba", date: "13 juin 2025", excerpt: "Les travaux débuteront lundi et se poursuivront pendant trois semaines." },
  { image: "https://images.unsplash.com/photo-1783815412573-fa748a0dcbab?auto=format&fit=crop&w=1200&q=80", tag: "ÉVÉNEMENTS", title: "La semaine citoyenne commence samedi", date: "11 juin 2025", excerpt: "Ateliers, rencontres et consultations publiques dans plusieurs quartiers." },
]

const navItems = [
  ["home", "Accueil", "home"],
  ["reports", "Déclarations", "document"],
  ["map", "Carte", "map"],
  ["news", "Actualités", "news"],
  ["alerts", "Alertes", "bell"],
]

function authLayout(content) {
  return `<div class="auth-layout">
    <aside class="auth-aside"><div class="auth-grid"></div>${logo(true)}
      <div class="auth-message"><span class="eyebrow light">VOTRE VILLE, VOTRE VOIX</span>
        <h1>Ensemble, construisons une ville plus sûre.</h1>
        <p>Signalez, suivez et restez informé en temps réel des actions de votre gouvernorat.</p>
        <div class="trust-row">${icon("shield")}<span>Plateforme officielle<br><strong>Service public sécurisé</strong></span></div>
      </div><div class="city-silhouette"><span></span><span></span><span></span><span></span><span></span></div>
    </aside><main class="auth-main">${content}</main></div>`
}

function login() {
  return authLayout(`<div class="mobile-auth-logo">${logo()}</div><div class="auth-card">
    <span class="eyebrow">ESPACE CITOYEN</span><h2>Ravi de vous revoir</h2>
    <p class="subtext">Connectez-vous pour accéder à votre espace personnel.</p>
    <form class="form-stack" data-form="login">
      ${field("E-mail ou matricule", "vous@exemple.tn ou PC-001", "text", "user", "email")}
      ${field("Mot de passe", "Votre mot de passe", "password", "document", "password")}
      <div class="form-meta"><label class="checkline"><input type="checkbox"> Se souvenir de moi</label><button type="button">Mot de passe oublié ?</button></div>
      ${button(`Se connecter ${icon("arrow", 18)}`, { type: "submit", className: "full" })}
    </form>
    <p class="auth-switch">Pas encore de compte ? <button data-route="signup">Créer un compte</button></p>
    <div class="secure-note">${icon("shield", 17)}<span>Vos données sont chiffrées et protégées</span></div>
  </div>`)
}

function otp() {
  return authLayout(`<div class="auth-card otp-card"><div class="otp-icon">${icon("phone", 28)}</div>
    <span class="eyebrow">VÉRIFICATION</span><h2>Confirmez votre numéro</h2>
    <p class="subtext">Saisissez le code à 6 chiffres envoyé au<br><strong>+216 55 ••• 842</strong></p>
    <div class="otp-inputs">${Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" maxlength="1" aria-label="Chiffre ${i + 1}">`).join("")}</div>
    <div class="otp-timer">${icon("clock", 16)} Renvoyer le code dans <strong>00:42</strong></div>
    ${button("Vérifier et continuer", { action: "verify", className: "full" })}
    <button class="back-link centered" data-route="signup">← Modifier le numéro</button>
  </div>`)
}

function navbar(page) {
  return `<header class="navbar">${logo()}<nav class="desktop-nav">${navItems.map(([route, label]) => `<button data-route="${route}" class="${page === route ? "active" : ""}">${label}${route === "alerts" ? '<span class="nav-dot"></span>' : ""}</button>`).join("")}</nav>
    <div class="nav-actions"><button class="icon-btn" data-route="alerts" aria-label="Notifications">${icon("bell")}${state.notifs ? `<span class="notification-count">${state.notifs}</span>` : ""}</button>
      <button class="profile-button" data-route="profile"><span class="avatar">${initials()}</span><span><strong>${esc(state.me?.full_name)}</strong><small>${state.me?.role === "admin" ? "Administrateur" : "Citoyen"}</small></span>${icon("chevron", 15)}</button>
      <button class="mobile-menu" data-action="menu" aria-label="Menu">${icon(state.mobileMenu ? "close" : "menu")}</button>
    </div></header>
    ${state.mobileMenu ? `<div class="mobile-drawer">${navItems.map(([route, label, iconName]) => `<button data-route="${route}">${icon(iconName)}${label}</button>`).join("")}${ROLE() === "admin" ? `<button data-route="admin">${icon("shield")}Administration</button>` : ""}</div>` : ""}`
}

function shell(page, content, showAlert = true) {
  return `<div class="app-shell">${navbar(page)}
    ${showAlert && state.banner ? `<button class="emergency-banner" data-action="modal"><span class="pulse">${icon("alert", 19)}</span><strong>ALERTE ${esc(state.banner?.alert_type).toUpperCase()}</strong><span>${esc(state.banner?.message || "Consultez les consignes de sécurité.")}</span><span class="banner-link">Voir les consignes ${icon("arrow", 16)}</span></button>` : ""}
    ${content}<nav class="bottom-nav">${navItems.slice(0, 4).map(([route, label, iconName]) => `<button data-route="${route}" class="${page === route ? "active" : ""}">${icon(iconName)}<span>${label}</span></button>`).join("")}<button data-route="profile" class="${page === "profile" ? "active" : ""}">${icon("user")}<span>Profil</span></button></nav>
    ${state.modal ? emergencyModal() : ""}${sosUI()}</div>`
}

const pageHeader = (eyebrow, title, description = "", action = "") =>
  `<div class="page-heading"><div>${eyebrow ? `<span class="eyebrow">${eyebrow}</span>` : ""}<h1>${title}</h1>${description ? `<p>${description}</p>` : ""}</div>${action}</div>`

function reportRow(r) {
  return `<button class="report-row" data-route="report-detail" data-code="${r.id}"><span class="report-icon ${r.tone}">${icon(r.icon)}</span><span class="report-main"><strong>${r.title}</strong><small>${icon("location", 13)}${r.place} · ${r.date}</small></span>${badge(r.status, r.tone)}${icon("chevron", 18, "row-chevron")}</button>`
}

function newsCard(item) {
  return `<article class="news-card" data-route="news-detail" data-id="${item.id}"><div class="news-image"><img src="${item.image}" alt="Vue urbaine">${badge(item.tag, item.tag === "TRAVAUX" ? "orange" : "blue")}</div><div class="news-body"><span class="news-date">${item.date}</span><h3>${item.title}</h3><p>${item.excerpt}</p><button>Lire l'article ${icon("arrow", 15)}</button></div></article>`
}

function home() {
  return shell("home", `<main class="content home-content"><section class="welcome"><div><span class="date-label">${today()}</span><h1>Bonjour ${esc(firstName())},</h1><p>Que souhaitez-vous faire aujourd'hui ?</p></div><div class="weather"><span class="sun"></span><span><strong>27°C</strong><small>Tunis, Centre</small></span></div></section>
    <section class="quick-grid">
      <button class="quick-card primary" data-route="report-new"><span class="quick-icon">${icon("plus", 27)}</span><span><strong>Faire une déclaration</strong><small>Signaler un incident dans votre quartier</small></span>${icon("arrow", 20, "quick-arrow")}</button>
      <button class="quick-card" data-route="map"><span class="quick-icon green">${icon("map", 27)}</span><span><strong>Voir la carte</strong><small>Consulter les événements près de vous</small></span>${icon("arrow", 20, "quick-arrow")}</button>
      <button class="quick-card" data-route="news"><span class="quick-icon orange">${icon("news", 27)}</span><span><strong>Dernières actualités</strong><small>Suivre les informations du gouvernorat</small></span>${icon("arrow", 20, "quick-arrow")}</button>
    </section>
    <div class="dashboard-grid"><section class="panel recent-panel"><div class="panel-head"><div><span class="eyebrow">SUIVI PERSONNEL</span><h2>Mes déclarations récentes</h2></div><button data-route="reports">Voir tout ${icon("arrow", 15)}</button></div><div class="report-list">${reports.slice(0, 2).map(reportRow).join("")}</div></section>
      <aside class="neighborhood-card"><div class="map-mini"><span class="road r1"></span><span class="road r2"></span><span class="road r3"></span><span class="mini-pin p1"></span><span class="mini-pin p2"></span><span class="mini-pin p3"></span></div><div class="neighborhood-info"><span class="eyebrow">DANS VOTRE QUARTIER</span><h3>3 événements actifs</h3><p>à moins de 2 km de votre position</p><button data-route="map">Explorer la carte ${icon("arrow", 16)}</button></div></aside>
    </div>
    <section class="news-section"><div class="panel-head"><div><span class="eyebrow">À LA UNE</span><h2>Actualités du gouvernorat</h2></div><button data-route="news">Toutes les actualités ${icon("arrow", 15)}</button></div><div class="news-grid">${news.map(newsCard).join("")}</div></section>
  </main>`)
}

function reportsPage() {
  return shell("reports", `<main class="content">${pageHeader("ESPACE CITOYEN", "Mes déclarations", "Suivez l'avancement de vos signalements en temps réel.", button("Nouvelle déclaration", { route: "report-new", icon: "plus" }))}
    <div class="toolbar"><div class="tabs">${["Toutes", "En attente", "En cours", "Résolues"].map((x) => `<button data-filter="${x}" class="${state.filter === x ? "active" : ""}">${x}${x === "Toutes" ? `<span>${reports.length}</span>` : ""}</button>`).join("")}</div><div class="search-small">${icon("search")}<input placeholder="Rechercher..."></div></div>
    <section class="reports-table panel"><div class="table-head"><span>Déclaration</span><span>Catégorie</span><span>Date</span><span>Statut</span><span></span></div>
      ${reports.filter((r) => state.filter === "Toutes" || r.status.startsWith(state.filter.slice(0, 6))).map((r, i) => `<button class="table-row" data-route="report-detail" data-code="${r.id}"><span class="table-title"><span class="report-icon ${r.tone}">${icon(r.icon)}</span><span><strong>${r.title}</strong><small>${r.id} · ${r.place}</small></span></span><span>${r.category}</span><span>${r.date}</span>${badge(r.status, r.tone)}${icon("chevron")}</button>`).join("")}
    </section><div class="help-card">${icon("phone")}<div><strong>Besoin d'aide ?</strong><p>Notre service citoyen est disponible du lundi au vendredi.</p></div><button>Nous contacter</button></div>
  </main>`)
}

function reportNew() {
  if (state.reportStep === 3) {
    return shell("reports", `<main class="content confirmation"><div class="success-ring">${icon("check", 38)}</div><span class="eyebrow">DÉCLARATION ENVOYÉE</span><h1>Merci pour votre signalement</h1><p>Votre déclaration a bien été transmise au service concerné.</p><div class="tracking"><small>NUMÉRO DE SUIVI</small><strong>${state.lastCode}</strong><button data-action="copy">Copier</button></div><div class="confirmation-actions">${button("Suivre ma déclaration", { route: "report-detail" })}${button("Retour à l'accueil", { route: "home", variant: "secondary" })}</div></main>`)
  }
  const categories = ["Accident", "Travaux", "Crime", "Éclairage public", "Déchets", "Autre"]
  const first = `<h2>Que souhaitez-vous signaler ?</h2><p class="section-sub">Choisissez la catégorie qui correspond le mieux.</p>
    <div class="category-grid">${categories.map((c, i) => `<button data-category="${c}" class="${state.category === c ? "selected" : ""}">${icon(i === 4 ? "document" : i === 3 ? "alert" : i === 1 ? "settings" : "shield")}<span>${c}</span>${state.category === c ? icon("check", 15, "category-check") : ""}</button>`).join("")}</div>
    <div class="form-grid report-fields"><div class="span-2">${field("Titre de la déclaration", "Ex. Lampadaire hors service devant l'école", "text", "", "title")}</div><div class="span-2 field"><span class="field-label">Description détaillée</span><textarea data-f="description" placeholder="Décrivez précisément la situation..." rows="5"></textarea><small class="counter">0 / 500</small></div></div>
    <div class="upload-box">${icon("upload", 28)}<strong>Ajoutez une photo ou une vidéo</strong><span>Glissez-déposez ou <u>parcourez vos fichiers</u></span><small>JPG, PNG ou MP4 · 20 Mo max.</small></div>`
  const second = `<h2>Où et quand ?</h2><p class="section-sub">Précisez la position pour faciliter l'intervention des services.</p><div class="location-picker"><div id="picker" style="height:260px;border-radius:12px"></div><div class="location-fields">${field("Adresse ou lieu", "Rechercher une adresse", "text", "search", "place")}${button("Utiliser ma position", { action: "geo", variant: "secondary", icon: "location" })}${field("Date et heure", "", "datetime-local")}<label class="field"><span class="field-label">Niveau d'urgence</span><select data-f="urgency"><option>Faible</option><option selected>Normal</option><option>Urgent</option></select></label>${lab("Gravité", `<select data-f="gravity"><option>Faible</option><option selected>Moyenne</option><option>Grave</option></select>`)}${lab("Type de déclaration", `<select data-f="kind"><option value="probleme">Problème urbain</option><option value="reclamation">Réclamation à une partie concernée</option></select>`)}<label class="field"><span class="field-label">Récepteur (obligatoire pour une réclamation)</span><select data-f="receiver_id"><option value="">—</option>${partyOpts()}</select></label></div></div>`
  return shell("reports", `<main class="content form-page"><button class="back-link" data-route="reports">← Retour aux déclarations</button><div class="form-header"><div><span class="eyebrow">NOUVEAU SIGNALEMENT</span><h1>Faire une déclaration</h1><p>Aidez-nous à intervenir rapidement en décrivant la situation.</p></div><div class="steps"><span class="done"><b>1</b> Informations</span><i></i><span class="${state.reportStep >= 2 ? "done" : ""}"><b>2</b> Localisation</span><i></i><span><b>3</b> Confirmation</span></div></div><section class="form-panel panel">${state.reportStep === 1 ? first : second}<div class="form-footer">${button(state.reportStep === 1 ? "Annuler" : "Retour", { variant: "secondary", action: "report-back" })}${button(`${state.reportStep === 1 ? "Continuer" : "Envoyer la déclaration"} ${icon("arrow", 17)}`, { action: "report-next" })}</div></section></main>`)
}

function newsPage() {
  return shell("news", `<main class="content">${pageHeader("INFORMATIONS OFFICIELLES", "Actualités", "Toute l'actualité de votre gouvernorat, au même endroit.", (ROLE() === "citoyen" ? "" : button("Publier une actualité", { route: "publish", variant: "secondary", icon: "plus" })))}<div class="news-toolbar"><div class="filter-chips light">${["Toutes", "Urgences", "Travaux", "Événements", "Services publics"].map((f) => `<button data-filter="${f}" class="${state.filter === f ? "active" : ""}">${f}</button>`).join("")}</div><div class="search-small">${icon("search")}<input placeholder="Rechercher une actualité"></div></div>
    <section class="lead-story" data-route="news-detail" data-id="${news[0]?.id}"><img src="${news[0]?.image || ""}" alt="Circulation en ville"><div class="lead-overlay">${badge("À LA UNE")}<span>14 juin 2025 · 4 min de lecture</span><h2>${news[0]?.title || ""}</h2><p>${news[0]?.excerpt || ""}</p><button>Lire l'article ${icon("arrow")}</button></div></section><div class="all-news-grid">${news.map(newsCard).join("")}</div></main>`)
}

function profile() {
  return shell("profile", `<main class="content">${pageHeader("MON COMPTE", "Profil et paramètres", "Gérez vos informations personnelles et vos préférences.")}<div class="profile-layout"><aside class="profile-summary panel"><div class="profile-avatar">${initials()}<button>${icon("camera", 15)}</button></div><h2>${esc(state.me?.full_name)}</h2><p>Citoyenne vérifiée</p>${badge(`${icon("check", 13)} Identité vérifiée`, "green")}<div class="profile-stat"><span><strong>12</strong><small>Déclarations</small></span><span><strong>8</strong><small>Résolues</small></span></div><button class="admin-link" data-route="admin">${icon("shield")} Voir l'espace gouvernement</button></aside>
    <div class="profile-main"><section class="panel settings-section"><div class="settings-title">${icon("user")}<div><h3>Informations personnelles</h3><p>Vos coordonnées et informations d'identité.</p></div><button>Modifier</button></div><div class="info-grid"><span><small>Nom complet</small><strong>${esc(state.me?.full_name)}</strong></span><span><small>Adresse e-mail</small><strong>${esc(state.me?.email)}</strong></span><span><small>Numéro CIN</small><strong>•••• ${esc(state.me?.cin_last4 || "----")}</strong></span><span><small>Téléphone</small><strong>${esc(state.me?.phone || "—")}</strong></span></div></section>
    <section class="panel settings-section"><div class="settings-title">${icon("bell")}<div><h3>Préférences de notification</h3><p>Choisissez comment recevoir les informations.</p></div></div>${[["Alertes SMS", "Urgences et alertes dans votre zone", true], ["Notifications par e-mail", "Suivi des déclarations et actualités", true], ["Notifications push", "Alertes instantanées sur cet appareil", false]].map(([a, b, checked]) => `<label class="preference-row"><span><strong>${a}</strong><small>${b}</small></span><input type="checkbox" ${checked ? "checked" : ""}></label>`).join("")}</section>
    <section class="panel settings-section"><div class="settings-title">${icon("location")}<div><h3>Zone et langue</h3><p>Personnalisez les informations affichées.</p></div></div><div class="form-grid"><label class="field"><span class="field-label">Zone préférée</span><select><option>Tunis Centre</option><option>El Menzah</option></select></label><label class="field"><span class="field-label">Langue</span><select><option>Français</option><option>العربية</option></select></label></div></section>${button("Se déconnecter", { action: "logout", variant: "danger", icon: "arrow" })}</div></div></main>`)
}

function stat(iconName, label, value, trend, tone) {
  return `<div class="stat-card"><span class="stat-icon ${tone}">${icon(iconName)}</span><div><small>${label}</small><strong>${value}</strong><span>${trend}</span></div></div>`
}

function emergencyModal() {
  return `<div class="modal-backdrop"><div class="emergency-modal"><div class="modal-alert-icon">${icon("alert", 34)}</div>${badge("ALERTE CRITIQUE", "red")}<h2>Fortes pluies et risque d'inondation</h2><p class="modal-zone">${icon("location", 17)} Tunis Centre et zones basses · dès 18h</p><div class="safety-box"><strong>Consignes de sécurité</strong><ul><li>Évitez tout déplacement non essentiel.</li><li>Ne vous engagez jamais sur une route inondée.</li><li>Restez à l'écoute des informations officielles.</li></ul></div><p>En cas d'urgence, appelez la Protection Civile au <strong>198</strong>.</p>${button("J'ai compris", { variant: "danger", className: "full", action: "close-modal" })}</div></div>`
}

const pages = {
  feedback: () => feedbackPage(),
  login,
  signup,
  otp,
  home,
  reports: reportsPage,
  "report-new": reportNew,
  "report-detail": reportDetail,
  map: mapPage,
  news: newsPage,
  "news-detail": newsDetail,
  profile,
  admin,
  alerts,
  publish,
}

function render() {
  app.innerHTML = (pages[state.page] || login)()
  restoreForm()
  initMaps()
}

function go(page) {
  if (page === "admin" && state.me?.role !== "admin") page = "home"
  state.page = page
  state.mobileMenu = false
  state.filter = "Toutes"
  if (page === "report-new") { state.reportStep = 1; state.form = {} }
  if (page === "report-detail") state.detail = null
  if (page === "news-detail") state.article = null
  window.scrollTo({ top: 0, behavior: "smooth" })
  render()
  refreshFor(page)
}

app.addEventListener("click", (event) => {
  const doEl = event.target.closest("[data-do],[data-action=geo]")
  if (doEl) return doAct(doEl.dataset.do || "geo", doEl.dataset)
  const routeEl = event.target.closest("[data-route]")
  if (routeEl) {
    if (routeEl.dataset.code) state.selectedCode = routeEl.dataset.code
    if (routeEl.dataset.id) state.selectedNews = routeEl.dataset.id
    return go(routeEl.dataset.route)
  }

  const filter = event.target.closest("[data-filter]")?.dataset.filter
  if (filter) {
    state.filter = filter
    return render()
  }

  const category = event.target.closest("[data-category]")?.dataset.category
  if (category) {
    state.category = category
    return render()
  }

  const marker = event.target.closest("[data-marker]")?.dataset.marker
  if (marker !== undefined) {
    state.selectedMarker = Number(marker)
    return render()
  }

  const action = event.target.closest("[data-action]")?.dataset.action
  if (!action) return
  if (action === "signup") return doSignup()
  if (action === "verify") return doVerify()
  if (action === "logout") return doLogout()
  if (action === "menu") state.mobileMenu = !state.mobileMenu
  if (action === "modal") state.modal = true
  if (action === "close-modal") state.modal = false
  if (action === "close-popup") state.selectedMarker = -1
  if (action === "report-next") { if (state.reportStep === 2) return submitReport(); state.reportStep += 1 }
  if (action === "report-back") {
    if (state.reportStep === 1) return go("reports")
    state.reportStep -= 1
  }
  if (action === "copy") navigator.clipboard?.writeText(state.lastCode)
  
  render()
})

app.addEventListener("submit", (event) => {
  if (event.target.matches('[data-form="login"]')) {
    event.preventDefault()
    doLogin()
  }
})

app.addEventListener("input", (event) => {
  const f = event.target.dataset?.f
  if (f && event.target.type !== "checkbox") state.form[f] = event.target.value
  if (event.target.matches(".otp-inputs input") && event.target.value) {
    event.target.value = event.target.value.replace(/\D/g, "").slice(0, 1)
    event.target.nextElementSibling?.focus()
  }
})

/* ===================== Connexion au backend Flask ===================== */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
const TONE = { "En attente": "orange", "En cours": "blue", "Résolue": "green" }
const TONE_ICON = { "En attente": "document", "En cours": "alert", "Résolue": "check" }
const parseDate = (s) => new Date(String(s).replace(" ", "T") + (String(s).length > 10 ? "Z" : ""))
const fmt = (s) => (s ? parseDate(s).toLocaleString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: s.length > 10 ? "2-digit" : undefined, minute: s.length > 10 ? "2-digit" : undefined }) : "")
const initials = () => (state.me?.full_name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
const firstName = () => (state.me?.full_name || "").split(" ")[0]
const today = () => new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase()
const val = (f) => document.querySelector(`[data-f="${f}"]`)?.value ?? state.form[f] ?? ""

function toast(msg) {
  const t = document.createElement("div")
  t.textContent = msg
  t.style.cssText = "position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#172033;color:#fff;padding:12px 20px;border-radius:10px;z-index:9999;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25)"
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3500)
}

async function api(path, opts = {}) {
  const res = await fetch("/api" + path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    method: opts.method || "GET",
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || "Erreur serveur")
  return data
}

const mapReport = (r) => ({ id: r.report_code, title: esc(r.title), place: esc(r.place), date: fmt(r.created_at), status: r.status, tone: TONE[r.status], icon: TONE_ICON[r.status], category: esc(r.category), user: esc(r.user), urgency: r.urgency, kind: r.kind, receiver: esc(r.receiver || ""), gravity: r.gravity })
const mapNews = (n) => ({ id: n.id, image: esc(n.image_url), tag: n.category.toUpperCase(), title: esc(n.title), date: fmt(n.published_at), excerpt: esc(n.excerpt) })

async function loadData() {
  const safe = (p) => api(p).catch(() => null)
  const [me, rep, nws, alr, stats] = await Promise.all([safe("/me"), safe("/reports"), safe("/news"), safe("/alerts"), safe("/stats")])
  if (me) { state.me = me.user; state.notifs = me.unread; setNav() }
  if (rep) reports.splice(0, reports.length, ...rep.map(mapReport))
  if (nws) news.splice(0, news.length, ...nws.map(mapNews))
  state.alertsList = alr || []
  state.banner = state.alertsList.find((a) => a.status === "validée") || null
  state.adminStats = stats
  await loadExtra()
}

async function refreshFor(page) {
  try {
    if (page === "report-detail") state.detail = await api("/reports/" + encodeURIComponent(state.selectedCode))
    else if (page === "news-detail") state.article = await api("/news/" + state.selectedNews)
    else if (state.me) await loadData()
  } catch (e) { toast(e.message) }
  if (state.page === page) render()
}

async function boot() {
  try { await loadData() } catch (e) {}
  state.page = !state.me ? "login" : state.me.role === "admin" ? "admin" : "home"
  render()
}

async function doLogin() {
  try { await api("/login", { method: "POST", body: { email: val("email"), password: val("password") } }); await boot() }
  catch (e) { toast(e.message) }
}

async function doVerify() {
  const code = [...document.querySelectorAll(".otp-inputs input")].map((i) => i.value).join("")
  try { await api("/verify-otp", { method: "POST", body: { user_id: state.pendingUser, code } }); await boot() }
  catch (e) { toast(e.message) }
}

async function doLogout() { await api("/logout", { method: "POST" }).catch(() => {}); state.me = null; reports.length = 0; go("login") }

function restoreForm() {
  document.querySelectorAll("[data-f]").forEach((el) => { if (el.type !== "checkbox" && state.form[el.dataset.f] !== undefined) el.value = state.form[el.dataset.f] })
}

app.addEventListener("change", async (e) => {
  const code = e.target.dataset?.status
  if (!code) return
  try { await api("/reports/" + encodeURIComponent(code), { method: "PATCH", body: { status: e.target.value } }); toast("Statut mis à jour"); await loadData(); if (state.page === "report-detail") state.detail = await api("/reports/" + encodeURIComponent(state.selectedCode)); render() }
  catch (err) { toast(err.message) }
})

function reportDetail() {
  const r = state.detail
  if (!r) return shell("reports", `<main class="content detail-page"><p>Chargement…</p></main>`)
  const last = r.updates.length - 1
  const steps = r.updates.map((u, i) => `<div class="${i === last && r.status !== "Résolue" ? "current" : "complete"}"><i>${i === last && r.status !== "Résolue" ? "" : icon("check", 14)}</i><span><strong>${esc(u.step)}</strong><small>${fmt(u.created_at)}</small><p>${esc(u.message)}</p></span></div>`).join("")
  return shell("reports", `<main class="content detail-page"><button class="back-link" data-route="reports">← Retour à mes déclarations</button>${pageHeader(esc(r.report_code), esc(r.title), `Signalé le ${fmt(r.created_at)}`, (r.can_manage ? `<select data-status="${esc(r.report_code)}">${["En attente", "En cours", "Résolue"].map((o) => `<option ${o === r.status ? "selected" : ""}>${o}</option>`).join("")}</select>` : badge(esc(r.status), TONE[r.status])))}<div class="detail-grid"><section class="panel detail-card"><div class="detail-map fake-map"><span class="map-road road-a"></span><span class="map-road road-b"></span><span class="big-pin">${icon("location")}</span></div><div class="detail-block"><h3>Détails du signalement</h3><p>${esc(r.description) || "Aucune description."}</p><dl><div><dt>Catégorie</dt><dd>${esc(r.category)}</dd></div><div><dt>Type</dt><dd>${r.kind === "reclamation" ? "Réclamation → " + esc(r.receiver) : "Problème urbain"}</dd></div><div><dt>Gravité</dt><dd>${esc(r.gravity)}</dd></div><div><dt>Localisation</dt><dd>${esc(r.place)}</dd></div><div><dt>Niveau d'urgence</dt><dd>${badge(esc(r.urgency), r.urgency === "Urgent" ? "red" : "orange")}</dd></div></dl></div></section><aside class="panel timeline-card"><h3>Suivi de la demande</h3><div class="timeline">${steps}</div></aside></div></main>`)
}

function newsDetail() {
  const a = state.article
  if (!a) return shell("news", `<main class="article-page"><p>Chargement…</p></main>`)
  const parts = (a.content || a.excerpt || "").split(/\n\n+/).filter(Boolean)
  const body = parts.slice(1).map((p) => p.startsWith("«") ? `<blockquote>${esc(p)}</blockquote>` : p.length < 60 && !/[.»]$/.test(p) ? `<h2>${esc(p)}</h2>` : `<p>${esc(p)}</p>`).join("")
  return shell("news", `<main class="article-page"><button class="back-link" data-route="news">← Retour aux actualités</button><div class="article-meta">${badge(esc(a.category))}<span>${fmt(a.published_at)}</span>${a.reading_time_min ? `<span>${a.reading_time_min} min de lecture</span>` : ""}</div><h1>${esc(a.title)}</h1><p class="article-lead">${esc(parts[0] || "")}</p>${a.image_url ? `<img class="article-hero" src="${esc(a.image_url)}" alt="">` : ""}<article class="article-body">${body}</article></main>`)
}

/* ===================== Rôles : citoyen / partie concernée / admin ===================== */
const ROLE = () => state.me?.role
const rowx = (inner) => `<div style="display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 0;border-bottom:1px solid var(--line)">${inner}</div>`
const opts = (pairs) => pairs.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")
const partyOpts = () => opts(state.parties.map((p) => [p.id, p.full_name]))
const zoneOpts = () => opts(state.zones.map((z) => [z.id, z.name]))
const lab = (t, inner) => `<label class="field"><span class="field-label">${t}</span>${inner}</label>`
const sev = (s) => (s === "Critique" ? "red" : "orange")
const formData = () => Object.fromEntries([...document.querySelectorAll("[data-f]")].map((e) => [e.dataset.f, e.type === "checkbox" ? e.checked : e.value]))

function setNav() {
  const r = ROLE()
  const common = [["home", "Accueil", "home"], ["reports", r === "partie" ? "Réclamations" : "Déclarations", "document"], ["map", "Carte", "map"], ["news", "Actualités", "news"], ["alerts", r === "partie" ? "Urgences" : "Alertes", "bell"], ["feedback", "Avis", "user"]]
  navItems.splice(0, navItems.length, ...(r === "admin" ? [["admin", "Administration", "shield"], ["news", "Actualités", "news"], ["alerts", "Alertes", "bell"], ["map", "Carte", "map"]] : common))
}

async function loadExtra() {
  const safe = (p) => api(p).catch(() => null), r = ROLE()
  if (!r) return
  const [par, zn, mp] = await Promise.all([safe("/parties"), safe("/zones"), safe("/map")])
  state.parties = par || []; state.zones = zn || []; state.mapData = mp || []
  if (r === "admin") {
    const [pn, calls, fb] = await Promise.all([safe("/news?status=en%20attente"), safe("/emergency"), safe("/feedback")])
    state.adm = { news: pn || [], calls: calls || [], fb: fb || [] }
  } else if (r === "partie") state.calls = (await safe("/emergency")) || []
}

async function doSignup() {
  const d = formData()
  try {
    const r = await api("/register", { method: "POST", body: { ...d, role: state.signupRole, sms_alerts: d.sms } })
    state.pendingUser = r.user_id
    toast("Code envoyé (en mode test, regardez le terminal Flask)")
    go("otp")
  } catch (e) { toast(e.message) }
}

async function submitReport() {
  try {
    const r = await api("/reports", { method: "POST", body: { category: state.category, kind: val("kind"), receiver_id: val("receiver_id"), title: val("title"), description: val("description"), place: val("place"), urgency: val("urgency") || "Normal", gravity: val("gravity") || "Moyenne", latitude: state.form.latitude, longitude: state.form.longitude } })
    state.lastCode = state.selectedCode = r.report_code
    state.reportStep = 3
    await loadData()
    render()
  } catch (e) { toast(e.message) }
}

async function doAct(act, d) {
  const call = async (path, opt, msg) => { try { await api(path, opt); state.form = {}; if (msg) toast(msg); await loadData(); render() } catch (e) { toast(e.message) } }
  const pf = (k) => document.querySelector(`[data-pf="${k}"]`)?.value
  const ch = (k) => !!document.querySelector(`[data-ch="${k}"]`)?.checked
  switch (act) {
    case "role": state.signupRole = d.role; return render()
    case "tab": state.adminTab = d.tab; return render()
    case "sos": state.sos = true; return render()
    case "sos-close": state.sos = false; return render()
    case "sos-tel": api("/emergency", { method: "POST", body: { channel: "tactile" } }).catch(() => {}); state.sos = false; return
    case "sos-site": {
      const pos = await new Promise((ok) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok(p.coords), () => ok(null), { timeout: 4000 }) : ok(null)))
      state.sos = false
      return call("/emergency", { method: "POST", body: { channel: "site", lat: pos?.latitude, lng: pos?.longitude } }, "Appel d'urgence transmis aux autorités")
    }
    case "geo": return navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => setPoint(p.coords.latitude, p.coords.longitude), () => toast("Position indisponible")) : toast("Géolocalisation non supportée")
    case "news-ok": case "news-no": return call("/news/" + d.id, { method: "PATCH", body: { action: act === "news-ok" ? "accept" : "refuse" } }, "Actualité traitée")
    case "alert-ok": return call("/alerts/" + d.id, { method: "PATCH", body: { action: "accept", via_sms: ch("sms-" + d.id), on_site: ch("site-" + d.id) } }, "Annonce validée et diffusée")
    case "alert-no": return call("/alerts/" + d.id, { method: "PATCH", body: { action: "refuse" } }, "Annonce refusée")
    case "transfer": return call(`/${d.kind}/${d.id}/transfer`, { method: "POST", body: { party_id: pf(d.kind + "-" + d.id) } }, "Urgence transférée")
    case "propose-alert": return call("/alerts", { method: "POST", body: { alert_type: val("alert_type"), severity: val("severity"), zone_id: val("zone_id"), message: val("message") } }, ROLE() === "admin" ? "Alerte diffusée" : "Annonce envoyée à l'administration pour validation")
    case "publish-news": return call("/news", { method: "POST", body: { title: val("title"), category: val("category"), content: val("content") } }, ROLE() === "admin" ? "Actualité publiée" : "Actualité envoyée à l'administration pour validation")
    case "feedback": {
      try { await api("/feedback", { method: "POST", body: { content: val("content"), anonymous: document.querySelector('[data-f="anonymous"]').checked } }); state.form = {}; toast("Merci pour votre avis !"); render() } catch (e) { toast(e.message) }
    }
  }
}

function sosUI() {
  if (ROLE() !== "citoyen") return ""
  const fab = `<button data-do="sos" class="btn btn-danger" style="position:fixed;right:18px;bottom:88px;z-index:50;border-radius:999px;padding:14px 20px;box-shadow:0 6px 20px rgba(201,42,53,.45)">${icon("alert", 18)} SOS</button>`
  if (!state.sos) return fab
  return fab + `<div class="modal-backdrop"><div class="emergency-modal"><div class="modal-alert-icon">${icon("alert", 34)}</div><h2>Appel d'urgence</h2><p>Choisissez comment contacter les secours.</p><div style="display:grid;gap:10px">${button("Appel via le site", { do: "sos-site", variant: "danger" })}<a class="btn btn-primary" href="tel:198" data-do="sos-tel" style="text-align:center;text-decoration:none">Appel tactile (198)</a>${button("Annuler", { do: "sos-close", variant: "secondary" })}</div></div></div>`
}

/* ---- carte Leaflet : consultation (#bigmap) et choix de l'adresse sur la carte (#picker) ---- */
let LMAP = null, LPOINT = null
const COLORS = { accident: "#c92a35", travaux: "#d97706", crime: "#6d28d9", emergency: "#1e3a8a" }
function setPoint(lat, lng, quiet) {
  state.form.latitude = lat; state.form.longitude = lng
  if (LMAP) { LPOINT?.remove(); LPOINT = L.marker([lat, lng]).addTo(LMAP); LMAP.setView([lat, lng], 15) }
  if (!quiet) toast("Position enregistrée sur la carte")
}
function initMaps() {
  try { LMAP?.remove() } catch (e) {}
  LMAP = null; LPOINT = null
  const big = document.getElementById("bigmap"), el = big || document.getElementById("picker")
  if (!el || typeof L === "undefined") return
  LMAP = L.map(el).setView([36.8065, 10.1815], 12)
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(LMAP)
  if (big) {
    const want = { Accidents: "accident", Travaux: "travaux", Crimes: "crime", Urgences: "emergency" }[state.filter]
    state.mapData.filter((p) => !want || p.type === want).forEach((p) => L.circleMarker([p.lat, p.lng], { radius: 10, color: "#fff", weight: 2, fillColor: COLORS[p.type] || "#6b7280", fillOpacity: 1 }).addTo(LMAP).bindPopup(`<strong>${esc(p.title)}</strong><br>${esc(p.place || "")}<br>${esc(p.status || "")}`))
  } else {
    LMAP.on("click", (e) => setPoint(e.latlng.lat, e.latlng.lng))
    if (state.form.latitude) setPoint(state.form.latitude, state.form.longitude, true)
  }
  setTimeout(() => LMAP && LMAP.invalidateSize(), 80)
}

function mapPage() {
  const on = (f) => (state.filter === f || (f === "Tous" && state.filter === "Toutes") ? "active" : "")
  return shell("map", `<main class="map-page"><div class="map-controls"><div class="filter-chips">${["Tous", "Accidents", "Travaux", "Crimes", "Urgences"].map((f) => `<button data-filter="${f}" class="${on(f)}">${f}</button>`).join("")}</div></div><div id="bigmap" style="height:calc(100vh - 190px);min-height:380px;border-radius:14px"></div>${ROLE() === "admin" ? "" : button("Signaler un incident ici", { route: "report-new", className: "report-fab", icon: "plus" })}</main>`, false)
}

/* ---- inscription : citoyen OU partie concernée ---- */
function signup() {
  const p = state.signupRole === "partie"
  const tabs = ["citoyen", "partie"].map((k) => button(k === "citoyen" ? "Citoyen" : "Partie concernée", { do: "role", attrs: `data-role="${k}"`, variant: state.signupRole === k ? "primary" : "secondary", className: "full" })).join("")
  const fields = p
    ? `${field("Nom de l'établissement", "Ex. Protection Civile", "text", "user", "establishment")}${field("Adresse", "Adresse de l'établissement", "text", "location", "address")}${field("Matricule", "Matricule officiel", "text", "", "matricule")}${field("Agent responsable", "Prénom et nom", "text", "user", "agent_name")}${field("Téléphone", "+216 00 000 000", "tel", "phone", "phone")}${field("E-mail (facultatif)", "contact@exemple.tn", "email", "", "email")}`
    : `${field("Nom et prénom", "Prénom et nom", "text", "user", "full_name")}${field("Date de naissance", "", "date", "", "birth_date")}${field("Numéro CIN", "8 chiffres", "text", "", "cin")}${field("Adresse e-mail", "vous@exemple.tn", "email", "", "email")}${field("Téléphone", "+216 00 000 000", "tel", "phone", "phone")}`
  return authLayout(`<div class="mobile-auth-logo">${logo()}</div><div class="auth-card signup-card">
    <button class="back-link" data-route="login">← Retour</button>
    <span class="eyebrow">CRÉER UN COMPTE</span><h2>Rejoignez Smart City</h2>
    <p class="subtext">Un code de vérification sera envoyé par SMS.</p>
    <div style="display:flex;gap:8px;margin-bottom:14px">${tabs}</div>
    <div class="form-grid">${fields}<div class="span-2">${field("Mot de passe", "8 caractères minimum", "password", "", "password")}</div></div>
    <label class="consent-box"><input type="checkbox" data-f="sms" checked><span><strong>Recevoir les alertes par SMS</strong><small>Urgences et informations importantes dans ma zone.</small></span></label>
    ${button(`Créer mon compte ${icon("arrow", 18)}`, { action: "signup", className: "full" })}
    <p class="auth-switch">Déjà inscrit ? <button data-route="login">Se connecter</button></p>
  </div>`)
}

/* ---- espace administration (contrôle, validation, diffusion, transfert) ---- */
function admin() {
  const s = state.adminStats || {}, t = state.adminTab, A = state.adm
  const pend = state.alertsList.filter((a) => a.status === "en attente")
  const tabs = [["overview", "Vue d'ensemble", "home", 0], ["news", "Actualités à valider", "news", s.news_pending], ["alerts", "Annonces d'urgence", "alert", s.alerts_pending], ["calls", "Appels d'urgence", "bell", s.calls], ["fb", "Avis", "user", A.fb.length]]
  const nav = tabs.map(([k, l, i, n]) => `<button data-do="tab" data-tab="${k}" class="${t === k ? "active" : ""}">${icon(i)}${l}${n ? ` <span>${n}</span>` : ""}</button>`).join("")
  const partySel = (kind, id) => `<select data-pf="${kind}-${id}">${partyOpts()}</select> ${button("Transférer", { do: "transfer", attrs: `data-kind="${kind}" data-id="${id}"`, variant: "secondary" })}`
  const card = (inner) => `<section class="panel" style="padding:18px 22px;margin-top:18px">${inner}</section>`
  const views = {
    overview: `<section class="stat-grid">${stat("document", "Déclarations reçues", String(s.total ?? 0), "", "blue")}${stat("check", "Déclarations résolues", String(s.resolved ?? 0), "", "green")}${stat("clock", "En cours", String(s.in_progress ?? 0), "", "orange")}${stat("alert", "Alertes diffusées", String(s.alerts ?? 0), "", "red")}</section>${card(`<h2>Déclarations</h2>${reports.map((r) => rowx(`<span><strong>${r.title}</strong><br><small>${r.id} · ${r.user}${r.kind === "reclamation" ? " → " + r.receiver : ""}</small></span>${badge(r.urgency, r.urgency === "Urgent" ? "red" : "orange")}<select data-status="${r.id}">${["En attente", "En cours", "Résolue"].map((o) => `<option ${o === r.status ? "selected" : ""}>${o}</option>`).join("")}</select>`)).join("") || "<p>Aucune déclaration.</p>"}`)}`,
    news: card(`<h2>Contrôle des actualités proposées</h2>${A.news.map((n) => rowx(`<span><strong>${esc(n.title)}</strong><br><small>${esc(n.category)} · ${esc(n.author || "")} · ${fmt(n.published_at)}</small><br>${esc(n.excerpt)}</span><span>${button("Accepter et poster", { do: "news-ok", attrs: `data-id="${n.id}"` })} ${button("Refuser", { do: "news-no", attrs: `data-id="${n.id}"`, variant: "secondary" })}</span>`)).join("") || "<p>Aucune actualité en attente.</p>"}`),
    alerts: card(`<h2>Annonces à valider (${pend.length})</h2>${pend.map((a) => rowx(`<span><strong>${esc(a.alert_type)}</strong> ${badge(esc(a.severity), sev(a.severity))}<br><small>${esc(a.zone)} · de ${esc(a.sender || "")}</small><br>${esc(a.message || "")}</span><span><label><input type="checkbox" data-ch="sms-${a.id}" checked> Via SMS</label> <label><input type="checkbox" data-ch="site-${a.id}" checked> Sur le site + notification</label> ${button("Accepter", { do: "alert-ok", attrs: `data-id="${a.id}"` })} ${button("Refuser", { do: "alert-no", attrs: `data-id="${a.id}"`, variant: "secondary" })}</span>`)).join("") || "<p>Aucune annonce en attente.</p>"}`) + card(`<h2>Diffusées : transférer aux parties concernées</h2>${state.alertsList.filter((a) => a.status === "validée").map((a) => rowx(`<span><strong>${esc(a.alert_type)}</strong> · ${esc(a.zone)}<br><small>${fmt(a.created_at)}${a.party ? " · transférée à " + esc(a.party) : ""}</small></span><span>${partySel("alerts", a.id)}</span>`)).join("")}`),
    calls: card(`<h2>Appels d'urgence des citoyens</h2>${A.calls.map((c) => rowx(`<span><strong>${esc(c.citizen)}</strong> · ${esc(c.phone || "")}<br><small>${c.channel === "site" ? "Via le site" : "Tactile"} · ${fmt(c.created_at)}${c.latitude ? ` · ${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}` : ""}${c.party ? " · transféré à " + esc(c.party) : ""}</small></span><span>${partySel("emergency", c.id)}</span>`)).join("") || "<p>Aucun appel.</p>"}`),
    fb: card(`<h2>Avis des citoyens et parties concernées</h2>${A.fb.map((f) => rowx(`<span>${esc(f.content)}<br><small>${esc(f.author)} · ${fmt(f.created_at)}</small></span>`)).join("") || "<p>Aucun avis.</p>"}`),
  }
  return `<div class="admin-shell"><aside class="admin-sidebar">${logo(true)}<div class="admin-label">ESPACE ADMINISTRATION</div><nav>${nav}<button data-route="alerts">${icon("bell")}Créer une alerte</button><button data-route="publish">${icon("news")}Publier une actualité</button><button data-route="map">${icon("map")}Carte</button></nav><div class="admin-profile"><span class="avatar">${initials()}</span><span><strong>${esc(state.me?.full_name)}</strong><small>Administrateur</small></span></div></aside><main class="admin-main"><header class="admin-top"><div><span class="eyebrow">${today()}</span><h1>${tabs.find((x) => x[0] === t)[1]}</h1></div><div>${button("Se déconnecter", { action: "logout", variant: "secondary" })}</div></header>${views[t]}</main></div>`
}

/* ---- alertes : consultation (tous) + proposition / diffusion (partie, admin) ---- */
function alerts() {
  const r = ROLE(), can = r !== "citoyen"
  const form = can ? `<section class="panel form-panel" style="margin-bottom:18px"><h2>${r === "admin" ? "Créer et diffuser une alerte" : "Proposer une annonce d'urgence"}</h2><div class="form-grid">${lab("Type d'urgence", `<select data-f="alert_type">${["Inondation", "Incendie", "Séisme", "Fortes pluies", "Vents violents", "Autre"].map((x) => `<option>${x}</option>`).join("")}</select>`)}${lab("Gravité", `<select data-f="severity"><option>Moyen</option><option>Élevé</option><option>Critique</option></select>`)}${lab("Zone", `<select data-f="zone_id">${zoneOpts()}</select>`)}<div class="span-2 field"><span class="field-label">Message</span><textarea data-f="message" rows="4" placeholder="Consignes de sécurité..."></textarea></div></div>${button(r === "admin" ? "Diffuser (SMS + site)" : "Envoyer pour validation", { do: "propose-alert", icon: "alert" })}</section>` : ""
  const calls = r === "partie" && state.calls.length ? `<section class="panel" style="padding:18px 22px;margin-top:18px"><h2>Urgences qui vous sont transférées</h2>${state.calls.map((c) => rowx(`<span><strong>${esc(c.citizen)}</strong> · ${esc(c.phone || "")}<br><small>${fmt(c.created_at)}${c.latitude ? ` · ${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}` : ""}</small></span>`)).join("")}</section>` : ""
  return shell("alerts", `<main class="content">${pageHeader(r === "citoyen" ? "SÉCURITÉ" : "ESPACE AUTORITÉ", r === "partie" ? "Urgences" : "Alertes d'urgence", "Annonces officielles validées par l'administration.")}${form}<section class="panel" style="padding:18px 22px"><h2>Historique</h2>${state.alertsList.map((a) => rowx(`<span><strong>${esc(a.alert_type)}</strong> ${badge(esc(a.severity), sev(a.severity))}<br><small>${esc(a.zone)} · ${fmt(a.created_at)}${a.status !== "validée" ? " · " + esc(a.status) : ""}</small><br>${esc(a.message || "")}</span>`)).join("") || "<p>Aucune alerte.</p>"}</section>${calls}</main>`)
}

/* ---- actualités proposées (partie → validation admin) ---- */
function publish() {
  const adm = ROLE() === "admin"
  return shell("news", `<main class="content form-page"><button class="back-link" data-route="${adm ? "admin" : "news"}">← Retour</button>${pageHeader(adm ? "ESPACE ADMINISTRATION" : "ESPACE PARTIE CONCERNÉE", "Publier une actualité", adm ? "Publication immédiate." : "Votre actualité sera contrôlée par l'administration avant publication.")}<section class="panel form-panel"><div class="form-grid"><div class="span-2">${field("Titre", "Titre clair et informatif", "text", "", "title")}</div>${lab("Catégorie (attribution)", `<select data-f="category">${["Urgences", "Travaux", "Événements", "Services publics"].map((x) => `<option>${x}</option>`).join("")}</select>`)}<div class="span-2 field"><span class="field-label">Contenu</span><textarea data-f="content" rows="8"></textarea></div></div>${button("Envoyer", { do: "publish-news", icon: "check" })}</section></main>`)
}

/* ---- avis : anonyme ou nominatif ---- */
function feedbackPage() {
  return shell("feedback", `<main class="content form-page">${pageHeader("VOTRE VOIX COMPTE", "Proposer un avis", "Partagez une suggestion, de façon anonyme ou avec votre nom.")}<section class="panel form-panel"><div class="form-grid"><div class="span-2 field"><span class="field-label">Votre avis</span><textarea data-f="content" rows="6"></textarea></div></div><label class="consent-box"><input type="checkbox" data-f="anonymous"><span><strong>Rester anonyme</strong><small>Sinon, votre avis sera associé à votre nom.</small></span></label>${button("Envoyer mon avis", { do: "feedback", icon: "check" })}</section></main>`)
}

boot()

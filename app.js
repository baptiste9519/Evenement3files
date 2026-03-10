const form = document.getElementById("eventForm");
const steps = Array.from(document.querySelectorAll(".step"));
const navItems = Array.from(document.querySelectorAll(".nav-item"));

const burger = document.getElementById("burger");
const sidebar = document.getElementById("sidebar");
const closeSidebar = document.getElementById("closeSidebar");
const overlay = document.getElementById("overlay");

const progressBar = document.getElementById("progressBar");
const stepCounter = document.getElementById("stepCounter");
const statusPill = document.getElementById("statusPill");
const summaryEl = document.getElementById("summary");

const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const copyBtn = document.getElementById("copyBtn");
const sendDevNoteBtn = document.getElementById("sendDevNoteBtn");
const staffNumbersEl = document.getElementById("staffNumbers");

const factureBloc = document.getElementById("factureBloc");
const eventTypeAutreBloc = document.getElementById("eventTypeAutreBloc");
const allergiesBloc = document.getElementById("allergiesBloc");
const repasAssisBloc = document.getElementById("repasAssisBloc");
const gateauBloc = document.getElementById("gateauBloc");
const gateauCoupeBloc = document.getElementById("gateauCoupeBloc");
const acompteDateRecuBloc = document.getElementById("acompteDateRecuBloc");
const acompteDeadlineBloc = document.getElementById("acompteDeadlineBloc");

const comTotalInput = document.getElementById("com_total");
const comTotalDetail = document.getElementById("com_total_detail");

let currentStep = 0;

function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.style.display = "block";
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 2200);
}

function openSidebar() {
  sidebar.classList.add("open");
  overlay.classList.add("show");
}

function closeSidebarMenu() {
  sidebar.classList.remove("open");
  overlay.classList.remove("show");
}

burger.addEventListener("click", openSidebar);
closeSidebar.addEventListener("click", closeSidebarMenu);
overlay.addEventListener("click", closeSidebarMenu);

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    currentStep = Number(btn.dataset.step);
    render();
    closeSidebarMenu();
  });
});

function setHidden(el, hidden) {
  if (!el) return;
  el.classList.toggle("hidden", hidden);
}

function parseEuroNumber(value) {
  if (value === null || value === undefined) return 0;
  const cleaned = String(value)
    .replace(/\s/g, "")
    .replace(",", ".")
    .replace(/[^0-9.]/g, "");
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatEuro(value) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR"
  }).format(value || 0);
}

function getSelectedParticipantCount() {
  const data = new FormData(form);

  const nbFinal = parseInt(data.get("val_nb_final"), 10);
  if (Number.isFinite(nbFinal) && nbFinal > 0) {
    return { count: nbFinal, source: "nombre final confirmé" };
  }

  const nbMin = parseInt(data.get("p_ming"), 10);
  if (Number.isFinite(nbMin) && nbMin > 0) {
    return { count: nbMin, source: "minimum garanti" };
  }

  const nbEstime = parseInt(data.get("p_estime"), 10);
  if (Number.isFinite(nbEstime) && nbEstime > 0) {
    return { count: nbEstime, source: "nombre estimé" };
  }

  return { count: 0, source: "aucune base participants" };
}

function calculateTotals() {
  const data = new FormData(form);

  const participantBase = getSelectedParticipantCount();
  const count = participantBase.count;

  const tarifPers = parseEuroNumber(data.get("com_tarif"));
  const baseEvent = count * tarifPers;

  let droitCoupeTotal = 0;
  let droitCoupeDetail = "Aucun";

  const gateauYN = data.get("gateau_yn");
  const coupeYN = data.get("gateau_coupe_yn");

  if (gateauYN === "Oui" && coupeYN === "Oui") {
    const prixPart = parseEuroNumber(data.get("gateau_prix_part"));
    const nbPartsRaw = parseInt(data.get("gateau_nb_parts"), 10);
    const nbParts = Number.isFinite(nbPartsRaw) && nbPartsRaw > 0 ? nbPartsRaw : count;

    droitCoupeTotal = prixPart * nbParts;
    droitCoupeDetail = `${formatEuro(prixPart)} × ${nbParts} part(s)`;
  }

  const totalGlobal = baseEvent + droitCoupeTotal;

  return {
    participantCount: count,
    participantSource: participantBase.source,
    tarifPers,
    baseEvent,
    droitCoupeTotal,
    droitCoupeDetail,
    totalGlobal
  };
}

function updateComputedTotals() {
  if (!comTotalInput || !comTotalDetail) return;

  const totals = calculateTotals();

  comTotalInput.value = totals.totalGlobal > 0 ? formatEuro(totals.totalGlobal) : "";

  comTotalDetail.textContent =
`Base calcul : ${totals.participantCount} pers (${totals.participantSource}) × ${formatEuro(totals.tarifPers)} = ${formatEuro(totals.baseEvent)}
Droit de coupe : ${totals.droitCoupeDetail} = ${formatEuro(totals.droitCoupeTotal)}
Total global : ${formatEuro(totals.totalGlobal)}`;
}

function setConditionalFields() {
  const data = new FormData(form);

  const facture = form.querySelector('input[name="facture"]:checked')?.value;
  setHidden(factureBloc, facture !== "Oui");

  const eventType = data.get("event_type");
  const eventTypeAutreInput = form.querySelector('input[name="event_type_autre"]');
  setHidden(eventTypeAutreBloc, eventType !== "Autre");
  if (eventTypeAutreInput) {
    eventTypeAutreInput.required = eventType === "Autre";
    if (eventType !== "Autre") eventTypeAutreInput.value = "";
  }

  const allergies = form.querySelector('input[name="allergies_yn"]:checked')?.value;
  setHidden(allergiesBloc, allergies !== "Oui");

  const foodType = data.get("food_type");
  setHidden(repasAssisBloc, foodType !== "Repas assis");

  const gateau = form.querySelector('input[name="gateau_yn"]:checked')?.value;
  setHidden(gateauBloc, gateau !== "Oui");

  const gateauCoupe = form.querySelector('input[name="gateau_coupe_yn"]:checked')?.value;
  const gateauPrixPart = form.querySelector('input[name="gateau_prix_part"]');
  const gateauNbParts = form.querySelector('input[name="gateau_nb_parts"]');

  if (gateau === "Oui") {
    setHidden(gateauCoupeBloc, gateauCoupe !== "Oui");
    if (gateauPrixPart) gateauPrixPart.required = gateauCoupe === "Oui";
    if (gateauCoupe !== "Oui") {
      if (gateauPrixPart) gateauPrixPart.value = "";
      if (gateauNbParts) gateauNbParts.value = "";
    }
  } else {
    setHidden(gateauCoupeBloc, true);
    if (gateauPrixPart) {
      gateauPrixPart.required = false;
      gateauPrixPart.value = "";
    }
    if (gateauNbParts) gateauNbParts.value = "";
  }

  const acompteStatut = data.get("com_acompte_statut");
  const dateRecu = form.querySelector('input[name="com_acompte_date"]');
  const deadline = form.querySelector('input[name="com_acompte_deadline"]');

  setHidden(acompteDateRecuBloc, true);
  setHidden(acompteDeadlineBloc, true);

  if (dateRecu) dateRecu.required = false;
  if (deadline) deadline.required = false;

  if (acompteStatut === "Demandé") {
    setHidden(acompteDeadlineBloc, false);
    if (deadline) deadline.required = true;
    if (dateRecu) dateRecu.value = "";
  } else if (acompteStatut === "Reçu") {
    setHidden(acompteDateRecuBloc, false);
    setHidden(acompteDeadlineBloc, false);
    if (dateRecu) dateRecu.required = true;
  } else {
    if (dateRecu) dateRecu.value = "";
    if (deadline) deadline.value = "";
  }

  updateComputedTotals();
}

function validateCurrentStep() {
  const current = steps[currentStep];
  const visibleFields = Array.from(current.querySelectorAll("input, select, textarea"))
    .filter((el) => el.offsetParent !== null);

  for (const field of visibleFields) {
    if (field.required && !String(field.value || "").trim()) {
      field.focus();
      toast("Champ obligatoire manquant.");
      return false;
    }

    if (field.type === "email" && field.value) {
      const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value);
      if (!isValidEmail) {
        field.focus();
        toast("Email invalide.");
        return false;
      }
    }
  }

  if (currentStep === 2) {
    const allergies = form.querySelector('input[name="allergies_yn"]:checked')?.value;
    const details = form.querySelector('textarea[name="allergies_detail"]');
    if (allergies === "Oui" && details && !details.value.trim()) {
      details.focus();
      toast("Détails allergies obligatoires.");
      return false;
    }
  }

  return true;
}

function buildSummary() {
  const data = new FormData(form);
  const matos = data.getAll("matos");
  const totals = calculateTotals();

  const facture = data.get("facture") || "-";
  const factDetails = facture === "Oui"
    ? `Adresse: ${data.get("facture_adresse") || "-"} | Pro: ${data.get("facture_pro") || "-"}`
    : "Non";

  const allergiesYN = data.get("allergies_yn") || "-";
  const allergies = allergiesYN === "Oui" ? (data.get("allergies_detail") || "-") : "Non";

  const foodType = data.get("food_type") || "-";
  const repasAssis = foodType === "Repas assis"
    ? `Entrée: ${data.get("food_entree") || "-"} | Plat: ${data.get("food_plat") || "-"} | Dessert: ${data.get("food_dessert") || "-"} | Alt: ${data.get("food_alt") || "-"}`
    : "";

  let gateau = "Non";
  const gateauYN = data.get("gateau_yn") || "-";

  if (gateauYN === "Oui") {
    const coupeYN = data.get("gateau_coupe_yn") || "Non";
    const prixPart = data.get("gateau_prix_part") || "-";
    const nbParts = data.get("gateau_nb_parts") || "-";

    let coupeText = "Droit de coupe : Non";
    if (coupeYN === "Oui") {
      coupeText = `Droit de coupe : Oui (${prixPart}€/part${nbParts !== "-" && nbParts !== "" ? `, ${nbParts} parts` : ""})`;
    }

    gateau = `Oui (${data.get("gateau_source") || "-"} | ${data.get("gateau_matos") || "-"} | ${data.get("gateau_notes") || "-"} | ${data.get("gateau_autre") || "-"} | ${coupeText})`;
  }

  const eventType = data.get("event_type") || "-";
  const eventTypeLabel = eventType === "Autre"
    ? `Autre: ${data.get("event_type_autre") || "(non précisé)"}`
    : eventType;

  const acompteStatut = data.get("com_acompte_statut") || "-";
  const acompteDate = data.get("com_acompte_date") || "-";
  const acompteDeadline = data.get("com_acompte_deadline") || "-";

  let acompteLine = `• Acompte: ${data.get("com_acompte") || "-"} (${acompteStatut})`;
  if (acompteStatut === "Demandé") {
    acompteLine += ` | Deadline: ${acompteDeadline}`;
  }
  if (acompteStatut === "Reçu") {
    acompteLine += ` | Reçu le: ${acompteDate}`;
    if (acompteDeadline !== "-") {
      acompteLine += ` | Deadline: ${acompteDeadline}`;
    }
  }

  const lines = [
    `🍸 *FICHE ÉVÉNEMENT – RÉSUMÉ ÉQUIPE*`,
    ``,
    `📌 *Client*`,
    `• Nom/Société: ${data.get("client_societe") || "-"}`,
    `• Contact: ${data.get("client_contact") || "-"} | Tel: ${data.get("client_tel") || "-"} | Email: ${data.get("client_email") || "-"}`,
    `• Facture: ${factDetails}`,
    ``,
    `📅 *Événement*`,
    `• ${data.get("event_nom") || "(sans nom)"} – ${eventTypeLabel} – ${data.get("event_date") || "-"}`,
    `• Horaire: ${data.get("h_debut") || "-"} → ${data.get("h_fin") || "-"}`,
    `• Responsable sur place: ${data.get("event_responsable") || "-"}`,
    ``,
    `👥 *Participants*`,
    `• Estimé: ${data.get("p_estime") || "-"} | Min garanti: ${data.get("p_ming") || "-"} | Max: ${data.get("p_max") || "-"}`,
    `• Répartition: ${data.get("p_split") || "-"}`,
    `• Nombre retenu pour le calcul: ${totals.participantCount} (${totals.participantSource})`,
    `• Allergies/régimes: ${allergies}`,
    ``,
    `🍽 *Restauration*`,
    `• Type: ${foodType} | Formule: ${data.get("food_formule") || "-"}`,
    `• Options: ${data.get("food_options") || "-"} | Notes: ${data.get("food_notes") || "-"}`,
    ...(repasAssis ? [`• Repas assis: ${repasAssis}`] : []),
    `• Gâteau: ${gateau}`,
    ``,
    `🍹 *Boissons*`,
    `• Mode: ${data.get("drink_mode") || "-"} | Inclus: ${data.get("drink_inclus") || "-"}`,
    `• Bulles: ${data.get("drink_bulles") || "-"} | Note courte: ${data.get("drink_notes_short") || "-"}`,
    `• Détails: ${data.get("drink_notes") || "-"}`,
    ``,
    `📍 *Logistique*`,
    `• Espace: ${data.get("log_espace") || "-"} | Config: ${data.get("log_config") || "-"} | Déco: ${data.get("log_deco") || "-"}`,
    `• Matériel: ${matos.length ? matos.join(", ") : "-"}`,
    `• Animation: ${data.get("log_anim") || "-"} | Accès/livraisons: ${data.get("log_acces") || "-"}`,
    `• Notes: ${data.get("log_notes_short") || "-"} | Notes staff: ${data.get("log_notes") || "-"}`,
    ``,
    `💰 *Commercial*`,
    `• Tarif/pers: ${formatEuro(totals.tarifPers)} | Budget: ${data.get("com_budget") || "-"}`,
    `• Base événement: ${formatEuro(totals.baseEvent)}`,
    `• Droit de coupe: ${formatEuro(totals.droitCoupeTotal)}`,
    `• Total global: ${formatEuro(totals.totalGlobal)}`,
    `• Paiement: ${data.get("com_paiement") || "-"}`,
    acompteLine,
    `• Conditions: ${data.get("com_conditions") || "-"}`,
    ``,
    `✅ *Validation*`,
    `• Statut: ${data.get("val_statut") || "-"} | Responsable: ${data.get("val_responsable") || "-"}`,
    `• Devis envoyé: ${data.get("val_devis_envoi") || "-"} | Nb final: ${data.get("val_nb_final") || "-"}`,
    `• Notes: ${data.get("val_notes") || "-"}`
  ];

  return lines.join("\n");
}

function sanitizePhone(raw) {
  let n = String(raw || "").replace(/\D/g, "");
  if (n.length === 10 && n.startsWith("0")) {
    n = "33" + n.slice(1);
  }
  return n;
}

function pickWhatsAppUrl(phone, text) {
  const encoded = encodeURIComponent(text);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");
  return isMobile
    ? `https://wa.me/${phone}?text=${encoded}`
    : `https://web.whatsapp.com/send?phone=${phone}&text=${encoded}`;
}

function parseStaffNumbers() {
  return staffNumbersEl.value
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildDevNoteMessage() {
  const note = document.getElementById("dev_notes")?.value.trim() || "";
  if (!note) return "";

  const eventName = document.getElementById("event_nom")?.value.trim() || "(sans nom)";
  const eventDate = document.getElementById("event_date")?.value || "-";

  return `🛠 NOTE DÉVELOPPEUR

Événement : ${eventName}
Date : ${eventDate}

${note}`;
}

function sendDevNote() {
  const devPhoneField = document.getElementById("dev_phone");
  const rawPhone = devPhoneField?.value.trim() || "";
  const cleanPhone = sanitizePhone(rawPhone);
  const message = buildDevNoteMessage();

  if (!message) return;

  if (!cleanPhone) {
    toast("Numéro développeur manquant.");
    return;
  }

  const url = pickWhatsAppUrl(cleanPhone, message);
  window.open(url, "_blank");
}

function sendWhatsAppToTeam(message, staffNumbers) {
  const cleaned = staffNumbers.map(sanitizePhone).filter(Boolean);

  if (cleaned.length < 4) {
    toast("Mets au moins 4 numéros équipe.");
    return;
  }

  let i = 0;
  const timer = setInterval(() => {
    if (i >= cleaned.length) {
      clearInterval(timer);
      return;
    }
    const url = pickWhatsAppUrl(cleaned[i], message);
    window.open(url, "_blank");
    i += 1;
  }, 650);
}

function render() {
  setConditionalFields();

  steps.forEach((step, index) => {
    step.classList.toggle("active", index === currentStep);
  });

  navItems.forEach((item, index) => {
    item.classList.toggle("active", index === currentStep);
  });

  const totalSteps = steps.length;
  const percent = Math.round((currentStep / (totalSteps - 1)) * 100);
  progressBar.style.width = `${percent}%`;
  stepCounter.textContent = `Étape ${currentStep + 1} / ${totalSteps}`;

  prevBtn.disabled = currentStep === 0;

  if (currentStep === totalSteps - 1) {
    nextBtn.textContent = "Envoyer sur WhatsApp";
    summaryEl.textContent = buildSummary();
  } else {
    nextBtn.textContent = "Suivant";
  }

  const statut = new FormData(form).get("val_statut");
  statusPill.textContent = statut || "Brouillon";
}

form.addEventListener("input", () => {
  setConditionalFields();
  if (currentStep === steps.length - 1) {
    summaryEl.textContent = buildSummary();
  }
  const statut = new FormData(form).get("val_statut");
  statusPill.textContent = statut || "Brouillon";
});

form.addEventListener("change", () => {
  setConditionalFields();
  if (currentStep === steps.length - 1) {
    summaryEl.textContent = buildSummary();
  }
  const statut = new FormData(form).get("val_statut");
  statusPill.textContent = statut || "Brouillon";
});

prevBtn.addEventListener("click", () => {
  currentStep = Math.max(0, currentStep - 1);
  render();
});

nextBtn.addEventListener("click", () => {
  if (currentStep < steps.length - 1) {
    if (!validateCurrentStep()) return;
    currentStep += 1;
    render();
    return;
  }

  const message = buildSummary();
  summaryEl.textContent = message;
  const nums = parseStaffNumbers();

  sendWhatsAppToTeam(message, nums);
  sendDevNote();
});

copyBtn.addEventListener("click", async () => {
  const text = currentStep === steps.length - 1 ? summaryEl.textContent : buildSummary();
  await navigator.clipboard.writeText(text);
  toast("Résumé copié.");
});

if (sendDevNoteBtn) {
  sendDevNoteBtn.addEventListener("click", () => {
    sendDevNote();
  });
}

render();
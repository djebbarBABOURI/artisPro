// Fausse API complète d'ArtisPro : à importer en premier dans main.jsx avec  import "./demo";
// Les données sont gardées dans le navigateur. reinitialiserDemo() les remet à zéro.
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const REELLES = []; // routes déjà branchées sur le vrai serveur, ex. "/connexion", "/ws"
export const MDP = "demo1234";
const CLE = "artispro-mock";

const METIERS = ["Plomberie", "Electricité", "Chauffage", "Peinture", "Menuiserie", "Maçonnerie", "Jardinage"];
const semaine = [0, 1, 2, 3, 5].map((jour) => ({ jour, debut: "08:00", fin: "17:00" })); // 0 = lundi
const u = (id, nom, identifiant, role, ville, metier = "", plus = {}) => ({
    id, nom, email: `${identifiant}@artispro.dz`, mdp: MDP, role, ville, metier,
    telephone: "", description: "", actif: true, bloque: false, dispos: [], avatar: null, ...plus,
});
const art = (id, nom, ident, ville, metier, description) => u(id, nom, ident, "artisan", ville, metier, { description, dispos: semaine });
const dem = (id, client_id, metier, ville, texte, statut, plus = {}) =>
    ({ id, client_id, artisan_id: null, metier, ville, texte, statut, urgence: "normal", rdv: null, note: null, avis: null, ...plus });
const msg = (id, de, a, texte, date, lu = true) => ({ id, de, a, texte, date, lu });

const initiales = () => ({
    suivant: 100,
    users: [
        u(1, "Administrateur", "admin", "admin", "Alger"),
        u(2, "Nadia Cherif", "client", "client", "Bejaia"),
        art(3, "Yacine Haddad", "plombier", "Bejaia", "Plomberie", "Fuites, sanitaires et débouchage."),
        art(4, "Samira Belkacem", "electricien", "Alger", "Electricité", "Tableaux, prises et dépannage."),
        art(5, "Rachid Mansouri", "chauffagiste", "Oran", "Chauffage", "Chaudières et chauffe-eau."),
        art(6, "Farid Ouali", "peintre", "Constantine", "Peinture", "Peinture intérieure et façades."),
        art(7, "Mourad Ziani", "menuisier", "Tizi Ouzou", "Menuiserie", "Meubles, portes et fenêtres."),
        art(8, "Hakim Brahimi", "macon", "Sétif", "Maçonnerie", "Murs, carrelage et enduits."),
        art(9, "Lydia Amrane", "jardinier", "Bejaia", "Jardinage", "Taille, pelouse et entretien."),
        u(10, "Karim Saidi", "karim", "client", "Alger"),
        u(11, "Amina Toumi", "amina", "artisan", "Alger", "Peinture", { actif: false }),
    ],
    demandes: [
        dem(1, 2, "Plomberie", "Bejaia", "Fuite d’eau sous l’évier de la cuisine", "nouvelle", { urgence: "urgent" }),
        dem(2, 2, "Electricité", "Alger", "Le disjoncteur saute dès que j’allume le four", "devis", { urgence: "urgent" }),
        dem(3, 2, "Menuiserie", "Bejaia", "Porte de placard à réparer", "acceptee", { artisan_id: 7, rdv: "2026-12-29T10:00" }),
        dem(4, 2, "Peinture", "Bejaia", "Repeindre le salon", "terminee", { artisan_id: 6, rdv: "2026-12-14T09:00", note: 5, avis: "Travail propre et ponctuel." }),
        dem(5, 10, "Plomberie", "Alger", "Remplacer le robinet de la salle de bain", "terminee", { artisan_id: 3, rdv: "2026-12-10T14:30", note: 4, avis: "Bon service." }),
        dem(6, 10, "Chauffage", "Alger", "Le chauffe-eau ne chauffe plus", "acceptee", { artisan_id: 5, rdv: "2026-12-30T14:30" }),
    ],
    devis: [
        { id: 1, demande_id: 2, artisan_id: 4, prix: 4500, detail: "Déplacement, diagnostic et réparation" },
        { id: 2, demande_id: 3, artisan_id: 7, prix: 3000, detail: "Charnières et pose" },
        { id: 3, demande_id: 4, artisan_id: 6, prix: 18000, detail: "Peinture et main-d’œuvre" },
        { id: 4, demande_id: 5, artisan_id: 3, prix: 2500, detail: "Robinet fourni" },
        { id: 5, demande_id: 6, artisan_id: 5, prix: 6000, detail: "Remplacement de la résistance" },
    ],
    messages: [
        msg(1, 2, 7, "Bonjour, à quelle heure passez-vous ?", "2026-12-26T09:12:00"),
        msg(2, 7, 2, "Bonjour, mardi à 10 h.", "2026-12-26T09:40:00", false),
    ],
    notes: { 2: { "2026-12-29": "Préparer l’accès au placard" } },
    photos: [],
});

let bdd;
try { bdd = JSON.parse(localStorage.getItem(CLE)) ?? initiales(); } catch { bdd = initiales(); }
const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(bdd)); } catch { /* stockage plein */ } };
export const reinitialiserDemo = () => { localStorage.removeItem(CLE); bdd = initiales(); };
window.reinitialiserDemo = reinitialiserDemo;

const sockets = new Set();
const diffuser = (type) => setTimeout(() => sockets.forEach((s) => s.chemin === "/ws" && s.recevoir({ type })), 50);
const erreur = (status, detail) => { throw { status, detail }; };
const par = (id) => bdd.users.find((x) => x.id === Number(id));
const public_ = ({ mdp, ...reste }) => reste;
const moyenne = (id) => {
    const n = bdd.demandes.filter((d) => d.artisan_id === id && d.note).map((d) => d.note);
    return n.length ? Math.round((10 * n.reduce((a, b) => a + b, 0)) / n.length) / 10 : null;
};

function artisans(metier, ville = "") {
    return bdd.users
        .filter((a) => a.role === "artisan" && a.actif && (!metier || a.metier === metier) && a.ville.toLowerCase().includes(ville.toLowerCase()))
        .map((a) => ({ ...public_(a), note: moyenne(a.id), photos: bdd.photos.filter((p) => p.artisan_id === a.id).map(({ id, titre }) => ({ id, titre })) }));
}

function demandesDe(moi) {
    return bdd.demandes
        .filter((d) => moi.role === "admin" || (moi.role === "client" ? d.client_id === moi.id
            : d.artisan_id === moi.id || (["nouvelle", "devis"].includes(d.statut) && d.metier === moi.metier)))
        .map((d) => {
            const offres = bdd.devis.filter((o) => o.demande_id === d.id).map((o) => ({ ...o, artisan: par(o.artisan_id).nom })).sort((a, b) => a.prix - b.prix);
            const qui = moi.role === "artisan" ? moi.id : d.artisan_id;
            const choisie = offres.find((o) => o.artisan_id === qui) ?? (moi.role !== "artisan" && !qui && offres.length === 1 ? offres[0] : {});
            return {
                ...d, client: par(d.client_id).nom, artisan: par(d.artisan_id)?.nom ?? null, prix: choisie.prix ?? null, detail: choisie.detail ?? null,
                offres: moi.role !== "artisan" && d.statut === "devis" ? offres : []
            };
        })
        .sort((a, b) => b.id - a.id);
}

function diagnostiquer(texte = "") {
    const mots = [["Plomberie", /eau|fuite|évier|evier|robinet|wc/i], ["Electricité", /électri|electri|prise|disjoncteur|courant/i], ["Chauffage", /chauff|chaudi|radiateur/i],
    ["Peinture", /peint|mur taché/i], ["Menuiserie", /porte|meuble|bois|placard|fenêtre/i], ["Maçonnerie", /mur|carrelage|béton|fissure/i], ["Jardinage", /jardin|pelouse|arbre|haie/i]];
    const metier = texte.length < 8 ? null : mots.find(([, r]) => r.test(texte))?.[0] ?? null;
    const gaz = /gaz|étincelle|fumée/i.test(texte);
    return {
        metier, confiance: metier ? 0.82 : 0, urgence: metier ? (/urgent|fuite|panne|gaz|saute/i.test(texte) ? "urgent" : "normal") : null,
        alerte: gaz ? "Danger possible : coupez l’arrivée et appelez les secours." : null
    };
}

function contactsDe(moi) {
    const lies = new Set(bdd.messages.flatMap((m) => (m.de === moi.id ? [m.a] : m.a === moi.id ? [m.de] : [])));
    bdd.demandes.forEach((d) => { if (moi.role === "artisan" && (d.artisan_id === moi.id || bdd.devis.some((o) => o.demande_id === d.id && o.artisan_id === moi.id))) lies.add(d.client_id); });
    return bdd.users
        .filter((c) => c.id !== moi.id && (moi.role === "admin" || c.role === "admin" || lies.has(c.id) || (moi.role === "client" && c.role === "artisan" && c.actif)))
        .map((c) => ({ id: c.id, nom: c.nom, role: c.role, avatar: c.avatar, non_lus: bdd.messages.filter((m) => m.de === c.id && m.a === moi.id && !m.lu).length }));
}

function creerDemande(moi, { texte, ville, metier }) {
    if (moi.role !== "client") erreur(403, "Réservé aux clients");
    if (!METIERS.includes(metier) || !texte || !ville) erreur(422, "Vérifiez les champs saisis.");
    const d = dem(bdd.suivant++, moi.id, metier, ville, texte, "nouvelle", { urgence: diagnostiquer(texte).urgence ?? "normal" });
    bdd.demandes.push(d);
    diffuser("maj");
    return { id: d.id, urgence: d.urgence };
}

function agir(moi, id, action, c) {
    const d = bdd.demandes.find((x) => x.id === Number(id));
    const refus = () => erreur(409, "Cette demande n'est plus disponible");
    if (!d) refus();
    if (action === "devis") {
        if (moi.role !== "artisan" || !["nouvelle", "devis"].includes(d.statut) || bdd.devis.some((o) => o.demande_id === d.id && o.artisan_id === moi.id)) refus();
        bdd.devis.push({ id: bdd.suivant++, demande_id: d.id, artisan_id: moi.id, prix: Number(c.prix), detail: c.detail ?? "" });
        d.statut = "devis";
    } else if (action === "accepter") {
        const o = bdd.devis.find((x) => x.demande_id === d.id && (!c.devis_id || x.id === Number(c.devis_id)));
        if (moi.id !== d.client_id || d.statut !== "devis" || !o) refus();
        const date = new Date(c.rdv), jour = (date.getDay() + 6) % 7, heure = c.rdv.slice(11, 16), a = par(o.artisan_id);
        if (date <= new Date()) erreur(422, "Choisissez une date à venir");
        if (a.dispos.length && !a.dispos.some((x) => x.jour === jour && x.debut <= heure && heure < x.fin)) erreur(409, "L'artisan n'est pas disponible à cette heure");
        Object.assign(d, { statut: "acceptee", artisan_id: a.id, rdv: c.rdv.slice(0, 16) });
    } else if (action === "terminer") {
        if (moi.id !== d.artisan_id || d.statut !== "acceptee") refus();
        d.statut = "terminee";
    } else if (action === "avis") {
        if (moi.id !== d.client_id || d.statut !== "terminee" || d.note) refus();
        Object.assign(d, { note: Number(c.note), avis: c.avis ?? "" });
    } else erreur(403, "Action non autorisée");
    diffuser("maj");
    return { ok: true };
}

const compter = (liste, cle) => Object.entries(liste.reduce((t, x) => ({ ...t, [x[cle]]: (t[x[cle]] ?? 0) + 1 }), {})).map(([nom, total]) => ({ nom, total }));
const PROMPTS = [
    ["diagnostic", "Diagnostiquer une panne", "Mon évier fuit sous le meuble, c'est urgent ?"],
    ["recherche", "Trouver un artisan", "Il me faut un électricien à Alger"],
    ["demande", "Créer une demande", "Crée une demande : fuite d'eau dans la cuisine à Bejaia"],
    ["suivi", "Suivre mes demandes", "Où en sont mes demandes ?"],
].map(([nom, titre, texte]) => ({ nom, titre, texte }));
const propositions = new Map();

// [méthode, chemin, traitement, public]
const routes = [
    ["POST", "/inscription", ({ c }) => {
        if (bdd.users.some((x) => x.email === c.email.toLowerCase())) erreur(409, "Cet e-mail est déjà utilisé");
        bdd.users.push({ ...u(bdd.suivant++, c.nom, "x", c.role === "artisan" ? "artisan" : "client", c.ville ?? "", c.metier ?? ""), email: c.email.toLowerCase(), mdp: c.mdp, actif: false });
        return { attente: true };
    }, true],
    ["POST", "/connexion", ({ c }) => {
        const x = bdd.users.find((y) => y.email === c.email.toLowerCase());
        if (!x || x.mdp !== c.mdp) erreur(401, "E-mail ou mot de passe incorrect");
        if (x.bloque) erreur(403, "Votre compte est bloqué. Contactez l'administrateur.");
        if (!x.actif) erreur(403, "Votre compte attend la validation de l'administrateur.");
        return { token: `demo-${x.id}`, user: { id: x.id, nom: x.nom, role: x.role, metier: x.metier, ville: x.ville } };
    }, true],
    ["POST", "/mdp-oublie", () => ({ ok: true }), true],
    ["POST", "/mdp-reinitialiser", () => ({ ok: true }), true],
    ["GET", "/metiers", () => METIERS, true],
    ["GET", "/artisans", ({ q }) => artisans(q.get("metier"), q.get("ville") ?? ""), true],
    ["GET", "/avis", () => bdd.demandes.filter((d) => d.avis).reverse().slice(0, 6)
        .map((d) => ({ id: d.id, note: d.note, commentaire: d.avis, client: par(d.client_id).nom.split(" ")[0], artisan: par(d.artisan_id).nom })), true],
    ["GET", "/assistant/prompts", () => PROMPTS, true],

    ["GET", "/moi", ({ moi }) => public_(moi)],
    ["PUT", "/moi", ({ moi, c }) => {
        const email = c.email.toLowerCase();
        if ((email !== moi.email || c.nouveau_mdp) && c.ancien_mdp !== moi.mdp) erreur(422, "Saisissez votre mot de passe actuel pour changer d'e-mail");
        if (bdd.users.some((x) => x.id !== moi.id && x.email === email)) erreur(409, "Cet e-mail est déjà utilisé");
        for (const k of ["nom", "ville", "telephone", "description", "dispos"]) if (c[k] !== undefined) moi[k] = c[k];
        moi.email = email;
        if (c.nouveau_mdp) moi.mdp = c.nouveau_mdp;
        return public_(moi);
    }],
    ["POST", "/moi/photo", ({ moi, image }) => { moi.avatar = `mock-${bdd.suivant++}`; bdd[moi.avatar] = image; return { avatar: moi.avatar }; }],
    ["GET", "/moi/photos", ({ moi }) => bdd.photos.filter((p) => p.artisan_id === moi.id)],
    ["POST", "/photos", ({ moi, q, image }) => {
        if (bdd.photos.filter((p) => p.artisan_id === moi.id).length >= 8) erreur(409, "8 photos maximum : supprimez-en une");
        const id = `mock-${bdd.suivant++}`;
        bdd.photos.push({ id, artisan_id: moi.id, titre: q.get("titre") ?? "" }); bdd[id] = image;
        return { ok: true };
    }],
    ["DELETE", "/photos/([\\w-]+)", ({ moi, m }) => { bdd.photos = bdd.photos.filter((p) => p.id !== m[1] || (p.artisan_id !== moi.id && moi.role !== "admin")); return { ok: true }; }],

    ["GET", "/demandes", ({ moi }) => demandesDe(moi)],
    ["POST", "/demandes", ({ moi, c }) => creerDemande(moi, c)],
    ["POST", "/demandes/(\\d+)/(\\w+)", ({ moi, m, c }) => agir(moi, m[1], m[2], c)],
    ["DELETE", "/demandes/(\\d+)", ({ moi, m }) => {
        if (moi.role !== "admin") erreur(403, "Réservé à l'administrateur");
        bdd.demandes = bdd.demandes.filter((d) => d.id !== Number(m[1])); diffuser("maj"); return { ok: true };
    }],

    ["GET", "/contacts", ({ moi }) => contactsDe(moi)],
    ["GET", "/messages/(\\d+)", ({ moi, m }) => {
        const autre = Number(m[1]);
        bdd.messages.forEach((x) => { if (x.de === autre && x.a === moi.id) x.lu = true; });
        return bdd.messages.filter((x) => (x.de === moi.id && x.a === autre) || (x.de === autre && x.a === moi.id))
            .map((x) => ({ id: x.id, moi: x.de === moi.id, texte: x.texte, date: x.date }));
    }],
    ["POST", "/messages/(\\d+)", ({ moi, m, c }) => {
        bdd.messages.push(msg(bdd.suivant++, moi.id, Number(m[1]), c.texte, new Date().toISOString(), false));
        diffuser("message"); return { ok: true };
    }],

    ["GET", "/notes", ({ moi }) => bdd.notes[moi.id] ?? {}],
    ["PUT", "/notes/([\\d-]+)", ({ moi, m, c }) => { (bdd.notes[moi.id] ??= {})[m[1]] = c.texte; return { ok: true }; }],
    ["DELETE", "/notes/([\\d-]+)", ({ moi, m }) => { delete bdd.notes[moi.id]?.[m[1]]; return { ok: true }; }],

    ["GET", "/admin/artisans", () => bdd.users.filter((x) => x.role !== "admin").map(public_)],
    ["POST", "/admin/artisans/(\\d+)", ({ m }) => { const x = par(m[1]); if (x && !x.bloque) x.actif = !x.actif; return { ok: true }; }],
    ["POST", "/admin/bloquer/(\\d+)", ({ m }) => { const x = par(m[1]); x.bloque = !x.bloque; x.actif = !x.bloque; return { ok: true }; }],
    ["GET", "/admin/stats", () => ({
        "Demandes par métier": compter(bdd.demandes, "metier"), "Demandes par ville": compter(bdd.demandes, "ville"),
        "Demandes par mois": [{ nom: "2026-11", total: 3 }, { nom: "2026-12", total: bdd.demandes.length }],
        "Comptes par rôle": compter(bdd.users, "role"),
    })],

    ["GET", "/chat/etat", () => ({ probleme: null })],
    ["POST", "/chat/actions/(\\d+)/(confirmer|annuler)", ({ moi, m }) => {
        const p = propositions.get(Number(m[1]));
        if (!p) erreur(404, "Proposition expirée");
        propositions.delete(Number(m[1]));
        if (m[2] === "confirmer") creerDemande(moi, p);
        return { ok: true };
    }],
];

function traiter(methode, url, corps) {
    const { pathname, searchParams } = new URL(url);
    for (const [verbe, motif, traitement, libre] of routes) {
        const m = pathname.match(new RegExp(`^${motif}$`));
        if (!m || verbe !== methode) continue;
        const moi = par(corps.jeton?.split("-")[1]);
        if (!libre && (!moi || moi.bloque)) erreur(401, "Session expirée, reconnectez-vous.");
        if (!libre && pathname.startsWith("/admin") && moi.role !== "admin") erreur(403, "Réservé à l'administrateur");
        const resultat = traitement({ moi, m, q: searchParams, c: corps.json, image: corps.image });
        sauver();
        return resultat;
    }
    return erreur(404, `Route inconnue : ${methode} ${pathname}`);
}

const reponse = (corps, status = 200) => new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
const lireImage = (fichier) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(fichier); });
const vraiFetch = window.fetch.bind(window);
window.fetch = async (url, options = {}) => {
    const adresse = String(url);
    const chemin = adresse.slice(API.length).split("?")[0];
    if (!adresse.startsWith(API) || REELLES.some((r) => chemin.startsWith(r))) return vraiFetch(url, options);
    const corps = { jeton: new Headers(options.headers).get("Authorization")?.slice(7), json: {} };
    if (options.body instanceof Blob) {
        if (options.body.size > 2 * 1024 * 1024) return reponse({ detail: "Photo trop lourde (2 Mo maximum)" }, 413);
        corps.image = await lireImage(options.body);
    } else if (options.body) corps.json = JSON.parse(options.body);
    try { return reponse(traiter(options.method ?? "GET", adresse, corps)); }
    catch (e) { if (!e.status) console.error(e); return reponse({ detail: e.detail ?? "Erreur" }, e.status ?? 500); }
};

// Les balises <img> ne passent pas par fetch : on remplace leur adresse par l'image enregistrée.
const images = (racine) => racine.querySelectorAll?.('img[src*="/mock-"]').forEach((img) => {
    const data = bdd[img.getAttribute("src").split("/").pop()];
    if (data) { img.src = data; if (img.parentElement.tagName === "A") img.parentElement.href = data; }
});
new MutationObserver(() => images(document)).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["src"] });

// Faux temps réel : mises à jour, diagnostic pendant la saisie et assistant.
const VraiSocket = window.WebSocket;
function assistant(s, moi, texte) {
    const dire = (objet) => s.recevoir(objet);
    const diag = diagnostiquer(texte);
    const metier = diag.metier ?? (/plombier/i.test(texte) ? "Plomberie" : /lectricien/i.test(texte) ? "Electricité" : null);
    const ville = ["Bejaia", "Alger", "Oran", "Constantine", "Sétif", "Tizi Ouzou"].find((v) => texte.toLowerCase().includes(v.toLowerCase()));
    let phrase = "Décrivez la panne, cherchez un artisan ou demandez où en sont vos demandes.";
    if (/mes demandes|où en/i.test(texte)) {
        dire({ type: "outil", nom: "mes_demandes" }); dire({ type: "demandes", liste: demandesDe(moi) });
        phrase = "Voici vos demandes.";
    } else if (/crée|cree|créer/i.test(texte) && metier && ville) {
        const id = bdd.suivant++;
        const args = { metier, ville, texte: texte.split(":").pop().replace(new RegExp(`\\s+à ${ville}`, "i"), "").trim() };
        propositions.set(id, args);
        dire({ type: "outil", nom: "creer_demande" }); dire({ type: "proposition", id, arguments: args });
        phrase = "Rien n'est envoyé tant que vous n'avez pas cliqué sur « Confirmer ».";
    } else if (/il me faut|cherche|trouv/i.test(texte) && metier) {
        dire({ type: "outil", nom: "chercher_artisans" }); dire({ type: "artisans", liste: artisans(metier, ville) });
        phrase = "Voici les artisans trouvés.";
    } else if (metier) {
        dire({ type: "outil", nom: "diagnostiquer_probleme" }); dire({ type: "diagnostic", ...diag, metier });
        phrase = "Voulez-vous créer une demande ? Indiquez la ville.";
    }
    dire({ type: "texte", delta: phrase });
    dire({ type: "fin" });
}

window.WebSocket = function (url, protocoles) {
    const adresse = new URL(url);
    if (!String(url).startsWith(API.replace("http", "ws")) || REELLES.includes(adresse.pathname)) return new VraiSocket(url, protocoles);
    let jeton = adresse.searchParams.get("token");
    const s = {
        chemin: adresse.pathname, readyState: 1, onopen: null, onmessage: null, onclose: null,
        recevoir: (objet) => s.readyState === 1 && s.onmessage?.({ data: JSON.stringify(objet) }),
        close: () => { s.readyState = 3; sockets.delete(s); },
        send: (donnees) => setTimeout(() => {
            const m = JSON.parse(donnees);
            if (s.chemin === "/ws") return s.recevoir({ type: "diagnostic", ...diagnostiquer(m.texte) });
            if (m.token) { jeton = m.token; return s.recevoir({ type: "pret" }); }
            assistant(s, par(jeton.split("-")[1]), m.texte);
            sauver();
        }, 300),
    };
    sockets.add(s);
    setTimeout(() => s.onopen?.(), 100);
    return s;
};

// Petit client pour les tests : POST dès qu'il y a un corps, et le message d'erreur du serveur.
export async function api(chemin, token, corps, methode = corps ? "POST" : "GET") {
    const reponseServeur = await fetch(`${API}${chemin}`, {
        method: methode,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: corps ? JSON.stringify(corps) : undefined,
    });
    const resultat = await reponseServeur.json();
    if (!reponseServeur.ok) throw new Error(resultat.detail ?? "Erreur lors de la communication avec le serveur");
    return resultat;
}
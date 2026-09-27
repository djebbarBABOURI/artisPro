
// Fausses données pour construire l'interface avant le backend.
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

const REELLES = ["/inscription", "/connexion", "/moi", "/contacts", "/messages", "/ws", "/demandes", "/artisans", "/metiers", "/avis", "/photos", "/moi/photos", "/admin/stats", "/mdp", "/admin", "/avatars", "/moi/photo", "/notes"]; // routes déjà branchées sur le vrai serveur

const artisans = [
    {
        id: 1,
        nom: "Artisan Exemple",
        metier: "Plomberie",
        ville: "Alger",
        note: 4.5,
        photos: [],
        dispos: []
    }
];

const metiers = [
    "Plomberie",
    "Electricité",
    "Chauffage",
    "Peinture",
    "Menuiserie",
    "Maçonnerie",
    "Jardinage"
];

const compte = (email) => ({
    id: 2,
    nom: "Compte Démo",
    email,
    role: email.startsWith("admin")
        ? "admin"
        : email.startsWith("client")
            ? "client"
            : "artisan",
    ville: "Alger",
    actif: true,
    dispos: []
});

const reponses = {
    "/artisans": artisans,
    "/metiers": metiers,
    "/moi": compte("client@demo.dz"),
    "/notes": {},
    "/admin/stats": {}
};

const vraiFetch = window.fetch.bind(window);

window.fetch = async (url, options = {}) => {
    if (!String(url).startsWith(API)) {
        return vraiFetch(url, options);
    }

    const chemin = String(url)
        .slice(API.length)
        .split("?")[0];

    if (REELLES.some((r) => chemin.startsWith(r))) {
        return vraiFetch(url, options);
    }

    let corps =
        reponses[chemin] ??
        (options.method && options.method !== "GET" ? { ok: true } : []);

    if (chemin === "/connexion" || chemin === "/inscription") {
        corps = {
            token: "demo",
            user: compte(JSON.parse(options.body).email)
        };
    }

    return new Response(JSON.stringify(corps), {
        headers: {
            "Content-Type": "application/json"
        }
    });
};

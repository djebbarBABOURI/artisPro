// Fausses données pour construire l'interface avant le backend.
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const REELLES = []; // routes déjà branchées sur le vrai serveur
export const token = "demo";

export const demandes = [
    {
        id: 1,
        rdv: "2026-12-28T10:00:00",
        metier: "Plomberie",
        ville: "Alger",
        client: "Client Exemple",
        artisan: "Artisan Exemple"
    },
    {
        id: 2,
        rdv: "2026-12-30T14:30:00",
        metier: "Electricité",
        ville: "Alger",
        client: "Client Test",
        artisan: "Artisan Exemple"
    }
];
const artisans = [{ id: 1, nom: "Artisan Exemple", metier: "Plomberie", ville: "Alger", note: 4.5, photos: [], dispos: [] }];
const metiers = ["Plomberie", "Electricité", "Chauffage", "Peinture", "Menuiserie", "Maçonnerie", "Jardinage"];
const compte = (email) => ({ id: 2, nom: "Compte Démo", email, role: email.startsWith("admin") ? "admin" : email.startsWith("client") ? "client" : "artisan", ville: "Alger", actif: true, dispos: [] });
const reponses = { "/artisans": artisans, "/metiers": metiers, "/moi": compte("client@demo.dz"), "/notes": {}, "/admin/stats": {}, "/demandes": demandes };

const vraiFetch = window.fetch.bind(window);
window.fetch = async (url, options = {}) => {
    if (!String(url).startsWith(API)) return vraiFetch(url, options);
    const chemin = String(url).slice(API.length).split("?")[0];
    if (REELLES.some((r) => chemin.startsWith(r))) return vraiFetch(url, options);
    let corps = reponses[chemin] ?? (options.method && options.method !== "GET" ? { ok: true } : []);
    if (chemin === "/connexion" || chemin === "/inscription") corps = { token: "demo", user: compte(JSON.parse(options.body).email) };
    return new Response(JSON.stringify(corps), { headers: { "Content-Type": "application/json" } });
};

export async function api(chemin, token, corps, methode = "GET") {
    const options = {
        method: methode,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
    };

    if (corps) {
        options.body = JSON.stringify(corps);
    }

    const response = await fetch(`${API}${chemin}`, options);

    if (!response.ok) {
        throw new Error("Erreur lors de la communication avec le serveur");
    }

    return response.json();
}
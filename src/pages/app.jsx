import { useMetiers } from "../components/artisans/metiers";
import { locale } from "../lib/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import NonConnecte from "./nonconnecte";
import MenuLateral from "../components/layout/menuLateral";
import { useNavigate } from "react-router-dom";
import EspaceDemandes from "../components/demandes/demandes";
import { Compte, Messages, Validation } from "../components/chat/espace";
import Calendrier from "../components/demandes/calendrier";
import { Realisations, Statistiques } from "../components/artisans/galerie";
import Tableau from "../components/demandes/tableau";
import { Guide, Reservation } from "../components/demandes/extras";
import Assistant from "../components/chat/Assistant";
import Pagine from "../components/ui/pages";
import Barre from "../components/ui/barre";
import Notifications, { useNotifications } from "../components/chat/notifications";
import Support from "../components/support/support";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const champ = "champ";
const bouton = "btn";
const STATUT = { nouvelle: "En attente d’un devis", devis: "Devis reçu", acceptee: "Rendez-vous fixé", terminee: "Terminée", prise: "Déjà prise", annulee: "Annulée" };
const lire = (f) => Object.fromEntries(new FormData(f));
const grandEcran = () => window.matchMedia("(min-width: 1024px)").matches;

async function api(chemin, token, corps, method = corps ? "POST" : "GET") {
    const r = await fetch(API + chemin, {
        method, body: corps && JSON.stringify(corps),
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    });
    const data = await r.json();
    if (!r.ok) throw Object.assign(new Error(typeof data.detail === "string" ? data.detail : "Vérifiez les champs saisis."), { status: r.status });
    return data;
}

function Nouvelle({ diag, analyser, creer }) {
    const METIERS = useMetiers();
    const [metier, setMetier] = useState("");
    const choisi = metier || diag?.metier || "";
    return (
        <form id="nouvelle" className="carte space-y-3" onSubmit={(e) => { e.preventDefault(); creer({ ...lire(e.target), metier: choisi }, e.target); setMetier(""); }}>
            <h2 className="text-lg font-semibold">Décrivez votre problème</h2>
            <textarea name="texte" aria-label="Décrivez votre problème" className={champ} minLength="8" required onChange={(e) => analyser(e.target.value)} placeholder="Ex. : l’eau coule sous l’évier" />
            {diag?.alerte && <p className="font-semibold text-red-700">{diag.alerte}</p>}
            {diag?.metier && <p>Diagnostic : {diag.metier}, {diag.urgence} (confiance {Math.round(diag.confiance * 100)} %)</p>}
            <select className={champ} value={choisi} onChange={(e) => setMetier(e.target.value)} required aria-label="Métier">
                <option value="">Choisir le métier</option>{METIERS.map((m) => <option key={m}>{m}</option>)}
            </select>
            <input name="ville" className={champ} placeholder="Ville" required />
            <button className={bouton}>Envoyer la demande</button>
        </form>
    );
}

function Carte({ d, role, agir, supprimer }) {
    const form = (action, bouton_, champs) => (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); agir(d.id, action, lire(e.target)); }}>
            {champs}<button className={bouton}>{bouton_}</button>
        </form>
    );
    return (
        <li className="carte space-y-2">
            <p className={d.urgence === "urgent" ? "font-semibold text-red-700" : "font-semibold"}>{d.metier}, {d.urgence}. {STATUT[d.statut]}</p>
            <p data-brut className="break-words">{d.texte}</p>
            {d.statut === "prise"
                ? <><p className="text-sm text-gray-600">{d.ville}</p><p className="rounded-xl bg-gray-100 p-2 text-sm">Un autre artisan a été choisi pour cette demande.</p></>
                : <p className="text-sm text-gray-600">{d.client && `Client : ${d.client}, `}{d.ville}{d.artisan && `. Artisan : ${d.artisan}`}</p>}
            {d.annulee_par && <p className="rounded-xl bg-red-50 p-2 text-sm text-red-700">
                <span>{d.annulee_par === "client" ? "Annulée par le client" : "L’artisan a annulé le rendez-vous"}</span>
                {d.motif && <span data-brut> : {d.motif}</span>}</p>}
            {d.prix && <p>Devis : {d.prix} DA. {d.detail}</p>}
            {d.rdv && <p>Rendez-vous : {d.rdv.replace("T", " à ")}</p>}
            {d.note && <p>Avis : {d.note}/5. {d.avis}</p>}
            {role === "artisan" && ["nouvelle", "devis"].includes(d.statut) && !d.prix && form("devis", "Envoyer le devis", <>
                <input name="prix" type="number" min="1" className={champ} placeholder="Prix en DA" aria-label="Prix en DA" required />
                <input name="detail" className={champ} placeholder="Ce qui est inclus" aria-label="Ce qui est inclus" /></>)}
            {role === "artisan" && d.statut === "devis" && d.prix && <>
                {form("modifier", "Modifier le devis", <>
                    <input name="prix" type="number" min="1" step="any" defaultValue={d.prix} className={champ} placeholder="Prix en DA" aria-label="Prix en DA" required />
                    <input name="detail" maxLength="500" defaultValue={d.detail} className={champ} placeholder="Ce qui est inclus" aria-label="Ce qui est inclus" /></>)}
                <button type="button" className="text-red-700 underline" onClick={() => window.confirm("Retirer votre devis ?") && agir(d.id, "retirer", {})}>Retirer le devis</button>
            </>}
            {role === "client" && d.statut === "devis" && d.offres.length > 0 && <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); agir(d.id, "accepter", lire(e.target)); }}>
                <fieldset className="space-y-1"><legend className="font-semibold">Choisissez un devis ({d.offres.length})</legend>
                    {d.offres.map((o) => <label key={o.id} className="flex gap-2 rounded-xl border border-gray-200 p-2 has-checked:border-[#ffa800] has-checked:bg-amber-50">
                        <input type="radio" name="devis_id" value={o.id} required defaultChecked={d.offres.length === 1} />
                        <span><b>{o.prix} DA</b>, {o.artisan}<span className="block text-sm text-gray-600">{o.detail}</span></span>
                    </label>)}
                </fieldset>
                <input name="rdv" type="datetime-local" className={champ} required aria-label="Date du rendez-vous" />
                <button className={bouton}>Accepter et fixer le rendez-vous</button>
            </form>}
            {role === "artisan" && d.statut === "acceptee" && form("terminer", "Marquer comme terminé")}
            {role === "client" && d.statut === "terminee" && !d.note && form("avis", "Publier l’avis", <>
                <input name="note" type="number" min="1" max="5" className={champ} placeholder="Note sur 5" aria-label="Note sur 5" required />
                <input name="avis" className={champ} placeholder="Votre commentaire" aria-label="Votre commentaire" /></>)}
            {((role === "client" && ["nouvelle", "devis", "acceptee"].includes(d.statut)) || (role === "artisan" && d.statut === "acceptee")) &&
                <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (window.confirm("Confirmer l’annulation ?")) agir(d.id, "annuler", lire(e.target)); }}>
                    <input name="motif" maxLength="300" className={champ} placeholder="Motif (facultatif)" aria-label="Motif (facultatif)" />
                    <button className="text-red-700 underline">{role === "client" ? "Annuler la demande" : "Annuler le rendez-vous"}</button>
                </form>}
            {role === "admin" && <button className="text-red-700 underline" onClick={() => window.confirm("Supprimer définitivement cette demande ?") && supprimer(d.id)}>Supprimer</button>}
        </li>
    );
}

export default function Application() {
    const [session, setSession] = useState(() => JSON.parse(sessionStorage.getItem("artispro") || "null"));
    const [demandes, setDemandes] = useState([]);
    const [diag, setDiag] = useState(null);
    const [erreur, setErreur] = useState("");
    const [chargement, setChargement] = useState(true);
    const [succes, setSucces] = useState("");
    const ws = useRef(null);
    const token = session?.token;
    const navigate = useNavigate();
    const deconnecter = () => { sessionStorage.removeItem("artispro"); navigate("/", { replace: true }); window.scrollTo(0, 0); };

    const [filtre, setFiltre] = useState("");
    const [recherche, setRecherche] = useState("");
    const [urgence, setUrgence] = useState("");
    const [metierFiltre, setMetierFiltre] = useState("");
    const [contact] = useState(() => Number(new URLSearchParams(window.location.search).get("contact")) || null);
    const [vue, setVue] = useState(contact ? "messages" : "tableau");
    const [version, setVersion] = useState(0);
    // Ouvert par défaut sur ordinateur (choix mémorisé), fermé sur mobile
    const [menuOuvert, setMenuOuvert] = useState(() => grandEcran() && localStorage.getItem("menu") !== "ferme");
    const basculerMenu = () => {
        if (grandEcran()) localStorage.setItem("menu", menuOuvert ? "ferme" : "ouvert");
        setMenuOuvert(!menuOuvert);
    };
    const [contactChoisi, setContactChoisi] = useState(contact);
    const choisirVue = (cle) => { setVue(cle); setContactChoisi(null); if (!grandEcran()) setMenuOuvert(false); };
    const notifs = useNotifications({ session, api, version, demandes, vue });
    const ouvrirMessage = (id) => { choisirVue("messages"); setContactChoisi(id); };
    const [page, setPage] = useState(0);
    useEffect(() => { setPage(0); }, [filtre, recherche, urgence, metierFiltre]);
    const [avatar, setAvatar] = useState(null);
    const garder = (s) => { s ? sessionStorage.setItem("artispro", JSON.stringify(s)) : sessionStorage.removeItem("artispro"); setSession(s); setErreur(""); setDemandes([]); setDiag(null); setSucces(""); setChargement(true); };
    const echec = (e) => {
        if (e.status === 401 && sessionStorage.getItem("artispro")) { garder(null); setErreur("Session expirée, reconnectez-vous."); }
        else setErreur(e.message);
    };
    const charger = useCallback(() => token && api("/demandes", token).then(setDemandes).catch(echec).finally(() => setChargement(false)), [token]);

    useEffect(() => {
        if (!token) return;
        const s = new WebSocket(`${API.replace("http", "ws")}/ws?token=${token}`);
        ws.current = s;
        charger(); // signale aussi une session expirée, que le WebSocket refuserait sans explication
        s.onopen = () => { charger(); setVersion((v) => v + 1); };
        s.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === "maj") charger(); else if (m.type === "message") setVersion((v) => v + 1); else setDiag(m); };
        return () => s.close();
    }, [token, charger]);

    const faire = (p) => { setErreur(""); setSucces(""); return p.then(() => { setSucces("C’est enregistré."); return charger(); }).catch(echec); };

    useEffect(() => { setAvatar(null); if (token) api("/moi", token).then((u) => setAvatar(u.avatar)).catch(() => { }); }, [token]);
    const role = session?.user.role;
    const vues = demandes.filter((d) => (!filtre || d.statut === filtre) && (!urgence || d.urgence === urgence) && (!metierFiltre || d.metier === metierFiltre) && `${d.texte} ${d.ville} ${d.metier} ${d.client ?? ""} ${d.artisan ?? ""}`.toLowerCase().includes(recherche.toLowerCase()));
    const pages = Math.ceil(vues.length / 2);
    if (page && page >= pages) setPage(Math.max(0, pages - 1));
    const suivi = !session ? null : (
        <section id="suivi" className="space-y-3">
            <h2 className="text-xl font-bold">Demandes ({demandes.length})</h2>
            <Barre texte={recherche} setTexte={setRecherche} placeholder="Rechercher un problème, une ville, un nom" filtres={[
                { nom: "Tous les statuts", valeur: filtre, changer: setFiltre, options: Object.entries(STATUT) },
                { nom: "Toutes les urgences", valeur: urgence, changer: setUrgence, options: [...new Set(demandes.map((d) => d.urgence))].map((u) => [u, u]) },
                { nom: "Tous les métiers", valeur: metierFiltre, changer: setMetierFiltre, options: [...new Set(demandes.map((d) => d.metier))].map((m) => [m, m]) },
            ]} />
            {chargement ? <p className="carte text-gray-500">Chargement des demandes…</p>
                : !vues.length && <p className="carte text-center text-gray-500">{demandes.length ? "Aucun résultat. Retirez le filtre ou la recherche." : "Aucune demande pour le moment. Elles apparaîtront ici."}</p>}
            <ul className="space-y-3">{vues.slice(page * 2, page * 2 + 2).map((d) => <Carte key={d.id} d={d} role={role}
                agir={(id, a, c) => faire(api(`/demandes/${id}/${a}`, token, c))}
                supprimer={(id) => faire(api(`/demandes/${id}`, token, null, "DELETE"))} />)}</ul>
            {pages > 1 && <nav className="flex items-center justify-center gap-3" aria-label="Pages des demandes">
                <button className="btn2" disabled={page === 0} onClick={() => setPage(page - 1)}>Précédent</button>
                <span dir="ltr">{page + 1} / {pages}</span>
                <button className="btn2" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Suivant</button>
            </nav>}
        </section>
    );

    if (!session) return <NonConnecte erreur={erreur} onOk={garder} />;

    return (
        <div className={`coque min-h-screen bg-[#fafafa] text-[#0f2340] ${session && !menuOuvert ? "coque-reduite" : ""}`}>
            <MenuLateral session={session} avatar={avatar} vue={vue} ouvert={menuOuvert}
                basculer={basculerMenu} choisir={choisirVue} deconnecter={deconnecter} compteurs={notifs.compteurs} />
            <main className="app-main min-w-0 space-y-6 p-4 md:p-8">
                {erreur && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{erreur}</p>}
                {succes && <p role="status" className="rounded-xl bg-green-50 p-3 text-green-800">{succes}</p>}
                {session && <EspaceDemandes cache={vue !== "demandes"} suivi={suivi} guide={role === "client" ? <Guide /> : null} outils={role === "client" ? <div className="space-y-6">
                    <div id="assistant"><Assistant key={token} token={token} urlApi={API} api={api} /></div>
                    <Reservation api={api} token={token} ville={session.user.ville} onCree={() => faire(Promise.resolve())} />
                    <Nouvelle diag={diag}
                        analyser={(texte) => ws.current?.readyState === 1 && ws.current.send(JSON.stringify({ texte }))}
                        creer={(d, f) => faire(api("/demandes", token, d).then(() => { f.reset(); setDiag(null); }))} />
                </div> : null} />}
                {vue === "demandes" ? null
                    : vue === "calendrier" ? <Calendrier demandes={demandes} api={api} token={token} />
                        : vue === "messages" ? <Messages key={`${token}-${contactChoisi}`} api={api} token={token} version={version} initial={contactChoisi} onContacts={notifs.setContacts} />
                            : vue === "notifications" ? <Notifications liste={notifs.liste} nonLus={notifs.nonLus} ouvrirDemandes={() => choisirVue("demandes")} ouvrirMessage={ouvrirMessage} />
                                : vue === "stats" && role === "admin" ? <Statistiques api={api} token={token} />
                                    : vue === "compte" ? <div className="compte"><Compte demandes={demandes} api={api} token={token} onMaj={(u) => { setAvatar(u.avatar); const s = { token, user: { ...session.user, nom: u.nom, ville: u.ville } }; sessionStorage.setItem("artispro", JSON.stringify(s)); setSession(s); }} />{role === "artisan" && <Realisations api={api} token={token} />}</div>
                                        : vue === "support" && role === "admin" ? <Support api={api} token={token} version={version} />
                                            : vue === "artisans" && role === "admin" ? <Validation api={api} token={token} />
                                                : <>
                                                    <Tableau demandes={demandes} user={session.user} filtre={filtre} setFiltre={(s) => { setFiltre(s); if (s) setVue("demandes"); }} aller={setVue} api={api} token={token} />
                                                </>}
            </main>
        </div>
    );
}
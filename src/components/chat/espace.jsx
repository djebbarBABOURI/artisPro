import { locale } from "../../lib/i18n";
import { useEffect, useState } from "react";
import { Avatar, PhotoProfil } from "../artisans/galerie";
import { JOURS } from "../demandes/calendrier";
import Pagine from "../ui/pages";
import Barre, { contient } from "../ui/barre";

export function Compte({ api, token, onMaj, demandes = [] }) {
    const [p, setP] = useState(null);
    const [info, setInfo] = useState("");
    useEffect(() => { api("/moi", token).then(setP).catch((e) => setInfo(e.message)); }, [token]);
    if (!p) return <p>{info || "Chargement…"}</p>;
    const envoyer = (e) => {
        e.preventDefault();
        const f = e.target;
        const d = new FormData(f);
        const corps = Object.fromEntries(["nom", "email", "ville", "telephone", "description", "ancien_mdp", "nouveau_mdp"].map((c) => [c, d.get(c) ?? ""]));
        if (p.role === "artisan") corps.dispos = JOURS.flatMap((_, jour) => d.get(`debut${jour}`) && d.get(`fin${jour}`) ? [{ jour, debut: d.get(`debut${jour}`), fin: d.get(`fin${jour}`) }] : []);
        api("/moi", token, corps, "PUT")
            .then((u) => { onMaj(u); setInfo("Compte mis à jour."); f.ancien_mdp.value = f.nouveau_mdp.value = ""; })
            .catch((err) => setInfo(err.message));
    };
    const champ = (nom, titre, type = "text") => <label className="block">{titre}<input className="champ" name={nom} type={type} defaultValue={p[nom]} /></label>;
    return (
        <><Resume p={p} demandes={demandes} />
            <PhotoProfil token={token} user={p} onMaj={(avatar) => { setP({ ...p, avatar }); onMaj({ ...p, avatar }); }} />
            <form className="carte max-w-xl space-y-3" onSubmit={envoyer}>
                <h1 className="text-2xl font-bold">Mon compte</h1>
                {p.role === "artisan" && !p.actif && <p className="text-amber-700">Votre fiche attend la validation de l’administrateur.</p>}
                {champ("nom", "Nom")}{champ("email", "E-mail", "email")}{champ("ville", "Ville")}
                {champ("telephone", p.role === "artisan" ? "Téléphone (visible sur votre fiche)" : "Téléphone", "tel")}
                {p.role === "artisan" && <label className="block">Description<textarea className="champ" name="description" maxLength="500" defaultValue={p.description} /></label>}
                {p.role === "artisan" && <fieldset className="space-y-2"><legend>Disponibilités (laisser vide les jours non travaillés)</legend>
                    {JOURS.map((nom, i) => {
                        const c = p.dispos.find((x) => x.jour === i); return (
                            <div key={nom} className="grid grid-cols-[6rem_1fr_1fr] items-center gap-2"><span>{nom}</span>
                                <input className="champ" type="time" name={`debut${i}`} aria-label={`${nom}, début`} defaultValue={c?.debut} />
                                <input className="champ" type="time" name={`fin${i}`} aria-label={`${nom}, fin`} defaultValue={c?.fin} />
                            </div>);
                    })}
                </fieldset>}
                {champ("ancien_mdp", "Mot de passe actuel (pour changer l’e-mail ou le mot de passe)", "password")}{champ("nouveau_mdp", "Nouveau mot de passe", "password")}
                <button className="btn">Enregistrer</button>
                <p role="status">{info}</p>
            </form></>
    );
}

export function Messages({ api, token, version, initial, onContacts }) {
    const [contacts, setContacts] = useState([]);
    const [actif, setActif] = useState(initial);
    const [fil, setFil] = useState([]);
    const [erreur, setErreur] = useState("");
    const echec = (e) => setErreur(e.message);
    useEffect(() => {
        let annule = false;
        setErreur("");
        (actif ? api(`/messages/${actif}`, token) : Promise.resolve([]))
            .then((m) => { if (annule) return; setFil(m); return api("/contacts", token).then((c) => { setContacts(c); onContacts?.(c); }); })
            .catch(echec);
        return () => { annule = true; };
    }, [actif, version, token]);
    const envoyer = (e) => {
        e.preventDefault();
        const f = e.target;
        api(`/messages/${actif}`, token, { texte: f.texte.value }).then(() => f.reset()).catch(echec);
    };
    const [cherche, setCherche] = useState("");
    const autre = contacts.find((c) => c.id === actif);
    return (
        <section className="messagerie grid gap-4 md:grid-cols-[18rem_1fr]">
            <div className={`carte flex min-h-0 flex-col gap-2 ${actif ? "max-md:hidden" : ""}`}>
                <input type="search" className="champ" aria-label="Chercher un contact" placeholder="Chercher un contact" value={cherche} onChange={(e) => setCherche(e.target.value)} />
                <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">{contacts.filter((c) => c.nom.toLowerCase().includes(cherche.toLowerCase())).map((c) => (
                    <li key={c.id}><button onClick={() => { setFil([]); setActif(c.id); }} className={`flex w-full items-center gap-2 rounded-xl p-2 text-start ${actif === c.id ? "bg-amber-100" : "hover:bg-gray-100"}`}>
                        <Avatar nom={c.nom} id={c.avatar} className="size-10 text-sm" /><span data-brut className="me-auto">{c.nom}<span className="block text-xs text-gray-500">{c.role}</span></span>
                        {c.non_lus > 0 && <b className="rounded-full bg-[#ffa800] px-2 text-[#0f2340]">{c.non_lus}</b>}
                    </button></li>))}
                </ul>
            </div>
            <div className={`carte flex min-h-0 flex-col gap-3 ${actif ? "" : "max-md:hidden"}`}>
                {autre && <div className="flex items-center gap-2 border-b border-gray-200 pb-2"><button className="btn2 md:hidden" onClick={() => setActif(null)}>Retour</button><Avatar nom={autre.nom} id={autre.avatar} className="size-10 text-sm" /><b data-brut>{autre.nom}</b></div>}
                {erreur && <p role="alert" className="text-red-700">{erreur}</p>}
                <ul className="flex min-h-0 flex-1 flex-col-reverse gap-2 overflow-y-auto">{[...fil].reverse().map((m) => (
                    <li data-brut key={m.id} className={`max-w-[80%] break-words rounded-2xl px-3 py-2 ${m.moi ? "self-end bg-[#0f2340] text-white" : "self-start bg-gray-100"}`}>
                        {m.texte}<time className="block text-xs opacity-70">{new Date(m.date).toLocaleString(locale())}</time>
                    </li>))}
                </ul>
                {actif ? <form className="flex gap-2" onSubmit={envoyer}>
                    <input name="texte" className="champ" maxLength="1000" required autoComplete="off" aria-label="Message" placeholder="Écrire un message" />
                    <button className="btn">Envoyer</button>
                </form> : <p className="m-auto">Choisissez un contact pour écrire.</p>}
            </div>
        </section>
    );
}

export function Validation({ api, token }) {
    const [liste, setListe] = useState([]);
    const [erreur, setErreur] = useState("");
    const charger = () => api("/admin/artisans", token).then(setListe).catch((e) => setErreur(e.message));
    const agir = (chemin) => api(chemin, token, null, "POST").then(charger).catch((e) => setErreur(e.message));
    useEffect(() => { charger(); }, [token]);
    const [texte, setTexte] = useState("");
    const [role, setRole] = useState("");
    const [etat, setEtat] = useState("");
    const etatDe = (a) => (a.bloque ? "bloque" : a.actif ? "actif" : "attente");
    const vus = liste.filter((a) => (!role || a.role === role) && (!etat || etatDe(a) === etat) && contient(texte, a.nom, a.email, a.ville, a.metier));
    return (
        <section className="space-y-3">
            <h1 className="text-2xl font-bold">Comptes</h1>
            {erreur && <p role="alert">{erreur}</p>}
            <Barre texte={texte} setTexte={setTexte} placeholder="Rechercher un nom, un e-mail, une ville" filtres={[
                { nom: "Tous les rôles", valeur: role, changer: setRole, options: [["client", "Client"], ["artisan", "Artisan"]] },
                { nom: "Tous les états", valeur: etat, changer: setEtat, options: [["actif", "Actif"], ["attente", "En attente"], ["bloque", "Bloqué"]] },
            ]} />
            {!vus.length && <p className="carte text-center text-gray-500">Aucun résultat.</p>}
            <Pagine key={`${texte}|${role}|${etat}`} items={vus} parPage={8}>{(visibles) => <ul className="space-y-2">{visibles.map((a) => (

                <li key={a.id} className="carte flex flex-wrap items-center gap-2">
                    <span data-brut className="me-auto"><b>{a.nom}</b> · {a.email}</span>
                    <span>{a.role}</span>
                    <span className={`pastille ${a.bloque ? "bg-red-100 text-red-800" : a.actif ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{a.bloque ? "Bloqué" : a.actif ? "Actif" : "En attente"}</span>
                    {!a.actif && !a.bloque && <button className="btn" onClick={() => agir(`/admin/artisans/${a.id}`)}>Valider</button>}
                    <button className="btn2" onClick={() => agir(`/admin/bloquer/${a.id}`)}>{a.bloque ? "Débloquer" : "Bloquer"}</button>
                </li>
            ))}</ul>}
            </Pagine>
        </section>
    );
}

function Resume({ p, demandes: toutes }) {
    const demandes = toutes.filter((d) => !["prise", "annulee"].includes(d.statut));
    const champs = [["Nom", p.nom], ["Ville", p.ville], ["Téléphone", p.telephone], ["Photo de profil", p.avatar],
    ...(p.role === "artisan" ? [["Description", p.description], ["Disponibilités", p.dispos?.length]] : [])];
    const manque = champs.filter(([, v]) => !v).map(([nom]) => nom);
    const taux = Math.round((100 * (champs.length - manque.length)) / champs.length);
    const finies = demandes.filter((d) => d.statut === "terminee").length;
    return (
        <section className="resume hero rounded-3xl p-6">
            <div className="flex flex-wrap items-center gap-4">
                <Avatar nom={p.nom} id={p.avatar} className="size-20 text-2xl" />
                <div className="me-auto min-w-0"><h1 data-brut className="truncate text-2xl font-bold">{p.nom}</h1><p data-brut className="truncate text-sm">{p.email}</p><p className="pastille bg-white">{p.role}</p></div>
                <dl className="grid grid-cols-3 gap-3 text-center">
                    {[["Demandes", demandes.length], ["En cours", demandes.length - finies], ["Terminées", finies]].map(([nom, n]) =>
                        <div key={nom} className="carte !p-3"><dd className="text-2xl font-bold">{n}</dd><dt className="text-xs">{nom}</dt></div>)}
                </dl>
            </div>
            <p className="mt-4 flex justify-between font-semibold"><span>Profil complété</span><span>{taux} %</span></p>
            <progress className="jauge" max="100" value={taux} aria-label="Profil complété" />
            {manque.length > 0 && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span>À compléter :</span>{manque.map((m) => <span key={m} className="pastille bg-white">{m}</span>)}</p>}
        </section>
    );
}
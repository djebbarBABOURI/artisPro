// Administrateur : messages reçus, pièces jointes et réponses.
import { useEffect, useState } from "react";
import { Paperclip } from "lucide-react";
import Barre, { contient } from "../ui/barre";
import Pagine from "../ui/pages";
import { locale } from "../../lib/i18n";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function Support({ api, token, version }) {
    const [liste, setListe] = useState([]);
    const [info, setInfo] = useState("");
    const [texte, setTexte] = useState("");
    const [etat, setEtat] = useState("");
    const echec = (e) => setInfo(e.message);
    const charger = () => api("/admin/contacts", token).then(setListe).catch(echec);
    useEffect(() => { charger(); }, [token, version]);
    const agir = (chemin, corps, message) => api(chemin, token, corps, "POST").then(() => { setInfo(message); return charger(); }).catch(echec);
    const telecharger = async (contact, p) => {
        const r = await fetch(`${API}/admin/contacts/${contact}/pieces/${p.id}`, { headers: { Authorization: `Bearer ${token}` } });
        if (!r.ok) return setInfo("Fichier introuvable");
        const url = URL.createObjectURL(await r.blob());
        Object.assign(document.createElement("a"), { href: url, download: p.nom }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    const vus = liste.filter((c) => (!etat || c.traite === (etat === "traite")) && contient(texte, c.nom, c.email, c.sujet, c.message));

    return (
        <section className="space-y-3">
            <h1 className="text-2xl font-bold">Support</h1>
            <Barre texte={texte} setTexte={setTexte} placeholder="Rechercher un message" filtres={[
                { nom: "Tous les messages", valeur: etat, changer: setEtat, options: [["attente", "À traiter"], ["traite", "Traités"]] },
            ]} />
            {info && <p role="status" className="carte">{info}</p>}
            {!vus.length && <p className="carte text-center text-gray-500">Aucun message.</p>}
            <Pagine key={`${texte}|${etat}`} items={vus} parPage={5}>{(visibles) => <ul className="space-y-3">{visibles.map((c) => (
                <li key={c.id} className="carte space-y-2">
                    <p className="flex flex-wrap items-center gap-2">
                        <b data-brut className="me-auto">{c.sujet}</b>
                        {c.bloque && <span className="pastille bg-red-100 text-red-800">Bloqué</span>}
                        <span className={`pastille ${c.traite ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{c.traite ? "Traité" : "À traiter"}</span>
                    </p>
                    <p data-brut className="text-sm text-gray-600">{c.nom} · {c.email} · {new Date(c.date).toLocaleString(locale())}</p>
                    <p data-brut className="whitespace-pre-wrap break-words">{c.message}</p>
                    {c.pieces.map((p) => <button key={p.id} type="button" className="btn2 me-2 inline-flex items-center gap-1" onClick={() => telecharger(c.id, p)}>
                        <Paperclip size={14} aria-hidden="true" /><span data-brut>{p.nom}</span></button>)}
                    {c.reponse && <p data-brut className="whitespace-pre-wrap rounded-xl bg-gray-100 p-2">{c.reponse}</p>}
                    <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); agir(`/admin/contacts/${c.id}/repondre`, { texte: e.target.texte.value }, "Réponse enregistrée."); e.target.reset(); }}>
                        <textarea name="texte" className="champ" minLength="2" maxLength="2000" required placeholder="Votre réponse" aria-label="Votre réponse" />
                        <button className="btn">Envoyer</button>
                        <button type="button" className="btn2" onClick={() => agir(`/admin/contacts/${c.id}/traite`, null, "C’est enregistré.")}>{c.traite ? "Rouvrir" : "Marquer comme traité"}</button>
                        {c.bloque && <button type="button" className="btn2" onClick={() => window.confirm("Débloquer ce compte ?") && agir(`/admin/bloquer/${c.compte}`, null, "Compte débloqué.")}>Débloquer</button>}
                    </form>
                </li>))}</ul>}
            </Pagine>
        </section>
    );
}
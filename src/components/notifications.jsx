import { useEffect, useState } from "react";
import { ClipboardList, MessageCircle } from "lucide-react";

// Change quand la demande évolue : statut, nouveau devis, prix, rendez-vous ou avis
const signature = (d) => `${d.statut}|${d.offres?.length ?? 0}|${d.prix ?? ""}|${d.rdv ?? ""}${d.note ? `|${d.note}` : ""}${d.annulee_par ? `|${d.annulee_par}` : ""}`;
const lireVus = (cle) => JSON.parse(localStorage.getItem(cle) || "{}");

export function useNotifications({ session, api, version, demandes, vue }) {
    const token = session?.token;
    const cle = `vus-${session?.user.id ?? session?.user.nom}`;
    const [contacts, setContacts] = useState([]);
    const [memoire, setMemoire] = useState({ cle: "", vus: {} });
    const vus = memoire.cle === cle ? memoire.vus : lireVus(cle);

    // Sur la page Messages, c'est elle qui fournit la liste à jour
    useEffect(() => {
        if (!token || vue === "messages") return;
        let annule = false;
        api("/contacts", token).then((c) => { if (!annule) setContacts(c); }).catch(() => { });
        return () => { annule = true; };
    }, [token, version, vue]);

    // Ouvrir la page Demandes marque tout comme vu
    useEffect(() => {
        if (!token || vue !== "demandes" || !demandes.length) return;
        const liste = Object.fromEntries(demandes.map((d) => [d.id, signature(d)]));
        localStorage.setItem(cle, JSON.stringify(liste));
        setMemoire({ cle, vus: liste });
    }, [token, vue, demandes, cle]);

    const nouvelles = token && vue !== "demandes" ? demandes.filter((d) => vus[d.id] !== signature(d)) : [];
    const nonLus = token ? contacts.filter((c) => c.non_lus > 0) : [];
    const messages = nonLus.reduce((total, c) => total + c.non_lus, 0);

    return {
        nouvelles, nonLus, setContacts,
        compteurs: { demandes: nouvelles.length, messages, notifications: nouvelles.length + messages },
    };
}

const ligne = "carte flex w-full items-center gap-3 text-start";
// Titre de la notification selon le destinataire
function titre(d, role, statuts) {
    if (role === "artisan" && d.statut === "annulee") return <b>Demande annulée par le client</b>;
    if (role === "client" && d.annulee_par === "artisan") return <b>L’artisan a annulé le rendez-vous</b>;
    if (role === "artisan" && d.note) return <><b>Nouvel avis reçu</b> · <span dir="ltr">{d.note}/5</span></>;
    if (role === "client" && d.statut === "terminee" && !d.note) return <b>Travail terminé : donnez votre avis</b>;
    return <><b>{d.metier}</b> · <span>{statuts[d.statut]}</span></>;
}

export default function Notifications({ nouvelles, nonLus, statuts, role, ouvrirDemandes, ouvrirMessage }) {
    return (
        <section className="mx-auto w-full max-w-2xl space-y-3">
            <h1 className="text-2xl font-bold">Notifications</h1>
            {!nouvelles.length && !nonLus.length && <p className="carte text-center text-gray-500">Aucune nouvelle notification.</p>}
            <ul className="space-y-2">
                {nonLus.map((c) => <li key={`m${c.id}`}>
                    <button type="button" className={ligne} onClick={() => ouvrirMessage(c.id)}>
                        <MessageCircle className="size-5 shrink-0 text-[#ffa800]" aria-hidden="true" />
                        <span className="me-auto"><span>Nouveau message de</span> <b data-brut>{c.nom}</b></span>
                        <b className="rounded-full bg-[#ffa800] px-2 text-[#0f2340]">{c.non_lus}</b>
                    </button></li>)}
                {nouvelles.map((d) => <li key={`d${d.id}`}>
                    <button type="button" className={ligne} onClick={ouvrirDemandes}>
                        <ClipboardList className="size-5 shrink-0 text-[#ffa800]" aria-hidden="true" />
                        <span className="min-w-0">
                            <span className="block">{titre(d, role, statuts)}</span>
                            <span data-brut className="block truncate text-sm text-gray-500">{d.texte}</span>
                        </span>
                    </button></li>)}
            </ul>
        </section>
    );
}

import { useEffect, useState } from "react";
import { ClipboardList, MessageCircle } from "lucide-react";
import Barre, { contient } from "../ui/barre";

export function useNotifications({ session, api, version, demandes, vue }) {
    const token = session?.token;
    const [contacts, setContacts] = useState([]);
    const [liste, setListe] = useState([]);

    // Sur la page Messages, c'est elle qui fournit la liste à jour
    useEffect(() => {
        if (!token || vue === "messages") return;
        let annule = false;
        api("/contacts", token).then((c) => { if (!annule) setContacts(c); }).catch(() => { });
        return () => { annule = true; };
    }, [token, version, vue]);

    // Rechargées à chaque mise à jour des demandes (message « maj » du WebSocket)
    useEffect(() => {
        if (!token) return setListe([]);
        let annule = false;
        api("/notifications", token).then((l) => { if (!annule) setListe(l); }).catch(() => { });
        return () => { annule = true; };
    }, [token, version, demandes]);

    // Ouvrir la page Demandes marque tout comme lu
    useEffect(() => {
        if (!token || vue !== "demandes" || !liste.some((n) => !n.lu)) return;
        api("/notifications/lues", token, null, "POST")
            .then(() => setListe((l) => l.map((n) => ({ ...n, lu: true })))).catch(() => { });
    }, [token, vue, liste]);

    const nouvelles = vue !== "demandes" ? liste.filter((n) => !n.lu).length : 0;
    const nonLus = token ? contacts.filter((c) => c.non_lus > 0) : [];
    const messages = nonLus.reduce((total, c) => total + c.non_lus, 0);

    return {
        liste, nonLus, setContacts,
        compteurs: { demandes: nouvelles, messages, notifications: nouvelles + messages },
    };
}

const ligne = "carte flex w-full items-center gap-3 text-start";

const TITRES = {
    nouvelle: "Nouvelle demande",
    devis: "Devis reçu",
    devis_modifie: "Un devis a été modifié",
    devis_retire: "Un devis a été retiré",
    acceptee: "Votre devis a été accepté",
    prise: "Demande prise par un autre artisan",
    terminee: "Travail terminé : donnez votre avis",
    avis: "Nouvel avis reçu",
    annulee_client: "Demande annulée par le client",
    annulee_artisan: "L’artisan a annulé le rendez-vous",
    rouverte: "Demande de nouveau disponible",
};

export default function Notifications({ liste, nonLus, ouvrirDemandes, ouvrirMessage }) {
    const [texte, setTexte] = useState("");
    const [lecture, setLecture] = useState("");
    const vues = liste.filter((n) => (!lecture || n.lu === (lecture === "lues")) && contient(texte, TITRES[n.genre], n.metier, n.texte));
    return (
        <section className="mx-auto w-full max-w-2xl space-y-3">
            <h1 className="text-2xl font-bold">Notifications</h1>
            {!!liste.length && <Barre texte={texte} setTexte={setTexte} placeholder="Rechercher une notification" filtres={[
                { nom: "Toutes", valeur: lecture, changer: setLecture, options: [["non-lues", "Non lues"], ["lues", "Lues"]] },
            ]} />}
            {!liste.length && !nonLus.length && <p className="carte text-center text-gray-500">Aucune nouvelle notification.</p>}
            <ul className="space-y-2">
                {nonLus.map((c) => <li key={`m${c.id}`}>
                    <button type="button" className={ligne} onClick={() => ouvrirMessage(c.id)}>
                        <MessageCircle className="size-5 shrink-0 text-[#ffa800]" aria-hidden="true" />
                        <span className="me-auto"><span>Nouveau message de</span> <b data-brut>{c.nom}</b></span>
                        <b className="rounded-full bg-[#ffa800] px-2 text-[#0f2340]">{c.non_lus}</b>
                    </button></li>)}
                {vues.map((n) => <li key={`n${n.id}`}>
                    <button type="button" className={`${ligne} ${n.lu ? "opacity-60" : ""}`} onClick={ouvrirDemandes}>
                        <ClipboardList className="size-5 shrink-0 text-[#ffa800]" aria-hidden="true" />
                        <span className="min-w-0">
                            <span className="block"><b>{TITRES[n.genre]}</b> · <span>{n.metier}</span>{n.genre === "avis" && n.note && <span dir="ltr"> {n.note}/5</span>}</span>
                            <span data-brut className="block truncate text-sm text-gray-500">{n.texte}</span>
                        </span>
                    </button></li>)}
            </ul>
        </section>
    );
}

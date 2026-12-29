import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Vignettes } from "../artisans/galerie";
import { JOURS } from "../demandes/calendrier";
import Pagine, { useParPage } from "../ui/pages";
import { CalendarDays, FileText, Images, MessageCircle, Phone, X } from "lucide-react";
import TexteIcone from "../ui/texteIcone";

const ONGLETS = [["Disponibilités", CalendarDays], ["Réalisations", Images], ["Contact", Phone]];
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export function useApi(chemin) {
    const [etat, setEtat] = useState({ liste: [], message: "Chargement…" });
    useEffect(() => {
        fetch(API + chemin).then((r) => (r.ok ? r.json() : Promise.reject()))
            .then((liste) => setEtat({ liste, message: liste.length ? "" : "Rien à afficher pour le moment." }))
            .catch(() => setEtat({ liste: [], message: "Serveur injoignable. Réessayez dans un instant." }));
    }, [chemin]);
    return etat;
}

function Profil({ a, fermer }) {
    const ref = useRef(null);
    const [onglet, setOnglet] = useState("Disponibilités");
    useEffect(() => { ref.current.showModal(); }, []);
    return (
        <dialog ref={ref} className="modale large p-6" onClose={fermer} aria-label={a.nom}>
            <div className="flex items-center gap-3">
                <Avatar nom={a.nom} id={a.avatar} />
                <div className="me-auto"><h2 data-brut className="text-2xl font-bold">{a.nom}</h2><p><span>{a.metier}</span> · <span>{a.ville}</span></p></div>
                <button className="btn2" title="Fermer" onClick={() => ref.current.close()}><TexteIcone icone={X}>Fermer</TexteIcone></button>
            </div>
            {a.description && <p data-brut className="mt-4 break-words text-gray-600">{a.description}</p>}

            {/* Les onglets */}
            <div className="my-4 flex gap-1 rounded-full bg-gray-100 p-1">
                {ONGLETS.map(([o, Icone]) =>
                    <button key={o} title={o} aria-pressed={onglet === o} className={`flex-1 rounded-full py-2 font-semibold ${onglet === o ? "bg-white shadow" : ""}`} onClick={() => setOnglet(o)}><TexteIcone icone={Icone}>{o}</TexteIcone></button>)}
            </div>

            {onglet === "Disponibilités" && (a.dispos.length ? <ul className="grid gap-2 sm:grid-cols-2">{a.dispos.map((c) =>
                <li key={c.jour} className="flex justify-between rounded-xl bg-green-50 p-3"><b>{JOURS[c.jour]}</b><span dir="ltr">{c.debut} – {c.fin}</span></li>)}</ul>
                : <p>Horaires non renseignés.</p>)}
            {onglet === "Réalisations" && (a.photos.length ? <Vignettes photos={a.photos} /> : <p>Aucune photo pour le moment.</p>)}

            {/* Les liens de l'onglet Contact */}
            {onglet === "Contact" && <div className="space-y-3">
                {a.telephone && <a dir="ltr" className="btn2 block text-center" href={`tel:${a.telephone}`}>{a.telephone}</a>}
                <Link to={`/app?contact=${a.id}`} className="btn block text-center" title="Envoyer un message"><TexteIcone icone={MessageCircle}>Envoyer un message</TexteIcone></Link>
                <Link to="/app" className="btn2 block text-center" title="Demander un devis"><TexteIcone icone={FileText}>Demander un devis</TexteIcone></Link>
            </div>}
        </dialog>
    );
}
export function Fiche({ a }) {
    const [ouvert, setOuvert] = useState(false);
    return (
        <li className="carte survol flex flex-col gap-3">
            <div className="flex flex-col items-center gap-2 text-center">
                <Avatar nom={a.nom} id={a.avatar} className="size-28 text-3xl" />
                <div><h3 data-brut className="text-lg font-bold">{a.nom}</h3><p className="text-sm text-gray-600"><span>{a.metier}</span> · <span>{a.ville}</span></p></div>
            </div>
            <p className="text-center"><span className="pastille bg-amber-100 text-amber-900">{a.note ? `★ ${a.note} sur 5` : "Pas encore d’avis"}</span></p>
            <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
                {a.dispos.length ? a.dispos.map((c) => <span key={c.jour} className="pastille bg-green-100 text-green-800">{JOURS[c.jour]}</span>) : <span className="text-gray-500">Horaires non renseignés.</span>}
            </div>
            <button className="btn mt-auto" onClick={() => setOuvert(true)}>Voir le profil</button>
            {ouvert && <Profil a={a} fermer={() => setOuvert(false)} />}
        </li>
    );
}

export default function Artisans() {
    const { liste, message } = useApi("/artisans");
    const parPage = useParPage(1, 2, 3);
    return (
        <section className="mx-auto max-w-6xl px-4 py-16" aria-label="Nos artisans">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-3xl font-bold md:text-4xl">Nos artisans</h2>
                <Link to="/artisans" className="btn2 grid place-items-center">Voir tous les artisans</Link>
            </div>
            {message && <p>{message}</p>}
            <Pagine items={liste} parPage={parPage}>
                {(visibles) => <ul className="grid gap-5 py-2 sm:grid-cols-2 lg:grid-cols-3">{visibles.map((a) => <Fiche key={a.id} a={a} />)}</ul>}
            </Pagine>
        </section>
    );
}
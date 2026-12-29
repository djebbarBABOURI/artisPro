import { locale } from "../../lib/i18n";
import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import Pagine from "../ui/pages";

export const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export default function Calendrier({ demandes = [], api, token }) {
    const [notes, setNotes] = useState({});
    const [jour, setJour] = useState(null);
    const [texte, setTexte] = useState("");
    const [page, setPage] = useState(0);
    const [erreur, setErreur] = useState("");
    const charger = () => api("/notes", token).then(setNotes).catch((e) => setErreur(e.message));
    useEffect(() => { charger(); }, [token]);
    const ouvrir = (j) => { setJour(j); setTexte(notes[j] ?? ""); setErreur(""); };
    const agir = (methode, corps) => api(`/notes/${jour}`, token, corps, methode).then(() => { charger(); setJour(null); }).catch((e) => setErreur(e.message));
    const [mois, setMois] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const an = mois.getFullYear(), m = mois.getMonth();
    const cle = `${an}-${String(m + 1).padStart(2, "0")}`;
    const vides = (mois.getDay() + 6) % 7;
    const rdvs = (Array.isArray(demandes) ? demandes : [])
        .filter((d) => d.rdv?.startsWith(cle))
        .sort((a, b) => a.rdv.localeCompare(b.rdv));
    // premier rendez-vous à venir, quel que soit le mois affiché
    const maintenant = new Date();
    const prochain = demandes.filter((d) => d.rdv && d.statut === "acceptee" && new Date(d.rdv) >= maintenant)
        .sort((a, b) => a.rdv.localeCompare(b.rdv))[0];
    const voirProchain = () => {
        setMois(new Date(Number(prochain.rdv.slice(0, 4)), Number(prochain.rdv.slice(5, 7)) - 1, 1));
        ouvrir(prochain.rdv.slice(0, 10));
    };
    return (
        <section className="space-y-4">
            <div className="flex items-center gap-3">
                <h1 className="me-auto text-2xl font-bold capitalize">{mois.toLocaleDateString(locale(), { month: "long", year: "numeric" })}</h1>
                <button className="btn2" onClick={() => { setMois(new Date(an, m - 1, 1)); setPage(0); }}>Précédent</button>
                <button className="btn2" onClick={() => { setMois(new Date(an, m + 1, 1)); setPage(0); }}>Suivant</button>
            </div>
            {prochain && <button type="button" className="carte flex w-full flex-wrap items-center gap-2 text-start" onClick={voirProchain}>
                <CalendarDays className="size-5 text-[#ffa800]" aria-hidden="true" />
                <b>Prochain rendez-vous</b>
                <span dir="ltr">{prochain.rdv.replace("T", " · ")}</span>
                <span className="ms-auto underline">Voir</span>
            </button>}
            <div className="grid grid-cols-7 gap-1 rounded-2xl bg-white p-2 text-sm">
                {JOURS.map((j) => <b key={j} className="text-center">{j.slice(0, 3)}</b>)}
                {Array.from({ length: vides }, (_, i) => <span key={`v${i}`} />)}
                {Array.from({ length: new Date(an, m + 1, 0).getDate() }, (_, i) => {
                    const duJour = rdvs.filter((d) => Number(d.rdv.slice(8, 10)) === i + 1);
                    const n = duJour.length;
                    const j = `${cle}-${String(i + 1).padStart(2, "0")}`;
                    return <button key={i} onClick={() => ouvrir(j)} aria-label={`Note du ${j}`} className={`min-h-16 min-w-0 rounded-lg p-1 text-start ${n ? "bg-[#ffa800] font-bold text-[#0f2340]" : "bg-gray-50"} ${jour === j ? "ring-2 ring-[#ffa800]" : ""}`}>{i + 1}{duJour.map((d) => <span key={d.id} dir="ltr" className="block text-[.65rem] sm:text-xs">{d.rdv.slice(11, 16)}</span>)}{notes[j] && <span data-brut className="block truncate text-xs">📝 {notes[j]}</span>}</button>;
                })}
            </div>
            {jour && <form className="carte space-y-2" onSubmit={(e) => { e.preventDefault(); agir("PUT", { texte }); }}>
                {rdvs.filter((d) => d.rdv.startsWith(jour)).map((d) => <p key={d.id} className="creme rounded-xl p-2 text-sm">
                    <b dir="ltr">{d.rdv.slice(11, 16)}</b> · <span>{d.metier}</span>, <span>{d.ville}</span>
                    <span data-brut className="block">{d.client} · {d.artisan}</span></p>)}
                <label className="block font-bold"><span>Note du</span> <span dir="ltr">{jour}</span>
                    <textarea className="champ mt-1 font-normal" maxLength="1000" required value={texte} onChange={(e) => setTexte(e.target.value)} /></label>
                <div className="flex flex-wrap gap-2"><button className="btn">Enregistrer</button>
                    {notes[jour] && <button type="button" className="btn2" onClick={() => agir("DELETE")}>Supprimer</button>}
                    <button type="button" className="btn2" onClick={() => setJour(null)}>Fermer</button></div>
            </form>}
            {erreur && <p role="alert">{erreur}</p>}
            {!rdvs.length && <p className="text-gray-500">Aucun rendez-vous ce mois-ci.</p>}
            <Pagine key={cle} items={rdvs} parPage={5}>
                {(visibles) => <ul className="space-y-2">{visibles.map((d) => <li key={d.id} className="carte">{d.rdv.replace("T", " à ")} : {d.metier}, {d.ville}. {d.client} et {d.artisan}</li>)}</ul>}
            </Pagine>
        </section>
    );
}
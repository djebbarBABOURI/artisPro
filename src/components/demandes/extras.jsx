import { useMetiers } from "../artisans/metiers";
import { useState } from "react";
import Pagine from "../ui/pages";

export function Reservation({ api, token, ville = "", onCree }) {
    const METIERS = useMetiers();
    const [criteres, setCriteres] = useState({ metier: "Plomberie", ville });
    const [liste, setListe] = useState(null);
    const [choisi, setChoisi] = useState(null);
    const [info, setInfo] = useState("");
    const chercher = (e) => {
        e.preventDefault(); setChoisi(null); setInfo("");
        api(`/artisans?metier=${encodeURIComponent(criteres.metier)}&ville=${encodeURIComponent(criteres.ville)}`, token).then(setListe).catch((err) => setInfo(err.message));
    };
    const valider = async (e) => {
        e.preventDefault();
        const texte = e.target.texte.value;
        try {
            const d = await api("/demandes", token, { texte, ville: e.target.ville.value, metier: choisi.metier });
            await api(`/messages/${choisi.id}`, token, { texte: `Bonjour, pouvez-vous m’envoyer un devis pour ma demande n° ${d.id} ?` });
            setChoisi(null); setInfo("Demande envoyée et artisan prévenu."); onCree();
        } catch (err) { setInfo(err.message); }
    };
    return (
        <div className="carte space-y-3">
            <h2 className="text-xl font-bold">Recherche et réservation</h2>
            <form className="flex flex-wrap gap-2" onSubmit={chercher}>
                <select className="champ flex-1" aria-label="Métier recherché" value={criteres.metier} onChange={(e) => setCriteres({ ...criteres, metier: e.target.value })}>{METIERS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
                <input className="champ flex-1" aria-label="Ville recherchée" placeholder="Ville" value={criteres.ville} onChange={(e) => setCriteres({ ...criteres, ville: e.target.value })} />
                <button className="btn">Rechercher</button>
            </form>
            {liste && !liste.length && <p>Aucun artisan trouvé.</p>}
            {liste?.length > 0 && <Pagine key={`${liste.length}-${liste[0].id}`} items={liste} parPage={4}>{(visibles) => <ul className="space-y-2">{visibles.map((a) =>
                <li key={a.id} className="creme flex items-center justify-between gap-2 rounded-xl p-2">
                    <span><b data-brut>{a.nom}</b> · <span>{a.ville}</span></span><button className="btn2" onClick={() => { setChoisi(a); setInfo(""); }}>Réserver</button></li>
            )}</ul>}</Pagine>}
            {choisi && <form className="space-y-2 rounded-2xl border-2 border-[#ffa800] p-3" onSubmit={valider}>
                <p className="font-bold"><span>Vérifiez avant d’envoyer à</span> <span data-brut>{choisi.nom}</span></p>
                <textarea className="champ" name="texte" minLength="8" required aria-label="Votre besoin" placeholder="Votre besoin" />
                <input className="champ" name="ville" required aria-label="Ville d’intervention" placeholder="Ville" defaultValue={criteres.ville || choisi.ville} />
                <p className="text-sm">La date du rendez-vous se choisit en acceptant son devis.</p>
                <button className="btn">Valider la demande</button> <button type="button" className="btn2" onClick={() => setChoisi(null)}>Annuler</button>
            </form>}
            <p role="status">{info}</p>
        </div>
    );
}

export function Guide() {
    return (
        <details className="carte" open>
            <summary className="cursor-pointer text-lg font-bold">Comment ça marche ?</summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="creme rounded-2xl p-4"><h3 className="font-bold">L’assistant</h3><p className="text-sm">Touchez un exemple ou écrivez votre question, puis appuyez sur Envoyer. Il cherche des artisans et suit vos demandes. Rien n’est envoyé sans votre confirmation.</p></div>
                <div className="creme rounded-2xl p-4"><h3 className="font-bold">Décrivez votre problème</h3><p className="text-sm">Dans « Nouvelle demande », décrivez la panne en une phrase. Le métier est proposé automatiquement ; vérifiez-le, ajoutez la ville puis envoyez.</p></div>
            </div>
        </details>
    );
}
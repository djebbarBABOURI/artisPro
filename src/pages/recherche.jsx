import Pages from "../components/pages";
import { useMetiers } from "../components/metiers";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import NavBar from "../components/navbar";
import { Fiche, useApi } from "../components/artisans";
import Pagine, { useParPage } from "../components/pages";

function Groupe({ titre, options, choix, changer, nom = (o) => o }) {
    return (
        <fieldset className="space-y-1 border-t border-gray-200 pt-3">
            <legend className="pe-2 font-bold">{titre}</legend>
            {options.map((o) => (
                <label key={o} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 hover:bg-gray-100">
                    <input type="checkbox" className="size-4 accent-[#ffa800]" checked={choix.includes(o)} onChange={() => changer(choix.includes(o) ? choix.filter((x) => x !== o) : [...choix, o])} />
                    <span>{nom(o)}</span>
                </label>))}
        </fieldset>
    );
}

export default function Recherche() {
    const METIERS = useMetiers();
    const [params] = useSearchParams();
    const initial = (cle) => (params.get(cle) ? [params.get(cle).split(",")[0]] : []);
    const [metiers, setMetiers] = useState(() => initial("category"));
    const [villes, setVilles] = useState(() => initial("region"));
    const [notes, setNotes] = useState(() => (parseInt(params.get("note")) ? [parseInt(params.get("note"))] : []));
    const [texte, setTexte] = useState("");
    const { liste, message } = useApi("/artisans");
    const min = notes.length ? Math.min(...notes) : 0;
    const vus = liste.filter((a) => (!metiers.length || metiers.includes(a.metier)) && (!villes.length || villes.includes(a.ville))
        && (a.note ?? 0) >= min && a.nom.toLowerCase().includes(texte.toLowerCase()));
    const toutesVilles = [...new Set([...liste.map((a) => a.ville), ...villes])].sort();
    const parPage = useParPage(4, 6, 6);
    const effacer = () => { setMetiers([]); setVilles([]); setNotes([]); setTexte(""); };
    const [filtresOuverts, setFiltresOuverts] = useState(false);
    return (
        <>
            <NavBar />
            <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 p-4 lg:grid-cols-[16rem_1fr]">
                <aside className="carte space-y-4 lg:sticky lg:top-24">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="me-auto text-xl font-bold">Filtres</h2>
                        <button className="text-sm underline" onClick={effacer}>Effacer</button>
                        <button className="btn2 lg:hidden" aria-expanded={filtresOuverts} aria-controls="filtres" onClick={() => setFiltresOuverts(!filtresOuverts)}>{filtresOuverts ? "Masquer" : "Afficher"}</button>
                    </div>
                    <div id="filtres" className={`gap-4 sm:grid-cols-3 lg:block lg:space-y-4 ${filtresOuverts ? "grid" : "hidden"}`}>
                        <Groupe titre="Région" options={toutesVilles} choix={villes} changer={setVilles} />
                        <Groupe titre="Catégorie" options={METIERS} choix={metiers} changer={setMetiers} />
                        <Groupe titre="Note minimale" options={[5, 4, 3]} choix={notes} changer={setNotes} nom={(n) => (n === 5 ? "5 étoiles" : `${n}+ étoiles`)} />
                    </div>
                </aside>
                <section className="space-y-4">
                    <h1 className="text-3xl font-bold">Trouver un artisan</h1>
                    <input type="search" className="champ" placeholder="Nom de l’artisan" aria-label="Nom de l’artisan" value={texte} onChange={(e) => setTexte(e.target.value)} />
                    <p role="status">{message || <><b>{vus.length}</b> artisan(s)</>}</p>
                    <Pagine key={`${metiers}|${villes}|${notes}|${texte}`} items={vus} parPage={parPage}>
                        {(visibles) => <ul className="grid gap-5 py-2 sm:grid-cols-2 xl:grid-cols-3">{visibles.map((a) => <Fiche key={a.id} a={a} />)}</ul>}
                    </Pagine>
                </section>
            </main>
        </>
    );
}
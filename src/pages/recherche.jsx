import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BrickWall, Flame, Hammer, Paintbrush, Search, SlidersHorizontal, Sprout, Star, Wrench, X, Zap } from "lucide-react";
import Groupe, { Puce } from "../components/artisans/filtres";
import NavBar from "../components/layout/navbar";
import { useMetiers } from "../components/artisans/metiers";
import { Fiche, useApi } from "../components/artisans/artisans";
import Pagine, { useParPage } from "../components/ui/pages";

const ICONES = { Plomberie: Wrench, "Electricité": Zap, Chauffage: Flame, Peinture: Paintbrush, Menuiserie: Hammer, "Maçonnerie": BrickWall, Jardinage: Sprout };

export default function Recherche() {
    const METIERS = useMetiers();
    const [params] = useSearchParams();
    const initial = (cle) => (params.get(cle) ? [params.get(cle).split(",")[0]] : []);
    const [metiers, setMetiers] = useState(() => initial("category"));
    const [villes, setVilles] = useState(() => initial("region"));
    const [note, setNote] = useState(() => parseInt(params.get("note")) || 0);
    const [texte, setTexte] = useState("");
    const { liste, message } = useApi("/artisans");
    const [ouvert, setOuvert] = useState(() => localStorage.getItem("filtres") !== "fermes");
    const ouvrir = () => { localStorage.setItem("filtres", ouvert ? "fermes" : "ouverts"); setOuvert(!ouvert); };

    // "sauf" ignore un groupe pour compter ce que donnerait chacune de ses options
    const garder = (a, sauf) => (sauf === "metier" || !metiers.length || metiers.includes(a.metier))
        && (sauf === "ville" || !villes.length || villes.includes(a.ville))
        && (sauf === "note" || (a.note ?? 0) >= note)
        && a.nom.toLowerCase().includes(texte.toLowerCase());
    const vus = liste.filter((a) => garder(a));
    const options = (cle, valeurs) => valeurs.map((valeur) => ({
        valeur, icone: cle === "metier" ? ICONES[valeur] ?? Wrench : undefined,
        nombre: liste.filter((a) => a[cle] === valeur && garder(a, cle)).length,
    }));
    const toutesVilles = [...new Set([...liste.map((a) => a.ville), ...villes])].filter(Boolean);
    const coches = [
        ...metiers.map((m) => ({ cle: m, nom: m, retirer: () => setMetiers(metiers.filter((x) => x !== m)) })),
        ...villes.map((v) => ({ cle: v, nom: v, brut: true, retirer: () => setVilles(villes.filter((x) => x !== v)) })),
        ...(note ? [{ cle: "note", nom: note === 5 ? "5 étoiles" : `${note}+ étoiles`, retirer: () => setNote(0) }] : []),
    ];
    const parPage = useParPage(4, 6, 8);
    const filtres = metiers.length || villes.length || note || texte;
    const effacer = () => { setMetiers([]); setVilles([]); setNote(0); setTexte(""); };

    return (
        <>
            <NavBar />
            <main>
                <section className="bg-[#0f2340] px-4 pb-16 pt-10 text-center text-white">
                    <h1 className="text-4xl font-bold md:text-5xl">Trouver un artisan</h1>
                    <label className="mx-auto mt-6 flex max-w-2xl items-center gap-3 rounded-full border-2 border-white/20 bg-white/10 px-5 py-3 focus-within:border-[#ffa800]">
                        <Search className="shrink-0 text-[#ffa800]" aria-hidden="true" />
                        <input type="search" className="min-w-0 flex-1 bg-transparent text-lg text-white outline-none placeholder:text-white/60"
                            placeholder="Nom de l’artisan" aria-label="Nom de l’artisan" value={texte} onChange={(e) => setTexte(e.target.value)} />
                    </label>
                </section>

                <div className="mx-auto max-w-7xl space-y-6 px-4 pb-10">
                    <section className="carte -mt-9 space-y-4" aria-label="Filtres">
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className="btn2 me-auto inline-flex items-center gap-2" aria-expanded={ouvert} aria-controls="filtres" onClick={ouvrir}>
                                <SlidersHorizontal size={16} aria-hidden="true" />
                                <span>{ouvert ? "Masquer les filtres" : "Afficher les filtres"}</span>
                                {!!coches.length && <b className="rounded-full bg-[#ffa800] px-2 text-[#0f2340]">{coches.length}</b>}
                            </button>
                            {coches.map((c) => <Puce key={c.cle} active onClick={c.retirer}>
                                <span data-brut={c.brut || undefined}>{c.nom}</span><X size={14} aria-hidden="true" /></Puce>)}
                        </div>
                        <div id="filtres" className={`gap-6 border-t border-gray-200 pt-4 md:grid-cols-3 ${ouvert ? "grid" : "hidden"}`}>
                            <Groupe titre="Catégorie" options={options("metier", METIERS)} choix={metiers} changer={setMetiers} />
                            <Groupe titre="Région" options={options("ville", toutesVilles)} choix={villes} changer={setVilles} brut chercher />
                            <fieldset>
                                <legend className="mb-2 font-bold">Note minimale</legend>
                                <div className="flex flex-wrap gap-2">
                                    {[3, 4, 5].map((n) => <Puce key={n} active={note === n} onClick={() => setNote(note === n ? 0 : n)}>
                                        <Star size={16} aria-hidden="true" /><span>{n === 5 ? "5 étoiles" : `${n}+ étoiles`}</span></Puce>)}
                                </div>
                            </fieldset>
                        </div>
                    </section>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p role="status" className="text-lg">{message || <><b>{vus.length}</b> artisan(s)</>}</p>
                        {!!filtres && <button type="button" className="btn2 inline-flex items-center gap-1.5" onClick={effacer}><X size={16} aria-hidden="true" /><span>Effacer</span></button>}
                    </div>

                    {!message && !vus.length
                        ? <div className="carte space-y-3 py-12 text-center">
                            <Search size={40} className="mx-auto text-[#ffa800]" aria-hidden="true" />
                            <p className="font-semibold">Aucun artisan ne correspond à ces filtres.</p>
                            <button type="button" className="btn" onClick={effacer}>Voir tous les artisans</button>
                        </div>
                        : <Pagine key={`${metiers}|${villes}|${note}|${texte}`} items={vus} parPage={parPage}>
                            {(visibles) => <ul className="grid gap-5 py-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{visibles.map((a) => <Fiche key={a.id} a={a} />)}</ul>}
                        </Pagine>}
                </div>
            </main>
        </>
    );
}
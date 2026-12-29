import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useApi } from "../artisans/artisans";
import Pagine, { useParPage } from "../ui/pages";

const ETAPES = [["Décrire", "Expliquez votre panne en quelques mots"], ["Comparer", "Recevez les devis des artisans"], ["Réserver", "Choisissez un créneau qui vous convient"], ["Noter", "Donnez votre avis après le travail"]];

export function Methode() {
    return (
        <section className="mx-auto max-w-6xl px-4 py-16">
            <p className="text-center font-bold uppercase text-[#b36b00]">Notre méthode</p>
            <h2 className="mb-8 text-center text-3xl font-bold">Votre dépannage, en 4 temps</h2>
            <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{ETAPES.map(([titre, texte], i) => (
                <li key={titre} className="carte survol"><span className="creme mb-3 grid size-10 place-items-center rounded-full font-bold">{i + 1}</span><h3 className="font-bold">{titre}</h3><p className="text-sm text-gray-600">{texte}</p></li>))}
            </ol>
        </section>
    );
}

export function Villes() {
    const { liste } = useApi("/artisans");
    const parPage = useParPage(3, 4, 6);
    const villes = [...new Set(liste.map((a) => a.ville))].sort();
    if (!villes.length) return null;
    return (
        <section className="hero px-4 py-16">
            <div className="mx-auto max-w-6xl">
                <h2 className="mb-8 text-center text-3xl font-bold">Où nous trouver ?</h2>
                <Pagine items={villes} parPage={parPage}>{(visibles) => <ul className="grid gap-4 py-2 sm:grid-cols-2 lg:grid-cols-3">{visibles.map((v) => {

                    const ici = liste.filter((a) => a.ville === v);
                    return (
                        <li key={v}><Link className="carte survol flex h-full items-start gap-4" to={`/artisans?region=${encodeURIComponent(v)}`}>
                            <span className="grid size-10 shrink-0 place-items-center sm:size-12 rounded-2xl bg-[#ffa800] text-[#0f2340]"><MapPin /></span>
                            <span className="min-w-0 flex-1"><b className="block text-lg">{v}</b><span className="text-sm">{ici.length} artisan(s)</span>
                                <span className="mt-2 flex flex-wrap gap-1">{[...new Set(ici.map((a) => a.metier))].map((m) => <span key={m} className="pastille creme whitespace-nowrap">{m}</span>)}</span></span>
                            <span aria-hidden="true" className="max-sm:hidden">→</span>
                        </Link></li>);
                })}</ul>
                }</Pagine>
            </div>
        </section>
    );
}
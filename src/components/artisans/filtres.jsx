// Filtres progressifs : l’essentiel d’abord, le reste à la demande.
import { useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";

const PAS = 4;

export function Puce({ active, onClick, disabled, children }) {
    return (
        <button type="button" aria-pressed={active} onClick={onClick} disabled={disabled}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold disabled:opacity-40 ${active ? "border-[#ffa800] bg-[#ffa800] text-[#0f2340]" : "border-gray-300 enabled:hover:border-[#ffa800]"}`}>
            {children}
        </button>
    );
}

const lien = "inline-flex items-center gap-1 px-2 py-1 text-sm font-semibold underline";

// options : [{ valeur, nombre, icone }] ; choix : valeurs cochées
export default function Groupe({ titre, options, choix, changer, brut, chercher }) {
    const [limite, setLimite] = useState(PAS);
    const [texte, setTexte] = useState("");
    const tries = [...options].sort((a, b) => b.nombre - a.nombre || a.valeur.localeCompare(b.valeur));
    const trouves = tries.filter((o) => o.valeur.toLowerCase().includes(texte.trim().toLowerCase()));
    // une option cochée reste toujours visible
    const visibles = texte ? trouves : trouves.filter((o, i) => i < limite || choix.includes(o.valeur));
    const caches = trouves.length - visibles.length;

    return (
        <fieldset className="min-w-0 space-y-2">
            <legend className="mb-2 font-bold">{titre}</legend>
            {chercher && options.length > PAS * 2 && <label className="flex items-center gap-2 rounded-full border border-gray-300 px-3 py-1.5">
                <Search size={16} className="text-gray-500" aria-hidden="true" />
                <input type="search" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Chercher une ville" aria-label="Chercher une ville" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>}
            <div className="flex flex-wrap gap-2">
                {visibles.map(({ valeur, nombre, icone: Icone }) => {
                    const active = choix.includes(valeur);
                    return (
                        <Puce key={valeur} active={active} disabled={!active && !nombre}
                            onClick={() => changer(active ? choix.filter((x) => x !== valeur) : [...choix, valeur])}>
                            {Icone && <Icone size={16} aria-hidden="true" />}
                            <span data-brut={brut || undefined}>{valeur}</span>
                            <span className="text-xs opacity-70">{nombre}</span>
                        </Puce>
                    );
                })}
                {!visibles.length && <p className="text-sm text-gray-500">Aucun résultat.</p>}
            </div>
            {!texte && trouves.length > PAS && <div className="flex flex-wrap gap-1">
                {caches > 0 && <>
                    <button type="button" className={lien} onClick={() => setLimite(limite + PAS)}>
                        <ChevronDown size={16} aria-hidden="true" /><span>Voir plus</span></button>
                    <button type="button" className={lien} onClick={() => setLimite(trouves.length)}>
                        <span>Tout afficher</span><span>({trouves.length})</span></button>
                </>}
                {limite > PAS && <button type="button" className={lien} onClick={() => setLimite(PAS)}>
                    <ChevronUp size={16} aria-hidden="true" /><span>Réduire</span></button>}
            </div>}
        </fieldset>
    );
}
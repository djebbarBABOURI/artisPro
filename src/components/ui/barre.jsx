// Barre de recherche commune : champ texte, listes de filtres et remise à zéro.
import { Search, X } from "lucide-react";

export const contient = (texte, ...champs) => champs.join(" ").toLowerCase().includes(texte.trim().toLowerCase());

export default function Barre({ texte, setTexte, placeholder, filtres = [] }) {
    const actif = texte || filtres.some((f) => f.valeur);
    return (
        <div className="carte flex flex-wrap items-center gap-2">
            <label className="flex min-w-48 flex-1 items-center gap-2 rounded-full border border-gray-300 px-4 py-2 focus-within:border-[#ffa800]">
                <Search size={18} className="shrink-0 text-gray-500" aria-hidden="true" />
                <input type="search" className="min-w-0 flex-1 bg-transparent outline-none" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
            </label>
            {filtres.map((f) => <select key={f.nom} className="champ !w-auto" aria-label={f.nom} value={f.valeur} onChange={(e) => f.changer(e.target.value)}>
                <option value="">{f.nom}</option>
                {f.options.map(([v, titre]) => <option key={v} value={v}>{titre}</option>)}
            </select>)}
            {actif && <button type="button" className="btn2 inline-flex items-center gap-1" onClick={() => { setTexte(""); filtres.forEach((f) => f.changer("")); }}>
                <X size={16} aria-hidden="true" /><span>Effacer</span></button>}
        </div>
    );
}

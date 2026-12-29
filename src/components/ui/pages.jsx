import { useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const ecouter = (rappel) => { window.addEventListener("resize", rappel); return () => window.removeEventListener("resize", rappel); };

// Nombre d’éléments par page : mobile, tablette, ordinateur
export const useParPage = (mobile, tablette, ordinateur) =>
    useSyncExternalStore(ecouter, () => (window.innerWidth >= 1024 ? ordinateur : window.innerWidth >= 640 ? tablette : mobile));

// Flèches à gauche et à droite du contenu (inversées en arabe), glissement au doigt compris
export function Lateral({ precedent, suivant, actif = true, children }) {
    const depart = useRef(null);
    const toucher = (e) => {
        const zone = e.target.closest("[data-lateral], dialog");
        depart.current = zone === e.currentTarget && !e.target.closest("input, textarea, select") ? e.touches[0] : null;
    };
    const lacher = (e) => {
        if (!depart.current) return;
        const dx = e.changedTouches[0].clientX - depart.current.clientX;
        const dy = e.changedTouches[0].clientY - depart.current.clientY;
        depart.current = null;
        if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy)) return;
        const rtl = document.documentElement.dir === "rtl";
        ((dx < 0) !== rtl ? suivant : precedent)?.();
    };
    return (
        <div className={actif ? "lateral" : ""} data-lateral={actif || undefined} onTouchStart={actif ? toucher : undefined} onTouchEnd={actif ? lacher : undefined}>
            {actif && <button type="button" className="fleche" aria-label="Précédent" disabled={!precedent} onClick={precedent}><ChevronLeft /></button>}
            <div className="min-w-0">{children}</div>
            {actif && <button type="button" className="fleche" aria-label="Suivant" disabled={!suivant} onClick={suivant}><ChevronRight /></button>}
        </div>
    );
}

export default function Pagine({ items, parPage, children }) {
    const [debut, setDebut] = useState(0);
    const total = Math.max(1, Math.ceil(items.length / parPage));
    const page = Math.min(Math.floor(debut / parPage), total - 1);
    const aller = (n) => () => setDebut(n * parPage);
    return (
        <div>
            <Lateral actif={total > 1} precedent={page > 0 ? aller(page - 1) : null} suivant={page < total - 1 ? aller(page + 1) : null}>
                {children(items.slice(page * parPage, (page + 1) * parPage))}
            </Lateral>
            {total > 1 && <p role="status" dir="ltr" className="mt-2 text-center text-sm text-gray-500">{page + 1} / {total}</p>}
        </div>
    );
}
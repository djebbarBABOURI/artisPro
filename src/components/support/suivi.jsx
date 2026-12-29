// Lire la réponse de l’administrateur avec son code de suivi.
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function Suivi({ codeInitial }) {
    const [code, setCode] = useState(codeInitial ?? localStorage.getItem("suivi") ?? "");
    const [fiche, setFiche] = useState(null);
    const [erreur, setErreur] = useState("");

    const voir = async (valeur) => {
        setErreur("");
        try {
            const r = await fetch(API + "/contact/suivi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: valeur.trim() }) });
            if (!r.ok) { setFiche(null); return setErreur("Code de suivi introuvable"); }
            setFiche(await r.json());
            localStorage.setItem("suivi", valeur.trim());
        } catch {
            setErreur("Serveur injoignable. Réessayez dans un instant.");
        }
    };
    useEffect(() => { if (code) voir(code); }, []);

    return (
        <section className="carte space-y-3">
            <h2 className="text-lg font-bold">Suivre ma demande</h2>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); voir(code); }}>
                <input className="champ" dir="ltr" value={code} onChange={(e) => setCode(e.target.value)} required maxLength="40" placeholder="Code de suivi" aria-label="Code de suivi" />
                <button className="btn">Voir</button>
            </form>
            {erreur && <p role="alert" className="text-red-700">{erreur}</p>}
            {fiche && <div role="status" className="space-y-2">
                <p data-brut><b>{fiche.sujet}</b></p>
                <p data-brut className="whitespace-pre-wrap break-words text-gray-600">{fiche.message}</p>
                {fiche.reponse
                    ? <div className="rounded-xl bg-green-50 p-3"><p className="font-bold">Réponse de l’administrateur</p><p data-brut className="whitespace-pre-wrap break-words">{fiche.reponse}</p></div>
                    : <p className="rounded-xl bg-amber-50 p-3">Pas encore de réponse. Revenez plus tard.</p>}
            </div>}
        </section>
    );
}
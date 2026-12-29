// Écrire à l’administrateur, avec ou sans compte actif.
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CircleCheck, House, Paperclip, Send, X } from "lucide-react";
import Logo from "../components/layout/logo";
import Suivi from "../components/support/suivi";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const MAX = 2 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const enBase64 = (fichier) => new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok({ nom: fichier.name.slice(-120), contenu: r.result.split(",")[1] });
    r.onerror = ko;
    r.readAsDataURL(fichier);
});

export default function Contact() {
    const depart = useLocation().state ?? {};
    const [fichiers, setFichiers] = useState([]);
    const [erreur, setErreur] = useState("");
    const [code, setCode] = useState(null);
    const [envoi, setEnvoi] = useState(false);

    const ajouter = (e) => {
        const nouveaux = [...e.target.files];
        e.target.value = "";
        if (nouveaux.some((f) => !TYPES.includes(f.type))) return setErreur("Joignez une image JPEG, PNG, WebP ou un PDF");
        if (nouveaux.some((f) => f.size > MAX)) return setErreur("Fichier trop lourd (2 Mo maximum)");
        if (fichiers.length + nouveaux.length > 3) return setErreur("3 fichiers maximum");
        setErreur("");
        setFichiers([...fichiers, ...nouveaux]);
    };
    const envoyer = async (e) => {
        e.preventDefault();
        const valeurs = Object.fromEntries(new FormData(e.target));
        setErreur("");
        setEnvoi(true);
        try {
            const r = await fetch(API + "/contact", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...valeurs, pieces: await Promise.all(fichiers.map(enBase64)) }),
            });
            const data = await r.json();
            if (!r.ok) setErreur(typeof data.detail === "string" ? data.detail : "Vérifiez les champs saisis.");
            else { localStorage.setItem("suivi", data.code); setCode(data.code); }
        } catch {
            setErreur("Serveur injoignable. Réessayez dans un instant.");
        }
        setEnvoi(false);
    };

    return (
        <main className="grid min-h-screen place-items-center bg-[#0f2340] px-4 py-10">
            <div className="w-full max-w-xl space-y-5">
                <Link to="/" className="flex justify-center"><Logo fonceToujours className="h-12" /></Link>
                {code
                    ? <div role="status" className="carte space-y-3 py-10 text-center">
                        <CircleCheck size={56} className="mx-auto text-green-600" aria-hidden="true" />
                        <h1 className="text-2xl font-bold">Message envoyé</h1>
                        <p>Gardez ce code pour lire la réponse :</p>
                        <p><b data-brut dir="ltr" className="select-all rounded-xl bg-gray-100 px-4 py-2 text-xl">{code}</b></p>
                        <button type="button" className="btn2" onClick={() => navigator.clipboard?.writeText(code)}>Copier le code</button>
                    </div>
                    : <form className="carte space-y-3" onSubmit={envoyer}>
                        <h1 className="text-2xl font-bold">Contacter l’administrateur</h1>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <input className="champ" name="nom" minLength="2" maxLength="60" required placeholder="Nom" aria-label="Nom" />
                            <input className="champ" name="email" type="email" maxLength="100" required defaultValue={depart.email} placeholder="Adresse e-mail" aria-label="Adresse e-mail" />
                        </div>
                        <input className="champ" name="sujet" minLength="2" maxLength="120" required defaultValue={depart.sujet} placeholder="Sujet" aria-label="Sujet" />
                        <textarea className="champ" name="message" rows="5" minLength="10" maxLength="2000" required placeholder="Votre message" aria-label="Votre message" />
                        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 p-4 text-center focus-within:border-[#ffa800] hover:border-[#ffa800]">
                            <Paperclip size={18} aria-hidden="true" /><span>Joindre des fichiers (images ou PDF, 2 Mo, 3 maximum)</span>
                            <input type="file" multiple accept={TYPES.join(",")} className="sr-only" onChange={ajouter} />
                        </label>
                        {!!fichiers.length && <ul className="space-y-1">{fichiers.map((f, i) => <li key={`${f.name}${i}`} className="flex items-center gap-2 rounded-xl bg-gray-100 px-3 py-1">
                            <span data-brut className="me-auto truncate">{f.name}</span>
                            <button type="button" aria-label="Retirer le fichier" onClick={() => setFichiers(fichiers.filter((_, j) => j !== i))}><X size={16} /></button>
                        </li>)}</ul>}
                        {erreur && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{erreur}</p>}
                        <button className="btn inline-flex w-full items-center justify-center gap-2" disabled={envoi}><Send size={18} aria-hidden="true" /><span>{envoi ? "Patientez…" : "Envoyer"}</span></button>
                    </form>}
                <Suivi key={code ?? ""} codeInitial={code} />
                <Link to="/" className="flex items-center justify-center gap-2 font-semibold text-white underline"><House size={18} aria-hidden="true" /><span>Retour à l’accueil</span></Link>
            </div>
        </main>
    );
}
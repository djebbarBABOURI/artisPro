import { useMetiers } from "./metiers";
import { useEffect, useRef, useState } from "react";
import { LogIn, UserPlus, X } from "lucide-react";
import TexteIcone from "./texteIcone";
import { Link } from "react-router-dom";
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function AuthModal({ mode, setMode, onOk }) {
    const METIERS = useMetiers();
    const ref = useRef(null);
    const [role, setRole] = useState("client");
    const [erreurs, setErreurs] = useState({});
    const [etat, setEtat] = useState("");
    const [voir, setVoir] = useState(false);
    const nouveau = mode === "inscription";

    useEffect(() => { if (mode && !ref.current.open) ref.current.showModal(); setErreurs({}); setEtat(""); }, [mode]);
    if (!mode) return null;
    const fermer = () => setMode(null);

    const envoyer = async (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        const x = {};
        if (!/^\S+@\S+\.\S+$/.test(d.email)) x.email = "Saisissez une adresse e-mail valide.";
        if (d.mdp.length < 8) x.mdp = "Au moins 8 caractères.";
        if (nouveau && d.nom.trim().length < 2) x.nom = "Au moins 2 caractères.";
        if (nouveau && role === "artisan" && !d.metier) x.metier = "Choisissez votre métier.";
        setErreurs(x);
        if (Object.keys(x).length) return;
        setEtat("envoi");
        try {
            const r = await fetch(API + (nouveau ? "/inscription" : "/connexion"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
            const data = await r.json();
            if (!r.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Vérifiez les champs saisis.");
            sessionStorage.setItem("artispro", JSON.stringify(data)); // même clé de session qu'avant
            setEtat("ok");
            if (data.attente) { window.alert("Compte créé. Un administrateur doit le valider avant votre première connexion."); setMode(null); return; }
            setTimeout(() => onOk(data), 700);
        } catch (err) {
            setErreurs({
                global: err instanceof TypeError ? "Serveur injoignable. Réessayez dans un instant." : err.message,
                contact: /administrateur/.test(err.message) && d.email
            });
            setEtat("");
        }
    };

    const champ = (name, label, props) => (
        <label className="block text-sm font-semibold">{label}
            <input name={name} className="champ mt-1 font-normal" aria-invalid={!!erreurs[name]} {...props} />
            {erreurs[name] && <span role="alert" className="text-red-600">{erreurs[name]}</span>}
        </label>
    );

    return (
        <dialog ref={ref} className="modale" aria-labelledby="titre-auth" onClose={fermer} onMouseDown={(e) => e.target === ref.current && fermer()}>
            <div className="relative p-6 text-gray-900">
                <button type="button" onClick={fermer} aria-label="Fermer" className="absolute right-4 top-4 rounded-full p-2 hover:bg-gray-100"><X size={18} /></button>
                <h2 id="titre-auth" className="mb-4 text-2xl font-bold">{nouveau ? "Créer un compte" : "Bon retour"}</h2>
                <form onSubmit={envoyer} noValidate className="space-y-3">
                    {nouveau && <>
                        <fieldset className="grid grid-cols-2 gap-2">
                            <legend className="sr-only">Profil</legend>
                            {[["client", "Je cherche un artisan"], ["artisan", "Je suis artisan"]].map(([v, t]) => (
                                <label key={v} className={`cursor-pointer rounded-xl border p-3 text-sm font-semibold ${role === v ? "border-blue-600 bg-blue-50" : "border-gray-200"}`}>
                                    <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="me-2" />{t}
                                </label>))}
                        </fieldset>
                        {champ("nom", "Nom", { placeholder: "Nom", maxLength: 60, autoComplete: "name" })}
                        {role === "artisan" && <label className="block text-sm font-semibold">Métier
                            <select name="metier" className="champ mt-1" aria-invalid={!!erreurs.metier}><option value="">Choisir</option>{METIERS.map((m) => <option key={m}>{m}</option>)}</select>
                            {erreurs.metier && <span role="alert" className="text-red-600">{erreurs.metier}</span>}
                        </label>}
                        {champ("ville", "Ville (facultatif)", { placeholder: "Ville" })}
                    </>}
                    {champ("email", "Adresse e-mail", { type: "email", placeholder: "E-mail", autoComplete: "email" })}
                    {champ("mdp", "Mot de passe", { type: voir ? "text" : "password", placeholder: "Mot de passe", maxLength: 100, autoComplete: nouveau ? "new-password" : "current-password" })}
                    <label className="flex gap-2 text-sm"><input type="checkbox" checked={voir} onChange={(e) => setVoir(e.target.checked)} />Afficher le mot de passe</label>
                    {erreurs.global && <div role="alert" className="space-y-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                        <p>{erreurs.global}</p>
                        {erreurs.contact && <Link to="/contact" state={{ email: erreurs.contact, sujet: "Accès à mon compte" }} onClick={fermer} className="inline-block font-bold underline">Contacter l’administrateur</Link>}
                    </div>}
                    {etat === "ok" && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{nouveau ? "Compte créé." : "Connexion réussie."}</p>}
                    <button className="btn w-full" disabled={!!etat} title={nouveau ? "Créer le compte" : "Se connecter"}>
                        {etat === "envoi" ? "Patientez…" : <TexteIcone icone={nouveau ? UserPlus : LogIn}>{nouveau ? "Créer le compte" : "Se connecter"}</TexteIcone>}
                    </button>
                </form>
                {!nouveau && <a href="/mot-de-passe" className="mt-3 block text-center text-sm underline">Mot de passe oublié ?</a>}
                <button type="button" className="mt-4 w-full text-sm font-semibold text-blue-700" onClick={() => setMode(nouveau ? "connexion" : "inscription")}>
                    {nouveau ? "J’ai déjà un compte" : "Pas encore de compte ? S’inscrire"}
                </button>
            </div>
        </dialog>
    );
}
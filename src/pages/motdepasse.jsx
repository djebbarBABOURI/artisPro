import { useState } from "react";
import { Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function MotDePasse() {
    const [jeton] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("jeton"));
    const [info, setInfo] = useState("");
    const envoyer = async (e) => {
        e.preventDefault();
        const valeurs = Object.fromEntries(new FormData(e.target));
        try {
            const r = await fetch(API + (jeton ? "/mdp-reinitialiser" : "/mdp-oublie"), {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(jeton ? { ...valeurs, jeton } : valeurs),
            });
            if (!r.ok) return setInfo(r.status === 400 ? "Lien invalide ou expiré" : "Vérifiez les champs saisis.");
            sessionStorage.removeItem("artispro");
            setInfo(jeton ? "Mot de passe modifié. Vous pouvez vous connecter." : "Si un compte existe, un e-mail vient d’être envoyé.");
        } catch {
            setInfo("Serveur injoignable. Réessayez dans un instant.");
        }
    };
    return (
        <main className="mx-auto max-w-md p-4 py-16">
            <form className="carte space-y-3" onSubmit={envoyer}>
                <h1 className="text-2xl font-bold">{jeton ? "Nouveau mot de passe" : "Mot de passe oublié"}</h1>
                {jeton
                    ? <input className="champ" name="mdp" type="password" minLength="8" required aria-label="Nouveau mot de passe" placeholder="Nouveau mot de passe" />
                    : <input className="champ" name="email" type="email" required aria-label="Adresse e-mail" placeholder="Adresse e-mail" />}
                <button className="btn w-full">{jeton ? "Enregistrer" : "Envoyer"}</button>
                <p role="status">{info}</p>
                <Link to="/app" className="underline">Se connecter</Link>
            </form>
        </main>
    );
}
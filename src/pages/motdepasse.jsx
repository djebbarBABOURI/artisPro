import { useState } from "react";
import { Link } from "react-router-dom";
import { House, KeyRound } from "lucide-react";
import Logo from "../components/layout/logo";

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
        <main className="grid min-h-screen place-items-center bg-[#fafafa] px-4 py-10 transition-colors duration-300 dark:bg-[#0e1422]">
            <div className="w-full max-w-md space-y-6">

                <Link to="/" className="flex justify-center">
                    <Logo className="h-12" />
                </Link>

                <form
                    className="carte space-y-5 !rounded-2xl !border-[#e5e5e5] !bg-white !p-8 text-center shadow-xl shadow-[#0f2340]/5 dark:!border-[#2c3752] dark:!bg-[#171f32]"
                    onSubmit={envoyer}
                >
                    <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#fff7e8] dark:bg-[#33290f]">
                        <KeyRound
                            size={32}
                            className="text-[#ffa800]"
                            aria-hidden="true"
                        />
                    </div>

                    <h1 className="text-center text-2xl font-bold !text-[#0f2340]">
                        {jeton ? "Nouveau mot de passe" : "Mot de passe oublié"}
                    </h1>

                    {jeton
                        ? (
                            <input
                                className="champ !rounded-xl !border-[#d4d4d4] !bg-white !text-[#0f2340] placeholder:!text-[#0f2340]"
                                name="mdp"
                                type="password"
                                minLength="8"
                                required
                                aria-label="Nouveau mot de passe"
                                placeholder="Nouveau mot de passe"
                            />
                        )
                        : (
                            <input
                                className="champ !rounded-xl !border-[#d4d4d4] !bg-white !text-[#0f2340] placeholder:!text-[#0f2340]"
                                name="email"
                                type="email"
                                required
                                aria-label="Adresse e-mail"
                                placeholder="Adresse e-mail"
                            />
                        )
                    }

                    <button className="btn w-full !rounded-xl !bg-[#ffa800] !py-3 !text-[#0f2340] shadow-md shadow-[#ffa800]/20 hover:!bg-[#ffba33]">
                        {jeton ? "Enregistrer" : "Envoyer"}
                    </button>

                    <p role="status" className="text-center !text-[#0f2340]">
                        {info}
                    </p>

                    <div className="text-center">
                        <Link
                            to="/app"
                            className="font-semibold !text-[#0f2340] underline decoration-[#ffa800] underline-offset-4 hover:!text-[#a86400]"
                        >
                            Se connecter
                        </Link>
                    </div>
                </form>

                <Link
                    to="/"
                    className="flex items-center justify-center gap-2 text-center font-semibold text-[#0f2340] underline underline-offset-4 hover:text-[#a86400] dark:!text-white"
                >
                    <House size={18} aria-hidden="true" />
                    <span>Retour à l’accueil</span>
                </Link>

            </div>
        </main>
    );
}
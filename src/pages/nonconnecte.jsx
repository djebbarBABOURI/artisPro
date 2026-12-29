import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { House, LogIn } from "lucide-react";
import AuthModal from "../components/auth/AuthModal";
import Logo from "../components/layout/logo";

const DELAI = 6;

export default function NonConnecte({ erreur, onOk }) {
    const navigate = useNavigate();
    const [mode, setMode] = useState(null);
    const [reste, setReste] = useState(DELAI);
    const [arrete, setArrete] = useState(false);

    useEffect(() => {
        if (arrete) return;
        if (reste === 0) return navigate("/", { replace: true });
        const minuterie = setTimeout(() => setReste(reste - 1), 1000);
        return () => clearTimeout(minuterie);
    }, [reste, arrete, navigate]);

    const connecter = () => { setArrete(true); setMode("connexion"); };

    return (
        <main className="grid min-h-screen place-items-center bg-[#0f2340] px-6 py-12 text-white">
            <div className="grid w-full max-w-4xl items-center gap-12 md:grid-cols-[1fr_16rem]">
                <div className="space-y-6 text-center md:text-start">
                    <Link to="/" className="inline-block"><Logo fonceToujours className="h-12" /></Link>
                    <h1 className="text-4xl font-bold leading-tight md:text-5xl">Cette porte est réservée aux membres</h1>
                    <p className="text-lg text-white/75">Connectez-vous pour suivre vos demandes, devis et rendez-vous.</p>
                    {erreur && <p role="alert" className="rounded-xl bg-white/10 p-3">{erreur}</p>}
                    <div className="flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
                        <Link to="/" replace className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ffa800] px-6 py-3 font-bold text-[#0f2340] hover:bg-[#ffbd3d]">
                            <House size={20} aria-hidden="true" /><span>Retour à l’accueil</span>
                        </Link>
                        <button type="button" onClick={connecter} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 font-bold hover:bg-white/10">
                            <LogIn size={20} aria-hidden="true" /><span>Se connecter</span>
                        </button>
                    </div>
                    {!arrete && <div className="space-y-2 text-sm text-white/60">
                        <p><span>Retour automatique à l’accueil dans</span> <b dir="ltr">{reste} s</b>. <button type="button" className="underline" onClick={() => setArrete(true)}>Rester ici</button></p>
                        <div className="h-1 overflow-hidden rounded-full bg-white/10">
                            <div className="h-full bg-[#ffa800] transition-[width] duration-1000 ease-linear" style={{ width: `${(reste / DELAI) * 100}%` }} />
                        </div>
                    </div>}
                </div>

                {/* porte entrouverte, la lumière passe */}
                <svg viewBox="0 0 220 300" className="mx-auto w-44 md:w-full" aria-hidden="true">
                    <path d="M40 280V90a70 70 0 0 1 140 0v190z" fill="#ffd37a" />
                    <path d="M40 280V90a70 70 0 0 1 100-63v229z" fill="#ffa800" />
                    <path d="M58 258V98a42 42 0 0 1 64-36v180z" fill="none" stroke="#0f2340" strokeOpacity=".25" strokeWidth="4" />
                    <circle cx="118" cy="170" r="8" fill="#0f2340" />
                    <path d="M40 280V90a70 70 0 0 1 140 0v190" fill="none" stroke="#fff" strokeWidth="6" />
                    <path d="M10 280h200" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
                </svg>
            </div>
            <AuthModal mode={mode} setMode={setMode} onOk={onOk} />
        </main>
    );
}
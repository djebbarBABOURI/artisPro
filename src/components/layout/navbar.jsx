import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CircleUser, LogIn, UserPlus } from "lucide-react";
import Logo from "./logo";
import AuthModal from "../auth/AuthModal";

// Icône seule sur mobile, texte à partir de 640 px
const contenu = (Icone, texte) => <>
    <Icone size={20} className="sm:hidden" aria-hidden="true" />
    <span className="hidden sm:inline">{texte}</span>
</>;

export default function Navbar() {
    const [mode, setMode] = useState(null);
    const navigate = useNavigate();
    const connecte = !!sessionStorage.getItem("artispro");
    return (
        <header className="barre sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur md:px-10">
            <Link to="/"><Logo /></Link>
            <nav className="ms-auto flex flex-wrap items-center justify-end gap-2 text-sm">
                <Link to="/artisans" className="px-2 font-semibold hover:text-blue-600">Artisans</Link>
                <Link to="/aide" className="px-2 font-semibold hover:text-blue-600">Aide</Link>
                {connecte
                    ? <Link to="/app" className="btn icone-mobile" aria-label="Mon espace" title="Mon espace">{contenu(CircleUser, "Mon espace")}</Link>
                    : <>
                        <button className="btn2 icone-mobile" aria-label="Connexion" title="Connexion" onClick={() => setMode("connexion")}>{contenu(LogIn, "Connexion")}</button>
                        <button className="btn icone-mobile" aria-label="Inscription" title="Inscription" onClick={() => setMode("inscription")}>{contenu(UserPlus, "Inscription")}</button>
                    </>}
            </nav>
            <AuthModal mode={mode} setMode={setMode} onOk={() => navigate("/app")} />
        </header>
    );
}
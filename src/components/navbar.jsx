import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/logo";
import AuthModal from "./AuthModal";

export default function Navbar() {
    const [mode, setMode] = useState(null);
    const navigate = useNavigate();
    const connecte = !!sessionStorage.getItem("artispro");
    return (
        <header className="barre sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur md:px-10">
            <Link to="/"><Logo /></Link>
            <nav className="ms-auto flex flex-wrap items-center justify-end gap-2 text-sm">
                <Link to="/artisans" className="px-2 font-semibold hover:text-blue-600">Artisans</Link>
                {connecte ? <Link to="/app" className="btn">Mon espace</Link> : <>
                    <button className="btn2" onClick={() => setMode("connexion")}>Connexion</button>
                    <button className="btn" onClick={() => setMode("inscription")}>Inscription</button>
                </>}
            </nav>
            <AuthModal mode={mode} setMode={setMode} onOk={() => navigate("/app")} />
        </header>
    );
}
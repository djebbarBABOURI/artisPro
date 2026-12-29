import { Link } from "react-router-dom";
import NavBar from "../components/layout/navbar";

export default function Introuvable() {
    return (
        <>
            <NavBar />
            <main className="mx-auto max-w-xl px-4 py-16 text-center">
                <p aria-hidden="true" className="text-8xl font-bold text-[#ffa800] md:text-9xl">404</p>
                <h1 className="mt-2 text-3xl font-bold">Page introuvable</h1>
                <p className="mt-3 text-gray-600">L’adresse demandée n’existe pas ou a été déplacée.</p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link to="/" className="btn grid place-items-center">Retour à l’accueil</Link>
                    <Link to="/artisans" className="btn2 grid place-items-center">Trouver un artisan</Link>
                </div>
            </main>
        </>
    );
}
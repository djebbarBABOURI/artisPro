import { useMetiers } from './metiers'
import React from 'react'
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from './navbar'
import { useApi } from './artisans'
import { Avatar } from './galerie'
import photo from '../assets/artisan.png'
import { Search, ChevronDown } from "lucide-react";

function Header() {
    const [category, setCategory] = useState("");
    const [region, setRegion] = useState("");
    const [note, setNote] = useState("");


    const navigate = useNavigate();

    const handleSearch = () => {
        const params = new URLSearchParams();
        if (category) params.append('category', category);
        if (region) params.append('region', region);
        if (note) params.append('note', note);
        navigate(`/artisans?${params.toString()}`);
    };



    const options = {
        categories: [
            { value: "", label: "Catégorie" },
            { value: "Chauffage", label: "Chauffage" },
            { value: "Plomberie", label: "Plombier" },
            { value: "Peinture", label: "Peintre" },
            { value: "Jardinage", label: "Jardinage" },
            { value: "Maçonnerie", label: "Maçonnerie" },
            { value: "Menuiserie", label: "Menuiserie" },
            { value: "Electricité", label: "Electricité" }
        ],
        regions: [
            { value: "", label: "Région" },
            { value: "Bejaia, Algerie", label: "Bejaia" },
            { value: "Oran, Algerie", label: "Oran" },
            { value: "Alger, Algerie", label: "Alger" },
            { value: "Tizi Ouzou, Algerie", label: "Tizi Ouzou" },
            { value: "Constantine, Algerie", label: "Constantine" },
            { value: "Annaba, Algerie", label: "Annaba" },
            { value: "Tlemcen, Algerie", label: "Tlemcen" }
        ],
        notes: [
            { value: "", label: "Note minimale" },
            { value: "5", label: "5 étoiles" },
            { value: "4", label: "4+ étoiles" },
            { value: "3", label: "3+ étoiles" },
        ]
    };

    const metiers = useMetiers();
    const champs = [["Catégorie", category, setCategory, [{ value: "" }, ...metiers.map((m) => ({ value: m, label: m }))]], ["Région", region, setRegion, options.regions], ["Note", note, setNote, options.notes]];
    return (
        <div>
            <Navbar />
            <section id="home-section" className="hero px-4 pb-20 pt-10 text-center md:pb-24 md:pt-14">
                <p className="pastille mb-4 bg-white">La plateforme qui relie clients et artisans</p>
                <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">Votre artisan de confiance à portée de clic !</h1>
                <p className="mx-auto mt-4 max-w-xl text-lg">Trouvez des artisans qualifiés pour tous vos travaux et recrutez des professionnels en un clic !!</p>
            </section>
            <div className="carte relative z-10 mx-4 -mt-12 max-w-4xl md:mx-auto">
                <div className="creme grid gap-3 rounded-2xl p-3 sm:grid-cols-3 lg:grid-cols-[1fr_1fr_1fr_auto]">
                    {champs.map(([titre, valeur, changer, liste]) => (
                        <label key={titre} className="px-2 text-xs font-bold uppercase text-gray-500">{titre}
                            <select className="block w-full bg-transparent py-1 text-base font-semibold normal-case text-black" value={valeur} onChange={(e) => changer(e.target.value)}>
                                {liste.map((o) => <option key={o.value} value={o.value}>{o.value ? o.label : "Selectionner"}</option>)}
                            </select>
                        </label>))}
                    <button onClick={handleSearch} className="btn flex items-center justify-center gap-2 sm:col-span-3 lg:col-span-1">
                        <Search className="h-4 w-4" />Trouver un artisan</button>
                </div>
            </div>
            <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-10 md:grid-cols-2 md:gap-10 md:pt-16">
                <img src={photo} alt="Artisan au travail" className="h-56 w-full rounded-3xl object-cover sm:h-72 md:h-96" />
                <Apercu />
            </section>
        </div>
    )
}

export default Header
function Apercu() {
    const { liste, message } = useApi("/artisans");
    return (
        <ul className="mx-auto w-full max-w-sm space-y-3">
            {message && <li className="carte">{message}</li>}
            {liste.slice(0, 3).map((a, i) => (
                <li key={a.id} className={`carte survol flex items-center gap-3 ${i === 1 ? "lg:translate-x-6" : ""}`}>
                    <Avatar nom={a.nom} id={a.avatar} />
                    <div><b data-brut>{a.nom}</b><p className="text-sm text-gray-500"><span>{a.metier}</span> · <span>{a.ville}</span></p></div>
                </li>))}
        </ul>
    );
}
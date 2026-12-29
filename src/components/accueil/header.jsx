import { useMetiers } from '../artisans/metiers'
import React from 'react'
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../layout/navbar'
import { useApi } from '../artisans/artisans'
import { Avatar } from '../artisans/galerie'
import photo from '../../assets/artisan.png'
import { Search, ChevronDown, Star } from "lucide-react";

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
                <p className="pastille mb-4 bg-white">Clients et artisans, enfin réunis</p>
                <h1 className="mx-auto max-w-3xl text-4xl font-bold md:text-5xl">Le bon artisan, au bon moment, près de chez vous !</h1>
                <p className="mx-auto mt-4 max-w-xl text-lg">Comparez des professionnels qualifiés, demandez vos devis et réservez votre intervention en quelques clics.</p>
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
            <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-2 md:py-16">
                <div className="photo-cadre min-w-0">
                    <img src={photo} alt="Artisan au travail" className="h-auto w-full rounded-3xl shadow-xl" />
                </div>
                <Apercu />
            </section>
        </div>
    )
}

export default Header
function Etoiles({ note }) {
    return (
        <span role="img" aria-label={`★ ${note} sur 5`} className="etoiles bg-white">
            {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} aria-hidden="true" style={{ animationDelay: `${n * 0.15}s` }}
                    className={`etoile size-4 ${n <= Math.round(note) ? "fill-[#ffa800] text-[#ffa800]" : "text-gray-300"}`} />))}
        </span>
    );
}

function Apercu() {
    const { liste, message } = useApi("/artisans");
    const { liste: avis } = useApi("/avis");
    return (
        <div className="scene mx-auto w-full min-w-0 max-w-md">
            <span className="bulle-deco -top-6 end-2 size-16" aria-hidden="true" />
            <span className="bulle-deco -bottom-6 start-0 size-24" aria-hidden="true" />
            <span className="bulle-deco top-1/2 -end-2 size-8" aria-hidden="true" />
            <ul className="relative space-y-6 pt-3">
                {message && <li className="carte">{message}</li>}
                {liste.slice(0, 3).map((a, i) => {
                    const dernier = avis.find((v) => v.artisan === a.nom);
                    return (
                        <li key={a.id} style={{ animationDelay: `${i * 0.15}s` }}
                            className={`carte arrive space-y-3 ${i === 1 ? "lg:ms-8" : "lg:me-8"}`}>
                            {a.note && <Etoiles note={a.note} />}
                            <div className="flex items-center gap-3">
                                <Avatar nom={a.nom} id={a.avatar} />
                                <div className="min-w-0">
                                    <b data-brut className="block truncate">{a.nom}</b>
                                    <p className="text-sm text-gray-500"><span>{a.metier}</span> · <span>{a.ville}</span></p>
                                    {!a.note && <p className="text-xs text-gray-500">Pas encore d’avis</p>}
                                </div>
                            </div>
                            {dernier && <blockquote className="bulle creme">
                                <p data-brut className="line-clamp-2 text-sm">{dernier.commentaire}</p>
                                <footer data-brut className="mt-1 text-xs font-semibold text-gray-500">{dernier.client}</footer>
                            </blockquote>}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
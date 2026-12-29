
import React from "react";
import Logo from "../components/logo";
import { Link as ScrollLink } from "react-scroll";

function Footer() {
    return (
        <footer
            id="footer"
            className="relative overflow-hidden bg-[#fbeac8] text-[#0f2340] pt-16 pb-8 max-sm:pb-24"
        >
            {/* Décoration */}
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#ffa800]/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#ffa800]/10 blur-3xl pointer-events-none" />

            <div className="relative container mx-auto px-6">

                {/* Logo et présentation */}
                <div className="flex flex-col items-center text-center mb-14">
                    <div className="mb-5">
                        <Logo />
                    </div>

                    <p className="max-w-md text-sm sm:text-base text-[#0f2340]/70 leading-relaxed">
                        ArtisPro, votre espace dédié à la découverte,
                        au partage et à la valorisation des artisans.
                    </p>
                </div>

                {/* Contenu principal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-8 max-w-5xl mx-auto">

                    {/* Contact */}
                    <div className="text-center sm:text-left">
                        <h3 className="text-lg font-bold mb-6">
                            Restons en contact
                        </h3>

                        <div className="flex flex-col gap-5 items-center sm:items-start">

                            <a
                                href="tel:0745652017"
                                className="flex items-center gap-3 text-sm text-[#0f2340]/75 hover:text-[#d88900] transition-colors"
                            >
                                <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm text-[#ffa800]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                    </svg>
                                </span>
                                0745652017
                            </a>

                            <a
                                href="mailto:contact@artispro.dz"
                                className="flex items-center gap-3 text-sm text-[#0f2340]/75 hover:text-[#d88900] transition-colors"
                            >
                                <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm text-[#ffa800]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect width="20" height="16" x="2" y="4" rx="2" />
                                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                                    </svg>
                                </span>
                                contact@artispro.dz
                            </a>

                            <div className="flex items-center gap-3 text-sm text-[#0f2340]/75">
                                <span className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm text-[#ffa800]">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                                        <circle cx="12" cy="10" r="3" />
                                    </svg>
                                </span>
                                Béjaïa, Algérie
                            </div>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div className="text-center">
                        <h3 className="text-lg font-bold mb-6">
                            Navigation
                        </h3>

                        <nav className="flex flex-col items-center gap-4">
                            {[
                                { label: "Accueil", to: "home-section" },
                                { label: "À propos", to: "about-section" },
                                { label: "Contact", to: "footer" },
                            ].map((item) => (
                                <ScrollLink
                                    key={item.to}
                                    to={item.to}
                                    smooth={true}
                                    duration={500}
                                    offset={-80}
                                    className="text-sm text-[#0f2340]/70 hover:text-[#d88900] hover:translate-x-1 transition-all cursor-pointer"
                                >
                                    {item.label}
                                </ScrollLink>
                            ))}
                        </nav>
                    </div>

                    {/* Contact administrateur */}
                    <div className="text-center sm:text-left lg:pl-10">
                        <h3 className="text-lg font-bold mb-6">
                            Besoin d'aide ?
                        </h3>

                        <p className="text-sm text-[#0f2340]/70 leading-relaxed mb-6">
                            Une question ou une suggestion ?
                            Notre équipe est à votre écoute.
                        </p>

                        <a
                            href="/contact"
                            className="inline-flex items-center justify-center gap-3 rounded-full bg-[#ffa800] text-[#0f2340] px-6 py-3 text-sm font-bold shadow-lg shadow-[#ffa800]/20 hover:bg-[#ffba33] hover:-translate-y-1 transition-all duration-300"
                        >
                            Écrire à l'administrateur
                            <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M7 17 17 7" />
                                <path d="M7 7h10v10" />
                            </svg>
                        </a>
                    </div>

                </div>

                {/* Copyright */}
                <div className="mt-16 pt-6 text-center">
                    <p className="text-xs sm:text-sm text-[#0f2340]/60">
                        © {new Date().getFullYear()} ArtisPro.{" "}
                        <span>Tous droits réservés.</span>
                    </p>

                    <p className="mt-2 text-xs text-[#0f2340]/45">
                        Fait avec passion pour valoriser les artisans.
                    </p>
                </div>

            </div>
        </footer>
    );
}

export default Footer;
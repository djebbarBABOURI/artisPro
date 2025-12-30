
import { useEffect, useState } from 'react';

import Logo from '../components/logo';
import Calendrier from '../components/calendrier';
import Artisans from "../components/artisans";
import {
    Avatar,
    PhotoProfil,
    Realisations,
    Statistiques
} from '../components/galerie';
import AuthModal from "../components/AuthModal";
import { api, MDP } from '../demo';
import { useMetiers } from "../components/metiers";
import Footer from "../components/footer";
import Header from "../components/header";
import Info from "../components/info";
import { Methode, Villes } from "../components/sections";
import TestimonialsSection from "../components/TestimonialsSection";
function Acceuil() {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);
    const [demandes, setDemandes] = useState([]);
    const [erreur, setErreur] = useState('');
    const [chargement, setChargement] = useState(true);
    const metiers = useMetiers();

    const [mode, setMode] = useState(null);

    const connexionReussie = (data) => {
        setUser(data.user);
        setMode(null);
    };
    useEffect(() => {
        const charger = async () => {
            try {
                // Connexion au compte client de démonstration
                const session = await api('/connexion', null, {
                    email: 'admin@artispro.dz',
                    mdp: MDP
                });

                setToken(session.token);
                setUser(session.user);

                // Récupération des demandes
                const resultat = await api(
                    '/demandes',
                    session.token
                );

                setDemandes(resultat);

            } catch (e) {
                setErreur(e.message);
            } finally {
                setChargement(false);
            }
        };

        charger();
    }, []);

    if (chargement) {
        return <p>Chargement de votre espace...</p>;
    }

    if (erreur) {
        return <p role="alert">{erreur}</p>;
    }

    return (
        <main className="space-y-6 p-4">
            <Header />
            <header className="flex items-center justify-between p-4">
                <Logo />

                <div className="flex gap-2">
                    <button
                        className="btn2"
                        onClick={() => setMode("connexion")}
                    >
                        Connexion
                    </button>

                    <button
                        className="btn"
                        onClick={() => setMode("inscription")}
                    >
                        Inscription
                    </button>
                </div>
            </header>

            <AuthModal
                mode={mode}
                setMode={setMode}
                onOk={connexionReussie}
            />

            <h1 className="text-2xl font-bold">
                Bienvenue {user?.nom}
            </h1>

            {/* Profil */}
            <section>
                <PhotoProfil
                    token={token}
                    user={user}
                    onMaj={(avatar) =>
                        setUser((ancien) => ({
                            ...ancien,
                            avatar
                        }))
                    }
                />

                <Avatar
                    nom={user.nom}
                    id={user.avatar}
                />
            </section>

            {/* Calendrier */}
            <Calendrier
                demandes={demandes}
                api={api}
                token={token}
            />

            {/* Espace artisan */}
            {user.role === 'artisan' && (
                <Realisations
                    api={api}
                    token={token}
                />
            )}

            {/* Espace administrateur */}
            {user.role === 'admin' && (
                <Statistiques
                    api={api}
                    token={token}
                />
            )}

            <Artisans />
            <select>
                {metiers.map((metier, index) => (
                    <option key={`${metier}-${index}`} value={metier}>
                        {metier}
                    </option>
                ))}
            </select>

            <Info />

            <Methode />

            <Artisans />

            <Villes />

            <TestimonialsSection />
            <Footer />
        </main>
    );
}

export default Acceuil;

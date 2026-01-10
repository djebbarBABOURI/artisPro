import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from '../components/navbar';
import Header from '../components/header';
import Artisans from '../components/artisans';
import Info from '../components/info';
import { Methode, Villes } from '../components/sections';
import Footer from '../components/footer';
import Tableau from '../components/tableau';
import TestimonialsSection from '../components/TestimonialsSection';
import { useApi } from "../components/artisans";
import { useState } from 'react';
import { api } from "../demo";
import { Compte, Messages, Validation } from "../components/espace";
function Acceuil() {
    const session = JSON.parse(sessionStorage.getItem("artispro") || "{}");

    const [user, setUser] = useState(session.user ?? session);
    const { liste: demandes = [] } = useApi("/demandes");
    const [filtre, setFiltre] = useState("");

    const token = session.token;
    const [version, setVersion] = useState(0);
    const aller = (vue) => {
        console.log(vue);
    };
    return (

        <div>
            <Header />
            <Tableau
                demandes={demandes}
                user={user}
                filtre={filtre}
                setFiltre={setFiltre}
                aller={aller}
                api={api}
                token={token}
            />
            {/* Mon compte */}
            <Compte
                api={api}
                token={token}
                onMaj={setUser}
                demandes={demandes}
            />

            {/* Messagerie */}
            <Messages
                api={api}
                token={token}
                version={version}
                initial={null}
            />

            {/* Validation des artisans (administrateur) */}
            <Validation
                api={api}
                token={token}
            />
            <Artisans />
            <Info />
            <Methode />
            <TestimonialsSection />
            <Villes />
            <Footer />
        </div>

    );
}



export default Acceuil;
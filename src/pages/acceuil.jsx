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
function Acceuil() {
    const { liste: demandes = [] } = useApi("/demandes");
    const [filtre, setFiltre] = useState("");

    const session = JSON.parse(sessionStorage.getItem("artispro") || "{}");
    const user = session.user ?? session;
    const token = session.token;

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
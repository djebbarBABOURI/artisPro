import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from '../components/navbar';
import Header from '../components/header';
import Artisans from '../components/artisans';
import Info from '../components/info';
import { Methode, Villes } from '../components/sections';
import Footer from '../components/footer';
import TestimonialsSection from '../components/TestimonialsSection';
function Acceuil() {

    return (

        <div>
            <Header />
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
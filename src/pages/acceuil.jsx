import Header from '../components/accueil/header';
import Artisans from '../components/artisans/artisans';
import Info from '../components/accueil/info';
import { Methode, Villes } from '../components/accueil/sections';
import Footer from '../components/layout/footer';
import TestimonialsSection from '../components/accueil/TestimonialsSection';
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
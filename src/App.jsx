import './Style/globale.css'
import { Routes, Route } from 'react-router-dom'
import Acceuil from './pages/acceuil'
import Recherche from './pages/recherche'
import Application from './pages/app'
import MotDePasse from "./pages/motdepasse";
import Introuvable from "./pages/introuvable";
import Contact from './pages/contact'
import Aide from './pages/aide'
function App() {
    return (
        <Routes>
            <Route path="/" element={<Acceuil />} />
            <Route path="/artisans" element={<Recherche />} />
            <Route path="/mot-de-passe" element={<MotDePasse />} />
            <Route path="/app" element={<Application />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/aide" element={<Aide />} />
            <Route path="*" element={<Introuvable />} />
        </Routes>
    )
}

export default App
import './Style/globale.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import Acceuil from './pages/acceuil'
import Recherche from './pages/recherche'
import Application from './pages/app'
import MotDePasse from "./pages/motdepasse";
function App() {
    return (
        <Routes>
            <Route path="/" element={<Acceuil />} />
            <Route path="/artisans" element={<Recherche />} />
            <Route path="/mot-de-passe" element={<MotDePasse />} />
            <Route path="/app" element={<Application />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
    )
}

export default App
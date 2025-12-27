import './Style/globale.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import Acceuil from './pages/acceuil'

function App() {
    return (
        <Routes>
            <Route path="/" element={<Acceuil />} />
        </Routes>
    )
}

export default App
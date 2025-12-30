import './Style/globale.css'
import { Routes, Route, Navigate, BrowserRouter } from 'react-router-dom'
import Acceuil from './pages/acceuil'
import Navbar from "./components/navbar";
function App() {
    return (
        <>
            <Navbar />
            <Routes>
                <Route path="/" element={<Acceuil />} />
            </Routes>
        </>
    )
}

export default App
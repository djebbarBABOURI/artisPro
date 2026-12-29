import clair from "../../assets/artispro.png";
import sombre from "../../assets/artispro-sombre.png";

// fonceToujours : pour un fond bleu nuit, quel que soit le thème
export default function Logo({ className = "h-12", fonceToujours = false }) {
    if (fonceToujours) return <img src={sombre} alt="ArtisPro, accueil" className={`w-auto ${className}`} />;
    return <><img src={clair} alt="ArtisPro, accueil" className={`logo-clair w-auto ${className}`} /><img src={sombre} alt="ArtisPro, accueil" className={`logo-sombre w-auto ${className}`} /></>;
}
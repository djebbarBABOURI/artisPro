import { Link } from "react-router-dom";
import { Bell, CalendarDays, ChartColumn, ClipboardList, LayoutDashboard, LogOut, Menu, MessageCircle, Users, X, LifeBuoy } from "lucide-react";
import Logo from "./logo";
import { Avatar } from "../artisans/galerie";
import logoCourt from "../../assets/artispro-sombreShort.png";

const LIENS = [
    ["tableau", "Tableau de bord", LayoutDashboard],
    ["demandes", "Demandes", ClipboardList],
    ["calendrier", "Calendrier", CalendarDays],
    ["messages", "Messages", MessageCircle],
    ["notifications", "Notifications", Bell],
];
const LIENS_ADMIN = [["artisans", "Comptes", Users], ["stats", "Statistiques", ChartColumn], ["support", "Support", LifeBuoy]];

export default function MenuLateral({ session, avatar, vue, ouvert, basculer, choisir, deconnecter, compteurs = {} }) {
    const reduit = !!session && !ouvert;
    const liens = session?.user.role === "admin" ? [...LIENS, ...LIENS_ADMIN] : LIENS;
    const Burger = ouvert ? X : Menu;
    const classe = (cle) => `menu-btn ${vue === cle ? "actif" : ""}`;

    return (
        <aside className={`menu ${reduit ? "menu-reduit" : ""}`}>
            <div className="menu-tete">
                {session && <button type="button" className="menu-btn" onClick={basculer} aria-label="Menu" aria-expanded={ouvert} aria-controls="menu-liens">
                    <Burger size={22} />
                </button>}
                <Link to="/">
                    {reduit
                        ? <><img src={logoCourt} alt="ArtisPro, accueil" className="logo-court" /><Logo fonceToujours className="logo-long h-10" /></>
                        : <Logo fonceToujours className="h-10" />}
                </Link>
            </div>

            {session && <>
                <nav id="menu-liens" className="menu-liens">
                    {liens.map(([cle, nom, Icone]) => (
                        <button key={cle} type="button" title={nom} className={classe(cle)} aria-current={vue === cle ? "page" : undefined} onClick={() => choisir(cle)}>
                            <Icone size={20} />
                            <span className="menu-texte">{nom}</span>
                            {compteurs[cle] > 0 && <span className="menu-nb">{compteurs[cle]}</span>}
                        </button>
                    ))}
                </nav>

                <div className="menu-compte">
                    <button type="button" title="Mon compte" className={classe("compte")} aria-current={vue === "compte" ? "page" : undefined} onClick={() => choisir("compte")}>
                        <Avatar nom={session.user.nom} id={avatar} className="size-10" />
                        <span className="menu-texte min-w-0">
                            <b className="block text-[#ffa800]">Mon compte</b>
                            <span data-brut className="block truncate text-sm text-white">{session.user.nom}</span>
                        </span>
                    </button>
                    <button type="button" title="Se déconnecter" className="menu-btn menu-sortie" onClick={deconnecter}>
                        <LogOut size={20} />
                        <span className="menu-texte">Se déconnecter</span>
                    </button>
                </div>
            </>}
        </aside>
    );
}
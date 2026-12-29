import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock, FileText, MessageCircle, Siren, Star, UserCog, Users, Wallet } from "lucide-react";
import { locale } from "../../lib/i18n";

const STATUTS = [["nouvelle", "En attente d’un devis", Clock, "#4c6fd1"], ["devis", "Devis reçu", FileText, "#ffa800"], ["acceptee", "Rendez-vous fixé", CalendarDays, "#ff7a00"], ["terminee", "Terminée", CheckCircle2, "#1f9d63"]];

export default function Tableau({ demandes: toutes = [], user, filtre, setFiltre, aller, api, token }) {
    const role = user?.role;
    const [attente, setAttente] = useState(0);
    useEffect(() => { if (role === "admin") api("/admin/artisans", token).then((l) => setAttente(l.filter((a) => !a.actif && !a.bloque).length)).catch(() => { }); }, [role, token]);
    const demandes = toutes.filter((d) => !["prise", "annulee"].includes(d.statut));
    const compte = (s) => demandes.filter((d) => d.statut === s).length;
    const notes = demandes.filter((d) => d.note);
    const total = demandes.filter((d) => d.statut === "terminee").reduce((s, d) => s + (d.prix ?? 0), 0);
    let debut = 0;
    const parts = STATUTS.map(([cle, , , couleur]) => { const fin = debut + (100 * compte(cle)) / (demandes.length || 1); const p = `${couleur} ${debut}% ${fin}%`; debut = fin; return p; });
    const rdvs = demandes.filter((d) => d.statut === "acceptee" && d.rdv).sort((a, b) => a.rdv.localeCompare(b.rdv)).slice(0, 4);
    const chiffres = [
        [Siren, "Urgences en cours", demandes.filter((d) => d.urgence === "urgent" && d.statut !== "terminee").length],
        [Wallet, role === "client" ? "Total dépensé" : "Montant des travaux terminés", `${total.toLocaleString(locale())} DA`],
        [Star, "Note moyenne", notes.length ? `${(notes.reduce((s, d) => s + d.note, 0) / notes.length).toFixed(1)} / 5` : "Aucune"],
        ...(role === "admin" ? [[Users, "Comptes à valider", attente]] : []),
    ];
    const actions = [["messages", "Messages", MessageCircle], ["calendrier", "Calendrier", CalendarDays], ["compte", "Mon compte", UserCog], ...(role === "admin" ? [["artisans", "Comptes", Users]] : [])];
    return (
        <section id="apercu" className="space-y-5">
            <div className="hero flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6">
                <div><h1 className="text-3xl font-bold"><span>Bonjour</span> <span data-brut>{user.nom.split(" ")[0]}</span></h1><p>{new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</p></div>
                <div className="flex flex-wrap gap-2">{actions.map(([vue, nom, Icone]) => <button key={vue} className="btn2 flex items-center gap-2" onClick={() => aller(vue)}><Icone className="size-4" /><span>{nom}</span></button>)}</div>
            </div>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{STATUTS.map(([cle, nom, Icone, couleur]) => (
                <button key={cle} aria-pressed={filtre === cle} onClick={() => setFiltre(filtre === cle ? "" : cle)} className={`carte survol text-start ${filtre === cle ? "ring-2 ring-[#ffa800]" : ""}`}>
                    <span className="mb-3 grid size-11 place-items-center rounded-2xl text-white" style={{ background: couleur }}><Icone className="size-5" /></span>
                    <span className="block text-4xl font-bold">{compte(cle)}</span><span className="text-sm text-gray-600">{nom}</span>
                </button>))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
                <div className="carte flex items-center gap-5">
                    <div role="img" aria-label="Répartition des demandes" className="grid size-32 shrink-0 place-items-center rounded-full" style={{ background: demandes.length ? `conic-gradient(${parts.join()})` : "#fbeac8" }}>
                        <span className="rond grid size-20 place-items-center rounded-full bg-white text-2xl font-bold">{demandes.length}</span>
                    </div>
                    <ul className="space-y-1 text-sm">{STATUTS.map(([cle, nom, , couleur]) => <li key={cle} className="flex items-center gap-2"><i className="size-3 rounded-full" style={{ background: couleur }} /><span>{nom}</span></li>)}</ul>
                </div>
                <dl className="carte space-y-3">{chiffres.map(([Icone, nom, v]) => (
                    <div key={nom} className="flex items-center gap-3"><span className="creme grid size-10 place-items-center rounded-xl"><Icone className="size-5" /></span><dt className="me-auto text-sm">{nom}</dt><dd className="font-bold">{v}</dd></div>))}
                </dl>
                <div className="carte">
                    <h2 className="mb-2 font-bold">Prochains rendez-vous</h2>
                    {!rdvs.length && <p className="text-sm text-gray-500">Aucun rendez-vous prévu.</p>}
                    <ul className="space-y-2">{rdvs.map((d) => <li key={d.id} className="creme rounded-xl p-2 text-sm"><b dir="ltr">{d.rdv.replace("T", " · ")}</b><span className="block"><span>{d.metier}</span>, <span>{d.ville}</span></span></li>)}</ul>
                </div>
            </div>
        </section>
    );
}
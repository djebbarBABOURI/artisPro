import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Check, Copy, FileText, Mail, RotateCcw, Send, Trash2, UserRound } from "lucide-react";
import Navbar from "../components/layout/navbar";
import artisan from "../assets/artisan.png";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const CLE = "artispro-aide";
const SUJETS = [
    ["Demandes", FileText, ["Comment créer une demande ?", "Comment annuler une demande ?", "Comment choisir un devis ?"]],
    ["Rendez-vous", CalendarDays, ["Comment fixer un rendez-vous ?", "Que se passe-t-il si l’artisan annule ?"]],
    ["Mon compte", UserRound, ["Comment m’inscrire ?", "J’ai oublié mon mot de passe", "Comment modifier mon profil ?"]],
    ["Contact", Mail, ["Comment contacter l’administrateur ?", "Comment suivre la réponse à mon message ?"]],
];

function lire() {
    try { return JSON.parse(sessionStorage.getItem(CLE)) ?? []; } catch { return []; }
}

// Les adresses du site citées dans une réponse deviennent des liens
const avecLiens = (texte) => texte.split(/(\/(?:mot-de-passe|artisans|contact|app)\b)/).map((m, i) =>
    i % 2 ? <Link key={i} to={m} className="font-semibold underline">{m}</Link> : m);

export default function Aide() {
    const [echanges, setEchanges] = useState(lire);
    const [saisie, setSaisie] = useState("");
    const [enCours, setEnCours] = useState("");
    const [erreur, setErreur] = useState(null);
    const [sujet, setSujet] = useState(0);
    const [copie, setCopie] = useState(null);
    const fil = useRef(null);
    const version = useRef(0); // ignore la réponse d'une conversation effacée

    useEffect(() => { try { sessionStorage.setItem(CLE, JSON.stringify(echanges)); } catch { /* stockage indisponible */ } }, [echanges]);
    useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight, behavior: "smooth" }); }, [echanges, enCours, erreur]);

    async function demander(texte) {
        const question = texte.trim();
        if (question.length < 2 || enCours) return;
        const v = version.current;
        setEnCours(question);
        // sur mobile, la conversation est sous les sujets : on l’amène à l’écran
        if (window.innerWidth < 1024) fil.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        setErreur(null);
        setSaisie("");
        try {
            const r = await fetch(`${API}/aide`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    question,
                    historique: echanges.slice(-3).map((x) => ({ question: x.question, reponse: x.reponse.slice(0, 2000) })),
                }),
            });
            const d = await r.json();
            if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Question non valide.");
            if (v === version.current) setEchanges((l) => [...l, { ...d, question }]);
        } catch (x) {
            if (v === version.current) setErreur({ question, texte: x instanceof TypeError ? "Le serveur ne répond pas." : x.message });
        } finally {
            if (v === version.current) setEnCours("");
        }
    }

    function effacer() {
        version.current += 1;
        setEchanges([]);
        setEnCours("");
        setErreur(null);
    }

    async function copier(texte, i) {
        try {
            await navigator.clipboard.writeText(texte);
            setCopie(i);
            setTimeout(() => setCopie(null), 1500);
        } catch { /* presse-papiers refusé */ }
    }

    const moi = (texte) => (
        <p data-brut dir="auto" className="ms-auto w-fit max-w-[85%] break-words rounded-2xl rounded-ee-sm bg-[#ffa800] px-4 py-2 font-semibold text-[#0f2340]">{texte}</p>
    );

    return (
        <>
            <Navbar />
            <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-24 pt-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <aside className="space-y-5">
                    <div className="hidden pb-2 lg:block">
                        <div className="photo-cadre">
                            <img src={artisan} alt="Artisan ArtisPro" className="mx-auto h-56 w-full object-contain object-bottom" />
                        </div>
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold">Comment vous aider ?</h1>
                        <p className="mt-1 text-gray-600">Choisissez un sujet ou posez votre question.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {SUJETS.map((s, i) => {
                            const [nom, Icone] = s;
                            return <button key={nom} type="button" aria-pressed={sujet === i} onClick={() => setSujet(i)}
                                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${sujet === i ? "border-[#ffa800] bg-[#ffa800] text-[#0f2340]" : "border-gray-200"}`}>
                                <Icone size={18} aria-hidden="true" /><span>{nom}</span>
                            </button>;
                        })}
                    </div>
                    <ul className="space-y-2">
                        {SUJETS[sujet][2].map((q) => (
                            <li key={q}>
                                <button type="button" className="carte w-full text-start text-sm hover:border-[#ffa800] disabled:opacity-50"
                                    disabled={!!enCours} onClick={(e) => demander(e.currentTarget.textContent)}>{q}</button>
                            </li>
                        ))}
                    </ul>
                </aside>

                <section aria-label="Conversation" className="carte flex h-[70dvh] min-h-[28rem] flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
                        <h2 className="text-lg font-bold">Aide ArtisPro</h2>
                        <button type="button" className="btn2 flex items-center gap-2 text-sm" onClick={effacer}
                            disabled={!echanges.length && !enCours && !erreur}>
                            <Trash2 size={16} aria-hidden="true" /><span>Nouvelle conversation</span>
                        </button>
                    </div>

                    <div ref={fil} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto pe-1">
                        {!echanges.length && !enCours && !erreur && (
                            <div className="grid h-full place-content-center gap-2 text-center">
                                <img src={artisan} alt="" className="mx-auto h-32 object-contain lg:hidden" />
                                <p className="text-xl font-bold">Bonjour !</p>
                                <p className="text-gray-600">Je réponds à partir de la documentation d’ArtisPro.</p>
                            </div>
                        )}
                        {echanges.map((x, i) => (
                            <div key={i} className="space-y-2">
                                {moi(x.question)}
                                <div className="w-fit max-w-[92%] space-y-2 rounded-2xl rounded-es-sm border border-gray-200 px-4 py-3">
                                    <p data-brut dir="auto" className="whitespace-pre-wrap break-words">{avecLiens(x.reponse)}</p>
                                    {x.sources.map((s) => (
                                        <details key={s.numero} className="text-sm">
                                            <summary data-brut className="cursor-pointer font-semibold text-gray-600">[{s.numero}] {s.titre}</summary>
                                            <p data-brut dir="auto" className="mt-1 whitespace-pre-wrap border-s-4 border-[#ffa800] ps-3">{s.texte}</p>
                                        </details>
                                    ))}
                                    <button type="button" className="flex items-center gap-1 text-xs text-gray-600" onClick={() => copier(x.reponse, i)}>
                                        {copie === i ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                                        <span>{copie === i ? "Copié" : "Copier"}</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                        {enCours && <>{moi(enCours)}<p className="animate-pulse text-gray-600">Recherche dans la documentation…</p></>}
                        {erreur && <>
                            {moi(erreur.question)}
                            <div role="alert" className="space-y-2">
                                <p>{erreur.texte}</p>
                                <button type="button" className="btn2 flex items-center gap-2 text-sm" onClick={() => demander(erreur.question)}>
                                    <RotateCcw size={16} aria-hidden="true" /><span>Réessayer</span>
                                </button>
                            </div>
                        </>}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); demander(saisie); }} className="flex items-end gap-2">
                        <textarea dir="auto" rows="2" maxLength={500} value={saisie} onChange={(e) => setSaisie(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); demander(saisie); } }}
                            className="champ min-w-0 flex-1 resize-none" aria-label="Votre question" placeholder="Écrivez votre question" />
                        <button className="btn flex items-center gap-2" disabled={saisie.trim().length < 2 || !!enCours}>
                            <Send size={18} aria-hidden="true" /><span className="hidden sm:inline">Envoyer</span>
                        </button>
                    </form>
                </section>
            </main>
        </>
    );
}
import { useEffect, useRef, useState } from "react";

const OUTILS = {
    diagnostiquer_probleme: "Diagnostic de la panne",
    chercher_artisans: "Recherche d’artisans",
    mes_demandes: "Consultation de vos demandes",
    creer_demande: "Préparation de la demande",
};
const STATUT = { nouvelle: "En attente d’un devis", devis: "Devis reçu", acceptee: "Rendez-vous fixé", terminee: "Terminée", prise: "Déjà prise", annulee: "Annulée" };
const bouton = "rounded-md bg-[#ffa800] px-4 py-2 text-white disabled:opacity-50";

function Proposition({ p, decider }) {
    const { texte, ville, metier } = p.arguments;
    return (
        <div className="space-y-2 rounded-lg border-2 border-[#ffa800] p-3">
            <p className="font-semibold">Demande à confirmer</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                <dt className="text-gray-600">Métier</dt><dd>{metier}</dd>
                <dt className="text-gray-600">Ville</dt><dd>{ville}</dd>
                <dt className="text-gray-600">Description</dt><dd className="break-words">{texte}</dd>
            </dl>
            {p.etat ? <p className="text-sm font-semibold">{p.etat}</p> : <>
                <div className="flex gap-2">
                    <button type="button" className={bouton} disabled={p.enCours} onClick={() => decider(p, "confirmer")}>Confirmer</button>
                    <button type="button" className="rounded-md border border-gray-300 px-4 py-2 disabled:opacity-50" disabled={p.enCours} onClick={() => decider(p, "annuler")}>Annuler</button>
                </div>
                <p className="text-xs text-gray-500">Valable 10 minutes.</p>
            </>}
        </div>
    );
}

function Element({ e, decider }) {
    switch (e.type) {
        case "moi": return <p className="ml-auto w-fit max-w-[85%] break-words rounded-lg bg-[#ffa800] px-3 py-2 text-white">{e.texte}</p>;
        case "texte": return <p className="w-fit max-w-[85%] whitespace-pre-line break-words rounded-lg bg-gray-100 px-3 py-2">{e.texte}</p>;
        case "outil": return <p className="text-xs text-gray-500">Outil utilisé : {OUTILS[e.nom] ?? e.nom}</p>;
        case "alerte": return <p role="alert" className="font-semibold text-red-700">{e.texte}</p>;
        case "erreur": return <p role="alert" className="text-red-700">{e.texte}</p>;
        case "diagnostic": return e.metier
            ? <p className="rounded-lg border p-3 text-sm">Métier probable : <b>{e.metier}</b>, {e.urgence} (confiance {Math.round(e.confiance * 100)} %)</p>
            : null;
        case "artisans": return (
            <ul className="divide-y rounded-lg border">
                {e.liste.length === 0 && <li className="p-3 text-sm">Aucun artisan trouvé.</li>}
                {e.liste.map((a, i) => <li key={i} className="flex flex-wrap justify-between gap-2 p-3 text-sm">
                    <span className="font-semibold">{a.nom}</span>
                    <span>{a.metier}, {a.ville || "ville non précisée"}</span>
                    <span>{a.note ? `${a.note}/5` : "Pas encore noté"}</span>
                </li>)}
            </ul>);
        case "demandes": return (
            <ul className="divide-y rounded-lg border">
                {e.liste.map((d) => <li key={d.id} className="p-3 text-sm">
                    <p className="font-semibold">{d.metier}, {d.ville}. {STATUT[d.statut]}</p>
                    <p className="break-words">{d.texte}</p>
                    {d.prix && <p>Devis : {d.prix} DA. {d.detail}</p>}
                    {d.rdv && <p>Rendez-vous : {d.rdv.replace("T", " à ")}</p>}
                </li>)}
            </ul>);
        case "proposition": return <Proposition p={e} decider={decider} />;
        default: return null;
    }
}

export default function Assistant({ token, urlApi, api }) {
    const [elements, setElements] = useState([]);
    const [saisie, setSaisie] = useState("");
    const [connecte, setConnecte] = useState(false);
    const [attente, setAttente] = useState(false);
    const [probleme, setProbleme] = useState(null);
    const [essai, setEssai] = useState(0);
    const [prompts, setPrompts] = useState([]);
    useEffect(() => { fetch(`${urlApi}/assistant/prompts`).then((r) => r.json()).then(setPrompts).catch(() => { }); }, [urlApi]);
    const ws = useRef(null);
    const fil = useRef(null);
    const ajouter = (e) => setElements((l) => [...l, e]);
    const verifier = () => api("/chat/etat", token).then((r) => setProbleme(r.probleme)).catch((e) => setProbleme(e.message));

    useEffect(() => {
        const s = new WebSocket(`${urlApi.replace("http", "ws")}/ws/chat`);
        ws.current = s;
        s.onopen = () => s.send(JSON.stringify({ token }));
        s.onclose = () => { if (ws.current === s) { setConnecte(false); setAttente(false); } };
        s.onmessage = ({ data }) => {
            const m = JSON.parse(data);
            if (m.type === "pret") setConnecte(true);
            else if (m.type === "fin") setAttente(false);
            else if (m.type === "refus") ajouter({ type: "erreur", texte: m.texte });
            else if (m.type === "texte") setElements((l) => {
                const dernier = l.at(-1);
                return dernier?.type === "texte"
                    ? [...l.slice(0, -1), { ...dernier, texte: dernier.texte + m.delta }]
                    : [...l, { type: "texte", texte: m.delta.trimStart() }];
            });
            else ajouter(m);
        };
        return () => { ws.current = null; s.close(); };
    }, [token, urlApi, essai]);

    useEffect(() => { verifier(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { fil.current?.scrollTo({ top: fil.current.scrollHeight }); }, [elements, attente]);

    const envoyer = (e) => {
        e.preventDefault();
        const texte = saisie.trim();
        if (!texte || !connecte || attente) return;
        ajouter({ type: "moi", texte });
        ws.current.send(JSON.stringify({ texte }));
        setSaisie("");
        setAttente(true);
        if (probleme) verifier();
    };

    const decider = async (p, choix) => {
        const marquer = (ajout) => setElements((l) => l.map((e) => (e.id === p.id ? { ...e, ...ajout } : e)));
        marquer({ enCours: true });
        try {
            await api(`/chat/actions/${p.id}/${choix}`, token, null, "POST");
            marquer({ etat: choix === "confirmer" ? "Demande envoyée aux artisans." : "Proposition annulée." });
        } catch (e) {
            marquer({ etat: e.message });
        }
    };

    return (
        <section aria-label="Assistant" className="space-y-3 rounded-lg border bg-white p-4 sans-barre">
            <h2 className="text-lg font-semibold">Assistant ArtisPro</h2>
            {probleme && <p role="alert" className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">{probleme} <button type="button" className="underline" onClick={verifier}>Vérifier à nouveau</button></p>}
            <div ref={fil} className="max-h-96 space-y-2 overflow-y-auto" aria-live="polite">
                {elements.length === 0 && <p className="text-sm text-gray-600">Décrivez une panne, cherchez un artisan ou demandez où en sont vos demandes.</p>}
                {elements.map((e, i) => <Element key={e.id ?? i} e={e} decider={decider} />)}
                {attente && <p className="animate-pulse text-sm text-gray-500">L’assistant réfléchit…</p>}
            </div>
            {prompts.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="Exemples à utiliser">{prompts.map((p) =>
                <li key={p.nom}><button type="button" className="pastille creme" title={p.texte} onClick={() => setSaisie(p.texte)}>{p.titre}<span data-brut className="block text-xs font-normal">{p.texte}</span></button></li>)}
            </ul>}
            <form onSubmit={envoyer} className="flex gap-2">
                <input value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={1000} aria-label="Votre message"
                    placeholder="Écrivez à l’assistant" className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white p-2" />
                <button className={bouton} disabled={!connecte || attente || !saisie.trim()}>Envoyer</button>
            </form>
            {!connecte && <p className="text-sm text-gray-600">Assistant déconnecté. <button type="button" className="underline" onClick={() => setEssai((n) => n + 1)}>Reconnecter</button></p>}
        </section>
    );
}
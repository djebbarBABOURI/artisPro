import { useEffect, useState } from "react";
import Pagine from "../ui/pages";
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export function Vignettes({ photos = [], retirer }) {
    return (
        <Pagine items={photos} parPage={8}>{(visibles) => <ul className="grid grid-cols-4 gap-2">{visibles.map((p) => (
            <li key={p.id}>
                <a href={`${API}/photos/${p.id}`} target="_blank" rel="noreferrer"><img src={`${API}/photos/${p.id}`} alt={p.titre || "Réalisation"} title={p.titre} loading="lazy" className="aspect-square w-full rounded-lg object-cover" /></a>
                {retirer && <button className="text-sm text-red-700 underline" onClick={() => retirer(p.id)}>Supprimer</button>}
            </li>
        ))}</ul>}</Pagine>
    );
}

export function Realisations({ api, token }) {
    const [photos, setPhotos] = useState([]);
    const [info, setInfo] = useState("");
    const charger = () => api("/moi/photos", token).then(setPhotos).catch((e) => setInfo(e.message));
    useEffect(() => { charger(); }, [token]);
    const envoyer = async (e) => {
        e.preventDefault();
        const f = e.target;
        setInfo("Envoi…");
        try {
            const r = await fetch(`${API}/photos?titre=${encodeURIComponent(f.titre.value)}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: f.photo.files[0] });
            if (!r.ok) throw new Error((await r.json()).detail);
            f.reset(); setInfo("Photo ajoutée."); charger();
        } catch (err) { setInfo(err.message); }
    };
    return (
        <section className="carte mt-4 max-w-xl space-y-3">
            <h2 className="text-xl font-bold">Mes réalisations</h2>
            <Vignettes photos={photos} retirer={(id) => window.confirm("Supprimer cette photo ?") && api(`/photos/${id}`, token, null, "DELETE").then(charger).catch((e) => setInfo(e.message))} />
            <form className="space-y-2" onSubmit={envoyer}>
                <input className="champ" name="titre" maxLength="80" placeholder="Titre de la réalisation" aria-label="Titre" />
                <input className="champ" name="photo" type="file" accept="image/jpeg,image/png,image/webp" required aria-label="Photo (2 Mo maximum)" />
                <button className="btn">Ajouter la photo</button>
            </form>
            <p role="status">{info}</p>
        </section>
    );
}

export function Statistiques({ api, token }) {
    const [stats, setStats] = useState(null);
    const [erreur, setErreur] = useState("");
    useEffect(() => { api("/admin/stats", token).then(setStats).catch((e) => setErreur(e.message)); }, [token]);
    if (!stats) return <p>{erreur || "Chargement…"}</p>;
    return (
        <section className="space-y-4">
            <h1 className="text-2xl font-bold">Statistiques</h1>
            <div className="grid gap-4 md:grid-cols-2">{Object.entries(stats).map(([titre, lignes]) => {
                const max = Math.max(1, ...lignes.map((l) => l.total));
                return (
                    <div key={titre} className="carte space-y-2">
                        <h2 className="font-bold">{titre}</h2>
                        {!lignes.length && <p>Pas encore de données.</p>}
                        {lignes.map((l) => (
                            <div key={l.nom} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-2 text-sm">
                                <span className="truncate">{l.nom}</span>
                                <span className="h-3 rounded-full bg-[#ffa800]" style={{ width: `${(100 * l.total) / max}%` }} />
                                <b>{l.total}</b>
                            </div>))}
                    </div>);
            })}</div>
        </section>
    );
}

export function Avatar({ nom, id, className = "size-14" }) {
    return id
        ? <img src={`${API}/avatars/${id}`} alt="" className={`anneau shrink-0 rounded-full object-cover ${className}`} />
        : <span data-brut className={`anneau avatar grid shrink-0 place-items-center rounded-full font-bold ${className}`}>{nom.split(" ").map((m) => m[0]).join("").slice(0, 2)}</span>;
}

export function PhotoProfil({ token, user, onMaj }) {
    const [info, setInfo] = useState("");
    const choisir = async (e) => {
        const fichier = e.target.files[0];
        if (!fichier) return;
        try {
            const r = await fetch(`${API}/moi/photo`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fichier });
            const corps = await r.json();
            if (!r.ok) throw new Error(corps.detail);
            onMaj(corps.avatar); setInfo("Photo ajoutée.");
        } catch (err) { setInfo(err.message); }
    };
    return (
        <div className="carte mb-4 flex max-w-xl items-center gap-4">
            <Avatar nom={user.nom} id={user.avatar} className="size-24 text-2xl" />
            <div><label className="btn2 inline-block cursor-pointer">Changer ma photo<input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp" onChange={choisir} /></label>
                <p role="status" className="mt-1 text-sm">{info}</p></div>
        </div>
    );
}
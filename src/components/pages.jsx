export default function Pages({ page, total, changer }) {
    if (total < 2) return null;
    return (
        <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
            <button className="btn2" disabled={page === 0} onClick={() => changer(page - 1)}>Précédent</button>
            <span dir="ltr">{page + 1} / {total}</span>
            <button className="btn2" disabled={page >= total - 1} onClick={() => changer(page + 1)}>Suivant</button>
        </nav>
    );
}
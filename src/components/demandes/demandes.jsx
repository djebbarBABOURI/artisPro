// Page « Demandes » : aide, assistant, réservation, nouvelle demande et suivi.
export default function EspaceDemandes({ cache, guide, outils, suivi }) {
    return (
        <div hidden={cache} className="space-y-6">
            <h1 className="text-3xl font-bold">Demandes</h1>
            {guide}
            <div className={outils ? "grid items-start gap-6 xl:grid-cols-2" : ""}>{outils}{suivi}</div>
        </div>
    );
}
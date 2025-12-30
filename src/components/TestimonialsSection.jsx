import { useApi } from "./artisans";

export default function TestimonialsSection() {
    const { liste } = useApi("/avis");
    if (!liste.length) return null;
    return (
        <section className="mx-auto max-w-6xl px-4 py-12">
            <h2 className="mb-6 text-3xl font-bold">Avis des clients</h2>
            <ul className="grid gap-4 md:grid-cols-3">{liste.map((a) => (
                <li key={a.id} className="carte space-y-2">
                    <p aria-label={`${a.note} sur 5`} className="text-[#b77400]">{"★".repeat(a.note)}</p>
                    <p data-brut className="break-words">{a.commentaire}</p>
                    <p className="text-sm text-gray-600">{a.client.split(" ")[0]}, à propos de {a.artisan}</p>
                </li>))}
            </ul>
        </section>
    );
}
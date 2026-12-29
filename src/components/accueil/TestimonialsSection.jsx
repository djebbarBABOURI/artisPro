import { useApi } from "../artisans/artisans";
import Pagine, { useParPage } from "../ui/pages";

export default function TestimonialsSection() {
    const { liste } = useApi("/avis");
    const parPage = useParPage(1, 2, 3);
    if (!liste.length) return null;
    return (
        <section className="mx-auto max-w-6xl px-4 py-12">
            <h2 className="mb-6 text-3xl font-bold">Avis des clients</h2>
            <Pagine items={liste} parPage={parPage}>
                {(visibles) => <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibles.map((a) => (

                    <li key={a.id} className="carte space-y-2">
                        <p aria-label={`${a.note} sur 5`} className="text-[#b77400]">{"★".repeat(a.note)}</p>
                        <p data-brut className="break-words">{a.commentaire}</p>
                        <p className="text-sm text-gray-600">{a.client.split(" ")[0]}, à propos de {a.artisan}</p>
                    </li>))}
                </ul>
                }
            </Pagine>
        </section>
    );
}
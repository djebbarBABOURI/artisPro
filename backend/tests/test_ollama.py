import asyncio
import app.chat.llm as llm
import app.core.config as config


async def main():
    probleme = await llm.etat()

    if probleme:
        print("ERREUR :", probleme)
    else:
        print("Connexion Ollama réussie !")
        print("Modèle :", config.OLLAMA_MODEL)

        texte, appels = await llm.discuter(
            [
                {
                    "role": "user",
                    "content": "Bonjour, présente ArtisPro."
                }
            ],
            []
        )

        print("Réponse :", texte)


asyncio.run(main())
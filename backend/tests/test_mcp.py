import asyncio
import app.chat.mcp_client as mcp_client


async def main():
    async with mcp_client.ouvrir("essai-sans-compte") as mcp:
        outils = await mcp.lister()

        print("\nOutils MCP disponibles :")

        for nom, outil in outils.items():
            print("-", nom, ":", outil.description)


if __name__ == "__main__":
    asyncio.run(main())
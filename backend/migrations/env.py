from alembic import context

import app.core.db as db


def lancer():
    with db.moteur().connect() as connexion:
        context.configure(connection=connexion, target_metadata=db.Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


lancer()
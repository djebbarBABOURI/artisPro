from alembic import context

import db


def lancer():
    with db.moteur().connect() as connexion:
        context.configure(connection=connexion, target_metadata=db.Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


lancer()
"""The FastAPI app: routers under /api and a start-up that seeds an empty database."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from accountable.db.engine import create_tables, is_fresh, make_engine
from accountable.routers import activities, contacts, dashboard, deals, organizations, pipeline
from accountable.rules.stages import RuleViolation
from accountable.seed.loader import load


def create_app(db_path: Path | None = None, seed: bool = True) -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = make_engine(db_path)
        fresh = is_fresh(engine)
        create_tables(engine)
        if fresh and seed:
            load(engine)  # R-22
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)

    @app.exception_handler(RuleViolation)
    async def rule_violation(_request: Request, error: RuleViolation):
        detail = [
            {"loc": [error.where, error.field], "msg": error.message, "type": "rule_violation"}
        ]
        return JSONResponse(status_code=422, content={"detail": detail})

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    for module in (organizations, contacts, deals, activities, pipeline, dashboard):
        app.include_router(module.router, prefix="/api")
    return app


app = create_app()

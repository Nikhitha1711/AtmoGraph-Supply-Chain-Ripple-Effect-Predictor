"""Read-only HTTP API for the Week 1 dashboard."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from neo4j.exceptions import DriverError, Neo4jError

from .database import configure, database_name, open_driver, read_network
from .network import Network, load_sample


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.source = configure()
    app.state.driver = open_driver() if app.state.source == "neo4j" else None
    try:
        yield
    finally:
        if app.state.driver:
            app.state.driver.close()


app = FastAPI(title="AtmoGraph", version="0.1.0", lifespan=lifespan)


@app.get("/api/health")
def health():
    """Report API liveness and configured source. The network route reads the data."""
    return {"status": "ok", "source": app.state.source}


class NetworkResponse(Network):
    source: str


@app.get("/api/network", response_model=NetworkResponse)
def network():
    if app.state.driver is None:
        graph = load_sample()
    else:
        try:
            with app.state.driver.session(database=database_name()) as session:
                graph = session.execute_read(read_network)
        except (DriverError, Neo4jError):
            raise HTTPException(503, "Aura is unavailable. Check the instance and API configuration.") from None
    return NetworkResponse(**graph.model_dump(), source=app.state.source)

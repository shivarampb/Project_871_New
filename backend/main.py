"""
FastAPI entry point.
Maintains session_id → OrchestratorAgent map (one instance per session).
"""
from __future__ import annotations
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import documents, approval, project, settings_router, chat, export_router, review_router

# Global session store: session_id → OrchestratorAgent
SESSIONS: dict[str, object] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.sessions = SESSIONS
    yield
    SESSIONS.clear()


app = FastAPI(title="DO-178C Document Generator", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router,       prefix="/api")
app.include_router(approval.router,        prefix="/api")
app.include_router(project.router,         prefix="/api")
app.include_router(settings_router.router, prefix="/api")
app.include_router(chat.router,            prefix="/api")
app.include_router(export_router.router,   prefix="/api")
app.include_router(review_router.router,   prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok", "sessions": len(SESSIONS)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

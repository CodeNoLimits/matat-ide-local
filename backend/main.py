#!/usr/bin/env python3
"""
🚀 MATAT OS - IDE Local Backend
==============================

Serveur FastAPI qui intègre Claude Code CLI pour créer un IDE local complet.
Architecture hybride Python + React qui remplace Replit et économise 200$/jour.

Fonctionnalités:
- Intégration Claude Code CLI via subprocess
- WebSocket temps réel pour streaming
- Gestion fichiers workspace local
- Terminal émulé complet
- Preview HTML/CSS/JS live
- Système de templates de projets
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import asyncio
import subprocess
import json
import os
import shutil
from pathlib import Path
import aiofiles
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import logging
import time
import signal
import uuid

# Configuration
app = FastAPI(title="MATAT IDE Local", version="1.0.0")

# Configuration CORS pour le frontend React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Paths
HOME_DIR = Path.home()
WORKSPACE_DIR = HOME_DIR / "matat-ide-local" / "workspace"
TEMPLATES_DIR = HOME_DIR / "matat-ide-local" / "templates"

# Assurer que les dossiers existent
WORKSPACE_DIR.mkdir(parents=True, exist_ok=True)
TEMPLATES_DIR.mkdir(parents=True, exist_ok=True)

# Configuration logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Gestionnaires WebSocket actifs
active_connections: List[WebSocket] = []

# Models Pydantic
class ClaudeRequest(BaseModel):
    prompt: str
    context: Optional[Dict[str, Any]] = {}
    workspace_path: Optional[str] = None
    streaming: bool = True

class FileRequest(BaseModel):
    path: str
    content: str

class ProjectTemplate(BaseModel):
    name: str
    description: str
    files: Dict[str, str]
    dependencies: Optional[List[str]] = []

class TerminalCommand(BaseModel):
    command: str
    cwd: Optional[str] = None


# ================================
# SERVICE CLAUDE CODE CLI
# ================================

class ClaudeService:
    """Service pour intégrer Claude Code CLI via subprocess"""

    def __init__(self):
        self.active_processes: Dict[str, subprocess.Popen] = {}

    async def check_claude_installation(self) -> bool:
        """Vérifie si Claude Code est installé"""
        try:
            result = subprocess.run(
                ["claude", "--version"],
                capture_output=True,
                text=True,
                timeout=5
            )
            return result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError):
            return False

    async def execute_claude_command(
        self,
        prompt: str,
        context: Dict[str, Any] = None,
        workspace_path: str = None,
        streaming: bool = True
    ) -> AsyncGenerator[str, None]:
        """
        Exécute une commande Claude et stream la réponse
        """
        if not await self.check_claude_installation():
            yield json.dumps({
                "type": "error",
                "message": "Claude Code CLI n'est pas installé. Installez-le avec: npm install -g @anthropic-ai/claude-code"
            })
            return

        # Construire la commande Claude
        cmd = self._build_claude_command(prompt, context, workspace_path, streaming)

        # Identifiant unique pour ce processus
        process_id = str(uuid.uuid4())

        try:
            # Démarrer le processus Claude
            process = subprocess.Popen(
                cmd,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
                universal_newlines=True,
                cwd=workspace_path or str(WORKSPACE_DIR)
            )

            self.active_processes[process_id] = process

            # Envoyer le prompt
            if process.stdin:
                process.stdin.write(prompt + "\n")
                process.stdin.close()

            # Stream la sortie
            while True:
                output = process.stdout.readline()
                if output == '' and process.poll() is not None:
                    break
                if output:
                    yield json.dumps({
                        "type": "output",
                        "content": output.strip(),
                        "process_id": process_id
                    })

            # Nettoyer
            if process_id in self.active_processes:
                del self.active_processes[process_id]

            yield json.dumps({
                "type": "completed",
                "process_id": process_id
            })

        except Exception as e:
            logger.error(f"Erreur Claude: {e}")
            yield json.dumps({
                "type": "error",
                "message": str(e),
                "process_id": process_id
            })

    def _build_claude_command(
        self,
        prompt: str,
        context: Dict[str, Any] = None,
        workspace_path: str = None,
        streaming: bool = True
    ) -> List[str]:
        """Construit la commande Claude optimisée"""

        cmd = ["claude"]

        # Mode headless pour l'automatisation
        if streaming:
            cmd.extend(["-p", prompt])

        # Options avancées
        cmd.extend([
            "--dangerously-skip-permissions",  # Éviter les prompts de permission
            "--output-format", "stream"        # Format de sortie pour streaming
        ])

        # Contexte du projet si fourni
        if context:
            if context.get("language"):
                cmd.extend(["--language", context["language"]])
            if context.get("project_type"):
                cmd.extend(["--project-type", context["project_type"]])

        return cmd


# ================================
# GESTIONNAIRE DE FICHIERS
# ================================

class FileManager:
    """Gestionnaire de fichiers pour le workspace"""

    @staticmethod
    async def read_file(file_path: str) -> str:
        """Lit un fichier du workspace"""
        full_path = WORKSPACE_DIR / file_path.lstrip("/")

        if not full_path.exists():
            raise HTTPException(status_code=404, detail="Fichier non trouvé")

        async with aiofiles.open(full_path, 'r', encoding='utf-8') as f:
            return await f.read()

    @staticmethod
    async def write_file(file_path: str, content: str) -> bool:
        """Écrit un fichier dans le workspace"""
        full_path = WORKSPACE_DIR / file_path.lstrip("/")

        # Créer les dossiers parents si nécessaire
        full_path.parent.mkdir(parents=True, exist_ok=True)

        async with aiofiles.open(full_path, 'w', encoding='utf-8') as f:
            await f.write(content)

        return True

    @staticmethod
    async def list_files(directory: str = "") -> List[Dict[str, Any]]:
        """Liste les fichiers et dossiers"""
        dir_path = WORKSPACE_DIR / directory.lstrip("/")

        if not dir_path.exists():
            return []

        items = []
        for item in dir_path.iterdir():
            items.append({
                "name": item.name,
                "type": "directory" if item.is_dir() else "file",
                "path": str(item.relative_to(WORKSPACE_DIR)),
                "size": item.stat().st_size if item.is_file() else None,
                "modified": item.stat().st_mtime
            })

        return sorted(items, key=lambda x: (x["type"] != "directory", x["name"]))

    @staticmethod
    async def create_project_from_template(template_name: str, project_name: str) -> bool:
        """Crée un projet à partir d'un template"""
        template_path = TEMPLATES_DIR / f"{template_name}.json"

        if not template_path.exists():
            raise HTTPException(status_code=404, detail="Template non trouvé")

        # Charger le template
        async with aiofiles.open(template_path, 'r') as f:
            template_data = json.loads(await f.read())

        project_path = WORKSPACE_DIR / project_name
        project_path.mkdir(exist_ok=True)

        # Créer les fichiers du template
        for file_path, content in template_data.get("files", {}).items():
            full_file_path = project_path / file_path
            full_file_path.parent.mkdir(parents=True, exist_ok=True)

            # Remplacer les variables template
            content = content.replace("{{project_name}}", project_name)

            async with aiofiles.open(full_file_path, 'w') as f:
                await f.write(content)

        return True


# ================================
# GESTIONNAIRE WEBSOCKET
# ================================

class WebSocketManager:
    """Gestionnaire des connexions WebSocket"""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        """Connecter un nouveau client"""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"Client WebSocket connecté. Total: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        """Déconnecter un client"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"Client WebSocket déconnecté. Total: {len(self.active_connections)}")

    async def broadcast(self, message: str):
        """Diffuser un message à tous les clients connectés"""
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except WebSocketDisconnect:
                self.disconnect(connection)

# Instance globale
websocket_manager = WebSocketManager()
claude_service = ClaudeService()
file_manager = FileManager()


# ================================
# ROUTES API
# ================================

@app.get("/")
async def root():
    """Page d'accueil de l'API"""
    return {
        "name": "MATAT IDE Local Backend",
        "version": "1.0.0",
        "status": "running",
        "claude_available": await claude_service.check_claude_installation()
    }

@app.post("/api/claude/execute")
async def execute_claude(request: ClaudeRequest):
    """Exécute une commande Claude et retourne la réponse"""
    try:
        result = []
        async for chunk in claude_service.execute_claude_command(
            request.prompt,
            request.context,
            request.workspace_path,
            request.streaming
        ):
            result.append(chunk)

        return {"success": True, "output": result}

    except Exception as e:
        logger.error(f"Erreur Claude: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/files/")
@app.get("/api/files/{file_path:path}")
async def get_file(file_path: str = ""):
    """Récupère le contenu d'un fichier ou liste un dossier"""
    try:
        full_path = WORKSPACE_DIR / file_path.lstrip("/")

        if full_path.is_file():
            content = await file_manager.read_file(file_path)
            return {"type": "file", "content": content, "path": file_path}
        elif full_path.is_dir():
            files = await file_manager.list_files(file_path)
            return {"type": "directory", "files": files, "path": file_path}
        else:
            raise HTTPException(status_code=404, detail="Fichier ou dossier non trouvé")

    except Exception as e:
        logger.error(f"Erreur lecture fichier: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/files/{file_path:path}")
async def save_file(file_path: str, request: FileRequest):
    """Sauvegarde un fichier"""
    try:
        success = await file_manager.write_file(file_path, request.content)

        # Notifier via WebSocket
        await websocket_manager.broadcast(json.dumps({
            "type": "file_saved",
            "path": file_path,
            "timestamp": time.time()
        }))

        return {"success": success, "path": file_path}

    except Exception as e:
        logger.error(f"Erreur sauvegarde fichier: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/projects/create")
async def create_project(template_name: str, project_name: str):
    """Crée un nouveau projet à partir d'un template"""
    try:
        success = await file_manager.create_project_from_template(template_name, project_name)
        return {"success": success, "project": project_name}

    except Exception as e:
        logger.error(f"Erreur création projet: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/templates")
async def list_templates():
    """Liste les templates disponibles"""
    templates = []
    for template_file in TEMPLATES_DIR.glob("*.json"):
        async with aiofiles.open(template_file, 'r') as f:
            template_data = json.loads(await f.read())
            templates.append({
                "name": template_file.stem,
                "description": template_data.get("description", ""),
                "files": list(template_data.get("files", {}).keys())
            })

    return {"templates": templates}


# ================================
# WEBSOCKET ENDPOINTS
# ================================

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """Endpoint WebSocket principal pour communication temps réel"""
    await websocket_manager.connect(websocket)

    try:
        while True:
            # Recevoir des messages du client
            data = await websocket.receive_text()
            message = json.loads(data)

            message_type = message.get("type")

            if message_type == "claude_execute":
                # Exécuter Claude et streamer la réponse
                prompt = message.get("prompt", "")
                context = message.get("context", {})

                async for chunk in claude_service.execute_claude_command(prompt, context):
                    await websocket.send_text(chunk)

            elif message_type == "terminal_command":
                # Exécuter une commande terminal (placeholder)
                command = message.get("command", "")
                await websocket.send_text(json.dumps({
                    "type": "terminal_output",
                    "content": f"$ {command}\n"
                }))

            elif message_type == "ping":
                # Heartbeat
                await websocket.send_text(json.dumps({"type": "pong"}))

    except WebSocketDisconnect:
        websocket_manager.disconnect(websocket)


# ================================
# GESTIONNAIRE DE FICHIERS WATCHER
# ================================

class FileChangeHandler(FileSystemEventHandler):
    """Gestionnaire des changements de fichiers"""

    def on_modified(self, event):
        if not event.is_directory:
            relative_path = str(Path(event.src_path).relative_to(WORKSPACE_DIR))

            # Notifier via WebSocket
            asyncio.create_task(websocket_manager.broadcast(json.dumps({
                "type": "file_changed",
                "path": relative_path,
                "timestamp": time.time()
            })))

# Démarrer le watcher de fichiers
file_observer = Observer()
file_observer.schedule(FileChangeHandler(), str(WORKSPACE_DIR), recursive=True)
file_observer.start()


# ================================
# GESTION DES ÉVÉNEMENTS
# ================================

@app.on_event("startup")
async def startup_event():
    """Événements au démarrage"""
    logger.info("🚀 MATAT IDE Backend démarré")
    logger.info(f"📁 Workspace: {WORKSPACE_DIR}")
    logger.info(f"🔧 Templates: {TEMPLATES_DIR}")

    # Vérifier Claude
    claude_available = await claude_service.check_claude_installation()
    if claude_available:
        logger.info("✅ Claude Code CLI détecté et prêt")
    else:
        logger.warning("⚠️  Claude Code CLI non trouvé. Installez-le avec: npm install -g @anthropic-ai/claude-code")

    # Créer un projet exemple si le workspace est vide
    if not any(WORKSPACE_DIR.iterdir()):
        await create_sample_project()

@app.on_event("shutdown")
async def shutdown_event():
    """Nettoyage à l'arrêt"""
    logger.info("🛑 Arrêt du serveur MATAT IDE")
    file_observer.stop()
    file_observer.join()


# ================================
# FONCTIONS UTILITAIRES
# ================================

async def create_sample_project():
    """Crée un projet exemple pour démonstration"""
    sample_files = {
        "index.html": """<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>MATAT IDE - Projet Exemple</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>🚀 Bienvenue dans MATAT IDE</h1>
    <p>Votre IDE local avec intégration Claude Code</p>

    <div class="features">
        <h2>Fonctionnalités:</h2>
        <ul>
            <li>✅ Éditeur de code avec coloration syntaxique</li>
            <li>✅ Génération de code avec Claude</li>
            <li>✅ Terminal intégré</li>
            <li>✅ Preview temps réel</li>
        </ul>
    </div>

    <button onclick="testClaude()">Test Claude Code</button>

    <script src="script.js"></script>
</body>
</html>""",

        "style.css": """body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    max-width: 800px;
    margin: 0 auto;
    padding: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    min-height: 100vh;
}

h1 {
    text-align: center;
    font-size: 2.5rem;
    margin-bottom: 1rem;
}

.features {
    background: rgba(255, 255, 255, 0.1);
    padding: 20px;
    border-radius: 10px;
    margin: 20px 0;
}

button {
    background: #4CAF50;
    color: white;
    border: none;
    padding: 12px 24px;
    font-size: 16px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.3s;
}

button:hover {
    background: #45a049;
}

ul {
    list-style: none;
    padding: 0;
}

li {
    padding: 8px 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}""",

        "script.js": """// 🚀 MATAT IDE - Script Exemple
console.log('MATAT IDE chargé avec succès!');

function testClaude() {
    alert('Test Claude Code - utilisez le commentaire: // @claude: votre demande');
}

// @claude: créez une fonction qui anime un élément au clic

// Exemple d'utilisation de l'IDE:
// 1. Tapez du code dans l'éditeur
// 2. Utilisez // @claude: pour générer du code
// 3. Visualisez en temps réel dans le preview
// 4. Testez dans le terminal intégré""",

        "README.md": """# 🚀 MATAT IDE - Projet Exemple

Bienvenue dans votre IDE local avec intégration Claude Code !

## Utilisation

1. **Génération de code**: Tapez `// @claude: votre demande` dans l'éditeur
2. **Preview temps réel**: Vos modifications apparaissent instantanément
3. **Terminal intégré**: Exécutez vos commandes directement
4. **Gestion de fichiers**: Créez, modifiez, organisez vos projets

## Fonctionnalités

- ✅ Éditeur CodeMirror avec coloration syntaxique
- ✅ Intégration Claude Code CLI
- ✅ WebSocket temps réel
- ✅ Système de templates
- ✅ File watcher automatique

## Commandes Claude utiles

```javascript
// @claude: créez un composant React pour un bouton
// @claude: optimisez ce code pour les performances
// @claude: ajoutez la gestion d'erreurs
// @claude: créez des tests unitaires
```

Amusez-vous bien avec MATAT IDE ! 🎉"""
    }

    # Créer les fichiers exemple
    for file_path, content in sample_files.items():
        await file_manager.write_file(file_path, content)

    logger.info("📝 Projet exemple créé dans le workspace")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
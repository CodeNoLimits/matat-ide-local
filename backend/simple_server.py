#!/usr/bin/env python3
"""
MATAT IDE Backend - Simple Server
Backend minimal pour tests de l'IDE sans SQLite
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import os
import json
import time
import threading
from pathlib import Path

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000"])

# État global du système
system_state = {
    "evolution_enabled": False,
    "metrics": {
        "cpu_usage": 0.1,
        "memory_usage": 0.15,
        "fitness": 0.95,
        "consciousness_level": 0.8,
        "uptime": time.time(),
        "evolution_cycles": 0,
        "mutations_applied": 0,
        "error_rate": 0.01,
        "response_time": 50,
        "user_satisfaction": 0.9
    },
    "evolution_log": [],
    "claude_status": True
}

@app.route('/api/health', methods=['GET'])
def health_check():
    """Test de santé du backend"""
    return jsonify({
        "status": "healthy",
        "service": "MATAT IDE Backend",
        "version": "1.0.0",
        "timestamp": time.time()
    })

@app.route('/api/system/metrics', methods=['GET'])
def get_metrics():
    """Métriques système en temps réel"""
    # Simuler des variations légères
    import random
    system_state["metrics"]["cpu_usage"] = max(0, min(1, system_state["metrics"]["cpu_usage"] + random.uniform(-0.05, 0.05)))
    system_state["metrics"]["memory_usage"] = max(0, min(1, system_state["metrics"]["memory_usage"] + random.uniform(-0.02, 0.02)))
    system_state["metrics"]["fitness"] = max(0, min(1, system_state["metrics"]["fitness"] + random.uniform(-0.01, 0.01)))

    return jsonify(system_state["metrics"])

@app.route('/api/evolution/toggle', methods=['POST'])
def toggle_evolution():
    """Activer/désactiver l'évolution quantique"""
    system_state["evolution_enabled"] = not system_state["evolution_enabled"]

    message = "🧬 Évolution quantique activée" if system_state["evolution_enabled"] else "⏸️ Évolution quantique pausée"
    system_state["evolution_log"].append({
        "timestamp": time.time(),
        "message": message
    })

    return jsonify({
        "enabled": system_state["evolution_enabled"],
        "message": message
    })

@app.route('/api/evolution/logs', methods=['GET'])
def get_evolution_logs():
    """Obtenir les logs d'évolution"""
    return jsonify(system_state["evolution_log"][-50:])  # Derniers 50 logs

@app.route('/api/files/list', methods=['GET'])
def list_files():
    """Lister les fichiers du projet"""
    try:
        project_root = Path("/Users/codenolimits-dreamai-nanach/matat-ide-local")
        files = {}

        # Lister les fichiers principaux
        for file_path in project_root.rglob("*"):
            if file_path.is_file() and not any(part.startswith('.') for part in file_path.parts):
                if file_path.suffix in ['.js', '.ts', '.tsx', '.py', '.json', '.md', '.css']:
                    relative_path = str(file_path.relative_to(project_root))
                    try:
                        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                            files[relative_path] = f.read()[:10000]  # Limite à 10KB
                    except:
                        files[relative_path] = "# Fichier non lisible"

        return jsonify({"files": files})
    except Exception as e:
        return jsonify({"error": str(e), "files": {}})

@app.route('/api/files/<path:file_path>', methods=['GET'])
def get_file(file_path):
    """Obtenir le contenu d'un fichier"""
    try:
        project_root = Path("/Users/codenolimits-dreamai-nanach/matat-ide-local")
        full_path = project_root / file_path

        if full_path.exists() and full_path.is_file():
            with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
            return jsonify({"content": content, "path": file_path})
        else:
            return jsonify({"error": "File not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/files/<path:file_path>', methods=['POST'])
def save_file(file_path):
    """Sauvegarder un fichier"""
    try:
        data = request.get_json()
        content = data.get('content', '')

        project_root = Path("/Users/codenolimits-dreamai-nanach/matat-ide-local")
        full_path = project_root / file_path

        # Créer les dossiers parents si nécessaire
        full_path.parent.mkdir(parents=True, exist_ok=True)

        with open(full_path, 'w', encoding='utf-8') as f:
            f.write(content)

        system_state["evolution_log"].append({
            "timestamp": time.time(),
            "message": f"💾 Fichier sauvé: {file_path}"
        })

        return jsonify({"success": True, "message": f"File {file_path} saved"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/claude/status', methods=['GET'])
def claude_status():
    """Statut de Claude Code"""
    return jsonify({
        "available": system_state["claude_status"],
        "api_calls_today": 42,
        "last_generation": time.time() - 300,
        "success_rate": 0.98,
        "active_requests": 0
    })

@app.route('/api/agents/status', methods=['GET'])
def agents_status():
    """Statut des agents"""
    agents = [
        {"id": "general", "name": "General Purpose", "status": "idle", "type": "general"},
        {"id": "code", "name": "Code Assistant", "status": "idle", "type": "code"},
        {"id": "terminal", "name": "Terminal Agent", "status": "idle", "type": "terminal"},
        {"id": "git", "name": "Git Agent", "status": "idle", "type": "git"},
        {"id": "debug", "name": "Debug Agent", "status": "idle", "type": "debug"},
        {"id": "file", "name": "File Agent", "status": "idle", "type": "file"},
        {"id": "ai", "name": "AI Agent", "status": "idle", "type": "ai"},
        {"id": "build", "name": "Build Agent", "status": "idle", "type": "build"}
    ]
    return jsonify({"agents": agents})

@app.route('/api/terminal/execute', methods=['POST'])
def execute_terminal():
    """Exécuter une commande terminal (simulation)"""
    data = request.get_json()
    command = data.get('command', '')

    # Simuler l'exécution
    if command.startswith('ls'):
        output = "frontend/\nbackend/\nREADME.md\npackage.json"
    elif command.startswith('pwd'):
        output = "/Users/codenolimits-dreamai-nanach/matat-ide-local"
    elif command.startswith('echo'):
        output = command[5:]  # Enlever "echo "
    else:
        output = f"Simulé: {command}\nCommande exécutée avec succès"

    return jsonify({
        "output": output,
        "exit_code": 0,
        "command": command
    })

def evolution_worker():
    """Worker thread pour l'évolution en arrière-plan"""
    while True:
        if system_state["evolution_enabled"]:
            # Simuler une évolution
            system_state["metrics"]["evolution_cycles"] += 1
            system_state["evolution_log"].append({
                "timestamp": time.time(),
                "message": f"🔄 Cycle d'évolution #{system_state['metrics']['evolution_cycles']}"
            })
        time.sleep(10)  # Évolution toutes les 10 secondes

if __name__ == '__main__':
    # Démarrer le worker d'évolution
    evolution_thread = threading.Thread(target=evolution_worker, daemon=True)
    evolution_thread.start()

    print("🚀 MATAT IDE Backend démarré")
    print("📍 http://localhost:8000")
    print("🧬 Système quantique prêt")

    app.run(host='0.0.0.0', port=8000, debug=True, use_reloader=False)
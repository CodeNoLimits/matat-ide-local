#!/usr/bin/env node
/**
 * MATAT IDE Backend - Simple Node.js Server
 * Backend minimal pour tests de l'IDE
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8000;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// État global du système
let systemState = {
  evolutionEnabled: false,
  metrics: {
    cpu_usage: 0.1,
    memory_usage: 0.15,
    fitness: 0.95,
    consciousness_level: 0.8,
    uptime: Date.now(),
    evolution_cycles: 0,
    mutations_applied: 0,
    error_rate: 0.01,
    response_time: 50,
    user_satisfaction: 0.9
  },
  evolutionLog: [],
  claudeStatus: true
};

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'MATAT IDE Backend',
    version: '1.0.0',
    timestamp: Date.now()
  });
});

// Métriques système
app.get('/api/system/metrics', (req, res) => {
  // Simuler des variations légères
  systemState.metrics.cpu_usage = Math.max(0, Math.min(1,
    systemState.metrics.cpu_usage + (Math.random() - 0.5) * 0.1));
  systemState.metrics.memory_usage = Math.max(0, Math.min(1,
    systemState.metrics.memory_usage + (Math.random() - 0.5) * 0.04));
  systemState.metrics.fitness = Math.max(0, Math.min(1,
    systemState.metrics.fitness + (Math.random() - 0.5) * 0.02));

  res.json(systemState.metrics);
});

// Toggle évolution
app.post('/api/evolution/toggle', (req, res) => {
  systemState.evolutionEnabled = !systemState.evolutionEnabled;

  const message = systemState.evolutionEnabled
    ? '🧬 Évolution quantique activée'
    : '⏸️ Évolution quantique pausée';

  systemState.evolutionLog.push({
    timestamp: Date.now(),
    message: message
  });

  res.json({
    enabled: systemState.evolutionEnabled,
    message: message
  });
});

// Logs d'évolution
app.get('/api/evolution/logs', (req, res) => {
  res.json(systemState.evolutionLog.slice(-50)); // Derniers 50 logs
});

// Liste des fichiers
app.get('/api/files/list', (req, res) => {
  try {
    const projectRoot = '/Users/codenolimits-dreamai-nanach/matat-ide-local';
    const files = {};

    function scanDirectory(dir, basePath = '') {
      try {
        const items = fs.readdirSync(dir);
        items.forEach(item => {
          if (item.startsWith('.')) return; // Ignorer les fichiers cachés

          const itemPath = path.join(dir, item);
          const relativePath = path.join(basePath, item);
          const stat = fs.statSync(itemPath);

          if (stat.isDirectory()) {
            scanDirectory(itemPath, relativePath);
          } else if (stat.isFile()) {
            const ext = path.extname(item).toLowerCase();
            if (['.js', '.ts', '.tsx', '.py', '.json', '.md', '.css'].includes(ext)) {
              try {
                const content = fs.readFileSync(itemPath, 'utf8');
                files[relativePath] = content.substring(0, 10000); // Limite à 10KB
              } catch (err) {
                files[relativePath] = '# Fichier non lisible';
              }
            }
          }
        });
      } catch (err) {
        console.log('Error scanning directory:', err.message);
      }
    }

    scanDirectory(projectRoot);
    res.json({ files });
  } catch (error) {
    res.status(500).json({ error: error.message, files: {} });
  }
});

// Obtenir un fichier
app.get('/api/files/*', (req, res) => {
  try {
    const filePath = req.params[0];
    const projectRoot = '/Users/codenolimits-dreamai-nanach/matat-ide-local';
    const fullPath = path.join(projectRoot, filePath);

    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const content = fs.readFileSync(fullPath, 'utf8');
      res.json({ content, path: filePath });
    } else {
      res.status(404).json({ error: 'File not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Sauvegarder un fichier
app.post('/api/files/*', (req, res) => {
  try {
    const filePath = req.params[0];
    const { content } = req.body;
    const projectRoot = '/Users/codenolimits-dreamai-nanach/matat-ide-local';
    const fullPath = path.join(projectRoot, filePath);

    // Créer les dossiers parents si nécessaire
    const dir = path.dirname(fullPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(fullPath, content, 'utf8');

    systemState.evolutionLog.push({
      timestamp: Date.now(),
      message: `💾 Fichier sauvé: ${filePath}`
    });

    res.json({ success: true, message: `File ${filePath} saved` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Statut Claude
app.get('/api/claude/status', (req, res) => {
  res.json({
    available: systemState.claudeStatus,
    api_calls_today: 42,
    last_generation: Date.now() - 300000,
    success_rate: 0.98,
    active_requests: 0
  });
});

// Statut des agents
app.get('/api/agents/status', (req, res) => {
  const agents = [
    { id: 'general', name: 'General Purpose', status: 'idle', type: 'general' },
    { id: 'code', name: 'Code Assistant', status: 'idle', type: 'code' },
    { id: 'terminal', name: 'Terminal Agent', status: 'idle', type: 'terminal' },
    { id: 'git', name: 'Git Agent', status: 'idle', type: 'git' },
    { id: 'debug', name: 'Debug Agent', status: 'idle', type: 'debug' },
    { id: 'file', name: 'File Agent', status: 'idle', type: 'file' },
    { id: 'ai', name: 'AI Agent', status: 'idle', type: 'ai' },
    { id: 'build', name: 'Build Agent', status: 'idle', type: 'build' }
  ];
  res.json({ agents });
});

// Exécution terminal
app.post('/api/terminal/execute', (req, res) => {
  const { command } = req.body;

  let output;
  if (command.startsWith('ls')) {
    output = 'frontend/\nbackend/\nREADME.md\npackage.json';
  } else if (command.startsWith('pwd')) {
    output = '/Users/codenolimits-dreamai-nanach/matat-ide-local';
  } else if (command.startsWith('echo')) {
    output = command.substring(5);
  } else {
    output = `Simulé: ${command}\nCommande exécutée avec succès`;
  }

  res.json({
    output,
    exit_code: 0,
    command
  });
});

// Worker d'évolution en arrière-plan
setInterval(() => {
  if (systemState.evolutionEnabled) {
    systemState.metrics.evolution_cycles += 1;
    systemState.evolutionLog.push({
      timestamp: Date.now(),
      message: `🔄 Cycle d'évolution #${systemState.metrics.evolution_cycles}`
    });

    // Limiter les logs
    if (systemState.evolutionLog.length > 100) {
      systemState.evolutionLog = systemState.evolutionLog.slice(-50);
    }
  }
}, 10000); // Toutes les 10 secondes

app.listen(PORT, () => {
  console.log('🚀 MATAT IDE Backend démarré');
  console.log(`📍 http://localhost:${PORT}`);
  console.log('🧬 Système quantique prêt');
});

module.exports = app;
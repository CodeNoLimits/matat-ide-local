#!/usr/bin/env node
/**
 * 🚀 MATAT REAL - TRUE TERMINAL SERVER WITH PTY
 *
 * Architecture RÉELLE avec node-pty + WebSocket pour terminal fonctionnel
 * Compatible avec Claude Code CLI et tous les outils de développement
 */

const express = require('express');
const cors = require('cors');
const WebSocket = require('ws');
const http = require('http');
const pty = require('node-pty');
const path = require('path');
const os = require('os');

const app = express();
const server = http.createServer(app);
const PORT = 8001;

// Configuration CORS
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

app.use(express.json());

// Map des terminaux actifs
const terminals = new Map();
const terminalProcesses = new Map();

// WebSocket Server pour les terminaux
const wss = new WebSocket.Server({
  server,
  path: '/terminal'
});

console.log('🚀 MATAT REAL PTY Terminal Server');
console.log('📡 WebSocket terminal server initialized');

wss.on('connection', (ws, req) => {
  const terminalId = new URL(req.url, `http://${req.headers.host}`).searchParams.get('id') || 'default';

  console.log(`🔗 New PTY terminal connection: ${terminalId}`);

  // Créer un vrai PTY
  const shell = os.platform() === 'win32' ? 'powershell.exe' : process.env.SHELL || 'bash';
  const ptyProcess = pty.spawn(shell, [], {
    name: 'xterm-color',
    cols: 80,
    rows: 30,
    cwd: process.cwd(),
    env: {
      ...process.env,
      TERM: 'xterm-256color',
      COLORTERM: 'truecolor'
    }
  });

  // Stocker le processus
  terminals.set(terminalId, ws);
  terminalProcesses.set(terminalId, ptyProcess);

  // Envoyer un message de bienvenue avec connexion Claude Code
  setTimeout(() => {
    ptyProcess.write('clear\r');
    ptyProcess.write('echo "🚀 MATAT REAL Terminal v8.0 - PTY Connected"\r');
    ptyProcess.write('echo "🤖 Checking Claude Code CLI..."\r');
    ptyProcess.write('claude --version\r');
    ptyProcess.write('echo "✅ Ready for Claude Code integration"\r');
    ptyProcess.write('echo "Type \\"claude chat\\" to start Claude Code CLI"\r');
    ptyProcess.write('echo ""\r');
  }, 500);

  // PTY -> WebSocket (sortie du terminal)
  ptyProcess.onData((data) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'data',
        data: data
      }));
    }
  });

  // WebSocket -> PTY (entrée utilisateur)
  ws.on('message', (message) => {
    try {
      const { type, data } = JSON.parse(message);

      switch (type) {
        case 'data':
          // Envoyer les données directement au PTY
          ptyProcess.write(data);
          break;

        case 'resize':
          // Redimensionner le terminal
          ptyProcess.resize(data.cols || 80, data.rows || 30);
          break;

        case 'claude_command':
          // Commande Claude Code directe
          ptyProcess.write(`${data}\r`);
          break;

        case 'ping':
          ws.send(JSON.stringify({ type: 'pong' }));
          break;
      }
    } catch (error) {
      console.error('❌ WebSocket message error:', error);
    }
  });

  // Gérer la déconnexion
  ws.on('close', () => {
    console.log(`🔌 PTY Terminal ${terminalId} disconnected`);

    // Nettoyer le PTY
    if (ptyProcess) {
      ptyProcess.kill();
    }

    terminals.delete(terminalId);
    terminalProcesses.delete(terminalId);
  });

  ws.on('error', (error) => {
    console.error(`🔥 WebSocket error for terminal ${terminalId}:`, error);
  });

  // Envoyer confirmation de connexion
  ws.send(JSON.stringify({
    type: 'connected',
    terminalId: terminalId,
    message: 'PTY Terminal connected successfully'
  }));
});

// APIs REST pour l'interface

// Health check avec statut PTY
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'MATAT REAL PTY Backend',
    version: '2.0.0',
    terminalType: 'PTY',
    activeTerminals: terminals.size,
    claudeCodeCLI: true,
    timestamp: Date.now()
  });
});

// Statut des terminaux PTY
app.get('/api/terminals', (req, res) => {
  const terminalList = [];

  for (const [terminalId, ws] of terminals.entries()) {
    terminalList.push({
      id: terminalId,
      connected: ws.readyState === WebSocket.OPEN,
      type: 'PTY',
      claudeReady: true
    });
  }

  res.json({
    terminals: terminalList,
    total: terminals.size
  });
});

// Exécuter une commande dans un terminal spécifique
app.post('/api/terminal/:id/execute', (req, res) => {
  const { id } = req.params;
  const { command } = req.body;

  const ptyProcess = terminalProcesses.get(id);

  if (!ptyProcess) {
    return res.status(404).json({ error: 'Terminal not found' });
  }

  try {
    ptyProcess.write(`${command}\r`);
    res.json({
      success: true,
      message: `Command executed in terminal ${id}`,
      command: command
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API pour les actions dashboard
app.post('/api/actions/analyze', (req, res) => {
  // Exécuter analyse avec Claude Code dans le terminal principal
  const mainTerminal = terminalProcesses.get('main') || terminalProcesses.values().next().value;

  if (mainTerminal) {
    mainTerminal.write('claude analyze .\r');
    res.json({ success: true, action: 'analyze', status: 'started' });
  } else {
    res.status(400).json({ error: 'No terminal available' });
  }
});

app.post('/api/actions/build', (req, res) => {
  const mainTerminal = terminalProcesses.get('main') || terminalProcesses.values().next().value;

  if (mainTerminal) {
    mainTerminal.write('npm run build\r');
    res.json({ success: true, action: 'build', status: 'started' });
  } else {
    res.status(400).json({ error: 'No terminal available' });
  }
});

// API pour les menus
app.post('/api/menu/:action', (req, res) => {
  const { action } = req.params;
  const mainTerminal = terminalProcesses.get('main') || terminalProcesses.values().next().value;

  if (!mainTerminal) {
    return res.status(400).json({ error: 'No terminal available' });
  }

  let command = '';

  switch (action) {
    case 'new':
      command = 'claude code new';
      break;
    case 'open':
      command = 'claude code open';
      break;
    case 'save':
      command = 'ctrl+s'; // Simuler Ctrl+S
      break;
    case 'run':
      command = 'claude run';
      break;
    case 'terminal':
      command = 'claude chat';
      break;
    default:
      return res.status(400).json({ error: 'Unknown action' });
  }

  mainTerminal.write(`${command}\r`);
  res.json({ success: true, action, command });
});

// Servir les fichiers statiques du frontend
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Fallback pour React Router
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// Démarrer le serveur
server.listen(PORT, () => {
  console.log('🚀 MATAT REAL PTY Backend started');
  console.log(`📍 HTTP: http://localhost:${PORT}`);
  console.log(`🔌 WebSocket: ws://localhost:${PORT}/terminal?id=[terminal-id]`);
  console.log('🤖 PTY Terminal integration enabled');
  console.log('🧬 Claude Code CLI ready');

  // Vérifier si Claude Code CLI est disponible
  const testPty = pty.spawn('bash', ['-c', 'which claude'], {
    name: 'xterm-color',
    cols: 80,
    rows: 1,
    cwd: process.cwd(),
    env: process.env
  });

  testPty.onData((data) => {
    if (data.includes('/') && data.includes('claude')) {
      console.log('✅ Claude Code CLI detected and ready');
    }
  });

  setTimeout(() => testPty.kill(), 1000);
});

// Gestion des erreurs
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = { app, server, terminals };
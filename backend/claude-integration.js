const { spawn, exec } = require('child_process');
const WebSocket = require('ws');
const path = require('path');
const fs = require('fs');

/**
 * 🤖 CLAUDE CODE CLI INTEGRATION - NO API REQUIRED
 *
 * Cette classe gère l'intégration directe du CLI Claude Code
 * dans MATAT REAL en utilisant uniquement child_process.
 *
 * Avantages de cette approche :
 * - Aucune API key requise
 * - Utilise directement le CLI Claude Code installé
 * - Communication bidirectionnelle en temps réel
 * - Support complet de toutes les fonctionnalités Claude Code
 */
class ClaudeCodeIntegration {
  constructor() {
    this.claudeProcesses = new Map(); // terminalId -> claude process
    this.terminals = new Map(); // terminalId -> terminal info
    this.wsConnections = new Map(); // terminalId -> websocket
  }

  /**
   * Vérifier si Claude Code CLI est installé
   */
  async checkClaudeCodeInstallation() {
    return new Promise((resolve) => {
      exec('claude --version', (error, stdout, stderr) => {
        if (error) {
          console.log('❌ Claude Code CLI not found. Please install it first:');
          console.log('   curl -sSL https://claude.ai/install.sh | bash');
          resolve(false);
        } else {
          console.log('✅ Claude Code CLI found:', stdout.trim());
          resolve(true);
        }
      });
    });
  }

  /**
   * Initialiser un terminal avec intégration Claude Code
   */
  initializeTerminal(terminalId, ws) {
    console.log(`🚀 Initializing terminal ${terminalId} with Claude Code integration`);

    this.wsConnections.set(terminalId, ws);

    // Créer un processus shell pour le terminal
    const shell = spawn('bash', ['-i'], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        TERM: 'xterm-256color',
        PS1: '\\[\\033[32m\\]MATAT\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]$ '
      },
      pty: true // Pseudo-terminal pour meilleure compatibilité
    });

    this.terminals.set(terminalId, {
      shell,
      claudeActive: false,
      currentClaudeProcess: null
    });

    // Rediriger stdout/stderr vers WebSocket
    shell.stdout.on('data', (data) => {
      this.sendToClient(terminalId, 'output', data.toString());
    });

    shell.stderr.on('data', (data) => {
      this.sendToClient(terminalId, 'error', data.toString());
    });

    shell.on('close', (code) => {
      console.log(`Terminal ${terminalId} closed with code ${code}`);
      this.cleanup(terminalId);
    });

    return shell;
  }

  /**
   * Exécuter une commande dans le terminal
   */
  executeCommand(terminalId, command, claudeMode = false) {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) {
      console.error(`Terminal ${terminalId} not found`);
      return;
    }

    console.log(`📝 Executing command in ${terminalId}: ${command} (Claude mode: ${claudeMode})`);

    if (claudeMode || command.startsWith('claude ')) {
      this.handleClaudeCommand(terminalId, command);
    } else {
      // Commande shell normale
      terminal.shell.stdin.write(command + '\n');
    }
  }

  /**
   * 🤖 Gérer les commandes Claude Code CLI
   */
  async handleClaudeCommand(terminalId, command) {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) return;

    // Supprimer "claude " du début si présent
    const claudeCommand = command.replace(/^claude\s*/, '').trim();

    console.log(`🤖 Executing Claude Code CLI: ${claudeCommand}`);

    // Si c'est juste "claude", activer le mode interactif
    if (!claudeCommand) {
      this.activateClaudeInteractiveMode(terminalId);
      return;
    }

    // Préparer le processus Claude Code
    const claudeArgs = this.parseClaudeCommand(claudeCommand);

    try {
      // Lancer Claude Code CLI avec les arguments
      const claudeProcess = spawn('claude', claudeArgs, {
        cwd: process.cwd(),
        env: process.env,
        stdio: ['pipe', 'pipe', 'pipe']
      });

      // Stocker le processus Claude
      terminal.currentClaudeProcess = claudeProcess;
      terminal.claudeActive = true;

      this.sendToClient(terminalId, 'claude_response', `🤖 Claude Code CLI started with: ${claudeArgs.join(' ')}`);

      // Gérer la sortie de Claude
      claudeProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(`🤖 Claude output: ${output}`);
        this.sendToClient(terminalId, 'claude_response', output);
      });

      claudeProcess.stderr.on('data', (data) => {
        const error = data.toString();
        console.error(`🤖 Claude error: ${error}`);
        this.sendToClient(terminalId, 'error', `Claude Error: ${error}`);
      });

      claudeProcess.on('close', (code) => {
        console.log(`🤖 Claude process closed with code ${code}`);
        terminal.claudeActive = false;
        terminal.currentClaudeProcess = null;
        this.sendToClient(terminalId, 'command_complete', '');
      });

      // Si c'est une commande avec entrée (chat, edit, etc.), envoyer les données
      if (['chat', 'edit', 'ask', 'code'].includes(claudeArgs[0])) {
        claudeProcess.stdin.write(claudeCommand + '\n');
        claudeProcess.stdin.end();
      }

    } catch (error) {
      console.error('❌ Error starting Claude Code CLI:', error);
      this.sendToClient(terminalId, 'error', `Failed to start Claude Code: ${error.message}`);
    }
  }

  /**
   * Activer le mode interactif Claude Code
   */
  activateClaudeInteractiveMode(terminalId) {
    const terminal = this.terminals.get(terminalId);
    if (!terminal) return;

    this.sendToClient(terminalId, 'claude_response', '🤖 Claude Code Interactive Mode Activated');
    this.sendToClient(terminalId, 'claude_response', 'Available commands:');
    this.sendToClient(terminalId, 'claude_response', '  claude chat [message]     - Chat with Claude');
    this.sendToClient(terminalId, 'claude_response', '  claude edit [file]        - Edit file with Claude');
    this.sendToClient(terminalId, 'claude_response', '  claude code [description] - Generate code');
    this.sendToClient(terminalId, 'claude_response', '  claude review [file]      - Code review');
    this.sendToClient(terminalId, 'claude_response', '  claude test [file]        - Generate tests');
    this.sendToClient(terminalId, 'claude_response', '  claude docs [file]        - Generate documentation');
    this.sendToClient(terminalId, 'claude_response', '  exit                      - Leave Claude mode');

    terminal.claudeActive = true;
  }

  /**
   * Parser les commandes Claude en arguments
   */
  parseClaudeCommand(command) {
    const parts = command.split(' ');
    const action = parts[0];

    switch (action) {
      case 'chat':
        return ['chat', '--message', parts.slice(1).join(' ')];

      case 'edit':
        return ['edit', parts[1] || 'current_file'];

      case 'code':
        return ['code', '--description', parts.slice(1).join(' ')];

      case 'review':
        return ['review', parts[1] || 'current_file'];

      case 'test':
        return ['test', parts[1] || 'current_file'];

      case 'docs':
        return ['docs', parts[1] || 'current_file'];

      case 'help':
        return ['--help'];

      default:
        // Commande libre - passer directement à Claude
        return ['chat', '--message', command];
    }
  }

  /**
   * Envoyer une commande directe à Claude (pour l'interface visuelle)
   */
  async sendDirectClaudeCommand(terminalId, command, context = {}) {
    const { fileContent, projectContext, language } = context;

    // Construire le contexte pour Claude
    let claudeInput = command;

    if (fileContent) {
      claudeInput += `\n\nFile content:\n\`\`\`${language || ''}\n${fileContent}\n\`\`\``;
    }

    if (projectContext) {
      claudeInput += `\n\nProject context: ${projectContext}`;
    }

    // Utiliser la méthode handleClaudeCommand pour l'exécution
    await this.handleClaudeCommand(terminalId, `chat ${claudeInput}`);
  }

  /**
   * Envoyer un message au client WebSocket
   */
  sendToClient(terminalId, type, data) {
    const ws = this.wsConnections.get(terminalId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type,
        data,
        terminalId,
        timestamp: new Date().toISOString()
      }));
    }
  }

  /**
   * Nettoyer un terminal
   */
  cleanup(terminalId) {
    const terminal = this.terminals.get(terminalId);
    if (terminal) {
      if (terminal.shell) {
        terminal.shell.kill();
      }
      if (terminal.currentClaudeProcess) {
        terminal.currentClaudeProcess.kill();
      }
    }

    this.terminals.delete(terminalId);
    this.wsConnections.delete(terminalId);

    console.log(`🧹 Cleaned up terminal ${terminalId}`);
  }

  /**
   * Obtenir les statistiques des terminaux
   */
  getStats() {
    return {
      totalTerminals: this.terminals.size,
      activeClaudeSessions: Array.from(this.terminals.values()).filter(t => t.claudeActive).length,
      connectedWebSockets: this.wsConnections.size
    };
  }
}

module.exports = ClaudeCodeIntegration;
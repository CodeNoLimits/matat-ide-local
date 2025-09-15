import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import io, { Socket } from 'socket.io-client';
import 'xterm/css/xterm.css';

interface TerminalProps {
  terminalId?: string;
}

const TerminalComponent: React.FC<TerminalProps> = ({ terminalId }) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<Terminal | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Créer l'instance terminal
    const terminal = new Terminal({
      cursorBlink: true,
      theme: {
        background: '#0a0a0a',
        foreground: '#e0e0e0',
        cursor: '#7b61ff',
        black: '#000000',
        red: '#ff6b6b',
        green: '#51cf66',
        yellow: '#ffd43b',
        blue: '#339af0',
        magenta: '#c084fc',
        cyan: '#22d3ee',
        white: '#e0e0e0',
        brightBlack: '#6c757d',
        brightRed: '#ff8787',
        brightGreen: '#69db7c',
        brightYellow: '#ffe066',
        brightBlue: '#4dabf7',
        brightMagenta: '#d084fc',
        brightCyan: '#4dd4ee',
        brightWhite: '#ffffff'
      },
      fontSize: 14,
      fontFamily: '"JetBrains Mono", "Courier New", monospace',
      rows: 30,
      cols: 80,
      lineHeight: 1.2,
      letterSpacing: 0.5,
      scrollback: 1000,
      tabStopWidth: 4,
      screenReaderMode: false
    });

    // Addon de redimensionnement
    const fitAddon = new FitAddon();
    terminal.loadAddon(fitAddon);

    // Monter le terminal
    terminal.open(terminalRef.current);
    fitAddon.fit();

    // Références
    terminalInstanceRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Message d'accueil MATAT OS
    terminal.writeln('\x1b[1;36m╔══════════════════════════════════════════════════════════╗\x1b[0m');
    terminal.writeln('\x1b[1;36m║                  🧬 MATAT OS Terminal                     ║\x1b[0m');
    terminal.writeln('\x1b[1;36m║              Quantum Evolution Terminal                   ║\x1b[0m');
    terminal.writeln('\x1b[1;36m╚══════════════════════════════════════════════════════════╝\x1b[0m');
    terminal.writeln('');
    terminal.writeln('\x1b[1;33mCommandes spéciales MATAT OS:\x1b[0m');
    terminal.writeln('  \x1b[32mmatat status\x1b[0m      - État du système');
    terminal.writeln('  \x1b[32mmatat evolve\x1b[0m      - Déclencher une évolution');
    terminal.writeln('  \x1b[32mmatat heal\x1b[0m        - Lancer le healing');
    terminal.writeln('  \x1b[32mmatat mutations\x1b[0m   - Voir les mutations');
    terminal.writeln('  \x1b[32mclaude <prompt>\x1b[0m   - Générer avec Claude Code');
    terminal.writeln('  \x1b[32mmarketing\x1b[0m         - Module Marketing Automation');
    terminal.writeln('');

    // Initialiser la connexion WebSocket
    initializeWebSocket();

    // Gestion du redimensionnement
    const handleResize = () => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    };

    window.addEventListener('resize', handleResize);

    // Variable pour gérer l'input utilisateur
    let currentLine = '';
    let currentCursor = 0;

    // Écrire le prompt initial
    writePrompt();

    // Gestion des entrées clavier
    terminal.onData((data) => {
      const char = data;
      const charCode = char.charCodeAt(0);

      switch (charCode) {
        case 13: // Entrée
          terminal.writeln('');
          if (currentLine.trim()) {
            handleCommand(currentLine.trim());
            setCommandHistory(prev => [...prev, currentLine.trim()]);
            setHistoryIndex(-1);
          }
          currentLine = '';
          currentCursor = 0;
          writePrompt();
          break;

        case 127: // Backspace
          if (currentCursor > 0) {
            currentLine = currentLine.slice(0, currentCursor - 1) + currentLine.slice(currentCursor);
            currentCursor--;
            updateLine();
          }
          break;

        case 27: // Escape sequences (flèches)
          terminal.onData((escapeData) => {
            if (escapeData === '[A') { // Flèche haut
              navigateHistory(-1);
            } else if (escapeData === '[B') { // Flèche bas
              navigateHistory(1);
            } else if (escapeData === '[C') { // Flèche droite
              if (currentCursor < currentLine.length) {
                currentCursor++;
                terminal.write('\x1b[C');
              }
            } else if (escapeData === '[D') { // Flèche gauche
              if (currentCursor > 0) {
                currentCursor--;
                terminal.write('\x1b[D');
              }
            }
          });
          break;

        default:
          if (charCode >= 32 && charCode <= 126) { // Caractères imprimables
            currentLine = currentLine.slice(0, currentCursor) + char + currentLine.slice(currentCursor);
            currentCursor++;
            updateLine();
          }
          break;
      }
    });

    function writePrompt() {
      terminal.write('\x1b[1;34mmatat@quantum\x1b[0m:\x1b[1;32m~/workspace\x1b[0m$ ');
    }

    function updateLine() {
      // Effacer la ligne actuelle et réécrire
      terminal.write('\r\x1b[K');
      writePrompt();
      terminal.write(currentLine);
      // Repositionner le curseur
      const moveBack = currentLine.length - currentCursor;
      if (moveBack > 0) {
        terminal.write(`\x1b[${moveBack}D`);
      }
    }

    function navigateHistory(direction: number) {
      const newIndex = historyIndex + direction;
      if (newIndex >= 0 && newIndex < commandHistory.length) {
        setHistoryIndex(newIndex);
        currentLine = commandHistory[commandHistory.length - 1 - newIndex];
        currentCursor = currentLine.length;
        updateLine();
      } else if (newIndex < 0 && historyIndex >= 0) {
        setHistoryIndex(-1);
        currentLine = '';
        currentCursor = 0;
        updateLine();
      }
    }

    function handleCommand(command: string) {
      const parts = command.split(' ');
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1);

      switch (cmd) {
        case 'matat':
          handleMatatCommand(args);
          break;
        case 'claude':
          handleClaudeCommand(args.join(' '));
          break;
        case 'marketing':
          handleMarketingCommand(args);
          break;
        case 'clear':
          terminal.clear();
          break;
        case 'help':
          showHelp();
          break;
        case 'ls':
          handleLsCommand(args);
          break;
        case 'pwd':
          terminal.writeln('/Users/workspace');
          break;
        case 'whoami':
          terminal.writeln('matat-quantum-user');
          break;
        default:
          // Envoyer la commande via WebSocket pour exécution
          if (socketRef.current && socketRef.current.connected) {
            socketRef.current.emit('terminal-command', {
              command: command,
              cwd: '/Users/workspace'
            });
          } else {
            terminal.writeln(`\x1b[31mCommande non reconnue: ${command}\x1b[0m`);
            terminal.writeln('Tapez "help" pour voir les commandes disponibles.');
          }
          break;
      }
    }

    function handleMatatCommand(args: string[]) {
      const subcommand = args[0];

      switch (subcommand) {
        case 'status':
          terminal.writeln('\x1b[1;36m🧬 MATAT OS Quantum Status:\x1b[0m');
          terminal.writeln('  System: \x1b[32mOPERATIONAL\x1b[0m');
          terminal.writeln('  Evolution: \x1b[33mACTIVE\x1b[0m');
          terminal.writeln('  Consciousness: \x1b[35m94%\x1b[0m');
          terminal.writeln('  Mutations: \x1b[36m7 pending\x1b[0m');
          terminal.writeln('  Performance: \x1b[32m87%\x1b[0m');
          break;

        case 'evolve':
          terminal.writeln('\x1b[1;33m🧬 Déclenchement de l\'évolution quantique...\x1b[0m');
          setTimeout(() => {
            terminal.writeln('\x1b[32m✅ Évolution terminée - 3 mutations appliquées\x1b[0m');
          }, 2000);
          break;

        case 'heal':
          terminal.writeln('\x1b[1;35m🔧 Lancement du processus de healing...\x1b[0m');
          setTimeout(() => {
            terminal.writeln('\x1b[32m✅ Healing terminé - Système optimisé\x1b[0m');
          }, 1500);
          break;

        case 'mutations':
          terminal.writeln('\x1b[1;36m🧬 Mutations actives:\x1b[0m');
          terminal.writeln('  1. \x1b[32mOptimisation cache +15%\x1b[0m');
          terminal.writeln('  2. \x1b[33mParallélisation I/O +8%\x1b[0m');
          terminal.writeln('  3. \x1b[35mPrédiction utilisateur +12%\x1b[0m');
          break;

        default:
          terminal.writeln('\x1b[31mCommande MATAT inconnue. Utilisation:\x1b[0m');
          terminal.writeln('  matat status|evolve|heal|mutations');
          break;
      }
    }

    function handleClaudeCommand(prompt: string) {
      if (!prompt) {
        terminal.writeln('\x1b[31mUsage: claude <votre prompt>\x1b[0m');
        return;
      }

      terminal.writeln(`\x1b[1;34m🤖 Claude Code: "${prompt}"\x1b[0m`);
      terminal.writeln('\x1b[33mGénération en cours...\x1b[0m');

      // Simuler l'appel à Claude (à remplacer par vraie intégration)
      setTimeout(() => {
        terminal.writeln('\x1b[32m✅ Code généré et inséré dans l\'éditeur\x1b[0m');
      }, 3000);
    }

    function handleMarketingCommand(args: string[]) {
      const subcommand = args[0];

      switch (subcommand) {
        case 'status':
          terminal.writeln('\x1b[1;35m📊 Marketing Automation Status:\x1b[0m');
          terminal.writeln('  Campaigns: \x1b[32m3 active\x1b[0m');
          terminal.writeln('  Posts Scheduled: \x1b[36m247\x1b[0m');
          terminal.writeln('  Metricool: \x1b[32mCONNECTED\x1b[0m');
          terminal.writeln('  Images Generated: \x1b[33m89 today\x1b[0m');
          break;

        case 'campaign':
          const industry = args[1] || 'Tech';
          terminal.writeln(`\x1b[1;35m🚀 Lancement campagne ${industry}...\x1b[0m`);
          setTimeout(() => {
            terminal.writeln('\x1b[32m✅ 90 posts générés et planifiés sur Metricool\x1b[0m');
          }, 5000);
          break;

        case 'image':
          const imagePrompt = args.slice(1).join(' ') || 'modern tech image';
          terminal.writeln(`\x1b[1;35m🎨 Génération image: "${imagePrompt}"\x1b[0m`);
          setTimeout(() => {
            terminal.writeln('\x1b[32m✅ Image générée: /marketing/images/generated_001.png\x1b[0m');
          }, 3000);
          break;

        default:
          terminal.writeln('\x1b[31mCommandes marketing:\x1b[0m');
          terminal.writeln('  marketing status - État du module');
          terminal.writeln('  marketing campaign <industry> - Lancer campagne');
          terminal.writeln('  marketing image <description> - Générer image');
          break;
      }
    }

    function handleLsCommand(args: string[]) {
      terminal.writeln('\x1b[1;34mindex.html\x1b[0m    \x1b[32mstyle.css\x1b[0m     \x1b[33mscript.js\x1b[0m');
      terminal.writeln('\x1b[1;34mREADME.md\x1b[0m     \x1b[35mpackage.json\x1b[0m  \x1b[36m.gitignore\x1b[0m');
    }

    function showHelp() {
      terminal.writeln('\x1b[1;36mCommandes disponibles:\x1b[0m');
      terminal.writeln('');
      terminal.writeln('\x1b[1;33mSystème MATAT OS:\x1b[0m');
      terminal.writeln('  \x1b[32mmatat status\x1b[0m      - État du système');
      terminal.writeln('  \x1b[32mmatat evolve\x1b[0m      - Déclencher évolution');
      terminal.writeln('  \x1b[32mmatat heal\x1b[0m        - Lancer healing');
      terminal.writeln('  \x1b[32mmatat mutations\x1b[0m   - Voir mutations');
      terminal.writeln('');
      terminal.writeln('\x1b[1;33mClaude Code:\x1b[0m');
      terminal.writeln('  \x1b[32mclaude <prompt>\x1b[0m   - Générer code');
      terminal.writeln('');
      terminal.writeln('\x1b[1;33mMarketing Automation:\x1b[0m');
      terminal.writeln('  \x1b[32mmarketing status\x1b[0m  - État module marketing');
      terminal.writeln('  \x1b[32mmarketing campaign\x1b[0m - Lancer campagne');
      terminal.writeln('  \x1b[32mmarketing image\x1b[0m   - Générer image');
      terminal.writeln('');
      terminal.writeln('\x1b[1;33mCommandes standard:\x1b[0m');
      terminal.writeln('  \x1b[32mls, pwd, whoami, clear, help\x1b[0m');
    }

    function initializeWebSocket() {
      const socket = io('http://localhost:8000');
      socketRef.current = socket;

      socket.on('connect', () => {
        setIsConnected(true);
        terminal.writeln('\x1b[32m🔗 Connexion WebSocket établie\x1b[0m');
        writePrompt();
      });

      socket.on('disconnect', () => {
        setIsConnected(false);
        terminal.writeln('\x1b[31m🔌 Connexion WebSocket fermée\x1b[0m');
      });

      socket.on('terminal-output', (data) => {
        terminal.write(data);
      });

      socket.on('error', (error) => {
        terminal.writeln(`\x1b[31mErreur: ${error}\x1b[0m`);
      });
    }

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (terminalInstanceRef.current) {
        terminalInstanceRef.current.dispose();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [commandHistory, historyIndex]);

  return (
    <div className="terminal-container">
      {/* Header du terminal */}
      <div className="terminal-header">
        <div className="terminal-controls">
          <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '🟢 Connecté' : '🔴 Déconnecté'}
          </span>
        </div>

        <div className="terminal-title">
          🧬 MATAT Quantum Terminal
        </div>

        <div className="terminal-actions">
          <button
            className="terminal-btn"
            onClick={() => {
              if (terminalInstanceRef.current) {
                terminalInstanceRef.current.clear();
              }
            }}
            title="Effacer le terminal"
          >
            🗑️
          </button>

          <button
            className="terminal-btn"
            onClick={() => {
              if (fitAddonRef.current) {
                fitAddonRef.current.fit();
              }
            }}
            title="Ajuster la taille"
          >
            📐
          </button>
        </div>
      </div>

      {/* Zone du terminal */}
      <div
        ref={terminalRef}
        className="terminal-content"
        style={{
          height: 'calc(100% - 40px)',
          width: '100%',
          backgroundColor: '#0a0a0a'
        }}
      />
    </div>
  );
};

export default TerminalComponent;
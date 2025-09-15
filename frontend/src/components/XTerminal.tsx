import React, { useEffect, useRef, useState } from 'react';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import 'xterm/css/xterm.css';

interface XTerminalProps {
  terminalId: string;
  onClaudeCommand?: (command: string) => void;
  className?: string;
}

const XTerminal: React.FC<XTerminalProps> = ({
  terminalId,
  onClaudeCommand,
  className
}) => {
  const terminalRef = useRef<HTMLDivElement>(null);
  const terminalInstanceRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const [isConnected, setIsConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const connectWebSocket = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    const wsUrl = `ws://localhost:8001/terminal?id=${terminalId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log(`✅ PTY Terminal ${terminalId} connected`);
      setIsConnected(true);
      setReconnectAttempts(0);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        switch (message.type) {
          case 'data':
            // Écrire directement les données du PTY dans le terminal
            if (terminalInstanceRef.current) {
              terminalInstanceRef.current.write(message.data);
            }
            break;

          case 'connected':
            console.log(`🔗 PTY connection confirmed for ${terminalId}`);
            break;

          case 'pong':
            console.log(`🏓 Pong received from terminal ${terminalId}`);
            break;
        }
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      console.log(`🔌 PTY Terminal ${terminalId} disconnected`);
      setIsConnected(false);

      // Tentative de reconnexion
      if (reconnectAttempts < 5) {
        setTimeout(() => {
          setReconnectAttempts(prev => prev + 1);
          connectWebSocket();
        }, 2000 * (reconnectAttempts + 1));
      }
    };

    ws.onerror = (error) => {
      console.error(`🔥 PTY WebSocket error for ${terminalId}:`, error);
      setIsConnected(false);
    };

    wsRef.current = ws;
  };

  useEffect(() => {
    if (!terminalRef.current) return;

    // Créer le terminal Xterm.js
    const terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: '"JetBrains Mono", "SF Mono", "Monaco", "Cascadia Code", "Courier New", monospace',
      theme: {
        background: '#0a0a0a',
        foreground: '#e0e0e0',
        cursor: '#00ff88',
        black: '#000000',
        red: '#ff4444',
        green: '#00ff88',
        yellow: '#ffaa00',
        blue: '#00aaff',
        magenta: '#7b61ff',
        cyan: '#00ffff',
        white: '#ffffff',
        brightBlack: '#666666',
        brightRed: '#ff6666',
        brightGreen: '#66ffaa',
        brightYellow: '#ffcc66',
        brightBlue: '#66ccff',
        brightMagenta: '#9966ff',
        brightCyan: '#66ffff',
        brightWhite: '#ffffff'
      },
      cols: 80,
      rows: 30,
      scrollback: 10000,
      tabStopWidth: 4
    });

    // Addons
    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    terminal.loadAddon(fitAddon);
    terminal.loadAddon(webLinksAddon);

    // Ouvrir le terminal
    terminal.open(terminalRef.current);
    fitAddon.fit();

    // Stocker les références
    terminalInstanceRef.current = terminal;
    fitAddonRef.current = fitAddon;

    // Message d'attente de connexion
    terminal.writeln('\x1b[36m🚀 Initializing MATAT REAL Terminal...\x1b[0m');
    terminal.writeln('\x1b[36m📡 Connecting to PTY backend...\x1b[0m');

    // Gérer les entrées utilisateur
    terminal.onData((data) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        // Envoyer directement au PTY
        wsRef.current.send(JSON.stringify({
          type: 'data',
          data: data
        }));

        // Détecter les commandes Claude
        if (data.includes('claude') && onClaudeCommand) {
          onClaudeCommand(data.trim());
        }
      }
    });

    // Gérer le redimensionnement
    terminal.onResize(({ cols, rows }) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: 'resize',
          data: { cols, rows }
        }));
      }
    });

    // Connecter WebSocket
    connectWebSocket();

    // Redimensionnement de la fenêtre
    const handleResize = () => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
      }
    };

    window.addEventListener('resize', handleResize);

    // Nettoyage
    return () => {
      window.removeEventListener('resize', handleResize);
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (terminalInstanceRef.current) {
        terminalInstanceRef.current.dispose();
      }
    };
  }, [terminalId, onClaudeCommand]);

  // Méthodes publiques
  const executeCommand = (command: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'data',
        data: `${command}\r`
      }));
    }
  };

  const executeClaudeCommand = (command: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'claude_command',
        data: `claude ${command}`
      }));
    }
  };

  const fit = () => {
    if (fitAddonRef.current) {
      fitAddonRef.current.fit();
    }
  };

  const clear = () => {
    if (terminalInstanceRef.current) {
      terminalInstanceRef.current.clear();
    }
  };

  // Ping pour tester la connexion
  const ping = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'ping' }));
    }
  };

  return (
    <div className={`xterm-container ${className || ''}`}>
      {/* En-tête du terminal */}
      <div className="terminal-header">
        <div className="terminal-info">
          <span className="terminal-id">Terminal: {terminalId}</span>
          <span className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            {isConnected ? '🟢 PTY Connected' : '🔴 Disconnected'}
          </span>
          {reconnectAttempts > 0 && (
            <span className="reconnect-status">
              🔄 Reconnecting... ({reconnectAttempts}/5)
            </span>
          )}
        </div>
        <div className="terminal-controls">
          <button
            className="terminal-btn"
            onClick={() => executeClaudeCommand('--help')}
            title="Claude Help"
            disabled={!isConnected}
          >
            🤖 Claude
          </button>
          <button
            className="terminal-btn"
            onClick={clear}
            title="Clear terminal"
            disabled={!isConnected}
          >
            🧹 Clear
          </button>
          <button
            className="terminal-btn"
            onClick={fit}
            title="Fit terminal"
          >
            📐 Fit
          </button>
          <button
            className="terminal-btn"
            onClick={ping}
            title="Test connection"
            disabled={!isConnected}
          >
            🏓 Ping
          </button>
        </div>
      </div>

      {/* Zone du terminal */}
      <div
        ref={terminalRef}
        className="xterm-terminal"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
};

export default XTerminal;
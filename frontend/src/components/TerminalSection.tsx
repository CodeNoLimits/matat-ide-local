import React, { useState, useRef, useEffect } from 'react';

interface TerminalTab {
  id: string;
  name: string;
  cwd: string;
  isActive: boolean;
}

interface TerminalOutput {
  id: string;
  type: 'command' | 'output' | 'error';
  content: string;
  timestamp: Date;
}

const TerminalSection: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [height, setHeight] = useState(200);
  const [tabs, setTabs] = useState<TerminalTab[]>([
    { id: '1', name: 'Terminal 1', cwd: '/Users/codenolimits-dreamai-nanach/matat-ide-local', isActive: true }
  ]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [command, setCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [output, setOutput] = useState<TerminalOutput[]>([
    {
      id: '1',
      type: 'output',
      content: 'Welcome to MATAT Terminal\nType "help" for available commands',
      timestamp: new Date()
    }
  ]);

  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resizerRef = useRef<HTMLDivElement>(null);

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [output]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (resizerRef.current?.classList.contains('resizing')) {
        const newHeight = window.innerHeight - e.clientY;
        setHeight(Math.max(100, Math.min(600, newHeight)));
      }
    };

    const handleMouseUp = () => {
      resizerRef.current?.classList.remove('resizing');
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const executeCommand = (cmd: string) => {
    if (!cmd.trim()) return;

    // Add command to output
    const commandOutput: TerminalOutput = {
      id: Date.now().toString(),
      type: 'command',
      content: `${activeTab?.cwd}$ ${cmd}`,
      timestamp: new Date()
    };

    setOutput(prev => [...prev, commandOutput]);

    // Add to history
    setCommandHistory(prev => [...prev, cmd]);
    setHistoryIndex(-1);

    // Simulate command execution
    setTimeout(() => {
      let result = '';
      let type: 'output' | 'error' = 'output';

      switch (cmd.toLowerCase().trim()) {
        case 'help':
          result = `Available commands:
  help     - Show this help message
  ls       - List directory contents
  pwd      - Print working directory
  cd       - Change directory
  clear    - Clear terminal
  npm      - Run npm commands
  git      - Run git commands
  node     - Run Node.js
  python   - Run Python`;
          break;

        case 'ls':
          result = `backend/     frontend/    package.json    README.md
node_modules/    .git/       .gitignore      tsconfig.json`;
          break;

        case 'pwd':
          result = activeTab?.cwd || '/Users/codenolimits-dreamai-nanach/matat-ide-local';
          break;

        case 'clear':
          setOutput([]);
          return;

        case '':
          return;

        default:
          if (cmd.startsWith('cd ')) {
            const newPath = cmd.substring(3).trim();
            setTabs(prev => prev.map(tab =>
              tab.id === activeTabId
                ? { ...tab, cwd: newPath.startsWith('/') ? newPath : `${tab.cwd}/${newPath}` }
                : tab
            ));
            result = '';
          } else if (cmd.startsWith('npm ')) {
            result = `Running npm command...
This would execute: ${cmd}
(Simulated in MATAT Terminal)`;
          } else if (cmd.startsWith('git ')) {
            result = `Running git command...
This would execute: ${cmd}
(Simulated in MATAT Terminal)`;
          } else if (cmd.startsWith('node ')) {
            result = `Running Node.js...
This would execute: ${cmd}
(Simulated in MATAT Terminal)`;
          } else if (cmd.startsWith('python ')) {
            result = `Running Python...
This would execute: ${cmd}
(Simulated in MATAT Terminal)`;
          } else {
            result = `Command not found: ${cmd}
Type "help" for available commands`;
            type = 'error';
          }
          break;
      }

      if (result) {
        const resultOutput: TerminalOutput = {
          id: (Date.now() + 1).toString(),
          type,
          content: result,
          timestamp: new Date()
        };

        setOutput(prev => [...prev, resultOutput]);
      }
    }, 100);

    setCommand('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'Enter':
        executeCommand(command);
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (commandHistory.length > 0) {
          const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
          setHistoryIndex(newIndex);
          setCommand(commandHistory[newIndex]);
        }
        break;

      case 'ArrowDown':
        e.preventDefault();
        if (historyIndex !== -1) {
          const newIndex = historyIndex + 1;
          if (newIndex >= commandHistory.length) {
            setHistoryIndex(-1);
            setCommand('');
          } else {
            setHistoryIndex(newIndex);
            setCommand(commandHistory[newIndex]);
          }
        }
        break;

      case 'Tab':
        e.preventDefault();
        // Simple auto-completion
        const suggestions = ['npm', 'git', 'node', 'python', 'ls', 'cd', 'pwd', 'clear', 'help'];
        const matches = suggestions.filter(s => s.startsWith(command));
        if (matches.length === 1) {
          setCommand(matches[0] + ' ');
        }
        break;
    }
  };

  const addNewTab = () => {
    const newTab: TerminalTab = {
      id: Date.now().toString(),
      name: `Terminal ${tabs.length + 1}`,
      cwd: '/Users/codenolimits-dreamai-nanach/matat-ide-local',
      isActive: false
    };

    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (tabId: string) => {
    if (tabs.length === 1) return;

    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);

    if (activeTabId === tabId) {
      setActiveTabId(newTabs[0].id);
    }
  };

  const handleResizerMouseDown = () => {
    resizerRef.current?.classList.add('resizing');
  };

  return (
    <div
      className={`terminal-section ${isExpanded ? 'expanded' : 'collapsed'}`}
      style={{ height: isExpanded ? height : 30 }}
    >
      <div
        ref={resizerRef}
        className="terminal-resizer"
        onMouseDown={handleResizerMouseDown}
      />

      <div className="terminal-header">
        <div className="terminal-tabs">
          {tabs.map(tab => (
            <div
              key={tab.id}
              className={`terminal-tab ${tab.id === activeTabId ? 'active' : ''}`}
              onClick={() => setActiveTabId(tab.id)}
            >
              <span className="tab-icon">⚡</span>
              <span className="tab-name">{tab.name}</span>
              {tabs.length > 1 && (
                <button
                  className="tab-close"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}

          <button className="add-tab-btn" onClick={addNewTab} title="New Terminal">
            +
          </button>
        </div>

        <div className="terminal-controls">
          <button className="terminal-control-btn" title="Clear Terminal" onClick={() => setOutput([])}>
            🗑️
          </button>
          <button
            className="terminal-control-btn"
            title={isExpanded ? "Minimize" : "Maximize"}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? '🔽' : '🔼'}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="terminal-content">
          <div ref={terminalRef} className="terminal-output">
            {output.map(item => (
              <div key={item.id} className={`terminal-line ${item.type}`}>
                <span className="terminal-text">{item.content}</span>
              </div>
            ))}
          </div>

          <div className="terminal-input-area">
            <span className="terminal-prompt">
              {activeTab?.cwd}$
            </span>
            <input
              ref={inputRef}
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={handleKeyDown}
              className="terminal-input"
              placeholder="Type a command..."
              autoFocus
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TerminalSection;
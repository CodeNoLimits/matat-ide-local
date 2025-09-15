import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useFileStore } from '../stores/fileStore';
import { useQuantumStore } from '../stores/quantumStore';

interface LivePreviewProps {
  activeFile: string | null;
}

const LivePreview: React.FC<LivePreviewProps> = ({ activeFile }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);

  const { files, fileTree } = useFileStore();
  const { logEvolution } = useQuantumStore();

  // Fonction pour générer le HTML de prévisualisation
  const generatePreviewHTML = useCallback(() => {
    const htmlFiles = Object.keys(files).filter(path => path.endsWith('.html'));
    const cssFiles = Object.keys(files).filter(path => path.endsWith('.css'));
    const jsFiles = Object.keys(files).filter(path => path.endsWith('.js'));

    // Trouver le fichier HTML principal
    let mainHtml = '';
    if (activeFile && activeFile.endsWith('.html')) {
      mainHtml = files[activeFile] || '';
    } else if (htmlFiles.includes('index.html')) {
      mainHtml = files['index.html'] || '';
    } else if (htmlFiles.length > 0) {
      mainHtml = files[htmlFiles[0]] || '';
    }

    // Si pas de HTML, créer un template de base
    if (!mainHtml) {
      mainHtml = `
        <!DOCTYPE html>
        <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>MATAT OS Preview</title>
        </head>
        <body>
          <div id="app">
            <h1>🧬 MATAT OS Preview</h1>
            <p>Créez un fichier HTML pour voir la prévisualisation.</p>
          </div>
        </body>
        </html>
      `;
    }

    // Injecter les CSS
    let cssInjection = '';
    cssFiles.forEach(cssPath => {
      const cssContent = files[cssPath];
      if (cssContent) {
        cssInjection += `<style data-source="${cssPath}">\n${cssContent}\n</style>\n`;
      }
    });

    // Injecter les JS avec gestion des logs
    let jsInjection = `
      <script>
        // Capturer les logs pour la console MATAT
        const originalConsole = {
          log: console.log,
          error: console.error,
          warn: console.warn,
          info: console.info
        };

        function sendLogToParent(type, ...args) {
          try {
            const message = args.map(arg =>
              typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
            ).join(' ');

            window.parent.postMessage({
              type: 'console',
              level: type,
              message: message,
              timestamp: new Date().toISOString()
            }, '*');
          } catch (e) {
            // Silently fail
          }
        }

        console.log = (...args) => {
          originalConsole.log(...args);
          sendLogToParent('log', ...args);
        };

        console.error = (...args) => {
          originalConsole.error(...args);
          sendLogToParent('error', ...args);
        };

        console.warn = (...args) => {
          originalConsole.warn(...args);
          sendLogToParent('warn', ...args);
        };

        console.info = (...args) => {
          originalConsole.info(...args);
          sendLogToParent('info', ...args);
        };

        // Capturer les erreurs JavaScript
        window.addEventListener('error', (event) => {
          sendLogToParent('error', \`Erreur JS: \${event.message} (\${event.filename}:\${event.lineno})\`);
        });

        window.addEventListener('unhandledrejection', (event) => {
          sendLogToParent('error', \`Promise rejetée: \${event.reason}\`);
        });

        // Signaler que la page est chargée
        window.addEventListener('load', () => {
          sendLogToParent('info', '🌐 Page chargée avec succès');
        });
      </script>
    `;

    jsFiles.forEach(jsPath => {
      const jsContent = files[jsPath];
      if (jsContent) {
        jsInjection += `<script data-source="${jsPath}">\n${jsContent}\n</script>\n`;
      }
    });

    // Injecter dans le HTML
    let finalHtml = mainHtml;

    // Ajouter les CSS dans le head
    if (cssInjection) {
      if (finalHtml.includes('</head>')) {
        finalHtml = finalHtml.replace('</head>', `${cssInjection}</head>`);
      } else {
        finalHtml = `<head>${cssInjection}</head>${finalHtml}`;
      }
    }

    // Ajouter les JS avant la fermeture du body
    if (jsInjection) {
      if (finalHtml.includes('</body>')) {
        finalHtml = finalHtml.replace('</body>', `${jsInjection}</body>`);
      } else {
        finalHtml = `${finalHtml}${jsInjection}`;
      }
    }

    return finalHtml;
  }, [files, activeFile]);

  // Fonction pour mettre à jour la prévisualisation
  const updatePreview = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const html = generatePreviewHTML();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);

      // Nettoyer l'ancienne URL
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      setPreviewUrl(url);
      logEvolution('🔄 Prévisualisation mise à jour');
    } catch (err) {
      setError(`Erreur lors de la génération: ${err}`);
      logEvolution(`❌ Erreur prévisualisation: ${err}`);
    } finally {
      setIsLoading(false);
    }
  }, [generatePreviewHTML, previewUrl, logEvolution]);

  // Effet pour mettre à jour quand les fichiers changent
  useEffect(() => {
    const debounceTimeout = setTimeout(() => {
      updatePreview();
    }, 500); // Debounce de 500ms

    return () => clearTimeout(debounceTimeout);
  }, [files, updatePreview]);

  // Gérer les messages de l'iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'console') {
        const logEntry = `[${event.data.level.toUpperCase()}] ${event.data.message}`;
        setLogs(prev => [...prev.slice(-99), logEntry]); // Garder 100 logs max
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Fonction pour rafraîchir manuellement
  const handleRefresh = () => {
    setLogs([]);
    updatePreview();
  };

  // Fonction pour ouvrir dans un nouvel onglet
  const openInNewTab = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank');
      logEvolution('🌐 Prévisualisation ouverte dans un nouvel onglet');
    }
  };

  // Fonction pour vider la console
  const clearConsole = () => {
    setLogs([]);
    logEvolution('🧹 Console vidée');
  };

  return (
    <div className="live-preview">
      {/* Header avec contrôles */}
      <div className="preview-header">
        <div className="preview-title">
          <span className="preview-icon">🌐</span>
          <span>Prévisualisation Live</span>
          {activeFile && (
            <span className="active-file">({activeFile})</span>
          )}
        </div>

        <div className="preview-controls">
          <button
            className="quantum-btn small"
            onClick={handleRefresh}
            disabled={isLoading}
            title="Rafraîchir"
          >
            🔄
          </button>

          <button
            className="quantum-btn small"
            onClick={openInNewTab}
            disabled={!previewUrl}
            title="Ouvrir dans un nouvel onglet"
          >
            🔗
          </button>

          <button
            className={`quantum-btn small ${isConsoleOpen ? 'active' : ''}`}
            onClick={() => setIsConsoleOpen(!isConsoleOpen)}
            title="Basculer la console"
          >
            📋 Console ({logs.length})
          </button>
        </div>
      </div>

      {/* Zone de prévisualisation */}
      <div className="preview-content">
        {error ? (
          <div className="preview-error">
            <h3>❌ Erreur de prévisualisation</h3>
            <p>{error}</p>
            <button className="quantum-btn" onClick={handleRefresh}>
              🔄 Réessayer
            </button>
          </div>
        ) : isLoading ? (
          <div className="preview-loading">
            <div className="loading-spinner">🌀</div>
            <p>Génération de la prévisualisation...</p>
          </div>
        ) : previewUrl ? (
          <iframe
            ref={iframeRef}
            src={previewUrl}
            className="preview-iframe"
            title="Prévisualisation MATAT"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div className="preview-empty">
            <h3>🏗️ Aucune prévisualisation</h3>
            <p>Créez des fichiers HTML, CSS ou JS pour voir la prévisualisation.</p>
            <div className="preview-suggestions">
              <p><strong>Types de fichiers supportés :</strong></p>
              <ul>
                <li>📄 HTML (.html)</li>
                <li>🎨 CSS (.css)</li>
                <li>🟨 JavaScript (.js)</li>
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Console développeur */}
      {isConsoleOpen && (
        <div className="preview-console">
          <div className="console-header">
            <span>📋 Console Développeur</span>
            <div className="console-controls">
              <button
                className="quantum-btn small"
                onClick={clearConsole}
                title="Vider la console"
              >
                🧹
              </button>
              <button
                className="quantum-btn small"
                onClick={() => setIsConsoleOpen(false)}
                title="Fermer"
              >
                ❌
              </button>
            </div>
          </div>

          <div className="console-content">
            {logs.length === 0 ? (
              <div className="console-empty">
                Console vide - Les logs JavaScript apparaîtront ici
              </div>
            ) : (
              logs.map((log, index) => {
                const level = log.match(/^\[(.*?)\]/)?.[1]?.toLowerCase() || 'log';
                return (
                  <div key={index} className={`console-entry ${level}`}>
                    {log}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Infos en bas */}
      <div className="preview-footer">
        <div className="preview-stats">
          <span>
            📁 {Object.keys(files).filter(f => f.endsWith('.html')).length} HTML
          </span>
          <span>
            🎨 {Object.keys(files).filter(f => f.endsWith('.css')).length} CSS
          </span>
          <span>
            🟨 {Object.keys(files).filter(f => f.endsWith('.js')).length} JS
          </span>
          {logs.length > 0 && (
            <span>📋 {logs.length} logs</span>
          )}
        </div>

        <div className="preview-url">
          {previewUrl && (
            <span title={previewUrl}>
              🌐 blob://preview-{Date.now()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default LivePreview;
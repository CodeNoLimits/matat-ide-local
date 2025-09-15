import React, { useEffect, useRef, useCallback } from 'react';
import { EditorView } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import { useQuantumStore } from '../stores/quantumStore';

interface CodeEditorProps {
  filePath: string;
  content: string;
  onChange: (content: string) => void;
  language?: string;
}

const CodeEditor: React.FC<CodeEditorProps> = ({
  filePath,
  content,
  onChange,
  language = 'javascript'
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const { generateCodeWithClaude, logEvolution } = useQuantumStore();

  // Détection des commentaires Claude
  const detectClaudeComment = useCallback(async (content: string) => {
    const claudeRegex = /\/\/ @claude:\s*(.+)/i;
    const match = content.match(claudeRegex);

    if (match) {
      const prompt = match[1].trim();
      logEvolution(`🤖 Détection prompt Claude: "${prompt}"`);

      try {
        // Analyser le contexte du fichier
        const context = {
          filePath,
          language,
          currentCode: content,
          projectType: 'web'
        };

        // Appeler Claude Code
        const generatedCode = await generateCodeWithClaude(prompt, context);

        // Insérer le code généré
        if (viewRef.current && generatedCode) {
          const view = viewRef.current;
          const pos = view.state.doc.length;

          const transaction = view.state.update({
            changes: {
              from: pos,
              insert: '\n\n// Généré par Claude Code:\n' + generatedCode
            }
          });

          view.dispatch(transaction);
          logEvolution(`✅ Code inséré: ${generatedCode.substring(0, 100)}...`);
        }
      } catch (error) {
        console.error('Erreur génération Claude:', error);
        logEvolution(`❌ Erreur Claude: ${error}`);

        // Afficher l'erreur dans l'éditeur
        if (viewRef.current) {
          const view = viewRef.current;
          const pos = view.state.doc.length;

          const transaction = view.state.update({
            changes: {
              from: pos,
              insert: `\n\n// Erreur Claude: ${error}\n// Vérifiez que Claude Code est installé et configuré`
            }
          });

          view.dispatch(transaction);
        }
      }
    }
  }, [filePath, language, generateCodeWithClaude, logEvolution]);

  // Fonction d'auto-complétion intelligente
  const intelligentAutoComplete = useCallback((context: any) => {
    // Suggestions basées sur le contexte MATAT OS
    const suggestions = [
      'function',
      'const',
      'let',
      'async',
      'await',
      'import',
      'export',
      'class',
      'interface',
      'type',
      // MATAT OS spécifique
      'quantum',
      'evolution',
      'mutation',
      'healing',
      'consciousness'
    ];

    return suggestions;
  }, []);

  // Initialiser l'éditeur CodeMirror
  useEffect(() => {
    if (!editorRef.current) return;

    // Nettoyer l'éditeur précédent
    if (viewRef.current) {
      viewRef.current.destroy();
    }

    // Configuration des extensions
    const extensions = [
      basicSetup,
      language === 'javascript' ? javascript() : javascript(),
      oneDark,
      EditorView.theme({
        '&': {
          height: '100%',
          fontSize: '14px',
          fontFamily: '"JetBrains Mono", "Monaco", "Courier New", monospace'
        },
        '.cm-scroller': {
          fontFamily: '"JetBrains Mono", "Monaco", "Courier New", monospace'
        },
        '.cm-editor': {
          height: '100%'
        },
        '.cm-focused': {
          outline: 'none'
        },
        // Couleurs MATAT OS
        '.cm-content': {
          background: '#0a0a0a',
          color: '#e0e0e0'
        },
        '.cm-activeLine': {
          backgroundColor: 'rgba(123, 97, 255, 0.1)'
        },
        '.cm-selectionBackground': {
          backgroundColor: 'rgba(123, 97, 255, 0.3)'
        },
        '.cm-cursor': {
          borderColor: '#7b61ff'
        }
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const newContent = update.state.doc.toString();
          onChange(newContent);

          // Détecter les commentaires Claude avec un délai
          setTimeout(() => {
            detectClaudeComment(newContent);
          }, 1000);
        }
      }),
      EditorView.domEventHandlers({
        keydown: (event, view) => {
          // Raccourcis clavier MATAT OS
          if (event.ctrlKey || event.metaKey) {
            switch (event.key) {
              case 's':
                event.preventDefault();
                // Auto-save déclenché
                logEvolution(`💾 Sauvegarde: ${filePath}`);
                return true;
              case '/':
                // Insérer template Claude
                event.preventDefault();
                const transaction = view.state.update({
                  changes: {
                    from: view.state.selection.main.head,
                    insert: '// @claude: '
                  }
                });
                view.dispatch(transaction);
                return true;
            }
          }
          return false;
        }
      })
    ];

    // Créer l'état de l'éditeur
    const state = EditorState.create({
      doc: content,
      extensions
    });

    // Créer la vue
    viewRef.current = new EditorView({
      state,
      parent: editorRef.current
    });

    return () => {
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
    };
  }, [filePath, language, content, onChange, detectClaudeComment, logEvolution]);

  // Mettre à jour le contenu si il change de l'extérieur
  useEffect(() => {
    if (viewRef.current) {
      const currentContent = viewRef.current.state.doc.toString();
      if (currentContent !== content) {
        const transaction = viewRef.current.state.update({
          changes: {
            from: 0,
            to: viewRef.current.state.doc.length,
            insert: content
          }
        });
        viewRef.current.dispatch(transaction);
      }
    }
  }, [content]);

  return (
    <div className="code-editor">
      {/* Header de l'éditeur */}
      <div className="editor-header">
        <div className="file-info">
          <span className="file-icon">📝</span>
          <span className="file-name">{filePath}</span>
          <span className="file-language">{language}</span>
        </div>

        <div className="editor-actions">
          <button
            className="quantum-btn small"
            onClick={() => {
              if (viewRef.current) {
                const pos = viewRef.current.state.selection.main.head;
                const transaction = viewRef.current.state.update({
                  changes: {
                    from: pos,
                    insert: '// @claude: '
                  }
                });
                viewRef.current.dispatch(transaction);
                viewRef.current.focus();
              }
            }}
            title="Insérer prompt Claude (Ctrl/Cmd + /)"
          >
            🤖 Claude
          </button>

          <button
            className="quantum-btn small"
            onClick={() => {
              if (viewRef.current) {
                const content = viewRef.current.state.doc.toString();
                navigator.clipboard.writeText(content);
                logEvolution('📋 Code copié dans le presse-papiers');
              }
            }}
            title="Copier tout le code"
          >
            📋
          </button>
        </div>
      </div>

      {/* Zone d'édition */}
      <div className="editor-content" ref={editorRef} />

      {/* Footer avec raccourcis */}
      <div className="editor-footer">
        <div className="shortcuts">
          <span className="shortcut">
            <kbd>Ctrl/Cmd + /</kbd> Claude Code
          </span>
          <span className="shortcut">
            <kbd>Ctrl/Cmd + S</kbd> Sauvegarder
          </span>
          <span className="shortcut">
            <kbd>Ctrl/Cmd + Z</kbd> Annuler
          </span>
        </div>

        <div className="editor-stats">
          <span>Lignes: {content.split('\n').length}</span>
          <span>Caractères: {content.length}</span>
        </div>
      </div>
    </div>
  );
};

export default CodeEditor;
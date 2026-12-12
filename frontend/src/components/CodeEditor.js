import { useRef } from 'react';
import Editor from '@monaco-editor/react';
import { Copy, RotateCcw, Loader2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const MONACO_LANGUAGE_MAP = {
  c: 'c',
  cpp: 'cpp',
  java: 'java',
  python: 'python',
  javascript: 'javascript',
};

export default function CodeEditor({
  code,
  onChange,
  onRun,
  onCopy,
  onReset,
  language,
  readOnly = false,
}) {
  const { theme } = useTheme();
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;

  const monacoLanguage = MONACO_LANGUAGE_MAP[language] || 'plaintext';
  const monacoTheme = theme === 'dark' ? 'codetrack-dark' : 'codetrack-light';

  const handleBeforeMount = (monaco) => {
    monaco.editor.defineTheme('codetrack-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#0C0C0E',
        'editor.foreground': '#FAFAFA',
        'editor.lineHighlightBackground': '#141417',
        'editorLineNumber.foreground': '#52525B',
        'editorLineNumber.activeForeground': '#A1A1AA',
        'editorGutter.background': '#0C0C0E',
        'editor.selectionBackground': '#27272A',
        'editorCursor.foreground': '#FAFAFA',
      },
    });

    monaco.editor.defineTheme('codetrack-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#09090B',
        'editor.lineHighlightBackground': '#F4F4F5',
        'editorLineNumber.foreground': '#A1A1AA',
        'editorLineNumber.activeForeground': '#27272A',
        'editorGutter.background': '#FFFFFF',
        'editor.selectionBackground': '#E4E4E7',
        'editorCursor.foreground': '#09090B',
      },
    });
  };

  const handleMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      if (onRunRef.current) {
        onRunRef.current();
      }
    });
  };

  return (
    <div className="pane" style={{ minHeight: 0 }}>
      <div className="pane-header">
        <span className="pane-title">
          Editor{' '}
          <span className="mono" style={{ textTransform: 'lowercase', opacity: 0.75 }}>
            ({language})
          </span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onCopy}
            title="Copy code"
          >
            <Copy size={13} strokeWidth={1.5} />
            <span>Copy</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={onReset}
            title="Reset to starter template"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="editor-shell">
        <Editor
          height="100%"
          width="100%"
          language={monacoLanguage}
          theme={monacoTheme}
          value={code}
          onChange={(val) => onChange(val ?? '')}
          beforeMount={handleBeforeMount}
          onMount={handleMount}
          loading={
            <div
              style={{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                color: 'var(--text-muted)',
                fontSize: '13px',
              }}
            >
              <Loader2 size={15} strokeWidth={1.5} className="spin" />
              <span>Loading editor...</span>
            </div>
          }
          options={{
            readOnly,
            fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
            fontSize: 13.5,
            lineHeight: 22,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            insertSpaces: true,
            wordWrap: 'off',
            padding: { top: 14, bottom: 14 },
            renderLineHighlight: 'line',
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
          }}
        />
      </div>
    </div>
  );
}

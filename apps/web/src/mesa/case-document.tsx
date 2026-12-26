import { useEffect, useRef, useState } from 'react';
import { attachmentDocumentInput, readAttachment, type CaseDocumentInput } from '../agentic-workspace/attachments';

export function CaseDocumentForm({ onSave, caseTitle }: { onSave(input: CaseDocumentInput): void; caseTitle: string }) {
  const [title, setTitle] = useState('');
  const [filename, setFilename] = useState('');
  const [content, setContent] = useState('');
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController>();
  useEffect(() => () => request.current?.abort(), []);

  async function load(file: File) {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setReading(true);
    setFilename('');
    setContent('');
    setTitle('');
    setError('');
    try {
      const result = await readAttachment(file, controller.signal);
      if (controller.signal.aborted) return;
      const input = attachmentDocumentInput({ ...result, name: file.name, id: file.name });
      if (!input) {
        setError(result.message || 'Não foi possível ler o arquivo.');
        return;
      }
      setTitle(input.title);
      setContent(input.content);
      setFilename(input.originalFilename);
    } catch {
      if (!controller.signal.aborted) setError('Não foi possível ler o arquivo.');
    } finally {
      if (!controller.signal.aborted) setReading(false);
    }
  }

  return (
    <>
      <p>
        Ao confirmar, o texto ficará em <strong>{caseTitle} → Documentos</strong>. O original fica no seu dispositivo.
        Para enviar o texto ao agente, selecione-o em Materiais.
      </p>
      <label>
        Importar arquivo
        <input
          type="file"
          accept=".pdf,.docx,.txt,.md"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file && (!content || window.confirm('Substituir o texto do documento pelo conteúdo do novo arquivo?')))
              void load(file);
            event.target.value = '';
          }}
        />
      </label>
      {reading && <p role="status">Lendo arquivo…</p>}
      {error && <p role="alert">{error}</p>}
      <label>
        Título do documento
        <input value={title} disabled={reading} onChange={(e) => setTitle(e.target.value)} maxLength={500} />
      </label>
      <label htmlFor="case-text">Texto do documento</label>
      <textarea
        id="case-text"
        className="compose"
        rows={7}
        disabled={reading}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button
        className="primary"
        disabled={reading || !title.trim() || !content.trim()}
        onClick={() =>
          onSave({
            title: title.trim(),
            originalFilename: filename || title.trim().slice(0, 251) + '.txt',
            mimeType: 'text/plain',
            content,
          })
        }
      >
        Guardar no caso
      </button>
    </>
  );
}

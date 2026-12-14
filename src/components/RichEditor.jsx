import { useEffect, useRef, useState } from 'react';
import { Bold, Code2, Heading2, Heading3, Italic, Link2, List, ListOrdered, Pilcrow, Redo2, Undo2, Unlink } from 'lucide-react';

// A simple visual editor: you write and format text like in Word, and it
// stores clean HTML (h2, h3, p, bold, italic, lists, links). Pasted text is
// cleaned so styles from other websites or Word do not come along. The
// server cleans the HTML again on save.

const KEEP = { H2: 'h2', H3: 'h3', H4: 'h3', P: 'p', STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', UL: 'ul', OL: 'ol', LI: 'li', A: 'a', BR: 'br', H1: 'h2' };
const BLOCK = new Set(['DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'BLOCKQUOTE', 'TABLE', 'TR']);

export function cleanHtml(html) {
  const src = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;
  const out = document.createElement('div');
  const walk = (from, to) => {
    for (const node of [...from.childNodes]) {
      if (node.nodeType === 3) {
        to.appendChild(document.createTextNode(node.textContent));
      } else if (node.nodeType === 1) {
        const tag = KEEP[node.tagName];
        if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|META|LINK|TITLE)$/.test(node.tagName)) continue;
        if (tag) {
          const el = document.createElement(tag);
          if (tag === 'a') {
            const href = node.getAttribute('href') || '';
            if (/^(https?:|mailto:|tel:|\/|#)/i.test(href)) el.setAttribute('href', href);
          }
          walk(node, el);
          to.appendChild(el);
        } else if (BLOCK.has(node.tagName)) {
          const p = document.createElement('p');
          walk(node, p);
          if (p.textContent.trim()) to.appendChild(p);
        } else {
          walk(node, to);
        }
      }
    }
  };
  walk(src, out);
  // Drop empty paragraphs and headings left behind.
  out.querySelectorAll('p,h2,h3,li').forEach((el) => {
    if (!el.textContent.trim() && !el.querySelector('br')) el.remove();
  });
  return out.innerHTML;
}

// Browsers add inline styles, spans and font tags while editing (for example
// when pasting or joining two paragraphs). Strip them so only clean tags remain.
function tidy(root) {
  if (!root.querySelector('[style],[class],span,font,div,b,i,a:not([href])')) return;
  root.querySelectorAll('[style],[class]').forEach((el) => {
    el.removeAttribute('style');
    el.removeAttribute('class');
  });
  const swap = (el, tag) => {
    const n = document.createElement(tag);
    while (el.firstChild) n.appendChild(el.firstChild);
    el.replaceWith(n);
  };
  root.querySelectorAll('b').forEach((el) => swap(el, 'strong'));
  root.querySelectorAll('i').forEach((el) => swap(el, 'em'));
  root.querySelectorAll('div').forEach((el) => swap(el, 'p'));
  root.querySelectorAll('span,font,a:not([href])').forEach((el) => el.replaceWith(...el.childNodes));
}

const TOOLS = [
  { icon: Heading2, label: 'Heading', run: () => document.execCommand('formatBlock', false, 'h2'), active: () => block() === 'h2' },
  { icon: Heading3, label: 'Sub-heading', run: () => document.execCommand('formatBlock', false, 'h3'), active: () => block() === 'h3' },
  { icon: Pilcrow, label: 'Normal text', run: () => document.execCommand('formatBlock', false, 'p'), active: () => block() === 'p' },
  null,
  { icon: Bold, label: 'Bold (Ctrl+B)', run: () => document.execCommand('bold'), active: () => document.queryCommandState('bold') },
  { icon: Italic, label: 'Italic (Ctrl+I)', run: () => document.execCommand('italic'), active: () => document.queryCommandState('italic') },
  null,
  { icon: List, label: 'Bullet list', run: () => document.execCommand('insertUnorderedList'), active: () => document.queryCommandState('insertUnorderedList') },
  { icon: ListOrdered, label: 'Numbered list', run: () => document.execCommand('insertOrderedList'), active: () => document.queryCommandState('insertOrderedList') },
  null,
  { icon: Link2, label: 'Add link', link: true },
  { icon: Unlink, label: 'Remove link', run: () => document.execCommand('unlink') },
  null,
  { icon: Undo2, label: 'Undo (Ctrl+Z)', run: () => document.execCommand('undo') },
  { icon: Redo2, label: 'Redo (Ctrl+Y)', run: () => document.execCommand('redo') },
];

function block() {
  try {
    return String(document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
  } catch {
    return '';
  }
}

export default function RichEditor({ value, onChange, placeholder = 'Start writing your article...' }) {
  const ref = useRef(null);
  const last = useRef(null);
  const saved = useRef(null);
  const [, redraw] = useState(0);
  const [code, setCode] = useState(false);
  const [linkBox, setLinkBox] = useState(null);

  // Load the value into the editor only when it changes from outside
  // (opening a post), never while typing, so the cursor does not jump.
  useEffect(() => {
    if (code || !ref.current) return;
    if (value !== last.current) {
      ref.current.innerHTML = value || '';
      last.current = value;
    }
  }, [value, code]);

  useEffect(() => {
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      /* older browsers */
    }
    const onSel = () => {
      if (ref.current && ref.current.contains(document.getSelection()?.anchorNode)) redraw((n) => n + 1);
    };
    document.addEventListener('selectionchange', onSel);
    return () => document.removeEventListener('selectionchange', onSel);
  }, []);

  const emit = () => {
    tidy(ref.current);
    let html = ref.current.innerHTML;
    // A bare line of text at the top level becomes a paragraph.
    if (html && !/^\s*</.test(html)) {
      document.execCommand('formatBlock', false, 'p');
      html = ref.current.innerHTML;
    }
    last.current = html;
    onChange(html);
  };

  const run = (tool) => {
    ref.current.focus();
    if (tool.link) {
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed) {
        setLinkBox({ error: 'Select the words you want to link first.' });
        return;
      }
      saved.current = sel.getRangeAt(0).cloneRange();
      const a = sel.anchorNode?.parentElement?.closest('a');
      setLinkBox({ url: a?.getAttribute('href') || '/' });
      return;
    }
    tool.run();
    emit();
  };

  const applyLink = (e) => {
    e.preventDefault();
    const url = linkBox.url.trim();
    if (!/^(https?:\/\/|\/|mailto:|tel:)/i.test(url)) {
      setLinkBox({ ...linkBox, error: 'Use a site path like /calculators/home-loan-emi or a full https:// address.' });
      return;
    }
    ref.current.focus();
    const sel = document.getSelection();
    sel.removeAllRanges();
    if (saved.current) sel.addRange(saved.current);
    document.execCommand('createLink', false, url);
    setLinkBox(null);
    emit();
  };

  const onPaste = (e) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    const clean = html
      ? cleanHtml(html)
      : text
          .split(/\n{2,}/)
          .map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/\n/g, '<br>')}</p>`)
          .join('');
    document.execCommand('insertHTML', false, clean);
    emit();
  };

  const toggleCode = () => {
    if (!code) {
      setCode(true);
    } else {
      const clean = cleanHtml(value || '');
      last.current = null;
      onChange(clean);
      setCode(false);
    }
  };

  const empty = !String(value || '').replace(/<[^>]+>/g, '').trim();

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        {TOOLS.map((t, i) =>
          t ? (
            <button
              key={t.label}
              type="button"
              title={t.label}
              aria-label={t.label}
              disabled={code}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => run(t)}
              className={`rounded-md p-2 transition disabled:opacity-30 ${!code && t.active?.() ? 'bg-primary text-white' : 'text-body hover:bg-white hover:text-primary'}`}
            >
              <t.icon className="h-4 w-4" />
            </button>
          ) : (
            <span key={`s${i}`} className="mx-1 h-5 w-px bg-slate-200" />
          )
        )}
        <button
          type="button"
          onClick={toggleCode}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${code ? 'bg-primary text-white' : 'text-muted hover:bg-white hover:text-primary'}`}
          title="Edit the HTML directly (advanced)"
        >
          <Code2 className="h-4 w-4" /> {code ? 'Back to editor' : 'HTML'}
        </button>
      </div>

      {linkBox && (
        <form onSubmit={applyLink} className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-primary/5 px-3 py-2 text-sm">
          {linkBox.url !== undefined ? (
            <>
              <span className="font-medium text-heading">Link to</span>
              <input autoFocus className="input-field h-9 min-w-[260px] flex-1 py-1 text-sm" value={linkBox.url} onChange={(e) => setLinkBox({ ...linkBox, url: e.target.value, error: '' })} placeholder="/calculators/home-loan-emi" />
              <button className="btn-primary h-9 px-4 py-1 text-sm">Add link</button>
            </>
          ) : null}
          <button type="button" onClick={() => setLinkBox(null)} className="text-sm text-muted hover:text-heading">
            {linkBox.url !== undefined ? 'Cancel' : 'OK'}
          </button>
          {linkBox.error && <span className="w-full text-xs text-red-600">{linkBox.error}</span>}
        </form>
      )}

      {code ? (
        <textarea
          className="block min-h-[520px] w-full resize-y border-0 p-5 font-mono text-sm leading-6 text-heading focus:outline-none"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
        />
      ) : (
        <div className="relative">
          {empty && <p className="pointer-events-none absolute left-6 top-5 text-base text-muted">{placeholder}</p>}
          <div
            ref={ref}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="Article"
            onInput={emit}
            onBlur={emit}
            onPaste={onPaste}
            className="min-h-[520px] px-6 py-5 text-base leading-8 text-body focus:outline-none [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-heading [&_h2:first-child]:mt-0 [&_h3]:mb-1 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-heading [&_li]:mt-1 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-7 [&_p]:mt-3 [&_p:first-child]:mt-0 [&_strong]:font-semibold [&_strong]:text-heading [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-7"
          />
        </div>
      )}
    </div>
  );
}

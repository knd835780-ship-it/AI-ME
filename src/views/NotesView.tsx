import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  CheckSquare,
  FolderPlus,
  Heading2,
  Italic,
  List,
  Paperclip,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type { NoteAttachment, NoteItem } from '../types/lifeOs';

const DEFAULT_FOLDERS = ['Work', 'Personal', 'Ideas', 'Journal'];

export function NotesView() {
  const { state, copy, addNote, updateNote, deleteNote } = useLifeOs();
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [customFolders, setCustomFolders] = useState<string[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [addingFolder, setAddingFolder] = useState(false);
  const [search, setSearch] = useState('');

  const [activeNoteId, setActiveNoteId] = useState<string>(state.notes[0]?.id ?? '');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftFolder, setDraftFolder] = useState('Work');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const folders = useMemo(() => {
    const set = new Set<string>([...DEFAULT_FOLDERS, ...customFolders]);
    for (const n of state.notes) set.add(n.folder);
    return Array.from(set);
  }, [state.notes, customFolders]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.notes]
      .filter((n) => {
        if (selectedFolder !== 'All' && n.folder !== selectedFolder) return false;
        if (q && !`${n.title} ${n.content}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [state.notes, selectedFolder, search]);

  const activeNote = useMemo(
    () => state.notes.find((n) => n.id === activeNoteId) ?? filteredNotes[0] ?? null,
    [state.notes, activeNoteId, filteredNotes]
  );

  useEffect(() => {
    if (activeNote) {
      setDraftTitle(activeNote.title);
      setDraftContent(activeNote.content);
      setDraftFolder(activeNote.folder);
      setSaveState('idle');
    }
  }, [activeNote?.id]);

  // Debounced auto-save when draft differs from activeNote
  useEffect(() => {
    if (!activeNote) return;
    if (
      draftTitle === activeNote.title &&
      draftContent === activeNote.content &&
      draftFolder === activeNote.folder
    ) {
      return;
    }
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void updateNote({
        ...activeNote,
        title: draftTitle.trim() || 'Untitled Note',
        content: draftContent,
        folder: draftFolder,
      });
      setSaveState('saved');
    }, 650);
    return () => window.clearTimeout(timer);
  }, [draftTitle, draftContent, draftFolder, activeNote]);

  const handleCreateNote = async () => {
    const targetFolder = selectedFolder === 'All' ? 'Personal' : selectedFolder;
    const created = await addNote({
      title: 'Untitled Note',
      content: '',
      folder: targetFolder,
      pinned: false,
      attachments: [],
    });
    setActiveNoteId(created.id);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (trimmed) {
      setCustomFolders((prev) => Array.from(new Set([...prev, trimmed])));
      setSelectedFolder(trimmed);
    }
    setNewFolderName('');
    setAddingFolder(false);
  };

  const insertFormatting = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftContent((prev) => `${prev}${prev ? '\n' : ''}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = draftContent.slice(0, start) + snippet + draftContent.slice(end);
    setDraftContent(next);
    window.setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    }, 0);
  };

  const handleAttachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeNote) return;

    const sizeLabel =
      file.size < 1024
        ? `${file.size} B`
        : file.size < 1024 * 1024
          ? `${Math.round(file.size / 1024)} KB`
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

    const commitAttachment = (dataUrl?: string) => {
      const att: NoteAttachment = {
        id: `att-${Date.now()}`,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeLabel,
        dataUrl,
      };
      void updateNote({
        ...activeNote,
        attachments: [...activeNote.attachments, att],
      });
    };

    if (file.type.startsWith('image/') && file.size <= 300 * 1024) {
      const reader = new FileReader();
      reader.onload = () => commitAttachment(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      commitAttachment();
    }
    e.target.value = '';
  };

  const handleRemoveAttachment = (attId: string) => {
    if (!activeNote) return;
    void updateNote({
      ...activeNote,
      attachments: activeNote.attachments.filter((a) => a.id !== attId),
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.notes.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.notes.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCreateNote()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {copy.notes.newNote}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[560px]">
        {/* Folders & Note List */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.notes.searchPlaceholder}
              aria-label={copy.notes.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Folder Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedFolder('All')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                selectedFolder === 'All'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {copy.notes.allFolders}
            </button>
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setSelectedFolder(folder)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                  selectedFolder === folder
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {folder}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAddingFolder((v) => !v)}
              aria-label="Create note folder"
              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          {addingFolder && (
            <form onSubmit={handleCreateFolder} className="flex gap-2">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                aria-label="New folder name"
                className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg"
              >
                Add
              </button>
            </form>
          )}

          {/* Notes List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto flex-1">
            {filteredNotes.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                No notes in this folder.
              </p>
            ) : (
              filteredNotes.map((note: NoteItem) => {
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setActiveNoteId(note.id)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selected
                        ? 'bg-blue-50/80 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {note.title}
                      </p>
                      {note.pinned && (
                        <Pin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                      {note.folder} · {note.content.replace(/[#*\[\]-]/g, '').trim() || 'Empty note'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Note Editor */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-4">
          {!activeNote ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Select a note or create a new one to start writing.
              </p>
              <button
                type="button"
                onClick={() => void handleCreateNote()}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg"
              >
                {copy.notes.newNote}
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Note folder"
                    value={draftFolder}
                    onChange={(e) => setDraftFolder(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200"
                  >
                    {folders.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {saveState === 'saving' ? 'Saving...' : copy.notes.saved}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void updateNote({ ...activeNote, pinned: !activeNote.pinned })
                    }
                    aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                    className={`p-2 rounded-lg text-xs inline-flex items-center gap-1 ${
                      activeNote.pinned
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach file or image"
                    className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleAttachFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => void deleteNote(activeNote.id)}
                    aria-label={`Delete note '${activeNote.title}'`}
                    className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                aria-label="Note title"
                placeholder="Note title..."
                className="text-xl font-semibold bg-transparent border-0 focus:outline-none text-slate-900 dark:text-slate-100"
              />

              {/* Rich Formatting Toolbar */}
              <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => insertFormatting('## ')}
                  aria-label="Insert heading"
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('**bold text**')}
                  aria-label="Insert bold"
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('*italic text*')}
                  aria-label="Insert italic"
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n- ')}
                  aria-label="Insert bullet item"
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertFormatting('\n[ ] ')}
                  aria-label="Insert checklist item"
                  className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 rounded"
                >
                  <CheckSquare className="w-4 h-4" />
                </button>
              </div>

              <textarea
                ref={textareaRef}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                aria-label="Note content"
                placeholder="Write thoughts, checklists, or summaries..."
                className="flex-1 min-h-[280px] w-full resize-none bg-transparent text-sm leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none"
              />

              {activeNote.attachments.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Attachments ({activeNote.attachments.length})
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {activeNote.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center gap-2 p-2 border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
                      >
                        {att.dataUrl && (
                          <img
                            src={att.dataUrl}
                            alt={att.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium text-slate-800 dark:text-slate-200 max-w-[140px] truncate">
                            {att.name}
                          </p>
                          <p className="text-[11px] text-slate-500">{att.sizeLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(att.id)}
                          aria-label={`Remove attachment '${att.name}'`}
                          className="text-slate-400 hover:text-red-600 ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

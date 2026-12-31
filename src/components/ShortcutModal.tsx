import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ShortcutIcon } from './ShortcutIcon.tsx';
import type {
  ShortcutActionType,
  ShortcutCategory,
  ShortcutIconName,
  ShortcutItem,
} from '../types/nexus.ts';

interface ShortcutModalProps {
  open: boolean;
  editingShortcut: ShortcutItem | null;
  onClose: () => void;
  onSave: (data: Omit<ShortcutItem, 'id' | 'createdAt'>, existingId?: string) => void;
}

const CATEGORIES: ShortcutCategory[] = [
  'Sistem',
  'Aplikasi',
  'Folder',
  'CLI Snippet',
];

const ACTION_TYPES: ShortcutActionType[] = [
  'PowerShell',
  'Launch App',
  'Open Folder',
  'Copy Snippet',
];

const ICON_OPTIONS: ShortcutIconName[] = [
  'terminal',
  'refresh',
  'rotate',
  'trash',
  'plug',
  'zap',
  'activity',
  'folder',
  'code',
  'globe',
  'shield',
  'cpu',
  'copy',
];

export function ShortcutModal({
  open,
  editingShortcut,
  onClose,
  onSave,
}: ShortcutModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ShortcutCategory>('Sistem');
  const [type, setType] = useState<ShortcutActionType>('PowerShell');
  const [command, setCommand] = useState('');
  const [icon, setIcon] = useState<ShortcutIconName>('terminal');
  const [pinned, setPinned] = useState(false);
  const [destructive, setDestructive] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingShortcut) {
      setName(editingShortcut.name);
      setDescription(editingShortcut.description);
      setCategory(editingShortcut.category);
      setType(editingShortcut.type);
      setCommand(editingShortcut.command);
      setIcon(editingShortcut.icon);
      setPinned(editingShortcut.pinned);
      setDestructive(Boolean(editingShortcut.destructive));
    } else {
      setName('');
      setDescription('');
      setCategory('Sistem');
      setType('PowerShell');
      setCommand('');
      setIcon('terminal');
      setPinned(false);
      setDestructive(false);
    }
    setError('');
  }, [open, editingShortcut]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama shortcut wajib diisi.');
      return;
    }
    if (!command.trim()) {
      setError('Isi perintah atau path wajib diisi.');
      return;
    }

    onSave(
      {
        name: name.trim(),
        description:
          description.trim() || `${type} action in ${category}`,
        category,
        type,
        command: command.trim(),
        icon,
        pinned,
        destructive,
      },
      editingShortcut?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcut-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        className="nexus-glass-modal w-full max-w-[520px] rounded-xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <h3
            id="shortcut-modal-title"
            className="text-[14.5px] font-semibold text-[#F3F4F6]"
          >
            {editingShortcut ? 'Edit Shortcut' : 'Tambah Shortcut Baru'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3.5 max-h-[75vh] overflow-y-auto nexus-scroll">
          {error && (
            <div className="px-3 py-2 rounded-md bg-rose-500/15 border border-rose-500/35 text-[12px] text-rose-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#D1D5DB]">
                Nama Shortcut
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="mis. Flush DNS Cache"
                className="h-9 px-3 rounded-md bg-black/40 border border-white/[0.1] text-[13px] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-amber-500/60"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#D1D5DB]">
                Deskripsi Singkat
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Keterangan singkat aksi"
                className="h-9 px-3 rounded-md bg-black/40 border border-white/[0.1] text-[13px] text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-amber-500/60"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#D1D5DB]">
                Kategori
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ShortcutCategory)}
                className="h-9 px-3 rounded-md bg-[#0E1015] border border-white/[0.1] text-[13px] text-[#F3F4F6] focus:outline-none focus:border-amber-500/60"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-[#D1D5DB]">
                Tipe Aksi
              </span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ShortcutActionType)}
                className="h-9 px-3 rounded-md bg-[#0E1015] border border-white/[0.1] text-[13px] text-[#F3F4F6] focus:outline-none focus:border-amber-500/60"
              >
                {ACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[#D1D5DB]">
              Isi Perintah / Path
            </span>
            <textarea
              rows={2}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder={
                type === 'Open Folder'
                  ? 'C:\\Users\\Public\\Downloads'
                  : type === 'Launch App'
                    ? 'wt.exe -p "PowerShell"'
                    : 'ipconfig /flushdns'
              }
              className="px-3 py-2 rounded-md bg-black/40 border border-white/[0.1] font-mono text-[12px] text-amber-100 placeholder-[#6B7280] focus:outline-none focus:border-amber-500/60 resize-none"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[#D1D5DB]">Ikon</span>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setIcon(opt)}
                  title={opt}
                  className={`w-8 h-8 rounded-md flex items-center justify-center border transition-colors cursor-pointer ${
                    icon === opt
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-white/[0.03] border-white/[0.08] text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08]'
                  }`}
                >
                  <ShortcutIcon name={opt} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[#D1D5DB] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-amber-500 w-3.5 h-3.5 rounded"
              />
              Pin ke Dashboard Overview
            </label>
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[#D1D5DB] cursor-pointer">
              <input
                type="checkbox"
                checked={destructive}
                onChange={(e) => setDestructive(e.target.checked)}
                className="accent-amber-500 w-3.5 h-3.5 rounded"
              />
              Minta konfirmasi sebelum eksekusi
            </label>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-white/[0.08] bg-black/25 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md text-[12.5px] font-medium text-[#D1D5DB] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-md text-[12.5px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            {editingShortcut ? 'Simpan Perubahan' : 'Simpan Shortcut'}
          </button>
        </div>
      </form>
    </div>
  );
}

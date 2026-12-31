import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  commandPreview?: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  commandPreview,
  confirmLabel = 'Proceed',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={onCancel}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="nexus-confirm-title"
    >
      <div
        className="nexus-glass-modal w-full max-w-[440px] rounded-xl p-5 flex flex-col gap-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3
                id="nexus-confirm-title"
                className="text-[14.5px] font-semibold text-[#F3F4F6]"
              >
                {title}
              </h3>
              <p className="text-[12px] text-[#9CA3AF] mt-0.5">
                Confirmation required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 rounded text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[13px] leading-relaxed text-[#D1D5DB]">
          {description}
        </p>

        {commandPreview && (
          <div className="px-3 py-2 rounded-lg bg-black/45 border border-white/[0.08] font-mono text-[11.5px] text-amber-200/90 break-all">
            {commandPreview}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-md text-[12.5px] font-medium text-[#D1D5DB] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold text-[#050608] bg-amber-500 hover:bg-amber-400 transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

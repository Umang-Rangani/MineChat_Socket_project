import { X, Trash2 } from "lucide-react";

export default function DeleteMessageDialog({
  isOpen,
  title,
  message,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/40 px-3 backdrop-blur-[2px]">
      <div className="w-full max-w-[300px] rounded-xl bg-white p-4 shadow-xl sm:max-w-[320px] sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex gap-2 items-center">
            <div className="flex size-9 items-center justify-center rounded-full bg-red-50 text-red-500">
              <Trash2 size={18} />
            </div>
            <h2 className="text-base font-semibold text-[#111b21]">{title}</h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="flex size-7 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100"
          >
            <X size={17} />
          </button>
        </div>

        <p className="mt-1.5 text-xs leading-5 text-[#667781] sm:text-[13px]">
          {message}
        </p>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#d1d7db] px-3.5 py-2 text-xs font-medium text-[#54656f] transition hover:bg-gray-50 sm:text-sm"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-red-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-600 sm:text-sm"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

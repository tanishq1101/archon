import * as AlertDialog from "@radix-ui/react-alert-dialog";

export default function Confirm({ open, onOpenChange, title, description, confirmLabel = "Delete", onConfirm }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-ink/40 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 border border-ink bg-paper-50 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2">
          <div className="flex items-center justify-between border-b border-ink bg-stop px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
            <span>Confirm</span>
            <span>Irreversible</span>
          </div>
          <div className="p-5">
            <AlertDialog.Title className="title text-2xl text-ink">{title}</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-6 text-ink-2">{description}</AlertDialog.Description>
            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel className="btn-ghost">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action className="btn border border-stop bg-stop text-white hover:bg-stop/90" onClick={onConfirm}>
                {confirmLabel}
              </AlertDialog.Action>
            </div>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

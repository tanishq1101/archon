import * as AlertDialog from "@radix-ui/react-alert-dialog";

export default function Confirm({ open, onOpenChange, title, description, confirmLabel = "Delete", onConfirm }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-forest-deep/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-line bg-paper-50 shadow-panel data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <div className="flex items-center justify-between border-b border-line bg-stop-tint px-6 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-stop">
            <span>Confirmation Required</span>
            <span>Irreversible</span>
          </div>
          <div className="p-6">
            <AlertDialog.Title className="title text-2xl text-ink">{title}</AlertDialog.Title>
            <AlertDialog.Description className="mt-2.5 text-sm leading-6 text-ink-3">{description}</AlertDialog.Description>
            <div className="mt-7 flex justify-end gap-2.5">
              <AlertDialog.Cancel className="btn-ghost">Cancel</AlertDialog.Cancel>
              <AlertDialog.Action className="btn bg-stop text-white hover:bg-stop/90" onClick={onConfirm}>
                {confirmLabel}
              </AlertDialog.Action>
            </div>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

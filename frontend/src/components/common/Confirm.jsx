import * as AlertDialog from "@radix-ui/react-alert-dialog";

export default function Confirm({ open, onOpenChange, title, description, confirmLabel = "Delete", onConfirm }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-[60] bg-forest-deep/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content className="fixed left-1/2 top-1/2 z-[60] w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-paper-50 p-7 shadow-panel data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <AlertDialog.Title className="title text-[26px] text-ink">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2.5 text-[15px] leading-7 text-ink-2">{description}</AlertDialog.Description>
          <div className="mt-7 flex justify-end gap-2.5">
            <AlertDialog.Cancel className="btn-ghost">Cancel</AlertDialog.Cancel>
            <AlertDialog.Action className="btn bg-stop text-white hover:bg-stop/90" onClick={onConfirm}>
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

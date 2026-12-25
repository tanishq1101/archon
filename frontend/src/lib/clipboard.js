import { toast } from "sonner";

/** Copies text and says so. Says so, too, when the browser refuses. */
export async function copyText(text, message = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
    return true;
  } catch {
    toast.error("Your browser blocked copying. Select the text and copy it by hand.");
    return false;
  }
}

/**
 * Copy text to the clipboard. Returns false if the browser refused
 * (then the caller tells the user to copy by hand).
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

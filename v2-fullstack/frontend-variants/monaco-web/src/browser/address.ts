export function resizePathInput(): void {
  const el = document.getElementById('path-input');
  if (!el) return;
  (el as HTMLInputElement).style.height = 'auto';
  (el as HTMLInputElement).style.height = ((el as HTMLInputElement).scrollHeight + 2) + 'px';
}

export function setCurrentDir(path: string): void {
  // stored in state via caller
}

export function setPathInputValue(value: string): void {
  const el = document.getElementById('path-input');
  if (el) (el as HTMLInputElement).value = value;
}

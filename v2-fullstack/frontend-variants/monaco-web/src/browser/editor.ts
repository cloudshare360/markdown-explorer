export interface EditorHandle {
  getValue(): string;
  setValue(v: string): void;
  setReadOnly(r: boolean): void;
  focus(): void;
  onDidChangeModelContent(cb: () => void): void;
  scrollTop: number;
  setScrollTop(v: number): void;
  scrollHeight: number;
  clientHeight: number;
}

export function createEditor(container: HTMLElement, initialValue: string, language: string, readOnly: boolean): EditorHandle {
  const editor = (window as any).monaco.editor.create(container, {
    value: initialValue,
    language: language || '',
    readOnly: readOnly,
    theme: 'vs',
    automaticLayout: true,
    fontSize: 13,
    lineHeight: 1.6,
    tabSize: 2,
    minimap: { enabled: false }
  });
  return {
    getValue: () => editor.getValue(),
    setValue: (v) => editor.setValue(v),
    setReadOnly: (r) => editor.updateOptions({ readOnly: r }),
    focus: () => editor.focus(),
    onDidChangeModelContent: (cb) => editor.onDidChangeModelContent(cb),
    get scrollTop() { return editor.getScrollTop(); },
    setScrollTop(v) { editor.setScrollTop(v); },
    get scrollHeight() { return editor.getScrollInfo().scrollHeight; },
    get clientHeight() { return editor.getScrollInfo().viewportHeight; }
  };
}

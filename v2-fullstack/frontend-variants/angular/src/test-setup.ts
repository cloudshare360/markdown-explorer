// CDN globals used by the preview component (marked/mermaid/drawio/hljs).
(window as any).marked = { parse: (s: string) => '<p>' + s + '</p>' };
(window as any).mermaid = { initialize: () => {}, run: () => Promise.resolve() };
(window as any).hljs = { highlightElement: () => {} };

export {};

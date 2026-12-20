export const CHUNK_SIZE = 65536;
export const MAX_READ = 2 * 1024 * 1024;

export const EXT_ICON: Record<string, string> = {
  md: '\uD83D\uDCDD', markdown: '\uD83D\uDCDD', tf: '\u2699\uFE0F', json: '\uD83D\uDD22',
  yml: '\uD83D\uDD22', yaml: '\uD83D\uDD22', sh: '\uD83D\uDC0D', py: '\uD83D\uDC0D',
  html: '\uD83D\uDC0C', css: '\uD83D\uDCAB', js: '\uD83D\uDC00'
};

export const EXT_LANG: Record<string, string> = {
  tf: 'hcl', hcl: 'hcl', json: 'json', yml: 'yaml', yaml: 'yaml', sh: 'bash',
  js: 'javascript', py: 'python', html: 'xml', xml: 'xml', css: 'css'
};

export const FOLDER_CLOSED = '\uD83D\uDCC1';
export const FOLDER_OPEN = '\uD83D\uDCC2';
export const FILE_ICON = '\uD83D\uDCC4';

export const BINARY_EXT: Record<string, number | null> = {
  pdf: 1, doc: 1, docx: 1, xlsx: 1, pptx: 1, xls: 1, ppt: 1, zip: 1, tar: 1, gz: 1, tgz: 1,
  bz2: 1, xz: 1, '7z': 1, rar: 1, jar: 1, war: 1, dmg: 1, iso: 1, exe: 1, dll: 1, so: 1,
  dylib: 1, bin: 1, o: 1, a: 1, class: 1, png: 1, jpg: 1, jpeg: 1, gif: 1, svg: 1, bmp: 1,
  webp: 1, ico: 1, tif: 1, tiff: 1, psd: 1, mp3: 1, mp4: 1, mov: 1, avi: 1, wav: 1, ttf: 1,
  otf: 1, woff: 1, woff2: 1, eot: 1, sqlite: 1, pkg: 1, img: 1, msi: 1, deb: 1, rpm: 1,
  apk: 1, vmdk: 1, vdi: 1, ova: 1, qcow2: 1, wasm: 1, pyc: 1, epub: 1, mobi: 1, txt: null
};

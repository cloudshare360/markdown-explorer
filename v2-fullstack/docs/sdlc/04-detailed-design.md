# 04-detailed-design.md — Detailed Design (v2-fullstack back-end)

Component/contract-level design derived from `03-design.md` and source. Each module: inputs, outputs, algorithms, error codes.

## CLI — `backend/src/cli.js`
- `parseArgs(args)` → `{ port, root, help }`. Defaults `port=8088`, `root=process.cwd()`, `help=false`.
  - `-p`/`--port` → next arg parsed int (no validation; NaN → listen error if invalid).
  - `-h`/`--help` → `help=true`.
  - any other arg → `root = path.resolve(a)` (last wins).
- `main(args)` → if `help`: print `Usage: markdown-explorer [folder] [-p port]`, `process.exit(0)`. Else `createServer(root).listen(port, log)`. Returns server. Exports `{ parseArgs, main }`.

## App/router — `backend/src/app.js`
- `createRequestHandler(root)` → `(req, res)`: parse `new URL(req.url, 'http://localhost')`, dispatch:
  - `/api/tree` → `handleTree(req,res,{root,url})`
  - `/api/state` → `handleState(req,res)` (no root needed)
  - `/api/file` → `handleFile(req,res,{root,url})`
  - `/api/raw` → `handleRaw(req,res,{root,url})`
  - else → `handleStatic(req,res,{url})`
- `createServer(root)` → `http.createServer(handler)`. Exports both.

## lib/constants.js
- Values: `IGNORE_DIRS` Set, `MAX_READ=2*1024*1024`, `MAX_WRITE=10*1024*1024`, `MAX_RAW=25*1024*1024`, `PROBE_BYTES=8192`, `STATE_FILE='/tmp/markdown-explorer-state.json'`, `RAW_TYPES` map, `STATIC_TYPES` map.

## lib/content.js
- `isBinaryBuffer(buf)`:
  - `!buf || !buf.length` → false
  - `buf.includes(0)` → true
  - else count `b<7 || (b>14 && b<32)`; return `count/len > 0.3`
- `readRange(file, start, length, cb)`:
  - `fs.open(file,'r')`; if err `cb(err)`
  - loop `step()`: `remaining=length-total`; if `<=0` close & `cb(null, Buffer.concat(chunks))`
  - `buf=Buffer.alloc(Math.min(65536, remaining))`; `fs.read(fd,buf,0,buf.length,start+total,...)`; if err close & `cb(err)`; if `n===0` close & `cb(null, concat)`; else push `buf.subarray(0,n)`, `total+=n`, recurse.
- `utf8SafeLength(buf, atEof)`:
  - if `atEof || !buf.length` → `buf.length`
  - scan `i=buf.length-1` back while `i>=0 && cont<3 && (buf[i]&0xC0)===0x80`, `cont++`
  - if `i<0` → `buf.length`
  - lead `b=buf[i]`; `need = (b&0xE0)===0xC0?2 : (b&0xF0)===0xE0?3 : (b&0xF8)===0xF0?4 : 1`
  - `have=buf.length-i`; if `need>1 && have<need` → `i` (trim) else `buf.length`
- Exports `{ isBinaryBuffer, readRange, utf8SafeLength }`.

## lib/paths.js
- `safePath(root, rel)`:
  - falsy `rel` → `root`
  - `abs = path.resolve(root, rel)`
  - `rootPrefix = root.endsWith(path.sep) ? root : root + path.sep`
  - return `(abs !== root && !abs.startsWith(rootPrefix)) ? null : abs`
- Exports `{ safePath }`.

## lib/respond.js
- `send(res, code, body, type)` → `res.writeHead(code, {'Content-Type':type,'Cache-Control':'no-store'}); res.end(body)`
- `json(res, code, obj)` → `send(res, code, JSON.stringify(obj), 'application/json')`
- Exports `{ send, json }`.

## lib/state.js
- `loadState()` → try `JSON.parse(fs.readFileSync(STATE_FILE,'utf8'))`; catch → `{ file:null, expanded:[] }`
- `saveState(state)` → `fs.writeFileSync(STATE_FILE, JSON.stringify(state))`
- Exports both.

## lib/tree.js
- `ignored(name)`: `name.startsWith('.')` or `IGNORE_DIRS.has(name)` or `name==='terraform.tfstate'/'terraform.tfstate.backup'` or `/\.tfstate/.test(name)`.
- `buildTree(dir, rel, lazy)`:
  - `entries = fs.readdirSync(dir,{withFileTypes:true})` catch → `[]`
  - filter `!ignored(e.name)`
  - sort: dirs-first (`a.isDirectory()!==b.isDirectory()` → dir first), then `a.name.localeCompare(b.name)`
  - for each: `childRel = rel ? rel+'/'+e.name : e.name`
    - dir → `{ type:'dir', name:e.name, path:childRel, lazy }`
    - file → `{ type:'file', name:e.name, path:childRel }`
    - else skip (symlink/etc.)
- Exports `{ ignored, buildTree }`.

## routes/tree.js — `/api/tree`
- `rel = url.searchParams.get('path') || ''`
- `abs = safePath(root, rel)`; null → 403 `{error:'Forbidden path'}`
- `statSync(abs)`: err → 404 `{error:String(e)}`; `!isDirectory()` → 400 `{error:'Not a directory'}`
- success → 200 `{ path: path.relative(root, abs), root, children: buildTree(abs, path.relative(root,abs), true) }`

## routes/file.js — `/api/file`
- `rel = url.searchParams.get('path')`; `abs = safePath(root, rel)`; null → 403.
- **GET**:
  1. `fs.stat(abs)`; err or `!isFile()` → 404 `{error:'Not found'}`
  2. `relOut = path.relative(root, abs)`
  3. probe: `readRange(abs,0,PROBE_BYTES)`; err → 500
  4. `isBinaryBuffer(probe)` → 415 `{error:'Binary file not editable', binary:true}`
  5. range mode if `offset != null || limit != null`:
     - `offset = max(0, parseInt(offset||'0',10)||0)`
     - `limit = min(1048576, max(1, parseInt(limit||'65536',10)||65536))`
     - if `offset >= st.size` → 200 `{ path:relOut, content:'', offset, nextOffset:st.size, size:st.size, eof:true }`
     - else `readRange(abs, offset, min(limit, st.size-offset))`; err → 500
     - `atEof = offset+buf.length >= st.size`; `safeLen = utf8SafeLength(buf, atEof)`; if 0 → `buf.length`
     - 200 `{ path:relOut, content: buf.subarray(0,safeLen).toString('utf8'), offset, nextOffset: offset+safeLen, size:st.size, eof: offset+safeLen>=st.size }`
  6. plain mode: `st.size > MAX_READ` → 413 `{error:'File too large', size:st.size, max:MAX_READ}`; else `fs.readFile(abs,'utf8')` (err→500) → 200 `{ path:relOut, content:data }`
- **PUT**:
  - accumulate `body`; on chunk, if `body.length > MAX_WRITE` → `tooBig=true; req.destroy()`
  - on end: `tooBig` → 413 `{error:'Too large'}`; else `fs.writeFile(abs, body,'utf8')` (err→500) → 200 `{ ok:true, path:path.relative(root,abs), bytes:body.length }`
- other → 405 `{error:'Method not allowed'}`

## routes/raw.js — `/api/raw`
- `rel = url.searchParams.get('path')`; `safePath` → 403.
- `fs.stat(abs)`; err or `!isFile()` → 404 `{error:'Not found'}`; `st.size > MAX_RAW` → 413 `{error:'File too large'}`.
- `fs.readFile(abs)` (err→500) → 200 raw bytes, `RAW_TYPES[extname(abs).toLowerCase()] || 'application/octet-stream'`.
- Any method; accepts HEAD implicitly (no explicit check).

## routes/state.js — `/api/state`
- GET → 200 `loadState()`
- PUT: accumulate body; on end `JSON.parse(body)` → `saveState` → 200 `{ok:true}`; parse err → 400 `{error:String(e)}`
- other → 405

## routes/static.js — static
- `FRONTEND_DIR = path.join(__dirname,'..','..','..','frontend')`
- `/favicon.ico` → 204 empty
- `rel = decodeURIComponent(p==='/'?'index.html':p.slice(1))`; decode err → 400 `Bad request`
- `resolveStatic(rel)`: `abs=path.resolve(FRONTEND_DIR, rel)`; null if outside; else `abs`
- outside → 403 `Forbidden`; stat err/not file → 404 `Not found`; readFile err → 500 `Read failed`; else 200 with `STATIC_TYPES[ext] || 'application/octet-stream'`
- Exports `{ handleStatic, FRONTEND_DIR }`.

## Error/status matrix
- 403 `Forbidden path` (safePath null) / `Forbidden` (static outside frontend)
- 400 `Not a directory` (tree) / `Bad request` (static decode)
- 404 `Not found` (file/raw stat; static missing) / tree stat error string
- 405 `Method not allowed` (file/state non-GET/PUT)
- 413 `File too large` (file plain over MAX_READ; raw over MAX_RAW) / `Too large` (PUT over MAX_WRITE)
- 415 `Binary file not editable` (+binary:true)
- 500 read/write/stat errors (`String(e)`)

## Request sequence (GET /api/file plain + chunked fallback)

```mermaid
sequenceDiagram
    autonumber
    participant F as frontend/js/files.js
    participant S as backend/src/routes/file.js
    participant L as backend/src/lib/content.js
    participant FS as filesystem

    F->>S: GET /api/file?path=README.md
    S->>S: safePath(root, rel) -> abs (403 if null)
    S->>FS: stat(abs)
    FS-->>S: stats
    S->>L: readRange(abs,0,8192) probe
    L->>FS: fs.open/read/close
    FS-->>L: probe buffer
    L-->>S: isBinaryBuffer(probe)
    alt binary
        S-->>F: 415 { error:'Binary file not editable', binary:true }
    else text
        alt no offset/limit (plain)
            alt size > MAX_READ (2MB)
                S-->>F: 413 { error:'File too large', size, max }
                F->>F: openChunked(path)
                F->>S: GET /api/file?path=..&offset=0&limit=65536
                S->>L: readRange(offset, min(limit,size-offset))
                L-->>S: buf (utf8SafeLength)
                S-->>F: 200 { content, offset, nextOffset, size, eof }
                F->>F: set chunkedFile, readOnly, render
            else size <= MAX_READ
                S->>FS: fs.readFile(abs,'utf8')
                FS-->>S: data
                S-->>F: 200 { path, content }
                F->>F: load editor, render
            end
        else range mode (offset/limit present)
            S->>L: readRange(offset, min(limit,size-offset))
            L-->>S: buf (utf8SafeLength)
            S-->>F: 200 { content, offset, nextOffset, size, eof }
        end
    end
```

## Error/status decision tree (GET /api/file)

```mermaid
flowchart TD
    A[GET /api/file?path=] --> B{safePath null?}
    B -- yes --> E403[403 Forbidden path]
    B -- no --> C{stat ok and isFile?}
    C -- no --> E404[404 Not found]
    C -- yes --> D{binary probe first 8KB}
    D -- binary --> E415[415 Binary not editable]
    D -- text --> E{offset or limit present?}
    E -- yes --> R[range read + utf8SafeLength]
    R --> S200[200 chunk {content,nextOffset,size,eof}]
    E -- no --> F{size > MAX_READ?}
    F -- yes --> E413[413 File too large]
    F -- no --> G[fs.readFile utf8]
    G --> S200B[200 {path, content}]
```

## Concurrency/IO notes
- All filesystem ops async except `tree.js` (statSync) and `state.js` (sync read/write). `readRange` uses open/read/close with recursion; fd always closed on completion/error.
- PUT body accumulation unbounded until MAX_WRITE check per chunk; request destroyed when exceeded.

import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ApiService]
    });
    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('fetchTree builds the correct URL with a path', () => {
    service.fetchTree('sub').subscribe();
    const req = httpMock.expectOne(r => r.url === 'http://localhost:8088/api/tree?path=sub');
    expect(req.request.method).toBe('GET');
    req.flush({ path: 'sub', children: [] });
  });

  it('fetchTree omits the query for the root', () => {
    service.fetchTree('').subscribe();
    httpMock.expectOne(r => r.url === 'http://localhost:8088/api/tree');
  });

  it('fetchFile URL-encodes the path', () => {
    service.fetchFile('a b/c.md').subscribe();
    httpMock.expectOne(r => r.url === 'http://localhost:8088/api/file?path=a%20b%2Fc.md');
  });

  it('fetchChunk appends offset and limit', () => {
    service.fetchChunk('f.md', 100, 65536).subscribe();
    httpMock.expectOne(r => r.url === 'http://localhost:8088/api/file?path=f.md&offset=100&limit=65536');
  });

  it('putFile sends PUT with text/plain body', () => {
    service.putFile('f.md', 'hello').subscribe();
    const req = httpMock.expectOne(r => r.url === 'http://localhost:8088/api/file?path=f.md');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toBe('hello');
    expect(req.request.headers.get('Content-Type')).toBe('text/plain');
    req.flush({});
  });

  it('rawUrl builds the raw endpoint', () => {
    expect(service.rawUrl('img.png')).toBe('http://localhost:8088/api/raw?path=img.png');
  });

  it('loadState and saveState use the state endpoints', () => {
    service.loadState().subscribe();
    httpMock.expectOne(r => r.url === 'http://localhost:8088/api/state' && r.method === 'GET');
    service.saveState({ file: 'a.md' }).subscribe();
    const req = httpMock.expectOne(r => r.url === 'http://localhost:8088/api/state' && r.method === 'PUT');
    expect(req.request.body).toBe(JSON.stringify({ file: 'a.md' }));
    req.flush({ ok: true });
  });
});

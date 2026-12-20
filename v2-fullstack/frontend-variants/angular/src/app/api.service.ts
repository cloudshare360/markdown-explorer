import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const API_BASE = (typeof window !== 'undefined' && (window as any).API_BASE) || 'http://localhost:8088';
const CHUNK_SIZE = 65536;

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  fetchTree(path: string): Observable<any> {
    const url = API_BASE + '/api/tree' + (path ? '?path=' + encodeURIComponent(path) : '');
    return this.http.get<any>(url);
  }

  fetchFile(path: string): Observable<any> {
    return this.http.get<any>(API_BASE + '/api/file?path=' + encodeURIComponent(path));
  }

  fetchChunk(path: string, offset: number, limit: number): Observable<any> {
    return this.http.get<any>(API_BASE + '/api/file?path=' + encodeURIComponent(path) + '&offset=' + offset + '&limit=' + limit);
  }

  putFile(path: string, content: string): Observable<any> {
    return this.http.put(API_BASE + '/api/file?path=' + encodeURIComponent(path), content, {
      headers: { 'Content-Type': 'text/plain' }
    });
  }

  rawUrl(path: string): string {
    return API_BASE + '/api/raw?path=' + encodeURIComponent(path);
  }

  loadState(): Observable<any> {
    return this.http.get<any>(API_BASE + '/api/state');
  }

  saveState(stateObj: any): Observable<any> {
    return this.http.put(API_BASE + '/api/state', JSON.stringify(stateObj), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

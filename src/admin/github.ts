// Minimal GitHub REST client for the admin panel.
// Every save is ONE commit built with the Git Data API (blobs -> tree -> commit -> ref),
// so a tour plus its photos land together. If someone else pushed in between, the ref
// update is rejected (not a fast-forward); we then rebuild the change on top of the new
// head and try again, so concurrent edits are merged instead of overwritten.

const API = 'https://api.github.com';

export class GhError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export interface FileChange {
  path: string;
  /** utf-8 text, or binary as Blob */
  content: string | Blob;
}

export interface CommitPlan {
  files: FileChange[];
  deletes?: string[];
}

export interface BuildCtx {
  readJson<T = unknown>(path: string): Promise<T | null>;
  exists(path: string): Promise<boolean>;
  headSha: string;
}

function b64FromBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function utf8FromB64(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export class GitHub {
  constructor(
    private token: string,
    public owner: string,
    public repo: string,
    public branch: string,
  ) {}

  async req<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${API}${path}`, {
        method,
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${this.token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new GhError(0, "Internetga ulanib bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.");
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new GhError(res.status, (data as { message?: string }).message || res.statusText);
    return data as T;
  }

  repoPath(p = '') {
    return `/repos/${this.owner}/${this.repo}${p}`;
  }

  getRepo() {
    return this.req<{ full_name: string; permissions?: { push?: boolean } }>('GET', this.repoPath());
  }

  async headSha(): Promise<string> {
    const ref = await this.req<{ object: { sha: string } }>('GET', this.repoPath(`/git/ref/heads/${this.branch}`));
    return ref.object.sha;
  }

  async readJson<T = unknown>(path: string, ref = this.branch): Promise<{ data: T; sha: string } | null> {
    try {
      const f = await this.req<{ content?: string; sha: string; encoding?: string; download_url?: string }>(
        'GET',
        this.repoPath(`/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`),
      );
      let text = '';
      if (f.content && f.encoding === 'base64') text = utf8FromB64(f.content);
      else if (f.download_url) text = await (await fetch(f.download_url, { cache: 'no-store' })).text();
      return { data: JSON.parse(text) as T, sha: f.sha };
    } catch (err) {
      if (err instanceof GhError && err.status === 404) return null;
      throw err;
    }
  }

  /** Create one commit; `build` is re-run on the newest head if the branch moved. */
  async commit(message: string, build: (ctx: BuildCtx) => Promise<CommitPlan>, onStep?: (s: string) => void): Promise<{ commitSha: string; retried: boolean }> {
    const blobCache = new Map<Blob | string, string>();
    let retried = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      onStep?.(attempt ? "Boshqa o'zgarish topildi — birlashtirilmoqda…" : 'Tayyorlanmoqda…');
      const head = await this.headSha();
      const commit = await this.req<{ tree: { sha: string } }>('GET', this.repoPath(`/git/commits/${head}`));
      let treeIndex: Set<string> | null = null;
      const ctx: BuildCtx = {
        headSha: head,
        readJson: async <T>(path: string) => (await this.readJson<T>(path, head))?.data ?? null,
        exists: async (path: string) => {
          if (!treeIndex) {
            const tree = await this.req<{ tree: { path: string; type: string }[] }>('GET', this.repoPath(`/git/trees/${commit.tree.sha}?recursive=1`));
            treeIndex = new Set(tree.tree.filter((x) => x.type === 'blob').map((x) => x.path));
          }
          return treeIndex.has(path);
        },
      };
      const plan = await build(ctx);

      const entries: { path: string; mode: '100644'; type: 'blob'; sha: string | null }[] = [];
      let n = 0;
      for (const f of plan.files) {
        n++;
        if (f.content instanceof Blob) onStep?.(`Rasm yuklanmoqda (${n}/${plan.files.length})…`);
        let sha = blobCache.get(f.content);
        if (!sha) {
          const body = f.content instanceof Blob ? { content: await b64FromBlob(f.content), encoding: 'base64' } : { content: f.content, encoding: 'utf-8' };
          sha = (await this.req<{ sha: string }>('POST', this.repoPath('/git/blobs'), body)).sha;
          if (f.content instanceof Blob) blobCache.set(f.content, sha);
        }
        entries.push({ path: f.path, mode: '100644', type: 'blob', sha });
      }
      for (const d of plan.deletes || []) {
        if (await ctx.exists(d)) entries.push({ path: d, mode: '100644', type: 'blob', sha: null });
      }

      onStep?.('Saqlanmoqda…');
      const tree = await this.req<{ sha: string }>('POST', this.repoPath('/git/trees'), { base_tree: commit.tree.sha, tree: entries });
      const created = await this.req<{ sha: string }>('POST', this.repoPath('/git/commits'), { message, tree: tree.sha, parents: [head] });
      try {
        await this.req('PATCH', this.repoPath(`/git/refs/heads/${this.branch}`), { sha: created.sha, force: false });
        return { commitSha: created.sha, retried };
      } catch (err) {
        if (err instanceof GhError && (err.status === 422 || err.status === 409)) {
          retried = true;
          continue; // branch moved: rebuild on the new head
        }
        throw err;
      }
    }
    throw new GhError(409, "Bir vaqtda juda ko'p o'zgarish bo'ldi. Sahifani yangilab, qayta urinib ko'ring.");
  }
}

export function explain(err: unknown): string {
  if (err instanceof GhError) {
    if (err.status === 0) return err.message;
    if (err.status === 401) return "Token noto'g'ri yoki muddati tugagan. Yangi token yarating va qayta kiring.";
    if (err.status === 403)
      return "Ruxsat yo'q. Tokenda «Contents: Read and write» ruxsati borligini tekshiring." + (/rate limit/i.test(err.message) ? ' (GitHub limiti: bir oz kuting.)' : '');
    if (err.status === 404) return "Repozitoriy topilmadi. Token aynan shu repozitoriy uchun yaratilganini tekshiring.";
    if (err.status === 409 || err.status === 422) return err.message;
    return `GitHub xatosi (${err.status}): ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

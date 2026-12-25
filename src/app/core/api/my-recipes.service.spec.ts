import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { myRecipe, summary } from '../../../testing/my-recipes';
import type { RecipeSummary } from '../models/recipe';
import { MyRecipesService } from './my-recipes.service';
import { RETRY_PAUSE_MS } from './waking-retry';

describe('MyRecipesService', () => {
  const base = `${environment.myRecipesBaseUrl}/v1/my-recipes`;
  let api: MyRecipesService;
  let http: HttpTestingController;
  const input = {
    title: 'Soup',
    category: null,
    imageAddress: null,
    ingredients: [{ name: 'Water', measure: '1 l' }],
    steps: ['Boil.'],
  };

  /** An answer of food-api with a part of the list. */
  const part = (titles: string[], nextCursor: string | null = null) => ({
    items: titles.map((title) => summary(myRecipe(title, title))),
    nextCursor,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(MyRecipesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the REST endpoints of food-api', () => {
    api.list().subscribe();
    http.expectOne({ method: 'GET', url: base }).flush(part([]));

    api.get('a/b').subscribe();
    http.expectOne({ method: 'GET', url: `${base}/a%2Fb` }).flush({});

    api.create(input).subscribe();
    const post = http.expectOne({ method: 'POST', url: base });
    expect(post.request.body).toEqual({ ...input, version: 0 });
    expect(post.request.headers.has('Idempotency-Key')).toBe(false);
    post.flush({ ...input, id: '1' });

    api.create(input, 'key-12345678').subscribe();
    http
      .expectOne(
        (r) =>
          r.method === 'POST' &&
          r.headers.get('Idempotency-Key') === 'key-12345678',
      )
      .flush({ ...input, id: '1' });

    api.update('1', input, 3).subscribe();
    const put = http.expectOne({ method: 'PUT', url: `${base}/1` });
    expect(put.request.body).toEqual({ ...input, version: 3 });
    put.flush({ ...input, id: '1' });

    api.delete('1').subscribe();
    http.expectOne({ method: 'DELETE', url: `${base}/1` }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
  });

  describe('when the list comes in parts', () => {
    const titles = (done: ReturnType<typeof vi.fn>) =>
      (done.mock.lastCall![0] as RecipeSummary[]).map(({ title }) => title);

    it('puts them together and gives the whole list once', () => {
      const done = vi.fn();
      api.list().subscribe(done);
      http.expectOne(base).flush(part(['A', 'B'], 'after-B'));
      http.expectOne(`${base}?cursor=after-B`).flush(part(['C'], 'after_C'));
      expect(done).not.toHaveBeenCalled();
      http.expectOne(`${base}?cursor=after_C`).flush(part(['D']));

      expect(done).toHaveBeenCalledTimes(1);
      expect(titles(done)).toEqual(['A', 'B', 'C', 'D']);
    });

    it('fails instead of leaving recipes out', () => {
      const done = vi.fn();
      const failed = vi.fn();
      api.list().subscribe({ next: done, error: failed });
      http.expectOne(base).flush(part(['A'], 'after-A'));
      http
        .expectOne(`${base}?cursor=after-A`)
        .flush(null, { status: 500, statusText: 'Internal Server Error' });

      expect(done).not.toHaveBeenCalled();
      expect(failed).toHaveBeenCalledTimes(1);
    });
  });

  describe('when the waking server cuts a request off', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const cutOff = (method: string, url: string) => {
      const request = http.expectOne({ method, url });
      vi.advanceTimersByTime(51_000);
      request.error(new ProgressEvent('error'), { status: 0 });
      vi.advanceTimersByTime(RETRY_PAUSE_MS);
      return request;
    };

    it('repeats reads, updates and deletes', () => {
      const done = vi.fn();
      api.list().subscribe(done);
      cutOff('GET', base);
      http.expectOne({ method: 'GET', url: base }).flush(part([]));

      api.get('1').subscribe(done);
      cutOff('GET', `${base}/1`);
      http.expectOne({ method: 'GET', url: `${base}/1` }).flush({});

      api.update('1', input, 3).subscribe(done);
      cutOff('PUT', `${base}/1`);
      const put = http.expectOne({ method: 'PUT', url: `${base}/1` });
      expect(put.request.body).toEqual({ ...input, version: 3 });
      put.flush({ ...input, id: '1' });

      api.delete('1').subscribe(done);
      cutOff('DELETE', `${base}/1`);
      http.expectOne({ method: 'DELETE', url: `${base}/1` }).flush(null);
      expect(done).toHaveBeenCalledTimes(4);
    });

    it('repeats a create only with the same key', () => {
      const done = vi.fn();
      api.create(input, 'key-12345678').subscribe(done);
      cutOff('POST', base);
      const again = http.expectOne({ method: 'POST', url: base });
      expect(again.request.headers.get('Idempotency-Key')).toBe('key-12345678');
      again.flush({ ...input, id: '1' });
      expect(done).toHaveBeenCalledTimes(1);

      const failed = vi.fn();
      api.create(input).subscribe({ error: failed });
      cutOff('POST', base);
      http.expectNone({ method: 'POST', url: base });
      expect(failed).toHaveBeenCalledTimes(1);
    });
  });
});

import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { MyRecipesService } from './my-recipes.service';

describe('MyRecipesService', () => {
  const base = `${environment.myRecipesBaseUrl}/my-recipes`;
  let api: MyRecipesService;
  let http: HttpTestingController;
  const input = {
    title: 'Soup',
    category: null,
    imageAddress: null,
    ingredients: [{ name: 'Water', measure: '1 l' }],
    steps: ['Boil.'],
  };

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
    http.expectOne({ method: 'GET', url: base }).flush([]);

    api.get('a/b').subscribe();
    http.expectOne({ method: 'GET', url: `${base}/a%2Fb` }).flush({});

    api.create(input).subscribe();
    const post = http.expectOne({ method: 'POST', url: base });
    expect(post.request.body).toEqual(input);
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

    api.update('1', input).subscribe();
    http
      .expectOne({ method: 'PUT', url: `${base}/1` })
      .flush({ ...input, id: '1' });

    api.delete('1').subscribe();
    http.expectOne({ method: 'DELETE', url: `${base}/1` }).flush(null, {
      status: 204,
      statusText: 'No Content',
    });
  });
});

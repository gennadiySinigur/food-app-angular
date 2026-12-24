import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { MealDbService } from './meal-db.service';

type EarlyWindow = Window & { __zkFirstIdea?: Promise<unknown> };

describe('MealDbService.random', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    delete (window as EarlyWindow).__zkFirstIdea;
    TestBed.inject(HttpTestingController).verify();
  });

  it('uses the request index.html started, once', async () => {
    (window as EarlyWindow).__zkFirstIdea = Promise.resolve({
      meals: [{ idMeal: '1', strMeal: 'Early' }],
    });
    const api = TestBed.inject(MealDbService);
    const http = TestBed.inject(HttpTestingController);

    const first = await firstValueFrom(api.random());
    expect(first?.strMeal).toBe('Early');

    const second = firstValueFrom(api.random());
    http
      .expectOne((req) => req.url.endsWith('/random.php'))
      .flush({ meals: [{ idMeal: '2', strMeal: 'Later' }] });
    expect((await second)?.strMeal).toBe('Later');
  });

  it('asks again when the early request failed', async () => {
    (window as EarlyWindow).__zkFirstIdea = Promise.resolve(null);
    const api = TestBed.inject(MealDbService);
    const http = TestBed.inject(HttpTestingController);

    const result = firstValueFrom(api.random());
    await Promise.resolve();
    await Promise.resolve();
    http
      .expectOne((req) => req.url.endsWith('/random.php'))
      .flush({ meals: [{ idMeal: '3', strMeal: 'Retry' }] });
    expect((await result)?.strMeal).toBe('Retry');
  });
});

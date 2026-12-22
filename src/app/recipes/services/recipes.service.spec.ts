import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { ToastService } from '../../shared/services/toast.service';
import { RecipesService } from './recipes.service';

describe('RecipesService', () => {
  const baseUrl = environment.RECIPES_BASE_URL;

  let service: RecipesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ HttpClientTestingModule ]
    });
    service = TestBed.inject(RecipesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should request categories once and reuse the result', () => {
    const categories = [{
      idCategory: '1',
      strCategory: 'Beef',
      strCategoryThumb: 'beef.png',
      strCategoryDescription: ''
    }];
    const results: Array<unknown> = [];

    service.getCategories().subscribe((data) => results.push(data));
    http.expectOne(`${baseUrl}/categories.php`).flush({ categories });
    service.getCategories().subscribe((data) => results.push(data));

    expect(results).toEqual([categories, categories]);
  });

  it('should request each category separately', () => {
    service.getAllById('Beef').subscribe();
    service.getAllById('Pasta').subscribe();

    http.expectOne(`${baseUrl}/filter.php?c=Beef`).flush({ meals: [] });
    http.expectOne(`${baseUrl}/filter.php?c=Pasta`).flush({ meals: [] });
  });

  it('should show a toast when a request fails', () => {
    const show = spyOn(TestBed.inject(ToastService), 'show');
    let failed = false;

    service.getCategories().subscribe({ error: () => failed = true });
    http.expectOne(`${baseUrl}/categories.php`)
      .flush('', { status: 500, statusText: 'Server Error' });

    expect(failed).toBeTrue();
    expect(show).toHaveBeenCalledOnceWith('error', jasmine.any(String));
  });
});

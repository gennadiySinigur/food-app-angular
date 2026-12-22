import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { MyRecipeWithId } from '../models/my-recipe-with-id';
import { MyRecipesService } from './my-recipes.service';

describe('MyRecipesService', () => {
  const baseUrl = `${environment.MY_RECIPES_BASE_URL}/my-recipes`;
  const recipe: MyRecipeWithId = {
    id: '1',
    title: 'Omelette',
    category: 'breakfast',
    imageAddress: 'omelette.jpg',
    instruction: 'Whisk and fry.',
    ingredients: [{ name: 'Eggs', measure: '3' }]
  };

  let service: MyRecipesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ HttpClientTestingModule ]
    });
    service = TestBed.inject(MyRecipesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should load recipes and publish them to recipes$', () => {
    let published: Array<MyRecipeWithId> = [];
    service.recipes$.subscribe((recipes) => published = recipes);

    service.getAll().subscribe();
    const request = http.expectOne(baseUrl);
    expect(request.request.method).toBe('GET');
    request.flush([recipe]);

    expect(published).toEqual([recipe]);
  });

  it('should send a new recipe', () => {
    service.save(recipe).subscribe();

    const request = http.expectOne(`${baseUrl}/add`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(recipe);
    request.flush(recipe);
  });

  it('should update a recipe by id', () => {
    service.updateById('1', recipe).subscribe();

    const request = http.expectOne(`${baseUrl}/1/update`);
    expect(request.request.method).toBe('PUT');
    request.flush(recipe);
  });

  it('should delete a recipe by id', () => {
    service.deleteById('1').subscribe();

    const request = http.expectOne(`${baseUrl}/1/delete`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});

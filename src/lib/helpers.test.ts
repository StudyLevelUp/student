import { describe, expect, it } from 'vitest';
import { catalogueHref, parseCatalogueParams } from './catalogue-params';

describe('catalogue params', () => {
  it('reads valid values and drops bad ones', () => {
    expect(
      parseCatalogueParams({ q: '  physics ', subject: '2', sort: 'rating', page: '3' }),
    ).toEqual({
      q: 'physics',
      subjectId: 2,
      sort: 'rating',
      page: 3,
    });
    expect(parseCatalogueParams({ subject: 'x', sort: 'price', page: '-1', q: '   ' })).toEqual({
      q: undefined,
      subjectId: undefined,
      sort: 'newest',
      page: 1,
    });
  });
  it('reads and writes the exam year and medium', () => {
    const params = parseCatalogueParams({ year: '2027', medium: 'sinhala' });
    expect(params).toMatchObject({ examYear: 2027, medium: 'SINHALA' });
    expect(catalogueHref('/courses', params)).toBe('/courses?year=2027&medium=sinhala');
    expect(parseCatalogueParams({ year: '1999', medium: 'french' })).toMatchObject({
      examYear: undefined,
      medium: undefined,
    });
  });
  it('leaves defaults out of links', () => {
    expect(catalogueHref('/', { sort: 'newest', page: 1 })).toBe('/');
    expect(catalogueHref('/search', { q: 'චලිතය', subjectId: 1, sort: 'rating', page: 2 })).toBe(
      '/search?q=%E0%B6%A0%E0%B6%BD%E0%B7%92%E0%B6%AD%E0%B6%BA&subject=1&sort=rating&page=2',
    );
  });
});

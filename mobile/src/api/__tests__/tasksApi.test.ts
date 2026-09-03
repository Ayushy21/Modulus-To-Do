import { buildTaskQuery } from '../tasksApi';

/**
 * The query builder is the contract between the UI filter state and the REST
 * API, so it is worth pinning independently of any network call.
 */
describe('buildTaskQuery', () => {
  it('omits every "all" value so the URL stays clean', () => {
    expect(buildTaskQuery({ status: 'all', priority: 'all', category: 'all', search: '' })).toEqual(
      {},
    );
  });

  it('passes through concrete status and priority filters', () => {
    expect(buildTaskQuery({ status: 'pending', priority: 'high' })).toEqual({
      status: 'pending',
      priority: 'high',
    });
  });

  it('translates the UI-only "overdue" status into overdue=true', () => {
    const params = buildTaskQuery({ status: 'overdue' });

    expect(params).toEqual({ overdue: 'true' });
    expect(params.status).toBeUndefined();
  });

  it('trims the search term and drops it when blank', () => {
    expect(buildTaskQuery({ search: '  meeting  ' })).toEqual({ search: 'meeting' });
    expect(buildTaskQuery({ search: '   ' })).toEqual({});
  });

  it('includes the category and sort when set', () => {
    expect(buildTaskQuery({ category: 'Work', sort: 'deadline' })).toEqual({
      category: 'Work',
      sort: 'deadline',
    });
  });

  it('builds a full query from a complete filter set', () => {
    expect(
      buildTaskQuery({
        status: 'pending',
        priority: 'urgent',
        category: 'Work',
        search: 'report',
        sort: 'smart',
      }),
    ).toEqual({
      status: 'pending',
      priority: 'urgent',
      category: 'Work',
      search: 'report',
      sort: 'smart',
    });
  });
});

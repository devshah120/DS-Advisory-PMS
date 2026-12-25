import { within } from './within';

describe('within', () => {
  it('passes an answer or an error through', async () => {
    await expect(within(1000, Promise.resolve(7))).resolves.toBe(7);
    await expect(within(1000, Promise.reject(new Error('404')))).rejects.toThrow('404');
  });

  it('rejects when the server never answers', async () => {
    await expect(within(5, new Promise(() => undefined))).rejects.toThrow('too long');
  });
});

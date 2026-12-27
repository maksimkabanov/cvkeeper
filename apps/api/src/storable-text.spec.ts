import { StorableTextPipe } from './storable-text';

describe('StorableTextPipe', () => {
  const pipe = new StorableTextPipe();
  const sent = (body: unknown) => pipe.transform(body, { type: 'body' });

  it('leaves out of every text what Postgres refuses', () => {
    expect(sent({ name: 'A\0nn', tags: [{ text: 'x\ud83d' }] })).toEqual({
      name: 'Ann',
      tags: [{ text: 'x' }],
    });
  });

  it('never changes a password, which would no longer fit its hash', () => {
    const passwords = {
      password: 'secret12\ud83d',
      currentPassword: 'a\0b',
      newPassword: 'c\0d',
    };
    expect(sent({ ...passwords, name: 'A\0' })).toEqual({
      ...passwords,
      name: 'A',
    });
  });
});

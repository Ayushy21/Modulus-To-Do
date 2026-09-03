import {
  containsTag,
  loginSchema,
  normaliseTagInput,
  registerSchema,
  taskSchema,
} from '../validation';

describe('loginSchema', () => {
  it('accepts a valid pair', () => {
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'anything' }).success).toBe(true);
  });

  it('rejects a malformed email', () => {
    const result = loginSchema.safeParse({ email: 'nope', password: 'anything' });
    expect(result.success).toBe(false);
  });

  it('does not enforce the strong-password rules on login', () => {
    // An existing account must still be able to log in after a policy change.
    expect(loginSchema.safeParse({ email: 'a@b.com', password: 'x' }).success).toBe(true);
  });
});

describe('registerSchema', () => {
  const valid = {
    name: 'Demo User',
    email: 'demo@example.com',
    password: 'Demo1234',
    confirmPassword: 'Demo1234',
  };

  it('accepts a complete, valid registration', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects a password under eight characters', () => {
    const result = registerSchema.safeParse({
      ...valid,
      password: 'Demo1',
      confirmPassword: 'Demo1',
    });
    expect(result.success).toBe(false);
  });

  it('requires at least one number', () => {
    const result = registerSchema.safeParse({
      ...valid,
      password: 'PasswordOnly',
      confirmPassword: 'PasswordOnly',
    });
    expect(result.success).toBe(false);
  });

  it('requires at least one letter', () => {
    const result = registerSchema.safeParse({
      ...valid,
      password: '12345678',
      confirmPassword: '12345678',
    });
    expect(result.success).toBe(false);
  });

  it('reports a mismatch against the confirm field', () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: 'Different1' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['confirmPassword']);
      expect(result.error.issues[0].message).toBe('Passwords do not match');
    }
  });

  it('requires a name', () => {
    expect(registerSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
  });
});

describe('taskSchema', () => {
  const valid = { title: 'Write report', priority: 'high' as const, tags: [] };

  it('accepts a minimal task', () => {
    expect(taskSchema.safeParse(valid).success).toBe(true);
  });

  it('requires a title', () => {
    expect(taskSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false);
  });

  it('caps the title length', () => {
    expect(taskSchema.safeParse({ ...valid, title: 'x'.repeat(121) }).success).toBe(false);
  });

  it('rejects an unknown priority', () => {
    expect(taskSchema.safeParse({ ...valid, priority: 'critical' }).success).toBe(false);
  });

  it('rejects more than ten tags', () => {
    const tags = Array.from({ length: 11 }, (_, index) => `tag${index}`);
    expect(taskSchema.safeParse({ ...valid, tags }).success).toBe(false);
  });

  it('rejects a deadline that precedes the scheduled time', () => {
    const result = taskSchema.safeParse({
      ...valid,
      scheduledAt: '2026-09-10T10:00:00.000Z',
      deadline: '2026-09-09T10:00:00.000Z',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['deadline']);
    }
  });

  it('allows a deadline equal to the scheduled time', () => {
    const stamp = '2026-09-10T10:00:00.000Z';
    expect(taskSchema.safeParse({ ...valid, scheduledAt: stamp, deadline: stamp }).success).toBe(
      true,
    );
  });

  it('allows either date on its own', () => {
    expect(taskSchema.safeParse({ ...valid, deadline: '2026-09-10T10:00:00.000Z' }).success).toBe(
      true,
    );
    expect(
      taskSchema.safeParse({ ...valid, scheduledAt: '2026-09-10T10:00:00.000Z' }).success,
    ).toBe(true);
  });
});

describe('normaliseTagInput', () => {
  it('trims and strips a leading hash', () => {
    expect(normaliseTagInput('  #meeting ')).toBe('meeting');
    expect(normaliseTagInput('##urgent')).toBe('urgent');
  });

  it('returns null when nothing usable remains', () => {
    expect(normaliseTagInput('   ')).toBeNull();
    expect(normaliseTagInput('#')).toBeNull();
    expect(normaliseTagInput('')).toBeNull();
  });

  it('truncates an over-long tag', () => {
    expect(normaliseTagInput('x'.repeat(40))).toHaveLength(24);
  });
});

describe('containsTag', () => {
  it('matches regardless of case', () => {
    expect(containsTag(['Meeting'], 'meeting')).toBe(true);
    expect(containsTag(['Meeting'], 'MEETING')).toBe(true);
    expect(containsTag(['Meeting'], 'college')).toBe(false);
  });
});

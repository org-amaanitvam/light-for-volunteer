import { Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import {
  FallbackOtpRateLimitStore,
  MemoryOtpRateLimitStore,
  createOtpRateLimitStore,
} from '../src/modules/otp/otp-rate-limit.store';

describe('OtpRateLimitStore', () => {
  it('keeps in-memory counters with TTL semantics', async () => {
    const store = new MemoryOtpRateLimitStore();

    expect(await store.increment('counter', 60)).toBe(1);
    expect(await store.increment('counter', 60)).toBe(2);
    expect(await store.exists('counter')).toBe(true);
    expect(await store.ttl('counter')).toBeGreaterThan(0);

    await store.set('lock', 60);
    expect(await store.exists('lock')).toBe(true);

    await store.del('counter', 'lock');
    expect(await store.exists('counter')).toBe(false);
    expect(await store.exists('lock')).toBe(false);
    expect(await store.ttl('counter')).toBe(-2);
  });

  it('uses Redis when configured', async () => {
    const redis = {
      eval: jest.fn().mockResolvedValue(1),
      ttl: jest.fn().mockResolvedValue(600),
      exists: jest.fn().mockResolvedValue(1),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };
    const logger = new Logger('test');
    const store = createOtpRateLimitStore(
      redis as unknown as Redis,
      logger,
    );

    expect(store).toBeInstanceOf(FallbackOtpRateLimitStore);
    expect(await store.increment('key', 600)).toBe(1);
    expect(await store.exists('key')).toBe(true);
    expect(await store.ttl('key')).toBe(600);
    await store.set('key', 900);
    await store.del('key');

    expect(redis.eval).toHaveBeenCalledTimes(1);
    expect(redis.exists).toHaveBeenCalledWith('key');
    expect(redis.ttl).toHaveBeenCalledWith('key');
    expect(redis.set).toHaveBeenCalledWith('key', '1', 'EX', 900);
    expect(redis.del).toHaveBeenCalledWith('key');
  });

  it('falls back to memory when Redis errors', async () => {
    const failingRedis = {
      eval: jest.fn().mockRejectedValue(new Error('connection refused')),
      ttl: jest.fn().mockRejectedValue(new Error('connection refused')),
      exists: jest.fn().mockRejectedValue(new Error('connection refused')),
      set: jest.fn().mockRejectedValue(new Error('connection refused')),
      del: jest.fn().mockRejectedValue(new Error('connection refused')),
    };
    const logger = new Logger('test');
    const warnSpy = jest
      .spyOn(logger, 'warn')
      .mockImplementation(() => undefined);
    const store = createOtpRateLimitStore(
      failingRedis as unknown as Redis,
      logger,
    );

    expect(await store.increment('key', 60)).toBe(1);
    expect(await store.increment('key', 60)).toBe(2);
    expect(await store.exists('key')).toBe(true);
    expect(await store.ttl('key')).toBeGreaterThan(0);
    await store.set('lock', 60);
    await store.del('lock');
    expect(await store.exists('lock')).toBe(false);
    expect(warnSpy).toHaveBeenCalled();
    expect(failingRedis.eval).toHaveBeenCalledTimes(1);
  });

  it('uses memory when Redis is absent', async () => {
    const logger = new Logger('test');
    const warnSpy = jest
      .spyOn(logger, 'warn')
      .mockImplementation(() => undefined);
    const store = createOtpRateLimitStore(null, logger);

    expect(store).toBeInstanceOf(MemoryOtpRateLimitStore);
    expect(await store.increment('key', 60)).toBe(1);
    expect(warnSpy).toHaveBeenCalled();
  });
});

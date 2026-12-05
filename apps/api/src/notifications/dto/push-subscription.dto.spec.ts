import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PushSubscribeDto } from './push-subscription.dto';

describe('PushSubscribeDto', () => {
  it('принимает корректную подписку браузера', async () => {
    const dto = plainToInstance(PushSubscribeDto, {
      endpoint: 'https://push.example.com/abc',
      keys: { p256dh: 'key', auth: 'secret' },
    });

    expect(await validate(dto)).toEqual([]);
  });

  it('отклоняет подписку без ключей и с неверным endpoint', async () => {
    const dto = plainToInstance(PushSubscribeDto, {
      endpoint: 'not-a-url',
      keys: { p256dh: '', auth: 'secret' },
    });

    const errors = await validate(dto);
    expect(errors.map((error) => error.property)).toContain('endpoint');
    expect(errors.map((error) => error.property)).toContain('keys');
  });
});

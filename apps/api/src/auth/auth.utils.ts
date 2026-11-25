/** Преобразует TTL вида `15m`, `7d`, `30s` в миллисекунды. */
export function ttlToMs(ttl: string): number {
  const match = /^(\d+)\s*([smhd])$/i.exec(ttl.trim());
  if (!match) throw new Error(`Невалидный TTL: ${ttl}`);

  const value = Number(match[1]);
  const unit = match[2]?.toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  const multiplier = unit ? multipliers[unit] : undefined;
  if (!multiplier) throw new Error(`Невалидный TTL: ${ttl}`);
  return value * multiplier;
}

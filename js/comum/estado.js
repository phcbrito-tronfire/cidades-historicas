// O estado das escolhas do jogador (gameState): só bandeiras verdadeiro/falso, guardadas no navegador, uma coleção por
// cidade. As missões secundárias ligam bandeiras ("aceitou", "contou a verdade", "leu o rolo") e as conversas perguntam
// por elas — é o que faz a mesma pessoa responder de outro jeito depois.
const VALID = /^[a-z0-9_]{1,48}$/; // (o que vem do localStorage pode ter sido mexido: só entra nome simples com valor true)

export function createGameState(city) {
  const KEY = `ch-estado-${city}`, flags = new Set(), listeners = [];
  try { const raw = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(raw)) for (const f of raw.slice(0, 400)) if (typeof f === 'string' && VALID.test(f)) flags.add(f); } catch (e) { /* guardado estragado: começa do zero */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...flags])); } catch (e) { /* sem espaço ou navegação privada */ } };
  return {
    has: (f) => flags.has(f),
    set(f, on = true) {
      if (!VALID.test(f) || flags.has(f) === on) return false;
      if (on) flags.add(f); else flags.delete(f);
      save(); for (const fn of listeners) fn(f, on); return true;
    },
    all: () => [...flags],
    reset() { flags.clear(); try { localStorage.removeItem(KEY); } catch (e) { /* */ } },
    listeners,
  };
}

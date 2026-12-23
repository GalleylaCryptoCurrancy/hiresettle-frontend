import { describe, expect, it } from 'vitest';

import en from '../../messages/en.json';
import es from '../../messages/es.json';
import fr from '../../messages/fr.json';

/**
 * Every locale file must carry exactly the same keys as en.json.
 *
 * A missing key renders as a blank/fallback string for that locale, an extra
 * key is dead weight that drifts, an empty string ships a blank label, and a
 * renamed {placeholder} breaks interpolation at runtime. None of those fail
 * the build today, so this test makes them fail `npm test` instead, naming
 * the offending key.
 */

type MessageTree = { [key: string]: string | MessageTree };

function flatten(tree: MessageTree, prefix = '', out: Record<string, string> = {}) {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object') {
      flatten(value as MessageTree, path, out);
    } else {
      out[path] = value as string;
    }
  }
  return out;
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

const reference = flatten(en as MessageTree);
const locales: Record<string, Record<string, string>> = {
  es: flatten(es as MessageTree),
  fr: flatten(fr as MessageTree),
};

describe('locale message files', () => {
  it('en.json itself has no empty strings', () => {
    const empty = Object.entries(reference)
      .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
      .map(([key]) => key);
    expect(empty, `empty strings in en.json: ${empty.join(', ')}`).toEqual([]);
  });

  for (const [locale, messages] of Object.entries(locales)) {
    describe(`${locale}.json`, () => {
      it('has every key en.json has, and no extras', () => {
        const missing = Object.keys(reference).filter((key) => !(key in messages));
        const extra = Object.keys(messages).filter((key) => !(key in reference));
        expect(missing, `keys missing from ${locale}.json: ${missing.join(', ')}`).toEqual([]);
        expect(extra, `extra keys in ${locale}.json not in en.json: ${extra.join(', ')}`).toEqual(
          [],
        );
      });

      it('has no empty strings', () => {
        const empty = Object.entries(messages)
          .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
          .map(([key]) => key);
        expect(empty, `empty strings in ${locale}.json: ${empty.join(', ')}`).toEqual([]);
      });

      it('uses the same {placeholders} as en.json for every key', () => {
        const mismatched = Object.keys(reference)
          .filter((key) => key in messages)
          .filter(
            (key) =>
              placeholders(reference[key]).join(',') !== placeholders(messages[key]).join(','),
          )
          .map(
            (key) =>
              `${key} (en: {${placeholders(reference[key]).join('}, {')}}, ${locale}: {${placeholders(messages[key]).join('}, {')}})`,
          );
        expect(mismatched, `placeholder mismatches in ${locale}.json: ${mismatched.join('; ')}`).toEqual(
          [],
        );
      });
    });
  }
});

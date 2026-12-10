import {
  buildSnippet,
  highlightRanges,
  parseQuery,
  stem,
  type Snippet,
} from './snippet.js';

/** The highlighted words, to read the ranges at a glance. */
function marked({ text, highlights }: Snippet): string[] {
  return highlights.map(([start, end]) => text.slice(start, end));
}

describe('stem', () => {
  it.each([
    ['Tides', 'tid'],
    ['tide', 'tid'],
    ['lamps', 'lamp'],
    ['ferries', 'ferry'],
    ['ferry', 'ferry'],
    ['lighthouses', 'lighthous'],
    ['lighthouse', 'lighthous'],
    ['glass', 'glass'],
    ['glasses', 'glass'],
    ["keeper's", 'keeper'],
    ['is', 'is'],
  ])('%s → %s', (word, expected) => {
    expect(stem(word)).toBe(expected);
  });
});

describe('parseQuery', () => {
  it('keeps the words that matter, phrases included, and drops stop words and exclusions', () => {
    const parsed = parseQuery('the "Night Ferry" lamps -tide');
    expect([...parsed.stems].sort()).toEqual(['ferry', 'lamp', 'night']);
    expect(parsed.phrases).toEqual(['night ferry']);
  });

  it('reads an unclosed quote as a phrase to the end', () => {
    expect(parseQuery('"night ferry').phrases).toEqual(['night ferry']);
  });
});

describe('highlightRanges', () => {
  it('marks whole words with the same stem, never parts of words', () => {
    const text = 'Lamps and a lamp-lit lamplighter by the tide.';
    expect(
      highlightRanges(text, parseQuery('lamp').stems).map(([s, e]) =>
        text.slice(s, e),
      ),
    ).toEqual(['Lamps', 'lamp']);
  });
});

describe('buildSnippet', () => {
  const filler = (words: number, word = 'mud') =>
    Array.from({ length: words }, () => word).join(' ');

  it('cuts a window around the first match, at word boundaries, with ellipses', () => {
    const body = `${filler(60)} the barnacles cling to the post ${filler(60)}`;
    const snippet = buildSnippet(body, parseQuery('barnacle'));

    expect(snippet.text.startsWith('…mud')).toBe(true);
    expect(snippet.text.endsWith('mud…')).toBe(true);
    expect(snippet.text.length).toBeLessThanOrEqual(162);
    expect(snippet.text).toContain('the barnacles cling to the post');
    expect(marked(snippet)).toEqual(['barnacles']);
  });

  it('highlights every matching word inside the window', () => {
    const body =
      'At low tide the tides turn twice; the tidewater does not count.';
    expect(marked(buildSnippet(body, parseQuery('tide')))).toEqual([
      'tide',
      'tides',
    ]);
  });

  it('shows the whole text, without ellipses, when it is short', () => {
    const snippet = buildSnippet(
      'The lamp is lit at dusk.',
      parseQuery('lamp'),
    );
    expect(snippet).toEqual({
      text: 'The lamp is lit at dusk.',
      highlights: [[4, 8]],
    });
  });

  it('centres on a quoted phrase rather than the first lone word', () => {
    const body = `night falls. ${filler(80)} We took the night ferry home. ${filler(40)}`;
    const snippet = buildSnippet(body, parseQuery('"night ferry"'));
    expect(snippet.text).toContain('We took the night ferry home.');
    expect(snippet.text.startsWith('…')).toBe(true);
  });

  it('shows the opening of the page when only the title or address matched', () => {
    const body = `Opening words. ${filler(80)}`;
    const snippet = buildSnippet(body, parseQuery('saltmarsh'));
    expect(snippet.text.startsWith('Opening words. mud')).toBe(true);
    expect(snippet.text.endsWith('…')).toBe(true);
    expect(snippet.highlights).toEqual([]);
  });

  it('is empty for a page with no text', () => {
    expect(buildSnippet('', parseQuery('lamp'))).toEqual({
      text: '',
      highlights: [],
    });
  });

  it('never cuts into a very long word that holds the match', () => {
    const body = `${'x'.repeat(300)} lamp`;
    const snippet = buildSnippet(body, parseQuery('lamp'));
    expect(marked(snippet)).toEqual(['lamp']);
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { processPageHtml } from './html-processor.js';
import { scrubCss } from './sanitize-policy.js';

const HOSTILE_PAGE = readFileSync(
  resolve(import.meta.dirname, '../../../../test/fixtures/hostile-page.html'),
  'utf8',
);

describe('processPageHtml with a hostile page', () => {
  const page = processPageHtml(HOSTILE_PAGE, 'hostile.zz');

  it.each([
    '<script',
    'alert(',
    'onerror',
    'onload',
    'onclick',
    'javascript:',
    '<meta',
    '<base',
    '<link',
    '<form',
    '<input',
    '<button',
    '<iframe',
    '<object',
    '<embed',
    '<svg',
    '<noscript',
    'target=',
    'rel=',
    '@import',
    'evil.example',
    'image/svg',
  ])('removes every trace of %j', (fragment) => {
    expect(page.html.toLowerCase()).not.toContain(fragment.toLowerCase());
  });

  it('keeps the prose', () => {
    expect(page.html).toContain(
      'This paragraph is ordinary prose and must survive.',
    );
    expect(page.html).toContain('Ending prose that also survives.');
    expect(page.html).toContain('<h1>Welcome, friend</h1>');
  });

  it('keeps the author CSS, without its network requests', () => {
    expect(page.html).toContain('<style>');
    expect(page.html).toContain('.safe { color: teal; }');
    expect(page.html).toContain('background: none');
    expect(page.html).toContain('class="safe"');
    // Style attributes are re-serialized compactly by the sanitizer.
    expect(page.html).toContain(
      'style="position:fixed;inset:0;background:none"',
    );
  });

  it('keeps only inline raster images', () => {
    expect(page.html).toContain('src="data:image/png;base64,iVBORw0KGgo="');
    expect(page.html.match(/<img/g)).toHaveLength(1);
  });

  it('keeps links to addresses (normalized) and strips every other href', () => {
    expect(page.html).toContain('<a href="lighthouse.zz">');
    expect(page.html).toContain('<a href="foghorn.zz">');
    expect(page.html).toContain('<a>script link</a>');
    expect(page.html).toContain('<a>off-web link</a>');
    expect(page.html).toContain('<a>fragment link</a>');
    expect(page.outboundLinks).toEqual(['lighthouse.zz', 'foghorn.zz']);
  });

  it('takes the title from <title>, decoded and with whitespace collapsed', () => {
    expect(page.title).toBe('Totally Harmless & Friendly Page');
  });

  it('derives the visible text without script, CSS or removed content', () => {
    expect(page.bodyText).toContain('Welcome, friend');
    expect(page.bodyText).toContain('overlay text');
    expect(page.bodyText).not.toContain('document.cookie');
    expect(page.bodyText).not.toContain('color: teal');
    expect(page.bodyText).not.toContain('svg text');
    expect(page.bodyText).not.toContain('Totally Harmless');
    expect(page.hasContent).toBe(true);
  });
});

describe('processPageHtml', () => {
  it('accepts a fragment as well as a whole document', () => {
    const page = processPageHtml(
      '<style>p { color: red }</style><p>Just a fragment.</p>',
      'fragment.zz',
    );
    expect(page.html).toBe(
      '<style>p { color: red }</style><p>Just a fragment.</p>',
    );
    expect(page.bodyText).toBe('Just a fragment.');
  });

  it('falls back to the first <h1>, then to the address, for the title', () => {
    expect(
      processPageHtml(
        '<h1>Salt <em>marsh</em> notes</h1><h1>Second</h1>',
        'a.zz',
      ).title,
    ).toBe('Salt marsh notes');
    expect(
      processPageHtml('<p>No headings here.</p>', 'quiet-room.zz').title,
    ).toBe('quiet-room.zz');
  });

  it('caps the title at 200 characters', () => {
    const page = processPageHtml(
      `<title>${'x'.repeat(250)}</title><p>Hi</p>`,
      'a.zz',
    );
    expect(page.title).toHaveLength(200);
  });

  it('separates words across block elements but not across inline ones', () => {
    const page = processPageHtml(
      '<p>one</p><p>two</p><ul><li>three</li><li>fo<b>ur</b></li></ul>',
      'a.zz',
    );
    expect(page.bodyText).toBe('one two three four');
  });

  it('lists each linked address once, in order', () => {
    const page = processPageHtml(
      '<a href="b.zz">b</a> <a href="A.ZZ">a</a> <a href="b.zz/">b again</a>',
      'a.zz',
    );
    expect(page.outboundLinks).toEqual(['b.zz', 'a.zz']);
  });

  it.each([
    ['only a script', '<script>alert(1)</script>'],
    ['only styles', '<style>body { color: red }</style>'],
    ['only whitespace and comments', '  <!-- nothing -->  '],
    ['only a title', '<title>Just a title</title>'],
  ])('reports no content for %s', (_label, html) => {
    expect(processPageHtml(html, 'a.zz').hasContent).toBe(false);
  });

  it('counts an image alone as content', () => {
    const page = processPageHtml(
      '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="">',
      'a.zz',
    );
    expect(page.hasContent).toBe(true);
  });
});

describe('scrubCss', () => {
  it('removes @import rules and external url() targets, keeping data: images', () => {
    expect(
      scrubCss(
        '@import "x.css"; a { background: url(\'https://x.test/a.png\') } b { background: url(data:image/png;base64,AAAA) }',
      ),
    ).toBe(
      ' a { background: none } b { background: url(data:image/png;base64,AAAA) }',
    );
  });
});

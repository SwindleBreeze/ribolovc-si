import { describe, expect, it } from 'vitest';
import { embedCode, embedSrc } from '../../lib/embed';

describe('club embed snippet', () => {
  it('builds the box address from theme and score options', () => {
    expect(embedSrc('https://ribolovc.si', 'sl', 'rd-vrhnika/reka-bistra', 'auto')).toBe('https://ribolovc.si/embed/sl/revirji/rd-vrhnika/reka-bistra');
    expect(embedSrc('', 'en', 'rd-vrhnika/reka-bistra', 'dark', true)).toBe('/embed/en/revirji/rd-vrhnika/reka-bistra?theme=dark&score=1');
  });

  it('writes valid HTML with an escaped address and a plain backlink', () => {
    const code = embedCode({
      siteUrl: 'https://ribolovc.si',
      lang: 'sl',
      id: 'rd-vrhnika/reka-bistra',
      theme: 'light',
      showScore: true,
      frameTitle: 'Napoved za ribolov: Reka "Bistra"',
      linkText: 'Reka Bistra – napoved <za> ribolov',
    });
    expect(code).toContain('src="https://ribolovc.si/embed/sl/revirji/rd-vrhnika/reka-bistra?theme=light&amp;score=1"');
    expect(code).toContain('title="Napoved za ribolov: Reka &quot;Bistra&quot;"');
    expect(code).toContain('<a href="https://ribolovc.si/sl/revirji/rd-vrhnika/reka-bistra">Reka Bistra – napoved &lt;za&gt; ribolov</a>');
  });
});

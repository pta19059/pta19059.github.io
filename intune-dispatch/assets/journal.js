(() => {
  const toast = document.querySelector('.notice');
  let hide;
  function message(text) {
    clearTimeout(hide);
    toast.textContent = text;
    toast.classList.add('visible');
    hide = setTimeout(() => { toast.classList.remove('visible'); }, 2300);
  }
  async function copy(text, success, label) {
    try {
      await navigator.clipboard.writeText(text);
      message(success);
    } catch {
      window.prompt(label, text);
    }
  }
  document.querySelectorAll('[data-copy-link]').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      copy(link.href, 'Article link copied', 'Copy the article link');
    });
  });
  const contents = document.querySelector('.contents');
  const sections = Array.from(document.querySelectorAll('.prose h2'));
  if (contents && sections.length) {
    const links = sections.map((heading, i) => {
      if (!heading.id) heading.id = 'section-' + (i + 1);
      const link = document.createElement('a');
      link.textContent = heading.textContent;
      link.href = '#' + heading.id;
      contents.append(link);
      return link;
    });
    contents.hidden = false;
    function setCurrent() {
      let current = -1;
      sections.forEach((heading, i) => {
        if (heading.getBoundingClientRect().top < 120) current = i;
      });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = sections.length - 1;
      links.forEach((link, i) => {
        if (current === i) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    setCurrent();
    window.addEventListener('scroll', setCurrent, {passive: true});
  }
  document.querySelectorAll('.prose pre').forEach(pre => {
    const block = pre.closest('div.highlighter-rouge') || pre;
    const bar = document.createElement('div');
    bar.className = 'code-bar';
    const language = block.className.match(/language-([\w-]+)/)?.[1];
    const label = document.createElement('span');
    label.textContent = language === 'powershell' ? 'PowerShell' : (language || 'Code');
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = '<svg aria-hidden="true"><use href="#copy"/></svg>Copy code';
    button.addEventListener('click', () => copy(pre.textContent.trimEnd(), 'Code copied', 'Copy code'));
    bar.append(label, button);
    block.before(bar);
    pre.tabIndex = 0;
  });
  const search = document.querySelector('#filter');
  if (search) {
    search.closest('label').hidden = false;
    const cards = Array.from(document.querySelectorAll('.listing'));
    const filter = () => {
      const q = search.value.toLowerCase().trim().split(/\s+/);
      for (const card of cards) {
        const text = card.textContent.toLowerCase();
        card.hidden = !q.every(word => text.includes(word));
      }
      document.querySelector('#no-results').hidden = cards.some(card => !card.hidden);
    };
    search.addEventListener('input', filter);
    filter();
  }
})();

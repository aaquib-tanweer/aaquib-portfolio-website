'use strict';
function contentElement(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
let contentRequest = 0;
let lastContentSignature = '';
async function loadPortfolio() {
  const request = ++contentRequest;
  try {
    const url = new URL(document.body.dataset.contentUrl, location.href);
    url.searchParams.set('v', Date.now().toString());
    const response = await fetch(url.href, {cache: 'no-store'});
    if (!response.ok) throw new Error('Content unavailable');
    const content = await response.json();
    if (request !== contentRequest) return;
    const signature = JSON.stringify(content);
    if (signature === lastContentSignature) return;
    lastContentSignature = signature;
    for (const field of ['bio', 'headline', 'skills', 'education']) document.querySelector(`#portfolio-${field}`).textContent = content[field];
    if (Array.isArray(content.expertise)) {
      const container = document.querySelector('#profile-expertise');
      if (container) {
        container.replaceChildren();
        content.expertise.forEach((focus, index) => {
          const card = contentElement('div', undefined, 'expertise-tile p-2.5 bg-os-panel/50 border border-os-border rounded');
          const icon = contentElement('i', undefined, 'credential-icon ' + (['fa-solid fa-server','fa-solid fa-microchip','fa-solid fa-wrench'][index] || 'fa-solid fa-code')); icon.setAttribute('aria-hidden', 'true');
          card.append(icon, contentElement('p', focus.title, 'font-bold uppercase text-[11px] text-neutral-600 mb-1'), contentElement('p', focus.technologies));
          if (focus.title === 'Systems & Networking' && focus.description) card.append(contentElement('p', focus.description, 'mt-2 leading-relaxed'));
          container.append(card);
        });
      }
    }
    const history = document.querySelector('#work-history');
    if (history && Array.isArray(content.experience)) {
      history.replaceChildren();
      for (const job of content.experience) {
        const card = contentElement('div', undefined, 'p-4 border-2 border-os-border rounded-lg bg-os-sidebar font-mono text-xs');
        const list = contentElement('ul', undefined, 'list-disc pl-4 space-y-1');
        for (const item of job.responsibilities || []) list.append(contentElement('li', item));
        card.append(contentElement('h3', `${job.role} · ${job.company}`, 'font-bold text-sm'), contentElement('p', `${job.period} · ${job.type}`, 'mt-1 mb-2'), list);
        history.append(card);
      }
    }
    document.querySelector('#project-count').textContent = `[${content.projects.length}]`;
    document.querySelector('#sidebar-project-count').textContent = content.projects.length;
    const projects = document.querySelector('#project-list');
    projects.replaceChildren();
    if (!content.projects.length) projects.append(contentElement('p', 'No projects yet. New experiments will appear here.', 'empty-state'));
    const contentBaseUrl = new URL(document.body.dataset.contentUrl, location.href);
    content.projects.forEach(project => {
      const hasUrl = Boolean(project.url && /^https?:\/\//i.test(project.url));
      const imageUrl = project.image ? (/^https?:\/\//i.test(project.image) ? project.image : new URL(project.image.replace(/^\//, ''), contentBaseUrl).href) : '';
      const resolvedProject = {...project, imageUrl};
      const card = contentElement('article', undefined, 'content-card project-card');
      const heading = contentElement('h3', undefined, 'project-card-title');
      if (hasUrl) {
        const titleLink = contentElement('a', project.title, 'underline decoration-dotted underline-offset-4 hover:decoration-solid');
        titleLink.href = project.url; titleLink.target = '_blank'; titleLink.rel = 'noopener noreferrer';
        heading.append(titleLink);
      } else heading.textContent = project.title;
      card.append(heading);
      if (imageUrl) {
        const frame = contentElement('div', undefined, 'project-preview-frame');
        const chrome = contentElement('div', undefined, 'project-preview-chrome');
        const dots = contentElement('div', undefined, 'project-chrome-dots');
        dots.setAttribute('aria-hidden', 'true');
        dots.append(contentElement('span'), contentElement('span'), contentElement('span'));
        chrome.append(dots, contentElement('span', project.displayUrl || project.url || project.title, 'project-chrome-url'));
        if (project.category) chrome.append(contentElement('span', project.category, 'project-chrome-badge'));
        const shotBtn = contentElement('button', undefined, 'project-preview-shot');
        shotBtn.type = 'button';
        shotBtn.setAttribute('aria-label', `Open preview for ${project.title}`);
        const img = contentElement('img');
        img.src = imageUrl;
        img.alt = `${project.title} website preview`;
        img.width = 1024;
        img.height = 640;
        img.loading = 'eager';
        img.decoding = 'async';
        const overlay = contentElement('span', 'Expand Preview', 'project-preview-overlay');
        shotBtn.append(img, overlay);
        shotBtn.onclick = () => { if (typeof window.openProjectPreview === 'function') window.openProjectPreview(resolvedProject); };
        frame.append(chrome, shotBtn);
        card.append(frame);
      }
      const details = contentElement('div', undefined, 'project-card-body');
      if (project.role || project.category) {
        const meta = contentElement('div', undefined, 'project-card-meta');
        if (project.role) meta.append(contentElement('span', project.role, 'project-role-pill'));
        if (!imageUrl && project.category) meta.append(contentElement('span', project.category, 'project-category-pill'));
        details.append(meta);
      }
      details.append(contentElement('p', project.preview));
      if (project.tags) details.append(contentElement('small', project.tags, 'font-mono'));
      const actions = contentElement('div', undefined, 'project-actions');
      if (imageUrl || hasUrl) {
        const previewBtn = contentElement('button', 'Preview', 'editor-button project-preview-btn');
        previewBtn.type = 'button';
        previewBtn.onclick = () => { if (typeof window.openProjectPreview === 'function') window.openProjectPreview(resolvedProject); };
        actions.append(previewBtn);
      }
      if (hasUrl) {
        const link = contentElement('a', 'Visit Site ↗', 'editor-button project-visit-btn');
        link.href = project.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        actions.append(link);
      } else {
        actions.append(contentElement('small', 'Placeholder · Project link not added yet', 'font-mono'));
      }
      details.append(actions);
      card.append(details);
      projects.append(card);
    });
  } catch {
    if (request !== contentRequest) return;
    document.querySelector('#project-list').replaceChildren(contentElement('p', 'Unable to load projects. Please refresh or try again later.', 'empty-state'));
  }
}
loadPortfolio();
// Refresh deployed content when returning to the page.
window.addEventListener('pageshow', event => { if (event.persisted) loadPortfolio(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') loadPortfolio(); });

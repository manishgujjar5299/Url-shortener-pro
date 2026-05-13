const STORAGE_KEY = 'linksprint_short_links';
const BASE_URL = 'https://linksprint.local/';

const shortenerForm = document.getElementById('shortenerForm');
const longUrlInput = document.getElementById('longUrl');
const customAliasInput = document.getElementById('customAlias');
const categoryInput = document.getElementById('category');
const resultBox = document.getElementById('resultBox');
const shortUrlOutput = document.getElementById('shortUrlOutput');
const copyResultBtn = document.getElementById('copyResultBtn');
const linksList = document.getElementById('linksList');
const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const clearAllBtn = document.getElementById('clearAllBtn');
const totalLinks = document.getElementById('totalLinks');
const totalClicks = document.getElementById('totalClicks');
const toast = document.getElementById('toast');

function getLinks() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveLinks(links) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 2400);
}

function isValidUrl(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch (error) {
    return false;
  }
}

function cleanAlias(alias) {
  return alias
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function generateCode() {
  const characters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';

  for (let index = 0; index < 6; index += 1) {
    code += characters[Math.floor(Math.random() * characters.length)];
  }

  return code;
}

function createUniqueCode(links) {
  let code = generateCode();

  while (links.some((link) => link.code === code)) {
    code = generateCode();
  }

  return code;
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(
    () => showToast('Short link copied'),
    () => showToast('Copy failed. Please copy manually.')
  );
}

function updateStats(links) {
  totalLinks.textContent = links.length;
  totalClicks.textContent = links.reduce((sum, link) => sum + link.clicks, 0);
}

function renderLinks() {
  const links = getLinks();
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedCategory = filterCategory.value;

  let filteredLinks = links;

  if (selectedCategory !== 'All') {
    filteredLinks = filteredLinks.filter((link) => link.category === selectedCategory);
  }

  if (searchTerm) {
    filteredLinks = filteredLinks.filter((link) => {
      return (
        link.longUrl.toLowerCase().includes(searchTerm) ||
        link.code.toLowerCase().includes(searchTerm) ||
        link.category.toLowerCase().includes(searchTerm)
      );
    });
  }

  updateStats(links);

  if (!filteredLinks.length) {
    linksList.innerHTML = '<div class="empty-state">No short links found. Create your first link above.</div>';
    return;
  }

  linksList.innerHTML = filteredLinks
    .map((link) => {
      const shortUrl = BASE_URL + link.code;

      return `
        <article class="link-card">
          <div class="link-top">
            <div class="link-title">
              <a class="short-link" href="${link.longUrl}" target="_blank" rel="noopener noreferrer" data-open-id="${link.id}">
                ${shortUrl}
              </a>
              <p class="link-url">${link.longUrl}</p>
            </div>
            <span class="category-pill">${link.category}</span>
          </div>

          <div class="link-meta">
            <span>Clicks: ${link.clicks}</span>
            <span>Created: ${new Date(link.createdAt).toLocaleDateString('en-IN')}</span>
            <span>Code: ${link.code}</span>
          </div>

          <div class="link-actions">
            <button class="copy-btn" type="button" data-copy="${shortUrl}">Copy</button>
            <a class="open-btn" href="${link.longUrl}" target="_blank" rel="noopener noreferrer" data-open-id="${link.id}">Open Link</a>
            <button class="delete-btn" type="button" data-delete-id="${link.id}">Delete</button>
          </div>
        </article>
      `;
    })
    .join('');
}

function addShortLink(event) {
  event.preventDefault();

  const longUrl = longUrlInput.value.trim();
  const customAlias = cleanAlias(customAliasInput.value);
  const category = categoryInput.value;
  const links = getLinks();

  if (!isValidUrl(longUrl)) {
    showToast('Please enter a valid URL starting with http:// or https://');
    longUrlInput.focus();
    return;
  }

  if (customAlias && customAlias.length < 3) {
    showToast('Custom alias must be at least 3 characters');
    customAliasInput.focus();
    return;
  }

  const code = customAlias || createUniqueCode(links);

  if (links.some((link) => link.code.toLowerCase() === code.toLowerCase())) {
    showToast('This alias is already used. Try another one.');
    customAliasInput.focus();
    return;
  }

  const newLink = {
    id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
    longUrl,
    code,
    category,
    clicks: 0,
    createdAt: new Date().toISOString(),
  };

  links.unshift(newLink);
  saveLinks(links);

  const shortUrl = BASE_URL + code;
  shortUrlOutput.textContent = shortUrl;
  shortUrlOutput.href = longUrl;
  resultBox.hidden = false;

  shortenerForm.reset();
  renderLinks();
  showToast('Short link created successfully');
}

function handleListActions(event) {
  const copyValue = event.target.dataset.copy;
  const deleteId = event.target.dataset.deleteId;
  const openId = event.target.dataset.openId;

  if (copyValue) {
    copyToClipboard(copyValue);
  }

  if (deleteId) {
    const updatedLinks = getLinks().filter((link) => link.id !== deleteId);
    saveLinks(updatedLinks);
    renderLinks();
    showToast('Link deleted');
  }

  if (openId) {
    const updatedLinks = getLinks().map((link) => {
      if (link.id === openId) {
        return { ...link, clicks: link.clicks + 1 };
      }

      return link;
    });

    saveLinks(updatedLinks);
    renderLinks();
  }
}

function clearAllLinks() {
  if (!getLinks().length) {
    showToast('No saved links to clear');
    return;
  }

  if (confirm('Are you sure you want to clear all saved links?')) {
    saveLinks([]);
    resultBox.hidden = true;
    renderLinks();
    showToast('All links cleared');
  }
}

shortenerForm.addEventListener('submit', addShortLink);
copyResultBtn.addEventListener('click', () => copyToClipboard(shortUrlOutput.textContent));
linksList.addEventListener('click', handleListActions);
searchInput.addEventListener('input', renderLinks);
filterCategory.addEventListener('change', renderLinks);
clearAllBtn.addEventListener('click', clearAllLinks);

document.addEventListener('DOMContentLoaded', renderLinks);

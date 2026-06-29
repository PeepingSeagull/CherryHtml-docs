import { marked } from 'marked';
import hljs from 'highlight.js';
import developerDocs from './DEVELOPER.md?raw';

// Configure marked to use highlight.js for code blocks
marked.setOptions({
  highlight: function (code, lang) {
    const language = hljs.getLanguage(lang) ? lang : 'plaintext';
    return hljs.highlight(code, { language }).value;
  },
  langPrefix: 'hljs language-',
});

// Parse the Markdown to HTML
const rawHtml = marked.parse(developerDocs);

// Create an offscreen div to parse the HTML tree
const tempDiv = document.createElement('div');
tempDiv.innerHTML = rawHtml;

// Pagination State
const pages = [];
let currentPageIndex = 0;
const idCounts = {};

// Chunk the document into pages based on H2 and H3 tags
let currentPage = null;

Array.from(tempDiv.children).forEach((el) => {
  const tagName = el.tagName.toLowerCase();
  
  if (tagName === 'h2' || tagName === 'h3') {
    // Generate a unique ID
    let baseId = el.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!baseId) baseId = `heading-${pages.length}`;
    
    if (idCounts[baseId] !== undefined) {
      idCounts[baseId]++;
      el.id = `${baseId}-${idCounts[baseId]}`;
    } else {
      idCounts[baseId] = 0;
      el.id = baseId;
    }
    
    // Start a new page
    currentPage = {
      id: el.id,
      title: el.textContent,
      level: tagName,
      elements: [el.outerHTML]
    };
    pages.push(currentPage);
  } else {
    if (currentPage) {
      // Append to the current page
      currentPage.elements.push(el.outerHTML);
    } else {
      // Elements before the first H2/H3 (e.g. H1 and intro)
      // Create an "Introduction" page
      currentPage = {
        id: 'introduction',
        title: 'Introduction',
        level: 'h2',
        elements: [el.outerHTML]
      };
      pages.push(currentPage);
    }
  }
});

// Generate Table of Contents (TOC)
const tocNav = document.getElementById('toc');
if (pages.length > 0) {
  pages.forEach((page) => {
    const link = document.createElement('a');
    link.href = `#${page.id}`;
    link.textContent = page.title;
    link.className = `toc-${page.level}`;
    link.dataset.id = page.id;
    tocNav.appendChild(link);
  });
} else {
  tocNav.innerHTML = '<span class="text-muted">No navigation available</span>';
}

const contentDiv = document.getElementById('markdown-content');
const paginationContainer = document.getElementById('pagination-container');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const tocLinks = Array.from(tocNav.querySelectorAll('a'));

// Function to render a specific page
function renderPage() {
  const hash = window.location.hash.substring(1) || pages[0].id;
  
  // Find the index of the page
  currentPageIndex = pages.findIndex(p => p.id === hash);
  if (currentPageIndex === -1) currentPageIndex = 0; // fallback to first page
  
  const page = pages[currentPageIndex];
  
  // Render content
  contentDiv.innerHTML = page.elements.join('\n');
  
  // Update TOC active state
  tocLinks.forEach(link => {
    if (link.dataset.id === page.id) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
  
  // Update Pagination Buttons
  paginationContainer.style.display = 'flex';
  
  // Previous Button
  if (currentPageIndex > 0) {
    const prevPage = pages[currentPageIndex - 1];
    btnPrev.style.visibility = 'visible';
    btnPrev.href = `#${prevPage.id}`;
    btnPrev.querySelector('.btn-title').textContent = prevPage.title;
  } else {
    btnPrev.style.visibility = 'hidden';
  }
  
  // Next Button
  if (currentPageIndex < pages.length - 1) {
    const nextPage = pages[currentPageIndex + 1];
    btnNext.style.visibility = 'visible';
    btnNext.href = `#${nextPage.id}`;
    btnNext.querySelector('.btn-title').textContent = nextPage.title;
  } else {
    btnNext.style.visibility = 'hidden';
  }
  
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Listen for hash changes
window.addEventListener('hashchange', renderPage);

// Initial render
renderPage();

// Mobile Menu Toggle logic
const sidebar = document.querySelector('.sidebar');
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const sidebarMobileBtn = document.querySelector('.sidebar-header #mobile-menu-btn');

function toggleMenu() {
  sidebar.classList.toggle('open');
  document.body.classList.toggle('menu-open');
}

if (mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', toggleMenu);
}
if (sidebarMobileBtn) {
  sidebarMobileBtn.addEventListener('click', toggleMenu);
}

// Close menu when clicking a TOC link on mobile
tocLinks.forEach(link => {
  link.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      sidebar.classList.remove('open');
      document.body.classList.remove('menu-open');
    }
  });
});

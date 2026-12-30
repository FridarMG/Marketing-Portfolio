const header = document.querySelector(".global-header");
const contents = document.querySelector(".formation-toc details");
const desktopLayout = matchMedia("(min-width: 960px)");
const sectionLinks = [...contents.querySelectorAll("a")];
const headings = sectionLinks.map(link => document.getElementById(link.hash.slice(1)));

function setContentsLayout() {
  contents.open = desktopLayout.matches;
}

let activeLink = sectionLinks[0];
let updateQueued = false;

function updateActiveLink() {
  updateQueued = false;
  const anchorOffset = parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 4;
  const readingLine = Math.max(anchorOffset, window.innerHeight * .24);
  let currentIndex = 0;

  for (const [index, heading] of headings.entries()) {
    if (heading.getBoundingClientRect().top > readingLine) break;
    currentIndex = index;
  }

  const visibleLink = sectionLinks[currentIndex];
  if (visibleLink === activeLink) return;

  activeLink.removeAttribute("aria-current");
  visibleLink.setAttribute("aria-current", "location");
  activeLink = visibleLink;
}

function queueActiveUpdate() {
  if (updateQueued) return;
  updateQueued = true;
  requestAnimationFrame(updateActiveLink);
}

function updateHeaderHeight() {
  document.body.style.setProperty("--formation-header-height", `${header.offsetHeight}px`);
  queueActiveUpdate();
}

setContentsLayout();
desktopLayout.addEventListener("change", setContentsLayout);
window.addEventListener("scroll", queueActiveUpdate, { passive: true });
window.addEventListener("resize", queueActiveUpdate);
new ResizeObserver(updateHeaderHeight).observe(header);
new ResizeObserver(queueActiveUpdate).observe(document.querySelector(".formation-story"));
updateHeaderHeight();

const dialog = document.querySelector(".formation-image-dialog");
const imageScroll = dialog.querySelector(".formation-image-scroll");
let previewLink;

for (const link of document.querySelectorAll("[data-image-preview]")) {
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (typeof dialog.showModal !== "function") return;

    event.preventDefault();
    previewLink = link;
    const image = link.querySelector("img").cloneNode();
    image.loading = "eager";
    imageScroll.replaceChildren(image);
    dialog.showModal();
    imageScroll.scrollTo(0, 0);
  });
}

dialog.addEventListener("close", () => {
  imageScroll.replaceChildren();
  previewLink.focus({ preventScroll: true });
});

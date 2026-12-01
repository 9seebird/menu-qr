export const guestStyles = String.raw`
.guest-menu{--paper:#fffdfa;--ink:#1d1d20;--shop-accent:#25252b;--line:#ebe7e0;--soft:#605a55;max-width:660px;margin:0 auto;background:var(--paper);color:var(--ink);font-family:system-ui,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color-scheme:light;overflow-wrap:anywhere}
.guest-menu[data-accent="blue"]{--shop-accent:#263858}
.guest-menu[data-accent="wine"]{--shop-accent:#642a43}
.guest-menu[data-accent="coffee"]{--shop-accent:#483329}
.guest-menu *{box-sizing:border-box}
.guest-menu [hidden]{display:none!important}
.guest-hero{padding:16px clamp(17px,5vw,25px) 16px;border-top:3px solid var(--shop-accent);border-bottom:1px solid var(--line)}
.guest-identity{display:flex;justify-content:space-between;align-items:center;gap:12px}
.guest-logo{flex:none;width:46px;height:46px;padding:3px;border-radius:7px;object-fit:contain;background:#fff}
.guest-shop{display:block;margin:0 0 4px;color:var(--soft);font-size:12px;font-weight:650}
.guest-hero h1{margin:0;font-size:clamp(21px,5vw,27px);letter-spacing:-.04em;line-height:1.25;font-weight:735;color:var(--shop-accent)}
.guest-hero p{white-space:pre-line;margin:7px 0 0;color:var(--soft);font-size:14px;line-height:1.55}
.guest-table{display:inline-block;margin-top:8px;padding:2px 8px;border:1px solid #ded8cf;border-radius:5px;color:var(--shop-accent);font-size:12px}
.guest-categories{position:sticky;top:0;z-index:1;display:flex;gap:7px;overflow-x:auto;padding:10px clamp(17px,5vw,25px);border-bottom:1px solid var(--line);background:var(--paper);scrollbar-width:thin}
.guest-categories button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:7px 12px;border:1px solid #e1dcd4;border-radius:8px;color:var(--shop-accent);background:#fffdfa;font:inherit;font-size:13px;font-weight:640;cursor:pointer}
.guest-categories button[aria-selected="true"]{background:var(--shop-accent);border-color:var(--shop-accent);color:#fff}
.guest-categories button:focus-visible{outline:2px solid var(--shop-accent);outline-offset:2px}
.guest-categories button:hover{border-color:var(--shop-accent)}
.guest-category-count{font-size:11px;font-weight:500;opacity:.75}
.guest-items{padding:1px clamp(17px,5vw,25px) 17px}
.guest-section{margin-top:17px;scroll-margin-top:12px}
.guest-section h2{margin:0 0 3px;color:var(--shop-accent);font-size:16px;letter-spacing:-.03em}
.guest-items ul{padding:0;margin:0;list-style:none}
.guest-item{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}
.guest-item-photo{width:63px;height:63px;border-radius:9px;object-fit:cover}
.guest-item-info{display:flex;justify-content:space-between;align-items:flex-start;gap:9px;flex:1;min-width:0}
.guest-dish{flex:1;min-width:0}
.guest-item h3{margin:0;font-size:16px;line-height:1.4}
.guest-item p,.guest-empty{margin:4px 0 0;color:var(--soft);font-size:13px;line-height:1.5;white-space:pre-line}
.guest-price{flex:none;font-size:14px;white-space:nowrap;font-variant-numeric:tabular-nums}
.guest-sold{display:inline-block;margin:4px 0 0;padding:2px 6px;border-radius:4px;background:#fae6df;color:#8b362b;font-size:12px;font-weight:750}
.guest-empty{padding:15px 0}
.guest-menu[data-layout="photo"]{--paper:#f8f5f1}
.guest-menu[data-layout="photo"] .guest-section ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.guest-menu[data-layout="photo"] .guest-item{grid-column:1/-1;border:1px solid var(--line);border-radius:12px;background:#fffdfa;padding:10px 12px}
.guest-menu[data-layout="photo"] .guest-item--with-photo{display:flex;grid-column:auto;flex-direction:column;gap:0;padding:0;overflow:hidden}
.guest-menu[data-layout="photo"] ul:not(:has(.guest-item--with-photo ~ .guest-item--with-photo)) .guest-item--with-photo{grid-column:1/-1}
.guest-menu[data-layout="photo"] .guest-item-photo{display:block;width:100%;height:auto;aspect-ratio:4/3;border-radius:0}
.guest-menu[data-layout="photo"] .guest-item--with-photo .guest-item-info{display:grid;gap:6px;padding:10px 11px;width:100%;height:100%}
.guest-menu[data-layout="photo"] .guest-item--with-photo .guest-price{align-self:end;color:var(--shop-accent)}
`;

// Shared renderer
const money = new Intl.NumberFormat("ko-KR");

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

export function priceValue(value) {
  const normalized = typeof value === "string" ? value.trim() : "";
  if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(normalized)) return null;
  return Number(normalized.replaceAll(",", ""));
}

export function needsMenuInput(item) {
  return !item.name.trim() || priceValue(item.price) === null;
}

export function menuCategories(menu) {
  const saved = Array.isArray(menu.categories) ? menu.categories : [];
  const names = [...saved, ...menu.items.map((item) => item.category.trim() || "기타")];
  return [...new Set(names.filter((name) => typeof name === "string")
    .map((name) => name.trim().slice(0, 35)).filter(Boolean))];
}

function groupItems(menu) {
  const groups = new Map(menuCategories(menu).map((name) => [name, []]));
  for (const item of menu.items) {
    if (needsMenuInput(item)) continue;
    const category = item.category.trim() || "기타";
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(item);
  }
  return [...groups].filter(([, items]) => items.length);
}

export function guestMenu(menu, design = menu.design, table = "", idPrefix = "", selectedCategory = null) {
  const h = escapeHtml;
  const groups = groupItems(menu);
  const activeCategory = groups.some(([name]) => name === selectedCategory) ? selectedCategory : groups[0]?.[0];
  const groupId = (index) => h(idPrefix + "menu-group-" + index);
  const tabId = (index) => h(idPrefix + "menu-tab-" + index);
  const links = groups.map(([category, items], index) =>
    '<button type="button" role="tab" id="' + tabId(index) + '" aria-controls="' + groupId(index)
    + '" aria-selected="' + (category === activeCategory) + '" tabindex="' + (category === activeCategory ? "0" : "-1")
    + '" data-category="' + h(category) + '">' + h(category)
    + '<span class="guest-category-count" aria-hidden="true">' + items.length + '</span></button>'
  ).join("");
  const sections = groups.map(([category, items], index) => {
    const dishes = items.map((item) => {
      const hasPhoto = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.photo);
      const photo = hasPhoto
        ? '<img class="guest-item-photo" src="' + h(item.photo) + '" alt="" width="63" height="63" loading="lazy">'
        : "";
      const itemClass = hasPhoto ? "guest-item guest-item--with-photo" : "guest-item";
      return '<li class="' + itemClass + '">' + photo + '<div class="guest-item-info"><div class="guest-dish"><h3>' + h(item.name.trim()) + '</h3>'
        + (item.description.trim() ? '<p>' + h(item.description.trim()) + '</p>' : '')
        + (item.sold ? '<span class="guest-sold">품절</span>' : '') + '</div>'
        + '<strong class="guest-price">' + money.format(priceValue(item.price)) + '원</strong></div></li>';
    }).join("");
    return '<section class="guest-section" role="tabpanel" tabindex="0" aria-labelledby="' + tabId(index)
      + '" id="' + groupId(index) + '"' + (category === activeCategory ? "" : " hidden") + '><h2>' + h(category)
      + '</h2><ul>' + dishes + '</ul></section>';
  }).join("");
  const logo = design.logo ? '<img class="guest-logo" src="' + h(design.logo) + '" alt="" width="46" height="46">' : "";
  return '<div class="guest-menu" data-layout="' + h(design.layout) + '" data-accent="' + h(design.accent)
    + '"><header class="guest-hero"><div class="guest-identity"><div><span class="guest-shop">메뉴판</span><h1>'
    + h(menu.name.trim() || "가게 이름") + '</h1></div>' + logo + '</div>'
    + (menu.note.trim() ? '<p>' + h(menu.note.trim()) + '</p>' : '')
    + '<span class="guest-table" id="' + h(idPrefix + "guest-table") + '"' + (table ? '>테이블 ' + h(table) : ' hidden>') + '</span></header>'
    + (links ? '<nav class="guest-categories" role="tablist" aria-label="메뉴 분류">' + links + '</nav>' : '')
    + '<div class="guest-items">' + (sections || '<p class="guest-empty">등록된 메뉴가 없습니다.</p>') + '</div></div>';
}

export function mountGuestTabs(root) {
  function activate(tab, focus) {
    const menu = tab.closest(".guest-menu");
    for (const button of menu.querySelectorAll('[role="tab"]')) {
      const selected = button === tab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    for (const panel of menu.querySelectorAll('[role="tabpanel"]')) {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    }
    if (focus) tab.focus({ preventScroll: true });
    const list = tab.parentElement;
    const start = tab.offsetLeft;
    const end = start + tab.offsetWidth;
    if (start < list.scrollLeft) list.scrollLeft = start;
    else if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth;
  }

  root.addEventListener("click", (event) => {
    const tab = event.target.closest('.guest-menu [role="tab"]');
    if (tab) activate(tab, false);
  });
  root.addEventListener("keydown", (event) => {
    const tab = event.target.closest('.guest-menu [role="tab"]');
    if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...tab.parentElement.querySelectorAll('[role="tab"]')];
    const step = event.key === "ArrowRight" ? 1 : -1;
    let next = (tabs.indexOf(tab) + step + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    activate(tabs[next], true);
  });
}

export const guestTabScript = "(" + mountGuestTabs.toString() + ")(document);";

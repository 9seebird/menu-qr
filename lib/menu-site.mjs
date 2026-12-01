import { menuCategories, needsMenuInput, priceValue } from "./guest-layout.mjs";

const reserved = new Set(["api", "studio", "admin", "assets", "auth", "preview"]);

export function cleanSlug(input) {
  const slug = typeof input === "string" ? input.trim().toLowerCase() : "";
  return slug.length >= 3 && slug.length <= 40 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    && !reserved.has(slug) ? slug : "";
}

const text = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

function image(value, format) {
  const pattern = format === "png" ? /^data:image\/png;base64,[A-Za-z0-9+/=]+$/ : /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  return typeof value === "string" && pattern.test(value) ? value : "";
}

export function normalizeMenu(value) {
  const design = value?.design;
  const items = (Array.isArray(value?.items) ? value.items.slice(0, 100) : []).map((item, index) => ({
    id: "menu-" + index,
    name: text(item?.name, 70),
    category: text(item?.category, 35),
    price: String(priceValue(item?.price) ?? ""),
    description: text(item?.description, 180),
    sold: item?.sold === true,
    photo: image(item?.photo, "jpeg")
  }));
  return {
    name: text(value?.name, 70),
    note: text(value?.note, 160),
    categories: menuCategories({ categories: value?.categories, items }),
    design: {
      layout: design?.layout === "photo" ? "photo" : "list",
      accent: ["ink", "blue", "wine", "coffee"].includes(design?.accent) ? design.accent : "ink",
      logo: image(design?.logo, "png")
    },
    items
  };
}

export function publication(value) {
  const menu = normalizeMenu(value);
  if (!menu.name) return { error: "가게 이름을 입력하세요." };
  if (!menu.items.length) return { error: "메뉴를 한 개 이상 추가하세요." };
  if (value.items.length > 100) return { error: "메뉴는 매장당 100개까지 공개할 수 있어요." };
  const itemIndex = menu.items.findIndex(needsMenuInput);
  if (itemIndex !== -1) {
    return { error: "빨간색으로 표시된 메뉴의 이름과 가격을 확인하세요.", itemIndex };
  }
  if (new Blob([JSON.stringify(menu)]).size > 2_000_000) {
    return { error: "사진 용량이 커요. 일부 사진을 줄이거나 빼고 다시 공개하세요." };
  }
  return { menu };
}

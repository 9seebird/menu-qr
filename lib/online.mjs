import { createClient } from "@supabase/supabase-js";
import { cleanSlug, normalizeMenu, publication } from "./menu-site.mjs";

const $ = (id) => document.getElementById(id);
const emptyMenu = () => normalizeMenu({});
const choice = $("owned-menus");
const slugInput = $("shop-slug");

function say(message, error = false) {
  const status = $("auth-panel").hidden ? $("online-status") : $("auth-status");
  status.textContent = message;
  status.classList.toggle("online-error", error);
}

async function runAction(button, action) {
  if (button.disabled) return;
  button.disabled = true;
  try {
    await action();
  } catch {
    say("요청을 처리하지 못했어요. 잠시 후 다시 시도하세요.", true);
  } finally {
    button.disabled = false;
  }
}

export async function mount(editor) {
  const response = await fetch("/api/config", { cache: "no-store" });
  if (!response.ok) {
    say("온라인 메뉴판 연결 설정이 필요해요.", true);
    return;
  }
  const config = await response.json();
  const client = createClient(config.url, config.key, {
    auth: { detectSessionInUrl: false }
  });
  let email = "";
  let userId;
  let active = null;
  let baseline = "";
  let managing = false;
  $("slug-prefix").textContent = location.host + "/";

  function setActive(record, menu) {
    active = record;
    const slug = record?.slug ?? "";
    const url = slug ? new URL("/" + slug, location.origin).href : "";
    choice.value = slug;
    slugInput.value = slug;
    slugInput.readOnly = Boolean(record);
    $("publish-menu").textContent = record ? "메뉴판 업데이트" : "메뉴 공개하기";
    $("public-url").textContent = url;
    if (url) $("public-url").href = url;
    else $("public-url").removeAttribute("href");
    $("published-link").hidden = !url;
    $("reload-menu").hidden = true;
    editor.setUrl(url);
    if (menu) {
      editor.load(normalizeMenu(menu));
      baseline = JSON.stringify(editor.snapshot());
    }
  }

  function busy(value) {
    managing = value;
    for (const id of ["owned-menus", "shop-slug", "publish-menu", "reload-menu", "sign-out"]) {
      $(id).disabled = value;
    }
  }

  async function refreshList(account) {
    const { data, error } = await client.from("menu_sites")
      .select("slug,shop_name:menu->>name")
      .order("updated_at", { ascending: false });
    if (account !== userId) return;
    if (error) {
      say("내 매장을 불러오지 못했어요. 잠시 후 다시 열어주세요.", true);
      return;
    }
    const options = data.map((row) => new Option(row.shop_name || row.slug, row.slug));
    choice.replaceChildren(new Option("새 메뉴판", ""), ...options);
    choice.value = active?.slug ?? "";
  }

  async function sessionChanged(user) {
    const next = user?.id ?? null;
    if (next === userId) return;
    userId = next;
    email = "";
    $("account-email").value = "";
    $("account-code").value = "";
    $("email-form").hidden = Boolean(next);
    $("code-form").hidden = true;
    $("publish-form").hidden = !next;
    $("auth-panel").hidden = Boolean(next);
    $("online-panel").hidden = !next;
    $("account-profile").hidden = !next;
    $("signed-in-email").textContent = user?.email ?? "";
    $("workspace-intro").hidden = !next;
    $("editor-workspace").hidden = !next;
    $("editor-actions").hidden = !next;
    editor.notify("");
    choice.replaceChildren(new Option("새 메뉴판", ""));
    busy(false);
    setActive(null, emptyMenu());
    if (!next) {
      say("");
      return;
    }
    say("영문 소문자, 숫자, 하이픈으로 원하는 주소 이름을 정하세요.");
    await refreshList(next);
  }

  async function sendCode(address, resend = false) {
    say(resend ? "새 코드를 보내고 있어요." : "인증 코드를 보내고 있어요.");
    const { error } = await client.auth.signInWithOtp({ email: address });
    if (userId || (resend && email !== address)) return;
    if (error) {
      const message = error.status === 429
        ? "잠시 후 코드를 다시 요청하세요."
        : "메일을 보내지 못했어요. 이메일 주소를 확인하고 다시 시도하세요.";
      say(message, true);
      return;
    }
    email = address;
    $("code-destination").textContent = address;
    $("email-form").hidden = true;
    $("code-form").hidden = false;
    $("account-code").value = "";
    say(resend ? "새 코드를 보냈어요." : "인증 코드를 보냈어요.");
    $("account-code").focus();
  }

  $("email-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const address = $("account-email").value.trim();
    void runAction(event.currentTarget.querySelector("button[type=submit]"), () => sendCode(address));
  });
  $("change-email").addEventListener("click", () => {
    email = "";
    $("code-form").hidden = true;
    $("email-form").hidden = false;
    $("account-code").value = "";
    say("");
    $("account-email").focus();
  });
  $("resend-code").addEventListener("click", (event) => {
    if (email) void runAction(event.currentTarget, () => sendCode(email, true));
  });
  $("code-form").addEventListener("submit", (event) => {
    event.preventDefault();
    void runAction(event.currentTarget.querySelector("button[type=submit]"), async () => {
      const token = $("account-code").value.trim();
      const { data, error } = await client.auth.verifyOtp({ email, token, type: "email" });
      if (error) {
        say("코드가 맞지 않거나 만료됐어요. 확인한 뒤 다시 시도하세요.", true);
        return;
      }
      await sessionChanged(data.user);
    });
  });
  $("sign-out").addEventListener("click", (event) => {
    if (JSON.stringify(editor.snapshot()) !== baseline
      && !window.confirm("아직 공개하지 않은 수정 내용이 있어요. 로그아웃할까요?")) return;
    void runAction(event.currentTarget, async () => {
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) say("로그아웃에 실패했어요. 다시 시도하세요.", true);
      else {
        await sessionChanged(null);
        $("account-email").focus();
      }
    });
  });

  function leaveDraft() {
    return JSON.stringify(editor.snapshot()) === baseline
      || window.confirm("아직 공개하지 않은 수정 내용이 있어요. 공개된 내용으로 바꿀까요?");
  }

  async function loadStore(slug) {
    if (!slug) {
      setActive(null, emptyMenu());
      say("새 메뉴판을 만들고 주소를 정하세요.");
      return;
    }
    const account = userId;
    busy(true);
    try {
      const { data, error } = await client.from("menu_sites")
        .select("slug,menu,revision")
        .eq("slug", slug).maybeSingle();
      if (account !== userId) return;
      if (!data || error) {
        say("수정할 수 있는 메뉴판을 불러오지 못했어요.", true);
        choice.value = active?.slug ?? "";
        return;
      }
      setActive(data, data.menu);
      say("메뉴를 수정한 다음 메뉴판 업데이트를 누르세요.");
    } catch {
      if (account === userId) {
        say("수정할 수 있는 메뉴판을 불러오지 못했어요.", true);
        choice.value = active?.slug ?? "";
      }
    } finally {
      if (account === userId) busy(false);
    }
  }

  choice.addEventListener("change", () => {
    if (managing) return;
    if (leaveDraft()) void loadStore(choice.value);
    else choice.value = active?.slug ?? "";
  });
  $("reload-menu").addEventListener("click", () => {
    if (active && !managing && leaveDraft()) void loadStore(active.slug);
  });

  $("publish-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!userId || managing) return;
    const slug = active?.slug ?? cleanSlug(slugInput.value);
    if (!slug) {
      say("주소는 영문 소문자와 숫자, 중간 하이픈으로 3~40자까지 사용할 수 있어요. 예약된 주소는 쓸 수 없습니다.", true);
      slugInput.focus();
      return;
    }
    const draft = editor.snapshot();
    const { menu, error: issue, itemIndex } = publication(draft);
    if (issue) {
      say(issue, true);
      if (itemIndex !== undefined) editor.focusIncompleteItem(itemIndex);
      return;
    }
    const account = userId;
    const current = active;
    busy(true);
    try {
      const table = client.from("menu_sites");
      const operation = current
        ? table.update({ menu }).eq("slug", slug).eq("revision", current.revision)
        : table.insert({ slug, menu });
      const { data, error } = await operation.select("slug,revision").maybeSingle();
      if (account !== userId) return;
      if (error?.code === "23505") {
        say("이미 사용 중인 주소예요. 다른 주소를 입력하세요.", true);
        return;
      }
      if (error) {
        say("메뉴판을 공개하지 못했어요. 잠시 후 다시 시도하세요.", true);
        return;
      }
      if (!data) {
        say("공개본이 바뀌었어요. 최신 내용을 불러온 뒤 수정해 주세요.", true);
        $("reload-menu").hidden = false;
        return;
      }
      baseline = JSON.stringify(draft);
      const option = Array.from(choice.options).find((entry) => entry.value === slug);
      if (option) option.text = menu.name;
      else choice.add(new Option(menu.name, slug));
      setActive(data);
      const draftChanged = JSON.stringify(editor.snapshot()) !== baseline;
      say(draftChanged
        ? "메뉴판을 공개했어요. 공개 중 추가로 수정한 내용은 다시 업데이트하세요."
        : "메뉴판을 공개했어요. 같은 주소와 QR로 열 수 있습니다.");
      editor.notify(draftChanged ? "공개되지 않은 수정 내용이 있어요." : "공개됨");
    } catch {
      if (account === userId) say("메뉴판을 공개하지 못했어요. 잠시 후 다시 시도하세요.", true);
    } finally {
      if (account === userId) {
        busy(false);
        if (!active) slugInput.focus({ preventScroll: true });
      }
    }
  });

  $("copy-menu-url").addEventListener("click", async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText($("public-url").href);
      say("메뉴판 주소를 복사했어요.");
    } catch {
      say("위 주소를 선택해서 복사해 주세요.");
    }
  });
  $("show-public-qr").addEventListener("click", () => { if (active) editor.showQr(); });

  client.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => {
      void sessionChanged(session?.user).catch(() => say("로그인 상태를 불러오지 못했어요.", true));
    }, 0);
  });
  const { data, error } = await client.auth.getSession();
  if (error) say("로그인 상태를 불러오지 못했어요.", true);
  else await sessionChanged(data.session?.user);
}

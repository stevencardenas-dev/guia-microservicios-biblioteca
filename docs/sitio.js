"use strict";

const { overview, sections, files, annotations } = window.material;
const paths = Object.keys(files);
const initialFile = "prestamos/src/main/java/co/edu/ufps/prestamos/PrestamoController.java";
const home = { id: "inicio", key: "I", title: "Inicio" };
const explorer = { id: "codigo", key: "C", title: "Código completo" };
const pages = [home, ...sections, explorer];
const main = document.querySelector("main");
const view = document.querySelector("#vista");
const route = document.querySelector("#ruta");
const dialog = document.querySelector("#ayuda");
const shortcutToggle = document.querySelector("#activar-atajos");
const menu = document.querySelector("#menu");
let codeActions;
let pendingCodeAction;
let lastFile = initialFile;
let moveLayerTab;
let selectLayerTab;

const explorerShortcuts = [
  { key: "V", action: "focus", title: "Enfocar el código" },
  { key: "B", action: "search", title: "Buscar archivo" },
  { key: "A", action: "about", title: "Descripción del archivo" },
];

const fileIcons = {
  java: ["java", "☕︎"],
  md: ["markdown", "MD"],
  sql: ["database", ""],
  xml: ["xml", "<>"],
  yaml: ["yaml", "Y"],
  yml: ["yaml", "Y"],
  properties: ["config", "⚙︎"],
  cmd: ["windows", "⊞"],
  sh: ["shell", "›_"],
  "pom.xml": ["maven", "M"],
  dockerfile: ["docker", ""],
  ".dockerignore": ["docker", ""],
  ".gitignore": ["git", "◆"],
  ".gitattributes": ["git", "◆"],
  mvnw: ["shell", "›_"],
};

function fileIcon(name) {
  const filename = name.toLowerCase();
  const extension = filename.includes(".") ? filename.split(".").at(-1) : "";
  const key = Object.hasOwn(fileIcons, filename) ? filename : extension;
  const [type, symbol] = Object.hasOwn(fileIcons, key) ? fileIcons[key] : ["plain", "·"];
  const icon = document.createElement("span");
  icon.className = "file-icon file-icon--" + type;
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = symbol;
  return icon;
}

function navigate(id) {
  const destination = "#" + id;
  if (location.hash === destination) {
    document.querySelector("#titulo-vista")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } else {
    location.hash = destination;
  }
}

function keycap(key) {
  return '<kbd aria-hidden="true">' + key + "</kbd>";
}

function navLink(page) {
  return '<a href="#' + page.id + '" aria-keyshortcuts="' + page.key +
    '"><span>' + page.title + "</span>" + keycap(page.key) + "</a>";
}

menu.innerHTML =
  navLink(home) + '<p class="nav-heading">Guía de estudio</p>' +
  sections.slice(0, -1).map(navLink).join("") +
  '<p class="nav-heading">Biblioteca</p>' + navLink(sections.at(-1)) + navLink(explorer);

function runCodeAction(action) {
  if (codeActions) {
    codeActions[action]();
  } else {
    pendingCodeAction = action;
    location.hash = "#codigo?archivo=" + encodeURIComponent(lastFile);
  }
}

document.querySelector("#lista-atajos").replaceChildren(...[...pages, ...explorerShortcuts].map(page => {
  const item = document.createElement("li");
  item.innerHTML = navLink(page.action ? { ...page, id: "codigo" } : page);
  item.firstChild.addEventListener("click", event => {
    event.preventDefault();
    dialog.close();
    if (page.action) runCodeAction(page.action);
    else navigate(page.id);
  });
  return item;
}));

for (const id of ["atajos", "atajos-movil"]) {
  document.getElementById(id).addEventListener("click", () => dialog.showModal());
}

try {
  shortcutToggle.checked = localStorage.getItem("atajos-previo") !== "desactivados";
} catch {
  shortcutToggle.checked = true;
}

shortcutToggle.addEventListener("change", () => {
  try {
    localStorage.setItem("atajos-previo", shortcutToggle.checked ? "activados" : "desactivados");
  } catch {
    // La preferencia sigue funcionando durante la visita.
  }
});

document.addEventListener("keydown", event => {
  const typing = event.target instanceof Element &&
    event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey ||
      event.altKey || event.metaKey || typing || dialog.open) return;

  if (moveLayerTab && !event.shiftKey && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
    const onTab = event.target instanceof Element && event.target.closest('[role="tab"]');
    if (shortcutToggle.checked || onTab) {
      event.preventDefault();
      moveLayerTab(event.key === "ArrowRight" ? 1 : -1);
      return;
    }
  }

  if (event.key === "?") {
    event.preventDefault();
    dialog.showModal();
    return;
  }

  if (!shortcutToggle.checked) return;
  if (selectLayerTab && /^[1-9]$/.test(event.key) && selectLayerTab(Number(event.key) - 1)) {
    event.preventDefault();
    return;
  }
  const action = explorerShortcuts.find(item => item.key === event.key.toUpperCase());
  if (action) {
    event.preventDefault();
    runCodeAction(action.action);
    return;
  }
  const page = pages.find(item => item.key === event.key.toUpperCase());
  if (page) {
    event.preventDefault();
    navigate(page.id);
  }
});

function architecture() {
  return `
    <div class="architecture" aria-label="Préstamos consulta a Libros por HTTP">
      <div class="topology-label">Proyecto Biblioteca</div>
      <div class="service-graph">
        <div class="service"><span>Préstamos</span><code>:8092</code></div>
        <div class="connector" aria-hidden="true"><span>GET</span><i></i></div>
        <div class="service"><span>Libros</span><code>:8091</code></div>
      </div>
      <p>H2 en el simulacro. PostgreSQL con volumen en el reto de Libros.</p>
    </div>`;
}

function sectionCard(page) {
  return '<a class="section-card" href="#' + page.id + '">' +
    '<div><h3>' + page.title + '</h3><p>' + page.description + '</p></div>' + keycap(page.key) + '</a>';
}

function homeView() {
  view.innerHTML = `
    <header class="hero">
      <div class="hero-copy">
        <p class="eyebrow">SPRING BOOT · PRÁCTICA EN WINDOWS</p>
        <h1 id="titulo-vista" tabindex="-1">Estudia para el previo<br class="wide-only"> de microservicios</h1>
        <p>Repasa la sintaxis de Spring Boot desde lo que ya sabes de Java y sigue una petición de principio a fin en el proyecto Biblioteca.</p>
        <div class="actions">
          <a class="primary" href="#capas">Empezar con Capas y flujo</a>
          <a class="subtle" href="#codigo">Explorar código</a>
        </div>
      </div>
      ${architecture()}
    </header>
    <section class="study-section" aria-labelledby="guia-titulo">
      <h2 id="guia-titulo">Guía de estudio</h2>
      <p class="section-intro">Sigue las secciones en orden o salta a cualquiera con su tecla.</p>
      <div class="sections-grid">${sections.map(sectionCard).join("")}</div>
    </section>
    <section class="reference-card">
      <div>
        <h2>Código del proyecto Biblioteca</h2>
        <p>Consulta los ${paths.length} archivos de los dos servicios, incluidos los tests, Docker y Maven.</p>
      </div>
      <a href="#codigo" class="subtle">Abrir código ${keycap(explorer.key)}</a>
    </section>
    <div class="overview prose">${overview}</div>`;
}

function layerTabs(tabs, selectedTab) {
  return `
    <p id="guia-pestanas" class="tab-shortcuts">Presiona el número de la pestaña para abrirla.</p>
    <div class="module-tabs" role="tablist" aria-label="Temas de Capas y flujo" aria-describedby="guia-pestanas">
      ${tabs.map((tab, index) => `
        <button id="tab-${tab.id}" type="button" role="tab" aria-controls="tema-${tab.id}"
          aria-selected="${tab === selectedTab}" tabindex="${tab === selectedTab ? 0 : -1}"
          aria-keyshortcuts="${index + 1}">${keycap(index + 1)} ${tab.title}</button>`).join("")}
    </div>
    ${tabs.map(tab => `
      <section id="tema-${tab.id}" class="tab-content" role="tabpanel" aria-labelledby="tab-${tab.id}"
        tabindex="0"${tab === selectedTab ? "" : " hidden"}>${tab.content}</section>`).join("")}`;
}

function bindLayerTabs(page, selectedTab) {
  const buttons = [...view.querySelectorAll('[role="tab"]')];
  let activeIndex = page.tabs.indexOf(selectedTab);
  function activate(index, focus) {
    activeIndex = index;
    for (const [i, button] of buttons.entries()) {
      const active = i === index;
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      document.getElementById("tema-" + page.tabs[i].id).hidden = !active;
    }
    try {
      history.replaceState(null, "", "#capas?tema=" + page.tabs[index].id);
    } catch {
      // El cambio de pestaña sigue disponible al abrir el HTML desde un archivo.
    }
    if (focus) buttons[index].focus();
  }

  moveLayerTab = direction => activate((activeIndex + direction + buttons.length) % buttons.length, true);
  selectLayerTab = index => {
    if (!buttons[index]) return false;
    activate(index, true);
    return true;
  };

  for (const [index, button] of buttons.entries()) {
    button.addEventListener("click", () => activate(index, false));
    button.addEventListener("keydown", event => {
      if (!["Home", "End"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      activate(event.key === "Home" ? 0 : buttons.length - 1, true);
    });
  }
}

function articleView(page, tabId) {
  const index = pages.indexOf(page);
  const selectedTab = page.tabs?.find(tab => tab.id === tabId) ?? page.tabs?.[0];
  view.innerHTML = `
    <header class="page-heading">
      <p class="eyebrow">${page.id === "proyecto" ? "BIBLIOTECA" : "GUÍA DE ESTUDIO"}</p>
      <h1 id="titulo-vista" tabindex="-1">${page.title}</h1>
      <p>${page.description}</p>
    </header>
    <article class="prose${page.tabs ? " flow-guide" : ""}">
      ${page.content}${page.tabs ? layerTabs(page.tabs, selectedTab) : ""}
    </article>
    <nav class="section-footer" aria-label="Secciones contiguas">
      ${navLink(pages[index - 1])}${navLink(pages[index + 1])}
    </nav>`;

  if (page.tabs) bindLayerTabs(page, selectedTab);
  for (const pre of view.querySelectorAll("pre")) {
    const code = pre.querySelector("code");
    const block = document.createElement("div");
    const toolbar = document.createElement("div");
    block.className = "guide-code";
    toolbar.className = "guide-code-bar";
    const language = document.createElement("span");
    language.textContent = pre.dataset.language || "Texto";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.textContent = "Copiar";
    copy.addEventListener("click", () => copyText(code.textContent, copy));
    toolbar.append(language, copy);
    pre.before(block);
    block.append(toolbar, pre);
  }
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const input = document.createElement("textarea");
    input.value = text;
    input.className = "clipboard-fallback";
    document.body.append(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    button.focus({ preventScroll: true });
    if (!copied) {
      button.textContent = "Selecciona y copia el texto";
      return;
    }
  }
  button.textContent = "Copiado";
  clearTimeout(button.reset);
  button.reset = setTimeout(() => { button.textContent = "Copiar"; }, 1400);
}

function highlighted(line, java) {
  const pattern = java
    ? /\/\/.*|"(?:\\.|[^"\\])*"|@[A-Za-z_$][\w$]*|\b(?:package|import|public|private|protected|final|static|class|interface|record|extends|return|throw|new|try|catch|if|else|void|null|boolean|int|this)\b|\b\d+\b/g
    : /^(?:#|--|rem\b).*|"(?:\\.|[^"\\])*"|\b\d+\b/gi;
  const result = document.createDocumentFragment();
  let cursor = 0;
  for (const token of line.matchAll(pattern)) {
    result.append(line.slice(cursor, token.index));
    const span = document.createElement("span");
    span.textContent = token[0];
    if (/^(?:\/\/|#|--|rem\b)/i.test(token[0])) span.className = "token-comment";
    else if (token[0].startsWith('"')) span.className = "token-string";
    else if (token[0].startsWith("@")) span.className = "token-annotation";
    else span.className = "token-keyword";
    result.append(span);
    cursor = token.index + token[0].length;
  }
  result.append(line.slice(cursor));
  return result;
}

function codeView(sourceFile) {
  let selected = Object.hasOwn(files, sourceFile) ? sourceFile : lastFile;
  view.innerHTML = `
    <header class="page-heading code-heading">
      <div><p class="eyebrow">PROYECTO BIBLIOTECA</p>
      <h1 id="titulo-vista" tabindex="-1">Código completo</h1>
      <p>Explora Libros, Préstamos y el <a href="#codigo?archivo=compose.postgres.yaml">Compose con volumen de PostgreSQL</a>.</p></div>
      <a class="subtle" href="biblioteca-fuentes.zip" download>Descargar proyecto ZIP</a>
    </header>
    <div class="editor">
      <aside class="file-browser" aria-label="Archivos del proyecto">
        <label for="buscar-archivo">Buscar archivo ${keycap("B")}</label>
        <input id="buscar-archivo" type="search" placeholder="Filtra por nombre o ruta…" autocomplete="off" aria-keyshortcuts="B">
        <div id="archivos" class="file-list"></div>
      </aside>
      <section class="source" aria-labelledby="nombre-archivo">
        <div class="source-header">
          <div><h2 id="nombre-archivo"></h2><p id="ruta-archivo"></p></div>
          <div class="source-actions">
            <button id="ver-descripcion" class="subtle" type="button" aria-keyshortcuts="A" aria-controls="descripcion-archivo" aria-expanded="false">Descripción ${keycap("A")}</button>
            <button id="enfocar-codigo" class="subtle" type="button" aria-keyshortcuts="V">Enfocar ${keycap("V")}</button>
            <button id="ajustar" aria-pressed="false" class="subtle" type="button">Ajustar líneas</button>
            <button id="copiar-archivo" class="subtle" type="button">Copiar</button>
          </div>
        </div>
        <p id="descripcion-archivo" class="file-description" hidden></p>
        <p id="ayuda-codigo" class="source-keys"><kbd>↑</kbd> <kbd>↓</kbd> Mover · <kbd>Enter</kbd> Explicar · <kbd>Esc</kbd> Salir</p>
        <div class="source-window" role="group" aria-label="Código anotado" aria-describedby="ayuda-codigo">
          <div class="source-code" id="texto-archivo"></div>
        </div>
        <p class="source-status" id="estado-archivo"></p>
      </section>
    </div>`;

  const tree = view.querySelector("#archivos");
  const search = view.querySelector("#buscar-archivo");
  const copy = view.querySelector("#copiar-archivo");
  const wrap = view.querySelector("#ajustar");
  const about = view.querySelector("#ver-descripcion");
  const description = view.querySelector("#descripcion-archivo");
  const focusButton = view.querySelector("#enfocar-codigo");
  const sourceWindow = view.querySelector(".source-window");
  const source = view.querySelector("#texto-archivo");
  let lineButtons = [];
  let activeLine = 0;

  function selectLine(index, focus = true) {
    const button = lineButtons[index];
    if (!button) return;
    if (lineButtons[activeLine]) lineButtons[activeLine].tabIndex = -1;
    activeLine = index;
    button.tabIndex = 0;
    if (focus) {
      button.focus({ preventScroll: true });
      button.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  }

  codeActions = {
    focus: () => selectLine(activeLine),
    search: () => { search.focus(); search.select(); },
    about: () => {
      description.hidden = !description.hidden;
      about.setAttribute("aria-expanded", String(!description.hidden));
      if (!description.hidden) description.scrollIntoView?.({ block: "nearest" });
    },
  };

  sourceWindow.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" && event.target === lineButtons[activeLine]) {
      if (!event.repeat) lineButtons[activeLine].click();
    } else if (event.key === "Escape") {
      const selectedButton = [...tree.querySelectorAll("[data-path]")].find(button =>
        button.dataset.path === selected && button.parentElement?.open);
      (selectedButton ?? search).focus();
    } else if (event.key === "ArrowDown") {
      selectLine(Math.min(activeLine + 1, lineButtons.length - 1));
    } else if (event.key === "ArrowUp") {
      selectLine(Math.max(activeLine - 1, 0));
    } else if (event.key === "Home") {
      selectLine(0);
    } else if (event.key === "End") {
      selectLine(lineButtons.length - 1);
    } else {
      return;
    }
    event.preventDefault();
  });

  function updateSelected() {
    for (const button of tree.querySelectorAll("[data-path]")) {
      if (button.dataset.path === selected) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
  }

  function display(path) {
    selected = path;
    lastFile = path;
    const content = files[path];
    const name = path.split("/").at(-1);
    const lines = content.replace(/\r\n/g, "\n").split("\n");
    if (lines.at(-1) === "") lines.pop();
    view.querySelector("#nombre-archivo").replaceChildren(fileIcon(name), name);
    view.querySelector("#ruta-archivo").textContent = path;
    const annotation = annotations[path];
    description.textContent = annotation.description;
    lineButtons = [];
    activeLine = 0;
    const output = document.createDocumentFragment();
    for (const [index, line] of lines.entries()) {
      const row = document.createElement("div");
      row.className = "source-line";
      const number = document.createElement("span");
      number.className = "line-number";
      number.textContent = index + 1;
      number.setAttribute("aria-hidden", "true");
      row.append(number);

      const note = annotation.lines[index];
      let explanation;
      if (note) {
        const button = document.createElement("button");
        const buttonIndex = lineButtons.length;
        button.type = "button";
        button.className = "line-info";
        button.textContent = "i";
        button.tabIndex = -1;
        button.title = "Explicar línea " + (index + 1);
        button.setAttribute("aria-label", "Línea " + (index + 1) + ": " + line.trim());
        button.setAttribute("aria-expanded", "false");

        explanation = document.createElement("p");
        explanation.className = "line-explanation";
        explanation.id = "explicacion-" + (index + 1);
        explanation.hidden = true;
        explanation.textContent = note;
        button.setAttribute("aria-controls", explanation.id);
        button.addEventListener("focus", () => selectLine(buttonIndex, false));
        button.addEventListener("click", () => {
          explanation.hidden = !explanation.hidden;
          button.setAttribute("aria-expanded", String(!explanation.hidden));
          selectLine(buttonIndex);
          if (!explanation.hidden) explanation.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        });
        lineButtons.push(button);
        row.append(button);
      }
      const code = document.createElement("code");
      code.append(highlighted(line, name.endsWith(".java")));
      row.append(code);
      if (explanation) row.append(explanation);
      output.append(row);
    }
    source.replaceChildren(output);
    selectLine(0, false);
    view.querySelector("#estado-archivo").textContent =
      lines.length + (lines.length === 1 ? " línea" : " líneas") + " · UTF-8";
    sourceWindow.scrollTo(0, 0);
    clearTimeout(copy.reset);
    copy.textContent = "Copiar";
    updateSelected();
  }

  function renderFiles(query) {
    const matches = paths.filter(path => path.toLowerCase().includes(query));
    const categories = [
      ["Raíz", path => !path.includes("/")],
      ["Libros", path => path.startsWith("libros/")],
      ["Préstamos", path => path.startsWith("prestamos/")],
    ];
    tree.replaceChildren();
    for (const [label, belongs] of categories) {
      const group = matches.filter(belongs);
      if (!group.length) continue;
      const details = document.createElement("details");
      details.open = Boolean(query) || group.includes(selected) || label === "Raíz";
      const summary = document.createElement("summary");
      summary.textContent = label + " (" + group.length + ")";
      details.append(summary);
      for (const path of group) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "file-button";
        button.dataset.path = path;
        const name = path.split("/").at(-1);
        const label = document.createElement("span");
        label.className = "file-label";
        label.textContent = name;
        button.append(fileIcon(name), label);
        button.title = path;
        button.addEventListener("click", () => {
          const hash = "#codigo?archivo=" + encodeURIComponent(path);
          try {
            history.replaceState(null, "", hash);
            display(path);
          } catch {
            location.hash = hash;
          }
        });
        details.append(button);
      }
      tree.append(details);
    }
    if (!matches.length) {
      const message = document.createElement("p");
      message.className = "file-empty";
      message.textContent = "Sin archivos para esa búsqueda.";
      tree.append(message);
    }
    updateSelected();
  }

  search.addEventListener("input", () => renderFiles(search.value.trim().toLowerCase()));
  search.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown" && event.key !== "Enter") return;
    const firstResult = tree.querySelector("[data-path]");
    if (!firstResult) return;
    if (event.key === "Enter") firstResult.click();
    firstResult.parentElement.open = true;
    firstResult.focus();
    event.preventDefault();
  });
  about.addEventListener("click", codeActions.about);
  focusButton.addEventListener("click", codeActions.focus);
  copy.addEventListener("click", () => copyText(files[selected], copy));
  wrap.addEventListener("click", () => {
    const wrapping = sourceWindow.classList.toggle("wrap");
    wrap.setAttribute("aria-pressed", String(wrapping));
  });
  renderFiles("");
  display(selected);
}

function renderPage(focus) {
  const [id, search] = location.hash.slice(1).split("?", 2);
  if (id === "contenido-principal") {
    main.focus();
    return;
  }
  const previousTab = id === "java" ? "crud" : id === "http" ? "errores-http" : undefined;
  const page = pages.find(item => item.id === (previousTab ? "capas" : id)) || home;
  codeActions = undefined;
  moveLayerTab = undefined;
  selectLayerTab = undefined;
  for (const link of menu.querySelectorAll("a")) {
    if (link.hash === "#" + page.id) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title = page.title + " · Guía del previo de microservicios";
  route.textContent = page === home ? "Guía del previo" : "Guía del previo / " + page.title;
  if (page === home) homeView();
  else if (page === explorer) codeView(new URLSearchParams(search).get("archivo"));
  else articleView(page, previousTab ?? new URLSearchParams(search).get("tema"));
  window.scrollTo(0, 0);
  if (pendingCodeAction && codeActions) {
    codeActions[pendingCodeAction]();
    pendingCodeAction = undefined;
  } else if (focus) {
    view.querySelector("#titulo-vista").focus({ preventScroll: true });
  }
}

window.addEventListener("hashchange", () => renderPage(true));
renderPage(false);

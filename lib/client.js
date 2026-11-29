window.__ModuleLoader__.load({ id: "dsh-better-files", factory(require) {
const module = { exports: {} };
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var import_react5 = require("react");

// src/file-events.js
function fileEvents(records) {
  const deliveries = [];
  for (const record of records) {
    if (record?.type !== "event") continue;
    const event = record.event;
    const data = event?.data;
    if (!Number.isSafeInteger(event?.seq) || event.seq < 0 || !Number.isSafeInteger(data?.turn) || data.turn < 1) continue;
    const coordinates = { seq: event.seq, turn: data.turn };
    if (event.type === "deliverables/presented" && Array.isArray(data.files)) {
      data.files.forEach((file, index) => {
        if (typeof file?.path !== "string" || file.path.trim() === "") return;
        deliveries.push({ ...coordinates, index, path: file.path, description: typeof file.description === "string" ? file.description : "" });
      });
    }
  }
  return {
    deliveries: deliveries.sort((a, b) => b.seq - a.seq)
  };
}
function fileRoute(route, sessionId, seq, options = {}) {
  return route + "?" + new URLSearchParams({ sessionId, seq: String(seq), ...options });
}
function mergeHistoryPage(previous, page, before) {
  const available = page.records.filter((record) => Number.isSafeInteger(record?.event?.seq));
  const records = before === void 0 ? available : available.filter((record) => record.event.seq < before);
  const oldest = records[0]?.event.seq;
  const newest = records.length > 0 ? records[records.length - 1].event.seq : void 0;
  const result = { ...fileEvents(records), oldest, newest, hasMore: Boolean(page.hasMore && oldest !== void 0) };
  if (previous === null) return result;
  if (before !== void 0) {
    if (oldest === void 0) return { ...previous, hasMore: false };
    return {
      deliveries: [...previous.deliveries, ...result.deliveries],
      oldest,
      newest: previous.newest,
      hasMore: result.hasMore
    };
  }
  if (!result.hasMore || previous.oldest >= oldest || previous.newest < oldest || previous.newest > newest) return result;
  return {
    deliveries: [...result.deliveries, ...previous.deliveries.filter((file) => file.seq < oldest)],
    oldest: previous.oldest,
    newest,
    hasMore: previous.hasMore
  };
}
function sessionLabel(session) {
  const title = session.title?.trim();
  return title || "\u672A\u547D\u540D\u4F1A\u8BDD \xB7 " + session.id.slice(-6);
}
function groupBy(items, keyOf) {
  const groups = /* @__PURE__ */ new Map();
  for (const item of items) {
    const key = keyOf(item);
    const bucket = groups.get(key);
    if (bucket) bucket.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}
function initialView(store, sessionId) {
  const fresh = { sessionId, query: "", types: [], sort: "seq", favoriteOnly: false, page: 0 };
  const saved = store.get(sessionId);
  if (saved === void 0) return fresh;
  const { type, ...rest } = saved;
  return {
    ...fresh,
    ...rest,
    sessionId,
    types: Array.isArray(saved.types) ? saved.types : type ? [type] : []
  };
}
function saveView(store, view) {
  store.set(view.sessionId, view);
  return view;
}
function toggleType(types, id) {
  const current = types ?? [];
  return current.includes(id) ? current.filter((type) => type !== id) : [...current, id];
}
function sortDeliveries(files, sort) {
  const sorted = [...files];
  if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  else if (sort === "type") sorted.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name, "zh-CN"));
  else sorted.sort((a, b) => b.seq - a.seq || b.index - a.index);
  return sorted;
}
function favoriteKey(sessionId, file) {
  return sessionId + ":" + file.seq + ":" + file.index;
}

// src/temporary.jsx
var import_react2 = require("react");

// src/file-row.jsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
function FileRow({ title, icon, type, meta, value, expanded, toggle, children, select }) {
  const detailId = (0, import_react.useId)();
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { className: "bf-file-row", children: [
    select && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "bf-file-select", children: select }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { className: "bf-file-summary", type: "button", "aria-expanded": expanded, "aria-controls": detailId, onClick: toggle, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "bf-type-icon", "data-type": type, "aria-hidden": "true", children: icon }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "bf-file-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { title, children: title }),
        meta && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: meta })
      ] }),
      value && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "bf-file-value", children: value }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "bf-chevron", "aria-hidden": "true" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { id: detailId, className: "bf-file-detail", hidden: !expanded, children: expanded && children })
  ] });
}
function Delivery({ file, sessionId, expanded, toggle, favorite, onFavorite }) {
  const [status, setStatus] = (0, import_react.useState)("");
  const [pending, setPending] = (0, import_react.useState)(false);
  async function run(action) {
    setPending(true);
    setStatus("");
    try {
      const response = await fetch(fileRoute("api/present.open", sessionId, file.seq, { index: file.index, action }), { method: "POST" });
      if (!response.ok) setStatus(response.status === 422 ? "\u5F53\u524D\u684C\u9762\u65E0\u6CD5\u6253\u5F00\u6B64\u6587\u4EF6\u3002" : "\u65E0\u6CD5\u8BBF\u95EE\u6587\u4EF6\uFF0C\u53EF\u80FD\u5DF2\u79FB\u52A8\u6216\u5220\u9664\u3002");
    } catch {
      setStatus("\u6587\u4EF6\u64CD\u4F5C\u5931\u8D25\u3002");
    } finally {
      setPending(false);
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FileRow, { title: file.name, icon: file.extension, type: file.type, meta: "\u7B2C " + file.turn + " \u8F6E", expanded, toggle, children: [
    file.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: file.description }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "bf-detail-path", children: file.path }),
    status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", children: status }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "bf-actions", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: pending, "aria-label": "\u6253\u5F00 " + file.name, onClick: () => void run("open"), children: "\u6253\u5F00" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", disabled: pending, "aria-label": "\u5B9A\u4F4D " + file.name, onClick: () => void run("reveal"), children: "\u5B9A\u4F4D" }),
      onFavorite && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          "aria-pressed": favorite,
          "aria-label": favorite ? "\u53D6\u6D88\u6536\u85CF " + file.name : "\u6536\u85CF " + file.name,
          onClick: () => onFavorite(file),
          children: favorite ? "\u2605 \u5DF2\u6536\u85CF" : "\u2606 \u6536\u85CF"
        }
      )
    ] })
  ] });
}

// src/file-types.js
var deliveryTypes = {
  document: "\u6587\u6863\u4E0E\u6F14\u793A",
  image: "\u56FE\u7247\u4E0E\u5A92\u4F53",
  data: "\u8868\u683C\u4E0E\u6570\u636E",
  code: "\u4EE3\u7801\u4E0E\u7F51\u9875",
  archive: "\u538B\u7F29\u5305",
  other: "\u5176\u4ED6\u6587\u4EF6"
};
var documentTypes = ["document", "image", "data", "archive"];
function isDocumentType(type) {
  return documentTypes.includes(type);
}
var readableWebExtensions = /* @__PURE__ */ new Set(["html", "htm", "xhtml", "mhtml"]);
function isReadableDelivery(file) {
  if (isDocumentType(file.type)) return true;
  return file.type === "code" && readableWebExtensions.has(String(file.extension ?? "").toLowerCase());
}
function filterReadableFiles(files) {
  return files.filter(isReadableDelivery);
}
var temporaryTypes = {
  document: "\u6587\u6863\u5904\u7406",
  drag: "\u62D6\u62FD\u6682\u5B58",
  workspace: "\u7CFB\u7EDF\u7F13\u5B58",
  desktop: "\u684C\u9762\u5DE5\u5177",
  other: "\u5176\u4ED6\u4E34\u65F6\u76EE\u5F55"
};
var extensions = {
  document: [
    // documents & presentations
    "pdf doc docx docm dot dotx odt rtf txt text md markdown mdx",
    "ppt pptx pps ppsx odp pot potx key",
    // e-books
    "epub mobi azw azw3 djvu fb2"
  ].join(" "),
  image: [
    // raster & vector
    "png jpg jpeg jpe gif gifv svg svgz webp bmp tif tiff ico cur heic heif avif jfif psd psb ai eps",
    // design & diagrams
    "fig sketch xd xmind mm drawio excalidraw",
    // photo RAW
    "raw cr2 cr3 nef arf dng orf rw2",
    // audio & video
    "mp4 webm mov mkv avi flv wmv m4v mpg mpeg 3gp m2ts",
    "wav mp3 m4a aac flac ogg oga opus wma aiff midi"
  ].join(" "),
  data: [
    "csv tsv xls xlsx xlsm xlsb ods json jsonl ndjson yaml yml toml xml parquet sql db sqlite"
  ].join(" "),
  code: [
    "js jsx ts tsx mjs cjs html htm xhtml mhtml css scss sass less styl",
    "py pyw sh bash zsh fish ps1 bat cmd vbs",
    "java go rs c cpp cc h hpp cs php rb vue svelte kt kts swift dart lua r jl pl pm scala groovy",
    "ipynb tf hcl proto graphql sol gradle"
  ].join(" "),
  archive: "zip rar gz tgz 7z tar bz2 xz zst lz4 iso dmg deb rpm apk jar war whl"
};
var typeByExtension = new Map(Object.entries(extensions).flatMap(([type, names]) => names.split(" ").map((extension) => [extension, type])));
function classifyDelivery(path) {
  const parts = path.split(/[\\/]/u).filter(Boolean);
  const name = parts.length > 0 ? parts[parts.length - 1] : path;
  const extension = /\.([a-z0-9]{1,12})$/iu.exec(name)?.[1]?.toLowerCase();
  return { name, extension: extension?.toUpperCase() ?? "\u6587\u4EF6", type: typeByExtension.get(extension) ?? "other" };
}
function classifyTemporary(name) {
  if (name.startsWith("dsh-office-kit-")) return "document";
  if (name.startsWith("dsh-file-drag-")) return "drag";
  if (/^dsh-(?:workspace-changes|acl-skill)-/u.test(name)) return "workspace";
  if (/^dsh-(?:open-in-app|native-command|hmr-clock)-/u.test(name)) return "desktop";
  return "other";
}
var agentPurposes = [
  [/^workbuddy-product-spill-/u, "\u4EA7\u7269\u6EA2\u51FA"],
  [/^workbuddy-conversation-product-/u, "\u5BF9\u8BDD\u4EA7\u7269"],
  [/^workbuddy-update/u, "\u66F4\u65B0\u7F13\u5B58"],
  [/^agent-harness-product-/u, "\u8FD0\u884C\u65F6\u4EA7\u7269"],
  [/^codex-index-/u, "\u7D22\u5F15\u7F13\u5B58"],
  [/^codex-clipboard-/u, "\u526A\u8D34\u677F\u6682\u5B58"],
  [/^claude-.*scratchpad$/u, "\u8349\u7A3F\u533A"],
  [/^trae-/u, "Trae \u6682\u5B58"],
  [/^cursor-agent-/u, "Cursor \u6682\u5B58"],
  [/^grok-/u, "Grok \u6682\u5B58"]
];
function classifyAgentScratch(name) {
  const agent = /^([a-z]+)-/iu.exec(name)?.[1]?.toLowerCase() ?? "other";
  const purpose = agentPurposes.find(([pattern]) => pattern.test(name))?.[1] ?? "\u5176\u4ED6\u6682\u5B58";
  return { agent, purpose };
}
var STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1e3;
function scratchAgeLabel(modifiedAt, now = Date.now()) {
  if (!Number.isFinite(modifiedAt) || modifiedAt <= 0) return "\u65F6\u95F4\u672A\u77E5";
  return now - modifiedAt >= STALE_AFTER_MS ? "\u5DF2\u95F2\u7F6E 7 \u5929\u4EE5\u4E0A" : "\u8FD1\u671F\u4ECD\u5728\u53D8\u52A8";
}
function summarizeMoveResult(results, action) {
  const statuses = (results ?? []).map((entry) => entry?.status);
  const moved = statuses.filter((status) => status === "moved").length;
  const changed = statuses.filter((status) => status === "changed").length;
  const blocked = statuses.length - moved - changed;
  const parts = [];
  if (moved) parts.push(`${moved} \u4E2A\u5DF2${action === "recover" ? "\u79FB\u5165\u5F85\u6062\u590D\u533A" : "\u6062\u590D"}`);
  if (changed) parts.push(`${changed} \u4E2A\u76EE\u5F55\u5DF2\u53D8\u52A8`);
  if (blocked) parts.push(`${blocked} \u4E2A\u65E0\u6CD5\u64CD\u4F5C`);
  return { moved, changed, blocked, message: parts.length ? parts.join("\uFF0C") + "\u3002" : "\u6CA1\u6709\u53EF\u64CD\u4F5C\u7684\u7ED3\u679C\u3002" };
}
function summarizeTemporary(items) {
  const entries = items.map((item) => ({ ...item, type: classifyTemporary(item.name) }));
  const actions = { eligible: { count: 0, bytes: 0 }, recovery: { count: 0, bytes: 0 } };
  let total = 0;
  for (const item of entries) {
    total += item.bytes;
    if (Object.hasOwn(actions, item.status)) {
      actions[item.status].count++;
      actions[item.status].bytes += item.bytes;
    }
  }
  return { entries, total, actions };
}

// src/temporary.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var labels = { shared: "\u5171\u4EAB\u76EE\u5F55", protected: "\u53D7\u4FDD\u62A4", eligible: "\u53EF\u79FB\u51FA", recovery: "\u5F85\u6062\u590D" };
var sizeFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
var dateFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "short" });
var pageSize = 24;
var shortcutStatuses = ["eligible", "recovery"];
var icons = { document: "\u6587", drag: "\u62D6", workspace: "\u5DE5", desktop: "\u5177", other: "\u5176" };
function formatSize(bytes) {
  if (bytes < 1024) return sizeFormat.format(bytes) + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let unit = 0;
  let value = bytes / 1024;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return sizeFormat.format(value) + " " + units[unit];
}
async function tempRequest(body, signal) {
  const options = body ? {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal
  } : { signal, cache: "no-store" };
  const response = await fetch("api/better-files/temp", options);
  if (!response.ok) {
    let detail;
    try {
      detail = await response.json();
    } catch {
    }
    const messages = {
      403: "\u5F53\u524D\u8D26\u53F7\u6CA1\u6709\u6743\u9650\u67E5\u770B\u4E34\u65F6\u6587\u4EF6\u3002",
      422: detail?.message ?? "\u4E34\u65F6\u6587\u4EF6\u7BA1\u7406\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u5F53\u524D\u73AF\u5883\u3002",
      409: "\u76EE\u5F55\u5DF2\u53D8\u52A8\uFF0C\u8BF7\u91CD\u65B0\u626B\u63CF\u3002"
    };
    throw new Error(messages[response.status] ?? "\u4E34\u65F6\u6587\u4EF6\u7BA1\u7406\u8BF7\u6C42\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
  return response.json();
}
function StorageOverview({ total, count, partial }) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("section", { className: "bf-storage", "aria-label": "\u4E34\u65F6\u6587\u4EF6\u5360\u7528\u6982\u89C8", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-storage-total", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: partial ? "\u5DF2\u7EDF\u8BA1\u5360\u7528" : "\u5DF2\u8BC6\u522B\u5360\u7528" }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: formatSize(total) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
      count,
      " \u4E2A\u76EE\u5F55"
    ] })
  ] }) });
}
function Temporary({ cache }) {
  const [snapshot, setSnapshot] = (0, import_react2.useState)(cache.current);
  const [revision, rescan] = (0, import_react2.useState)(0);
  const [loading, setLoading] = (0, import_react2.useState)(cache.current === null);
  const [busy, setBusy] = (0, import_react2.useState)(false);
  const [error, setError] = (0, import_react2.useState)("");
  const [notice, setNotice] = (0, import_react2.useState)("");
  const [query, setQuery] = (0, import_react2.useState)("");
  const [filter, setFilter] = (0, import_react2.useState)("");
  const [expanded, expand] = (0, import_react2.useState)("");
  const [sort, setSort] = (0, import_react2.useState)("size");
  const [limit, setLimit] = (0, import_react2.useState)(pageSize);
  const [selected, setSelected] = (0, import_react2.useState)(() => /* @__PURE__ */ new Set());
  const [confirm, setConfirm] = (0, import_react2.useState)(null);
  const dialog = (0, import_react2.useRef)(null);
  (0, import_react2.useEffect)(() => {
    if (revision === 0 && cache.current !== null) return;
    const scope = new AbortController();
    setLoading(true);
    setError("");
    tempRequest(void 0, scope.signal).then((result) => {
      if (scope.signal.aborted) return;
      cache.current = result;
      setSnapshot(result);
    }).catch((error2) => {
      if (!scope.signal.aborted) setError(error2.message);
    }).finally(() => {
      if (!scope.signal.aborted) setLoading(false);
    });
    return () => scope.abort();
  }, [cache, revision]);
  (0, import_react2.useEffect)(() => {
    if (confirm && !dialog.current.open) dialog.current.showModal();
    if (!confirm && dialog.current.open) dialog.current.close();
  }, [confirm]);
  const { entries, total, actions } = (0, import_react2.useMemo)(() => summarizeTemporary(snapshot?.items ?? []), [snapshot]);
  const normalized = query.trim().toLowerCase();
  const matching = (0, import_react2.useMemo)(
    () => entries.filter((item) => (!filter || filter === item.status) && (!normalized || item.path.toLowerCase().includes(normalized) || temporaryTypes[item.type].includes(normalized))).sort((a, b) => (sort === "time" ? b.modifiedAt - a.modifiedAt : b.bytes - a.bytes) || a.path.localeCompare(b.path)),
    [entries, filter, normalized, sort]
  );
  function resetList() {
    expand("");
    setLimit(pageSize);
    setSelected(/* @__PURE__ */ new Set());
  }
  function showStatus(status) {
    setQuery("");
    setFilter(status);
    resetList();
  }
  function refresh() {
    setLoading(true);
    rescan((previous) => previous + 1);
  }
  const movable = (item) => item.status === "eligible" || item.status === "recovery";
  const selectable = matching.filter(movable);
  const selectedItems = entries.filter((item) => selected.has(item.id) && movable(item));
  const allVisibleSelected = selectable.length > 0 && selectable.every((item) => selected.has(item.id));
  function toggleSelect(id) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else if (next.size < 50) next.add(id);
      return next;
    });
  }
  function toggleAllVisible() {
    setSelected((previous) => {
      const next = new Set(previous);
      if (allVisibleSelected) selectable.forEach((item) => next.delete(item.id));
      else selectable.forEach((item) => {
        if (next.size < 50) next.add(item.id);
      });
      return next;
    });
  }
  function clearSelection() {
    setSelected(/* @__PURE__ */ new Set());
  }
  async function run(action, items) {
    setConfirm(null);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const ids = items.map((item) => item.id);
      const result = await tempRequest({ action, ids });
      if (action === "reveal") return;
      const summary = summarizeMoveResult(result.results, action);
      setNotice(summary.message);
      if (summary.moved) {
        cache.current = null;
        clearSelection();
      }
      refresh();
    } catch (error2) {
      setError(error2.message);
    } finally {
      setBusy(false);
    }
  }
  async function copy(item) {
    try {
      await navigator.clipboard.writeText(item.path);
      setNotice("\u5DF2\u590D\u5236\u76EE\u5F55\u8DEF\u5F84\u3002");
    } catch {
      setNotice("\u65E0\u6CD5\u590D\u5236\u8DEF\u5F84\uFF0C\u53EF\u5728\u6587\u4EF6\u8D44\u6E90\u7BA1\u7406\u5668\u4E2D\u5B9A\u4F4D\u3002");
    }
  }
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("section", { className: "bf-temporary", "aria-label": "\u4E34\u65F6\u6587\u4EF6\u7BA1\u7406", "aria-busy": loading || busy, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("header", { className: "bf-results-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { children: "\u4E34\u65F6\u6587\u4EF6" }),
        snapshot && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("small", { children: [
          "\u4E0A\u6B21\u626B\u63CF ",
          dateFormat.format(snapshot.scannedAt)
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: loading || busy, onClick: () => {
        setNotice("");
        refresh();
      }, children: loading ? "\u626B\u63CF\u4E2D\u2026" : "\u91CD\u65B0\u626B\u63CF" })
    ] }),
    entries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(StorageOverview, { total, count: entries.length, partial: snapshot.partial }),
    snapshot && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: "bf-status-shortcuts", role: "group", "aria-label": "\u4E34\u65F6\u76EE\u5F55\u5FEB\u6377\u7B5B\u9009", children: shortcutStatuses.map((status) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      "button",
      {
        type: "button",
        "aria-pressed": filter === status,
        onClick: () => showStatus(filter === status && !normalized ? "" : status),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("strong", { children: labels[status] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            actions[status].count,
            " \u4E2A",
            actions[status].count > 0 ? " \xB7 " + (snapshot.partial ? "\u2265 " : "") + formatSize(actions[status].bytes) : ""
          ] })
        ]
      },
      status
    )) }),
    snapshot && !snapshot.managed && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-temp-hint", children: "\u672A\u68C0\u6D4B\u5230\u684C\u9762\u914D\u7F6E\u76EE\u5F55\uFF0C\u672C\u6B21\u4EC5\u7EDF\u8BA1\u7CFB\u7EDF\u5171\u4EAB\u4E34\u65F6\u76EE\u5F55\u3002\u53EF\u79FB\u51FA\u4E0E\u5F85\u6062\u590D\u76EE\u5F55\u9700\u8981\u684C\u9762\u914D\u7F6E\u76EE\u5F55\u624D\u80FD\u8BC6\u522B\u3002" }),
    snapshot?.partial && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-temp-hint", children: "\u626B\u63CF\u8FBE\u5230\u4E0A\u9650\u6216\u90E8\u5206\u4F4D\u7F6E\u4E0D\u53EF\u8BFB\uFF0C\u7EDF\u8BA1\u53EF\u80FD\u504F\u4F4E\u3002" }),
    entries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-directory-toolbar", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-directory-title", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h3", { children: labels[filter] ?? "\u76EE\u5F55\u660E\u7EC6" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
          matching.length,
          " \u4E2A"
        ] })
      ] }),
      selectable.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-batch-bar", role: "group", "aria-label": "\u6279\u91CF\u64CD\u4F5C", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: allVisibleSelected, onChange: toggleAllVisible, disabled: busy || loading }),
          " \u5168\u9009\u53EF\u89C1"
        ] }),
        selectedItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { children: [
            "\u5DF2\u9009 ",
            selectedItems.length
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              disabled: busy || loading || !selectedItems.some((item) => item.status === "eligible"),
              onClick: () => setConfirm({ action: "recover", items: selectedItems.filter((item) => item.status === "eligible") }),
              children: "\u6279\u91CF\u79FB\u51FA"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              disabled: busy || loading || !selectedItems.some((item) => item.status === "recovery"),
              onClick: () => setConfirm({ action: "restore", items: selectedItems.filter((item) => item.status === "recovery") }),
              children: "\u6279\u91CF\u6062\u590D"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: clearSelection, children: "\u6E05\u7A7A" })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-temp-filters", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "search", "aria-label": "\u641C\u7D22\u4E34\u65F6\u76EE\u5F55", placeholder: "\u641C\u7D22\u76EE\u5F55", value: query, onChange: (event) => {
          setQuery(event.target.value);
          resetList();
        } }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { "aria-label": "\u6309\u72B6\u6001\u7B5B\u9009", value: filter, onChange: (event) => {
          setFilter(event.target.value);
          resetList();
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "", children: "\u5168\u90E8\u72B6\u6001" }),
          Object.entries(labels).map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: id, children: label }, id))
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("select", { "aria-label": "\u6392\u5E8F\u65B9\u5F0F", value: sort, onChange: (event) => {
          setSort(event.target.value);
          resetList();
        }, children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "size", children: "\u6309\u5360\u7528\u6392\u5E8F" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "time", children: "\u6309\u4FEE\u6539\u65F6\u95F4" })
        ] })
      ] })
    ] }),
    notice && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-temp-hint", role: "status", children: notice }),
    error && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-feedback", role: "alert", children: error }),
    !snapshot && loading && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-skeleton", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "\u6B63\u5728\u626B\u63CF\u4E34\u65F6\u76EE\u5F55\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("i", { "aria-hidden": "true" })
    ] }),
    snapshot && matching.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-feedback", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { role: "status", children: !normalized && filter === "eligible" ? "\u5F53\u524D\u6CA1\u6709\u53EF\u79FB\u51FA\u7684\u4E34\u65F6\u76EE\u5F55\u3002" : !normalized && filter === "recovery" ? "\u5F53\u524D\u6CA1\u6709\u5F85\u6062\u590D\u7684\u4E34\u65F6\u76EE\u5F55\u3002" : entries.length ? "\u6CA1\u6709\u5339\u914D\u7684\u4E34\u65F6\u76EE\u5F55\u3002" : "\u6CA1\u6709\u627E\u5230\u53EF\u8BC6\u522B\u7684 DSH \u4E34\u65F6\u76EE\u5F55\u3002" }),
      (filter || normalized) && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => showStatus(""), children: "\u67E5\u770B\u5168\u90E8\u76EE\u5F55" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: "bf-list", children: matching.slice(0, limit).map((item) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
      FileRow,
      {
        title: temporaryTypes[item.type] + " \xB7 " + item.name.slice(-6),
        icon: icons[item.type],
        type: item.type,
        meta: labels[item.status] + " \xB7 " + item.files + " \u4E2A\u6587\u4EF6" + (item.status === "shared" ? " \xB7 " + scratchAgeLabel(item.modifiedAt) : ""),
        value: (item.partial ? "\u2265 " : "") + formatSize(item.bytes),
        expanded: expanded === item.id,
        toggle: () => expand(expanded === item.id ? "" : item.id),
        select: movable(item) ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", "aria-label": "\u9009\u62E9 " + item.name, checked: selected.has(item.id), onChange: () => toggleSelect(item.id), disabled: busy || loading }) : void 0,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-detail-path", children: item.path }),
          item.modifiedAt > 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { className: "bf-temp-hint", children: [
            "\u4FEE\u6539\u4E8E ",
            dateFormat.format(item.modifiedAt)
          ] }),
          item.status === "shared" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: "bf-temp-hint", children: scratchAgeLabel(item.modifiedAt) === "\u5DF2\u95F2\u7F6E 7 \u5929\u4EE5\u4E0A" ? "\u5171\u4EAB\u76EE\u5F55\uFF0C\u4EC5\u67E5\u770B\u548C\u5B9A\u4F4D\uFF1B\u5DF2\u957F\u671F\u672A\u53D8\u52A8\uFF0C\u53EF\u6309\u9700\u624B\u52A8\u6E05\u7406\u3002" : "\u5171\u4EAB\u76EE\u5F55\uFF0C\u4EC5\u67E5\u770B\u548C\u5B9A\u4F4D\uFF1B\u8FD1\u671F\u4ECD\u6709\u53D8\u52A8\uFF0C\u53EF\u80FD\u6B63\u5728\u4F7F\u7528\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: busy || loading, "aria-label": "\u5B9A\u4F4D " + item.name, onClick: () => void run("reveal", item), children: "\u5B9A\u4F4D" }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", "aria-label": "\u590D\u5236\u8DEF\u5F84 " + item.name, onClick: () => void copy(item), children: "\u590D\u5236\u8DEF\u5F84" }),
            item.status === "eligible" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: busy || loading, onClick: () => setConfirm({ action: "recover", items: [item] }), children: "\u79FB\u5165\u5F85\u6062\u590D\u533A" }),
            item.status === "recovery" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", disabled: busy || loading, onClick: () => setConfirm({ action: "restore", items: [item] }), children: "\u6062\u590D" })
          ] })
        ]
      },
      item.id
    )) }),
    matching.length > limit && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("footer", { className: "bf-history-footer", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { type: "button", onClick: () => setLimit((previous) => previous + pageSize), children: [
      "\u663E\u793A\u66F4\u591A\u76EE\u5F55\uFF08",
      limit,
      " / ",
      matching.length,
      "\uFF09"
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("dialog", { className: "bf-temp-dialog", ref: dialog, onCancel: () => setConfirm(null), "aria-labelledby": "bf-temp-dialog-title", children: confirm && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("h2", { id: "bf-temp-dialog-title", children: confirm.action === "recover" ? "\u79FB\u5165\u5F85\u6062\u590D\u533A" : "\u6062\u590D\u4E34\u65F6\u76EE\u5F55" }),
      confirm.items.length === 1 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: confirm.items[0].name }),
      confirm.items.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("p", { children: [
        "\u5171 ",
        confirm.items.length,
        " \u4E2A\u76EE\u5F55 \xB7 \u5408\u8BA1 ",
        formatSize(confirm.items.reduce((sum, item) => sum + item.bytes, 0))
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { children: confirm.action === "recover" ? "\u53EF\u4EE5\u5728\u5F85\u6062\u590D\u533A\u8FD8\u539F\u76EE\u5F55\u3002\u79FB\u52A8\u540E\u4ECD\u5360\u7528\u539F\u78C1\u76D8\u7A7A\u95F4\u3002" : "\u76EE\u5F55\u5C06\u8FD4\u56DE\u539F\u4F4D\u7F6E\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "bf-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", autoFocus: true, onClick: () => setConfirm(null), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", onClick: () => void run(confirm.action, confirm.items), children: "\u786E\u8BA4" })
      ] })
    ] }) })
  ] });
}

// src/agent-panel.jsx
var import_react3 = require("react");
var import_jsx_runtime3 = require("react/jsx-runtime");
function normalizeSnapshot(snapshot) {
  if (!snapshot) return snapshot;
  const items = (snapshot.items ?? []).map((item) => {
    const derived = classifyAgentScratch(item.name ?? "");
    const empty = item.empty ?? (item.bytes === 0 && item.files === 0);
    const dupCount = item.dupCount ?? 0;
    return {
      ...item,
      agent: item.agent ?? derived.agent,
      purpose: item.purpose ?? derived.purpose,
      empty,
      dupCount,
      advice: item.advice ?? (empty ? "empty" : dupCount > 1 ? "duplicate" : item.files > 0 ? "unique" : "unknown")
    };
  });
  const byPurpose = snapshot.byPurpose ?? (() => {
    const groups = {};
    for (const item of items) {
      const key = item.agent + ":" + item.purpose;
      const group = groups[key] ??= { agent: item.agent, purpose: item.purpose, count: 0, bytes: 0, empty: 0 };
      group.count++;
      group.bytes += item.bytes;
      if (item.empty) group.empty++;
    }
    return Object.values(groups).sort((a, b) => b.bytes - a.bytes);
  })();
  const byAdvice = snapshot.byAdvice ?? items.reduce((result, item) => {
    result[item.advice] = (result[item.advice] ?? 0) + 1;
    return result;
  }, {});
  return {
    ...snapshot,
    items,
    byPurpose,
    byAdvice,
    emptyCount: snapshot.emptyCount ?? items.filter((item) => item.empty).length
  };
}
var sizeFormat2 = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 });
var dateFormat2 = new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "short" });
function formatSize2(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return sizeFormat2.format(value) + " " + units[unit];
}
var MARK_PREFERENCE = "dsh-better-files.agent-marks.v1";
var MARK_OPTIONS = ["", "\u53EF\u5220", "\u9700\u786E\u8BA4", "\u4FDD\u7559"];
var ADVICE_LABELS = {
  empty: "\u7A7A\u58F3",
  duplicate: "\u5185\u5BB9\u91CD\u590D",
  unique: "\u72EC\u7ACB\u5185\u5BB9",
  unknown: "\u672A\u77E5"
};
var ADVICE_HINT = {
  empty: "\u7A7A\u58F3\uFF08\u65E0\u6587\u4EF6\uFF09\uFF0C\u53EF\u76F4\u63A5\u5220\u9664",
  duplicate: "\u4E0E\u5176\u4ED6\u76EE\u5F55\u5185\u5BB9\u76F8\u540C\uFF0C\u786E\u8BA4\u540E\u5220\uFF1B\u4FDD\u7559\u4E00\u4EFD\u5373\u53EF",
  unique: "\u5185\u5BB9\u72EC\u7ACB\uFF0C\u9700\u786E\u8BA4\u7528\u9014\u540E\u518D\u51B3\u5B9A",
  unknown: "\u65E0\u6CD5\u5224\u5B9A\uFF0C\u8BF7\u81EA\u884C\u67E5\u770B"
};
function readMarks() {
  try {
    const raw = localStorage.getItem(MARK_PREFERENCE);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function writeMarks(marks) {
  try {
    localStorage.setItem(MARK_PREFERENCE, JSON.stringify(marks));
  } catch {
  }
}
function describeItem(item, mark) {
  const parts = [
    `- \u540D\u79F0: ${item.name}`,
    `  \u5206\u7C7B: ${item.agent} \xB7 ${item.purpose}`,
    `  \u8DEF\u5F84: ${item.path}`,
    `  \u5360\u7528: ${formatSize2(item.bytes)} \xB7 \u6587\u4EF6\u6570: ${item.files}${item.empty ? "\uFF08\u7A7A\u58F3\uFF09" : ""}`,
    `  \u4FEE\u6539\u65F6\u95F4: ${item.modifiedAt ? new Date(item.modifiedAt).toLocaleString("zh-CN") : "\u672A\u77E5"}`,
    `  \u6E05\u7406\u5EFA\u8BAE: ${ADVICE_HINT[item.advice] ?? ADVICE_HINT.unknown}${item.dupCount > 1 ? `\uFF08\u76F8\u540C\u526F\u672C ${item.dupCount} \u4EFD\uFF09` : ""}`
  ];
  if (mark) parts.push(`  \u6211\u7684\u6807\u8BB0: ${mark}`);
  return parts.join("\n");
}
function describeBatch(items, marks, scope) {
  const lines = [
    `# \u5176\u4ED6\u667A\u80FD\u4F53\u4E34\u65F6\u76EE\u5F55\uFF08${scope}\uFF09`,
    `\u5171 ${items.length} \u4E2A\u76EE\u5F55 \xB7 \u603B\u5360\u7528 ${formatSize2(items.reduce((sum, item) => sum + item.bytes, 0))}`,
    ""
  ];
  for (const item of items) lines.push(describeItem(item, marks[item.id]), "");
  lines.push("---", "\u7531 Better Files \u63D2\u4EF6\u590D\u5236\uFF0C\u4EC5\u4F9B\u6E05\u7406\u51B3\u7B56\u53C2\u8003\u3002");
  return lines.join("\n");
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
async function agentRequest(signal) {
  const response = await fetch("api/better-files/agents", { signal, cache: "no-store" });
  if (!response.ok) {
    let detail;
    try {
      detail = await response.json();
    } catch {
    }
    throw new Error(detail?.message ?? "\u8BFB\u53D6\u5176\u4ED6\u667A\u80FD\u4F53\u76EE\u5F55\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
  return response.json().then(normalizeSnapshot);
}
async function auditStatus(signal) {
  try {
    const response = await fetch("api/better-files/audit", { signal, cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.marks ? data : null;
  } catch {
    return null;
  }
}
async function diagnosticStatus(signal) {
  try {
    const response = await fetch("api/better-files/diagnostics", { signal, cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.tools ?? null;
  } catch {
    return null;
  }
}
function buildReport(snapshot) {
  const lines = [
    "# \u5176\u4ED6\u667A\u80FD\u4F53\u4E34\u65F6\u76EE\u5F55\u626B\u63CF\u62A5\u544A",
    "",
    `- \u626B\u63CF\u65F6\u95F4\uFF1A${new Date(snapshot.scannedAt).toLocaleString("zh-CN")}`,
    `- \u76EE\u5F55\u603B\u6570\uFF1A${snapshot.items.length}\uFF08\u5176\u4E2D\u7A7A\u58F3 ${snapshot.emptyCount} \u4E2A\uFF09`,
    `- \u603B\u5360\u7528\uFF1A${formatSize2(snapshot.total)}`,
    `- \u626B\u63CF\u5B8C\u6574\u6027\uFF1A${snapshot.partial ? "\u90E8\u5206\uFF08\u8FBE\u5230\u4E0A\u9650\u6216\u90E8\u5206\u4E0D\u53EF\u8BFB\uFF09" : "\u5B8C\u6574"}`,
    "",
    "## \u53EF\u5220\u6027\u5224\u65AD\u53C2\u8003",
    "",
    "\u4EE5\u4E0B\u4E3A\u63D2\u4EF6\u6309\u524D\u7F00\u4E0E\u5185\u5BB9\u7ED9\u51FA\u7684**\u521D\u6B65\u5224\u65AD**\uFF0C\u8BF7\u81EA\u884C\u6838\u5B9E\u540E\u518D\u51B3\u5B9A\u662F\u5426\u5220\u9664\u3002",
    "\u672C\u63D2\u4EF6\u4E0D\u6267\u884C\u4EFB\u4F55\u5220\u9664\u3002",
    "",
    `**\u5FEB\u901F\u7ED3\u8BBA**\uFF1A${snapshot.byAdvice?.empty ?? snapshot.emptyCount} \u4E2A\u7A7A\u58F3\uFF080 \u6587\u4EF6\uFF09\u53EF\u76F4\u63A5\u5220\u9664\uFF1B${snapshot.byAdvice?.duplicate ?? 0} \u4E2A\u76EE\u5F55\u5185\u5BB9\u4E0E\u5176\u4ED6\u76EE\u5F55\u91CD\u590D\uFF08\u4FDD\u7559\u4E00\u4EFD\u5373\u53EF\uFF09\uFF1B${snapshot.byAdvice?.unique ?? 0} \u4E2A\u4E3A\u72EC\u7ACB\u5185\u5BB9\uFF0C\u9700\u786E\u8BA4\u7528\u9014\u540E\u518D\u51B3\u5B9A\u3002`,
    "",
    "\u5185\u5BB9\u91CD\u590D\u901A\u8FC7\u6587\u4EF6\u5185\u5BB9\u7684 SHA-256 \u5224\u65AD\uFF1A\u76F8\u540C\u54C8\u5E0C\u8868\u793A\u6587\u4EF6\u5B57\u8282\u5B8C\u5168\u4E00\u81F4\u3002",
    "",
    "| \u7C7B\u522B | \u6570\u91CF | \u5360\u7528 | \u5220\u9664\u5EFA\u8BAE |",
    "| --- | ---: | ---: | --- |"
  ];
  const advice = {
    "\u4EA7\u7269\u6EA2\u51FA": "\u660E\u786E\u4E34\u65F6\u4EA7\u7269\uFF0C\u901A\u5E38\u53EF\u5220",
    "\u5BF9\u8BDD\u4EA7\u7269": "\u5BF9\u8BDD\u4E34\u65F6\u4EA7\u7269\uFF0C\u786E\u8BA4\u65E0\u9700\u8FFD\u6EAF\u540E\u53EF\u5220",
    "\u66F4\u65B0\u7F13\u5B58": "\u66F4\u65B0\u6B8B\u7559\uFF0C\u901A\u5E38\u53EF\u5220",
    "\u8FD0\u884C\u65F6\u4EA7\u7269": "\u8FD0\u884C\u65F6\u4EA7\u7269\uFF0C\u786E\u8BA4\u7A0B\u5E8F\u5DF2\u9000\u51FA\u540E\u53EF\u5220",
    "\u7D22\u5F15\u7F13\u5B58": "\u7D22\u5F15\u7F13\u5B58\uFF0C\u65E0\u6587\u4EF6\u5219\u53EF\u76F4\u63A5\u5220\uFF1B\u7A0B\u5E8F\u4F1A\u91CD\u5EFA",
    "\u526A\u8D34\u677F\u6682\u5B58": "\u526A\u8D34\u677F\u4E34\u65F6\u6587\u4EF6\uFF0C\u901A\u5E38\u53EF\u5220",
    "\u8349\u7A3F\u533A": "\u8349\u7A3F\u4E34\u65F6\u6570\u636E\uFF0C\u786E\u8BA4\u540E\u5220"
  };
  for (const group of snapshot.byPurpose) {
    const note = group.empty === group.count ? "\u5168\u90E8\u4E3A\u7A7A\u58F3\uFF080 \u6587\u4EF6\uFF09\uFF0C\u53EF\u76F4\u63A5\u5220\u9664" : group.empty > 0 ? `${advice[group.purpose] ?? "\u9700\u786E\u8BA4\u7528\u9014"}\uFF1B\u5176\u4E2D ${group.empty} \u4E2A\u7A7A\u58F3\u53EF\u76F4\u63A5\u5220` : advice[group.purpose] ?? "\u9700\u786E\u8BA4\u7528\u9014\u540E\u51B3\u5B9A";
    lines.push(`| ${group.agent} \xB7 ${group.purpose} | ${group.count} | ${formatSize2(group.bytes)} | ${note} |`);
  }
  lines.push("", "## \u5DF2\u6392\u9664\u7684\u76EE\u5F55\uFF08\u542B\u7528\u6237\u6570\u636E\uFF0C\u4E0D\u5C55\u793A\u8DEF\u5F84\uFF09", "", `- \u5171 ${snapshot.excluded.length} \u4E2A`, "");
  lines.push("## \u5B8C\u6574\u76EE\u5F55\u6E05\u5355", "", "| \u667A\u80FD\u4F53 | \u7528\u9014 | \u76EE\u5F55\u540D | \u6587\u4EF6\u6570 | \u5360\u7528 | \u4FEE\u6539\u65F6\u95F4 | \u8DEF\u5F84 |", "| --- | --- | --- | ---: | ---: | --- | --- |");
  for (const item of snapshot.items) {
    lines.push(`| ${item.agent} | ${item.purpose} | ${item.name} | ${item.files} | ${formatSize2(item.bytes)} | ${item.modifiedAt ? new Date(item.modifiedAt).toLocaleString("zh-CN") : "\u672A\u77E5"} | \`${item.path}\` |`);
  }
  lines.push("", "---", "", "\u62A5\u544A\u7531 Better Files \u63D2\u4EF6\u751F\u6210\uFF0C\u4EC5\u4F5C\u6E05\u7406\u51B3\u7B56\u53C2\u8003\u3002");
  return lines.join("\n");
}
function exportReport(snapshot, setNotice) {
  try {
    const blob = new Blob([buildReport(snapshot)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `\u5176\u4ED6\u667A\u80FD\u4F53\u4E34\u65F6\u76EE\u5F55\u62A5\u544A-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    setNotice("\u62A5\u544A\u5DF2\u5BFC\u51FA\u4E3A Markdown \u6587\u4EF6\u3002");
  } catch {
    setNotice("\u5BFC\u51FA\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
}
function AgentPanel({ cache }) {
  const [snapshot, setSnapshot] = (0, import_react3.useState)(() => normalizeSnapshot(cache.current));
  const [loading, setLoading] = (0, import_react3.useState)(() => cache.current === null);
  const [error, setError] = (0, import_react3.useState)("");
  const [revision, rescan] = (0, import_react3.useState)(0);
  const [expanded, expand] = (0, import_react3.useState)("");
  const [notice, setNotice] = (0, import_react3.useState)("");
  const [marks, setMarks] = (0, import_react3.useState)(readMarks);
  const [selectedGroups, setSelectedGroups] = (0, import_react3.useState)([]);
  const [aiTools, setAiTools] = (0, import_react3.useState)(void 0);
  const [aiAudit, setAiAudit] = (0, import_react3.useState)(null);
  (0, import_react3.useEffect)(() => {
    if (revision === 0 && cache.current !== null) return;
    const scope = new AbortController();
    setLoading(true);
    setError("");
    agentRequest(scope.signal).then((result) => {
      if (scope.signal.aborted) return;
      cache.current = result;
      setSnapshot(normalizeSnapshot(result));
    }).catch((err) => {
      if (!scope.signal.aborted) setError(err.message);
    }).finally(() => {
      if (!scope.signal.aborted) setLoading(false);
    });
    diagnosticStatus(scope.signal).then((status) => {
      if (!scope.signal.aborted) setAiTools(status);
    }).catch(() => {
    });
    auditStatus(scope.signal).then((status) => {
      if (!scope.signal.aborted) setAiAudit(status);
    }).catch(() => {
    });
    return () => scope.abort();
  }, [cache, revision]);
  function markItem(id, mark) {
    setMarks((previous) => {
      const next = { ...previous };
      if (mark) next[id] = mark;
      else delete next[id];
      writeMarks(next);
      return next;
    });
  }
  const allItems = snapshot?.items ?? [];
  const groupKey = (item) => item.agent + ":" + item.purpose;
  const availableGroups = snapshot?.byPurpose ?? [];
  const activeGroups = selectedGroups.filter((key) => availableGroups.some((group) => groupKey(group) === key));
  const items = activeGroups.length === 0 ? allItems : allItems.filter((item) => activeGroups.includes(groupKey(item)));
  async function copyBatch() {
    const scope = activeGroups.length === 0 ? "\u5168\u90E8\u76EE\u5F55" : activeGroups.map((key) => {
      const group = availableGroups.find((g) => groupKey(g) === key);
      return group ? `${group.agent} \xB7 ${group.purpose}` : key;
    }).join("\u3001");
    const ok = await copyText(describeBatch(items, marks, scope));
    setNotice(ok ? `\u5DF2\u590D\u5236 ${items.length} \u4E2A\u76EE\u5F55\u7684\u4FE1\u606F\uFF0C\u53EF\u76F4\u63A5\u7C98\u8D34\u7ED9\u667A\u80FD\u4F53\u3002` : "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
  async function copyOne(item) {
    const ok = await copyText(describeItem(item, marks[item.id]));
    setNotice(ok ? "\u5DF2\u590D\u5236\u8BE5\u76EE\u5F55\u7684\u5B8C\u6574\u4FE1\u606F\u3002" : "\u590D\u5236\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002");
  }
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("section", { className: "bf-results bf-agent-panel", "aria-label": "\u5176\u4ED6\u667A\u80FD\u4F53\u4E34\u65F6\u76EE\u5F55", "aria-busy": loading, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("header", { className: "bf-results-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h2", { children: "\u5176\u4ED6\u667A\u80FD\u4F53\u4E34\u65F6\u76EE\u5F55" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("small", { children: "\u53EA\u8BFB\u626B\u63CF \xB7 \u672C\u63D2\u4EF6\u4E0D\u5220\u9664\u8FD9\u4E9B\u76EE\u5F55" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bf-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", disabled: loading || !snapshot || items.length === 0, onClick: () => void copyBatch(), children: "\u590D\u5236\u5F53\u524D\u7B5B\u9009" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", disabled: loading || !snapshot, onClick: () => exportReport(snapshot, setNotice), children: "\u5BFC\u51FA\u62A5\u544A" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", disabled: loading, onClick: () => {
          setNotice("");
          rescan((previous) => previous + 1);
        }, children: loading ? "\u626B\u63CF\u4E2D\u2026" : "\u91CD\u65B0\u626B\u63CF" })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-temp-hint", children: "\u6309\u524D\u7F00\u8BC6\u522B\u5176\u4ED6\u667A\u80FD\u4F53\u4EA7\u751F\u7684\u4E34\u65F6\u6570\u636E\uFF1B\u542B\u4F1A\u8BDD\u3001\u767B\u5F55\u6216\u914D\u7F6E\u6570\u636E\u7684\u76EE\u5F55\u5DF2\u6392\u9664\u3002\u672C\u9875\u53EA\u8BFB\uFF0C\u4E0D\u63D0\u4F9B\u5220\u9664\u3002" }),
    aiAudit?.note && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
      "AI \u590D\u6838\u8BF4\u660E\uFF1A",
      aiAudit.note
    ] }),
    aiTools !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", role: "status", children: [
      "AI \u5DE5\u5177\u72B6\u6001\uFF1A",
      aiTools === null ? "\u8BCA\u65AD\u63A5\u53E3\u4E0D\u53EF\u7528\u2014\u2014\u5F53\u524D Host \u662F\u65E7\u8FDB\u7A0B\uFF0C\u8BF7\u91CD\u542F\u542F\u660E\u661F\u540E\u5DE5\u5177\u624D\u4F1A\u751F\u6548\u3002" : aiTools.registered ? `\u5DF2\u6CE8\u518C ${aiTools.names.join("\u3001")}\uFF0C\u53EF\u5728\u4F1A\u8BDD\u4E2D\u8BA9 AI \u626B\u63CF\u4E34\u65F6\u6587\u4EF6\u3002` : `\u672A\u6CE8\u518C${aiTools.error ? "\uFF08" + aiTools.error + "\uFF09" : ""}\u3002`
    ] }),
    snapshot && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: "bf-storage", "aria-label": "\u5176\u4ED6\u667A\u80FD\u4F53\u5360\u7528\u6982\u89C8", children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bf-storage-total", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("h3", { children: "\u53EF\u67E5\u770B\u5360\u7528" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("strong", { children: formatSize2(snapshot.total) }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { children: [
        items.length,
        " \u4E2A\u76EE\u5F55 \xB7 \u7A7A\u58F3 ",
        snapshot.byAdvice?.empty ?? snapshot.emptyCount,
        " \u4E2A \xB7 \u5185\u5BB9\u91CD\u590D ",
        snapshot.byAdvice?.duplicate ?? 0,
        " \u4E2A",
        snapshot.partial ? " \xB7 \u90E8\u5206\u672A\u7EDF\u8BA1" : ""
      ] })
    ] }) }),
    snapshot && availableGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bf-agent-groups", role: "group", "aria-label": "\u6309\u7528\u9014\u7B5B\u9009", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
        "button",
        {
          type: "button",
          className: "bf-agent-chip",
          "aria-pressed": activeGroups.length === 0,
          onClick: () => setSelectedGroups([]),
          children: [
            "\u5168\u90E8 ",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: allItems.length })
          ]
        }
      ),
      availableGroups.map((group) => {
        const key = groupKey(group);
        return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
          "button",
          {
            type: "button",
            className: "bf-agent-chip",
            "aria-pressed": activeGroups.includes(key),
            onClick: () => setSelectedGroups((previous) => previous.includes(key) ? previous.filter((value) => value !== key) : [...previous, key]),
            children: [
              group.agent,
              " \xB7 ",
              group.purpose,
              " \xB7 ",
              group.count,
              " \u4E2A \xB7 ",
              formatSize2(group.bytes),
              group.empty ? " (\u7A7A" + group.empty + ")" : ""
            ]
          },
          key
        );
      })
    ] }),
    activeGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
      "\u5DF2\u7B5B\u9009 ",
      activeGroups.length,
      " \u4E2A\u5206\u7C7B \xB7 ",
      items.length,
      " \u4E2A\u76EE\u5F55\uFF0C\u70B9\u300C\u590D\u5236\u5F53\u524D\u7B5B\u9009\u300D\u53D1\u7ED9\u667A\u80FD\u4F53\u3002"
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-feedback", role: "alert", children: error }),
    notice && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-temp-hint", role: "status", children: notice }),
    !snapshot && loading && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bf-skeleton", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { children: "\u6B63\u5728\u626B\u63CF\u5176\u4ED6\u667A\u80FD\u4F53\u76EE\u5F55\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("i", { "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("i", { "aria-hidden": "true" })
    ] }),
    snapshot && items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-feedback", role: "status", children: "\u6CA1\u6709\u53D1\u73B0\u5176\u4ED6\u667A\u80FD\u4F53\u7559\u4E0B\u7684\u4E34\u65F6\u76EE\u5F55\u3002" }),
    snapshot && snapshot.excluded.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
      "\u5DF2\u6392\u9664 ",
      snapshot.excluded.length,
      " \u4E2A\u542B\u7528\u6237\u6570\u636E\u7684\u76EE\u5F55\uFF08\u4E0D\u5C55\u793A\u8DEF\u5F84\uFF09\u3002"
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: "bf-list", children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
      FileRow,
      {
        title: item.name,
        icon: "\u667A",
        type: "other",
        meta: (marks[item.id] ? "[" + marks[item.id] + "] \xB7 " : "") + (aiAudit?.marks?.[item.id] ? "[AI " + aiAudit.marks[item.id] + "] \xB7 " : "") + ADVICE_LABELS[item.advice] + " \xB7 " + item.purpose + (item.dupCount > 1 ? " \xB7 \u76F8\u540C\u526F\u672C " + item.dupCount + " \u4EFD" : "") + " \xB7 " + (item.empty ? "\u65E0\u6587\u4EF6" : item.files + " \u4E2A\u6587\u4EF6"),
        value: formatSize2(item.bytes),
        expanded: expanded === item.id,
        toggle: () => expand(expanded === item.id ? "" : item.id),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-detail-path", children: item.path }),
          item.modifiedAt > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
            "\u4FEE\u6539\u4E8E ",
            dateFormat2.format(item.modifiedAt)
          ] }),
          aiAudit?.marks?.[item.id] && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
            "AI \u590D\u6838\u6807\u8BB0\uFF1A",
            aiAudit.marks[item.id],
            "\uFF08\u4EC5\u4F9B\u53C2\u8003\uFF0C\u6700\u7EC8\u7531\u4F60\u51B3\u5B9A\uFF09"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("p", { className: "bf-temp-hint", children: [
            "\u6E05\u7406\u5EFA\u8BAE\uFF1A",
            ADVICE_HINT[item.advice] ?? ADVICE_HINT.unknown
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: "bf-temp-hint", children: "\u53EA\u8BFB\uFF1A\u672C\u63D2\u4EF6\u4E0D\u5220\u9664\u4E5F\u4E0D\u79FB\u52A8\u5176\u4ED6\u667A\u80FD\u4F53\u7684\u76EE\u5F55\u3002" }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: "bf-agent-mark", children: [
            "\u6211\u7684\u6807\u8BB0",
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("select", { value: marks[item.id] ?? "", onChange: (event) => markItem(item.id, event.target.value), children: MARK_OPTIONS.map((option) => /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("option", { value: option, children: option || "\u672A\u6807\u8BB0" }, option)) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "bf-actions", children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", onClick: () => void copyOne(item), children: "\u590D\u5236\u4FE1\u606F" }),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", onClick: () => void copyText(item.path).then((ok) => setNotice(ok ? "\u8DEF\u5F84\u5DF2\u590D\u5236\u3002" : "\u590D\u5236\u5931\u8D25\u3002")), children: "\u590D\u5236\u8DEF\u5F84" })
          ] })
        ]
      },
      item.id
    )) })
  ] });
}

// src/cross-search-panel.jsx
var import_react4 = require("react");

// src/cross-search.js
var MAX_HITS = 2e3;
function newFileSearch(query, sessions) {
  return {
    query: query.trim().toLowerCase(),
    queue: sessions.map(({ id }) => ({ id })),
    failed: [],
    hits: [],
    bySession: new Map(sessions.map(({ id }) => [id, []])),
    pages: 0,
    finished: 0,
    truncated: false
  };
}
async function* searchPages(start, history, signal, limit = 8) {
  let state = {
    ...start,
    hits: start.hits.slice(),
    bySession: new Map(Array.from(start.bySession, ([id, bucket]) => [id, bucket.slice()]))
  };
  for (let count = 0; count < limit && state.queue.length && !signal.aborted; count++) {
    const [job, ...queue] = state.queue;
    let page;
    try {
      const result = await history(job.id, job.before, signal);
      if (result.ok && Array.isArray(result.value?.records)) page = result.value;
    } catch {
    }
    if (signal.aborted) return;
    if (!page) {
      state = { ...state, queue, failed: [...state.failed, job] };
      yield state;
      continue;
    }
    const records = page.records.filter((record) => Number.isSafeInteger(record?.event?.seq) && (job.before === void 0 || record.event.seq < job.before));
    const oldest = records.reduce((min, record) => Math.min(min, record.event.seq), Infinity);
    if (page.hasMore && !Number.isFinite(oldest)) {
      state = { ...state, queue, failed: [...state.failed, job] };
      yield state;
      continue;
    }
    const found = filterReadableFiles(fileEvents(records).deliveries.map((file) => ({ ...file, ...classifyDelivery(file.path) }))).filter((file) => [file.path, file.description].some((text) => text.toLowerCase().includes(state.query))).map((file) => ({ ...file, sessionId: job.id }));
    const room = Math.max(0, MAX_HITS - state.hits.length);
    const accepted = found.slice(0, room);
    state.hits.push(...accepted);
    const bucket = state.bySession.get(job.id);
    if (bucket) bucket.push(...accepted);
    else state.bySession.set(job.id, [...accepted]);
    const truncated = state.truncated || found.length > accepted.length;
    if (page.hasMore) queue.push({ id: job.id, before: oldest });
    state = {
      ...state,
      queue,
      truncated,
      pages: state.pages + 1,
      finished: state.finished + Number(!page.hasMore)
    };
    yield state;
    if (truncated) return;
  }
}

// src/cross-search-panel.jsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var visibleBatch = 40;
function CrossSearch({ sessions, files, favorites, toggleFavorite, onBack }) {
  const [query, setQuery] = (0, import_react4.useState)("");
  const [result, setResult] = (0, import_react4.useState)(null);
  const [reading, setReading] = (0, import_react4.useState)(false);
  const [expanded, expand] = (0, import_react4.useState)("");
  const [visible, show] = (0, import_react4.useState)(visibleBatch);
  const active = (0, import_react4.useRef)(null);
  (0, import_react4.useEffect)(() => () => {
    active.current?.abort();
    active.current = null;
  }, []);
  async function readBatch(state) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setResult(state);
    setReading(true);
    try {
      for await (const update of searchPages(state, files.history, controller.signal)) {
        if (active.current !== controller) break;
        setResult(update);
      }
    } finally {
      if (active.current === controller) {
        active.current = null;
        setReading(false);
      }
    }
  }
  function stop() {
    active.current?.abort();
    active.current = null;
    setReading(false);
  }
  function submit(event) {
    event.preventDefault();
    if (!query.trim() || !sessions.length) return;
    expand("");
    show(visibleBatch);
    void readBatch(newFileSearch(query, sessions));
  }
  const byId = (0, import_react4.useMemo)(() => new Map(sessions.map((session) => [session.id, session])), [sessions]);
  const { groups, availableCount } = (0, import_react4.useMemo)(() => {
    const groups2 = /* @__PURE__ */ new Map();
    let count = 0;
    let shown = 0;
    for (const session of sessions) {
      const bucket = result?.bySession.get(session.id) ?? [];
      count += bucket.length;
      if (shown >= visible) continue;
      const slice = bucket.slice(0, visible - shown);
      shown += slice.length;
      if (slice.length) groups2.set(session.id, slice);
    }
    return { groups: groups2, availableCount: count };
  }, [result, sessions, visible]);
  const totalSessions = result && result.finished + result.queue.length + result.failed.length;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "bf-results bf-cross-search", "aria-label": "\u8DE8\u4F1A\u8BDD\u4EA7\u7269\u641C\u7D22", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("header", { className: "bf-results-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h2", { children: "\u8DE8\u4F1A\u8BDD\u641C\u7D22" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("small", { children: "\u641C\u7D22\u5F53\u524D\u5DF2\u52A0\u8F7D\u4F1A\u8BDD\u7684\u4EA4\u4ED8\u8BB0\u5F55\u3002" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", onClick: onBack, children: "\u8FD4\u56DE\u5F53\u524D\u4F1A\u8BDD" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("form", { className: "bf-search bf-search-controls", onSubmit: submit, children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("input", { autoFocus: true, type: "search", "aria-label": "\u8DE8\u4F1A\u8BDD\u641C\u7D22\u5173\u952E\u8BCD", placeholder: "\u6587\u4EF6\u540D\u3001\u8DEF\u5F84\u6216\u8BF4\u660E", value: query, onChange: (event) => setQuery(event.target.value) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "submit", disabled: !query.trim() || !sessions.length, children: "\u641C\u7D22" })
    ] }),
    result && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "bf-cross-progress", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { role: "status", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("strong", { children: [
            availableCount,
            " \u4E2A\u5339\u914D",
            result.truncated ? "\uFF08\u5DF2\u8FBE\u4E0A\u9650\uFF09" : ""
          ] }),
          query.trim().toLowerCase() !== result.query && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            "\u5F53\u524D\u7ED3\u679C\u5BF9\u5E94\u300C",
            result.query,
            "\u300D"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("small", { children: [
            reading ? "\u6B63\u5728\u8BFB\u53D6 \xB7 " : "",
            "\u5DF2\u8BFB ",
            result.pages,
            " \u9875 \xB7 ",
            result.finished,
            "\uFF0F",
            totalSessions,
            " \u4E2A\u4F1A\u8BDD\u5DF2\u8BFB\u5B8C"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "bf-actions", children: reading ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", onClick: stop, children: "\u505C\u6B62\u8BFB\u53D6" }) : /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
          result.queue.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", onClick: () => void readBatch(result), children: "\u7EE7\u7EED\u641C\u7D22" }),
          result.failed.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", onClick: () => void readBatch({ ...result, queue: [...result.failed, ...result.queue], failed: [] }), children: "\u91CD\u8BD5\u5931\u8D25\u8BB0\u5F55" })
        ] }) })
      ] }),
      result.truncated && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "bf-temp-hint", children: "\u5339\u914D\u6570\u91CF\u5DF2\u8FBE\u4E0A\u9650\uFF0C\u4EC5\u663E\u793A\u524D 2000 \u4E2A\u3002\u8BF7\u7F29\u5C0F\u5173\u952E\u8BCD\u540E\u91CD\u65B0\u641C\u7D22\u3002" }),
      result.failed.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: "bf-temp-hint", children: [
        result.failed.length,
        " \u4E2A\u4F1A\u8BDD\u6709\u4EA4\u4ED8\u8BB0\u5F55\u9875\u8BFB\u53D6\u5931\u8D25\u3002"
      ] }),
      availableCount === 0 && !reading && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: "bf-feedback", children: result.queue.length || result.failed.length ? "\u5DF2\u8BFB\u53D6\u7684\u8BB0\u5F55\u91CC\u6682\u672A\u627E\u5230\u5339\u914D\u3002" : "\u6CA1\u6709\u5339\u914D\u7684\u4EA7\u7269\u3002" }),
      [...groups].map(([id, group]) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("section", { className: "bf-file-group", "aria-label": sessionLabel(byId.get(id)), children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("h3", { children: sessionLabel(byId.get(id)) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("ul", { className: "bf-list", children: group.map((hit) => {
          const key = id + ":" + hit.seq + ":" + hit.index;
          const file = { ...hit, ...classifyDelivery(hit.path) };
          return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            Delivery,
            {
              file,
              sessionId: id,
              favorite: favorites.has(favoriteKey(id, hit)),
              onFavorite: (f) => toggleFavorite(favoriteKey(id, f)),
              expanded: expanded === key,
              toggle: () => expand(expanded === key ? "" : key)
            },
            key
          );
        }) })
      ] }, id)),
      availableCount > visible && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { type: "button", onClick: () => show(visible + visibleBatch), children: "\u663E\u793A\u66F4\u591A\u5339\u914D" })
    ] })
  ] });
}

// src/files.css
var files_default = ".better-files {\n  --bf-font: .875rem;\n  font-size: var(--bf-font);\n  --bf-line: color-mix(in srgb, currentColor 13%, transparent);\n  --bf-hover: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 7%, transparent));\n  --bf-active: var(--dsw-alias-interactive-bg-active, color-mix(in srgb, currentColor 12%, transparent));\n  --bf-muted: var(--dsw-alias-label-secondary, color-mix(in srgb, currentColor 72%, transparent));\n  container: better-files / inline-size;\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  min-height: 0;\n  overflow: hidden;\n  padding: 20px clamp(14px, 2.4vw, 30px) 0;\n  color: inherit;\n  --bf-surface: color-mix(in srgb, currentColor 3%, transparent);\n  --bf-strong-line: color-mix(in srgb, currentColor 26%, transparent);\n}\n\n.better-files[data-font-size=standard] { --bf-font: 1rem; }\n.better-files[data-font-size=large] { --bf-font: 1.125rem; }\n\n.bf-header, .bf-layout, .bf-empty {\n  width: 100%;\n  max-width: 1280px;\n  margin-inline: auto;\n}\n\n.bf-header {\n  display: flex;\n  align-items: flex-end;\n  flex-wrap: wrap;\n  gap: 6px clamp(10px, 2cqi, 25px);\n  border-bottom: 1px solid var(--bf-line);\n}\n\n.bf-header h1 { margin: 0; padding: 0 0 10px; font-size: calc(var(--bf-font) * 1.3); font-weight: 650; }\n.bf-header nav { display: flex; flex-wrap: wrap; gap: 2px; }\n.bf-font-setting {\n  display: flex;\n  align-self: center;\n  align-items: center;\n  gap: 6px;\n  margin-inline-start: auto;\n  padding-block-end: 4px;\n  color: var(--bf-muted);\n  white-space: nowrap;\n}\n.bf-font-setting select { padding: 4px 6px; }\n.bf-header-end { display: flex; align-items: center; gap: 12px; margin-inline-start: auto; padding-block-end: 4px; }\n.bf-header-end .bf-font-setting { margin-inline-start: 0; padding-block-end: 0; }\n.bf-feedback-link {\n  color: var(--bf-muted);\n  text-decoration: none;\n  border-bottom: 1px dashed currentColor;\n  white-space: nowrap;\n  font-size: calc(var(--bf-font) * 1);\n}\n.bf-feedback-link:hover, .bf-feedback-link:focus-visible { color: inherit; border-bottom-style: solid; }\n\n.better-files button, .better-files select, .better-files input {\n  font: inherit;\n  color: inherit;\n  border: 1px solid var(--bf-line);\n  border-radius: 6px;\n  background: transparent;\n  padding: 5px 9px;\n}\n\n.better-files button { white-space: nowrap; cursor: pointer; }\n.better-files button:disabled { opacity: .6; cursor: default; }\n.better-files button:not(:disabled):hover { background: var(--bf-hover); }\n.better-files button:focus-visible, .better-files select:focus-visible, .better-files input:focus-visible {\n  outline: 2px solid currentColor;\n  outline-offset: 2px;\n}\n\n.bf-header nav button {\n  padding: 7px 12px 9px;\n  border: 0;\n  border-bottom: 2px solid transparent;\n  border-radius: 5px 5px 0 0;\n  color: var(--bf-muted);\n}\n.bf-header nav button[aria-pressed=true] { color: inherit; border-bottom-color: currentColor; font-weight: 600; }\n\n.bf-layout {\n  display: grid;\n  grid-template-columns: minmax(156px, 215px) minmax(0, 1fr);\n  flex: 1;\n  min-height: 0;\n}\n\n.bf-sessions {\n  overflow-y: auto;\n  padding: 16px 11px 16px 0;\n  border-right: 1px solid var(--bf-line);\n}\n\n.bf-sessions h2 { margin: 0 8px 10px; font-size: calc(var(--bf-font) * .83); color: var(--bf-muted); }\n.bf-sessions ul, .bf-list { list-style: none; margin: 0; padding: 0; }\n.bf-sessions button {\n  width: 100%;\n  padding: 8px;\n  border: 1px solid transparent;\n  text-align: start;\n}\n.bf-sessions button[aria-pressed=true] { background: var(--bf-active); border-color: var(--bf-line); }\n.bf-sessions strong, .bf-sessions small {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.bf-sessions small, .bf-results-heading small { color: var(--bf-muted); }\n.bf-session-select { display: none; }\n\n.bf-results {\n  overflow: auto;\n  min-width: 0;\n  padding: 16px 2px 24px clamp(12px, 2vw, 22px);\n}\n.bf-results-heading, .bf-actions {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n.bf-results-heading { justify-content: space-between; padding-bottom: 11px; }\n.bf-results-heading > div:first-child { flex: 1 1 140px; min-width: 0; }\n.bf-results-heading h2 {\n  margin: 0 0 3px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  font-size: calc(var(--bf-font) * 1.05);\n}\n.bf-search { margin-bottom: 15px; }\n.bf-search input { min-width: 0; width: min(100%, 390px); padding: 7px 10px; }\n.bf-search input::placeholder { color: var(--bf-muted); }\n\n.bf-file-group { margin-bottom: 12px; }\n.bf-file-group h3 { margin: 0 0 4px; font-size: calc(var(--bf-font) * .81); font-weight: 600; color: var(--bf-muted); }\n.bf-actions button { font-size: calc(var(--bf-font) * .83); }\n.bf-history-footer { padding-top: 12px; }\n.bf-feedback, .bf-empty { padding-block: 14px; color: var(--bf-muted); }\n.bf-skeleton { display: grid; gap: 10px; color: var(--bf-muted); }\n.bf-skeleton i { height: 36px; border-radius: 6px; background: var(--bf-hover); }\n\n@container better-files (max-width: 650px) {\n  .bf-layout { display: flex; flex-direction: column; }\n  .bf-sessions { flex: none; overflow: visible; padding: 8px 0; border: 0; border-bottom: 1px solid var(--bf-line); }\n  .bf-session-rail { display: none; }\n  .bf-session-select { display: flex; align-items: center; gap: 8px; }\n  .bf-session-select select { min-width: 0; flex: 1; }\n  .bf-results { flex: 1; min-height: 0; padding-left: 0; }\n}\n\n.bf-temporary {\n  width: 100%;\n  max-width: 1280px;\n  min-height: 0;\n  margin-inline: auto;\n  padding: 14px 0;\n  overflow-y: auto;\n}\n.bf-temp-hint { margin: 8px 0; color: var(--bf-muted); font-size: calc(var(--bf-font) * .83); }\n.bf-temp-dialog {\n  box-sizing: border-box;\n  max-width: min(420px, 90vw);\n  border: 1px solid var(--bf-line);\n  border-radius: 10px;\n  padding: 20px;\n  background: Canvas;\n  color: CanvasText;\n  overflow-wrap: anywhere;\n}\n.bf-temp-dialog::backdrop { background: rgb(0 0 0 / 45%); }\n.bf-temp-dialog h2 { margin-top: 0; font-size: calc(var(--bf-font) * 1.05); }\n.bf-temp-dialog .bf-actions { justify-content: flex-end; }\n.better-files :is(input[type=search], select) { min-height: 34px; }\n.better-files select { background: Canvas; color: CanvasText; }\n.bf-header h1 { letter-spacing: -.025em; }\n.bf-results-heading h2 { font-size: calc(var(--bf-font) * 1.18); letter-spacing: -.02em; }\n\n.bf-category-tabs {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin: 3px 0 12px;\n}\n.bf-category-tabs button { border-radius: 999px; font-size: calc(var(--bf-font) * .85); }\n.bf-category-tabs button[data-document=false] { border-style: dashed; color: var(--bf-muted); }\n.bf-category-tabs span, .bf-file-group h3 span, .bf-directory-title span {\n  font-variant-numeric: tabular-nums;\n  color: var(--bf-muted);\n  margin-inline-start: .3em;\n}\n.bf-category-tabs button[aria-pressed=true] {\n  background: var(--bf-active);\n  border-color: var(--bf-strong-line);\n  font-weight: 650;\n}\n.bf-file-group { margin-bottom: 19px; }\n.bf-file-group h3 { margin-bottom: 5px; color: inherit; font-size: calc(var(--bf-font) * .91); }\n.bf-file-group h3 span { font-size: calc(var(--bf-font) * .8); font-weight: 400; }\n\n.bf-file-row { min-width: 0; border-top: 1px solid var(--bf-line); display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; }\n.bf-file-row:last-child { border-bottom: 1px solid var(--bf-line); }\n.bf-file-select { display: grid; place-items: center; padding-inline-start: 9px; }\n.bf-file-select input { margin: 0; cursor: pointer; }\n.bf-file-row .bf-file-summary {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  inline-size: 100%;\n  min-height: 59px;\n  padding: 9px 10px;\n  text-align: start;\n  white-space: normal;\n  border: 0;\n  border-radius: 0;\n}\n.bf-file-summary:focus-visible { outline-offset: -2px; }\n.bf-file-summary[aria-expanded=true] { background: var(--bf-surface); }\n.bf-type-icon { --bf-type: #768092; }\n.better-files [data-type=document] { --bf-type: #4988cc; }\n.better-files [data-type=image] { --bf-type: #a174d1; }\n.better-files [data-type=data] { --bf-type: #329d82; }\n.better-files [data-type=code] { --bf-type: #c57c52; }\n.better-files [data-type=archive] { --bf-type: #ae8d3c; }\n.better-files [data-type=drag] { --bf-type: #329d82; }\n.better-files [data-type=workspace] { --bf-type: #a174d1; }\n.better-files [data-type=desktop] { --bf-type: #c57c52; }\n.bf-type-icon {\n  display: grid;\n  flex: 0 0 38px;\n  block-size: 36px;\n  place-items: center;\n  overflow: hidden;\n  font-size: calc(var(--bf-font) * .66);\n  font-weight: 700;\n  border: 1px solid color-mix(in srgb, var(--bf-type) 27%, transparent);\n  border-radius: 8px;\n  background: color-mix(in srgb, var(--bf-type) 13%, transparent);\n}\n.bf-file-title { flex: 1; min-inline-size: 0; }\n.bf-file-title strong, .bf-file-title small {\n  display: block;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.bf-file-title strong { font-size: calc(var(--bf-font) * .92); font-weight: 620; }\n.bf-file-title small { color: var(--bf-muted); font-size: calc(var(--bf-font) * .77); margin-top: 2px; }\n.bf-file-value {\n  font-size: calc(var(--bf-font) * .9);\n  font-weight: 650;\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n.bf-chevron {\n  flex: none;\n  inline-size: 7px;\n  block-size: 7px;\n  margin: 0 2px 3px 4px;\n  border-inline-end: 1.5px solid currentColor;\n  border-block-end: 1.5px solid currentColor;\n  transform: rotate(45deg);\n  opacity: .66;\n}\n.bf-file-summary[aria-expanded=true] .bf-chevron { transform: rotate(225deg); margin-block: 4px 0; }\n.bf-file-detail {\n  grid-column: 1 / -1;\n  padding: 2px 10px 12px 60px;\n  background: var(--bf-surface);\n  overflow-wrap: anywhere;\n  font-size: calc(var(--bf-font) * .86);\n}\n.bf-file-detail p { margin: 0 0 8px; }\n.bf-detail-path { user-select: text; color: var(--bf-muted); font-size: calc(var(--bf-font) * .8); }\n\n.bf-storage {\n  padding: clamp(13px, 2.4vw, 24px);\n  margin: 4px 0 20px;\n  border: 1px solid var(--bf-line);\n  border-radius: 14px;\n  background: var(--bf-surface);\n}\n.bf-storage h3, .bf-directory-title h3 { margin: 0; font-size: calc(var(--bf-font) * .95); font-weight: 650; }\n.bf-storage-total { align-self: center; }\n.bf-storage-total h3 { color: var(--bf-muted); font-size: calc(var(--bf-font) * .85); }\n.bf-storage-total strong {\n  display: block;\n  font-size: clamp(calc(var(--bf-font) * 1.65), calc(1.5cqi + var(--bf-font)), calc(var(--bf-font) * 2.55));\n  line-height: 1.1;\n  letter-spacing: -.04em;\n  margin-block: 7px;\n  font-variant-numeric: tabular-nums;\n}\n.bf-storage-total p { margin: 0; font-size: calc(var(--bf-font) * .82); color: var(--bf-muted); }\n\n.bf-directory-toolbar { display: flex; justify-content: space-between; align-items: center; gap: 8px 14px; flex-wrap: wrap; margin-bottom: 9px; }\n.bf-directory-title { display: flex; align-items: baseline; gap: 5px; white-space: nowrap; }\n.bf-directory-title span { font-size: calc(var(--bf-font) * .8); }\n.bf-batch-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: calc(var(--bf-font) * .85); }\n.bf-batch-bar label { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }\n.bf-batch-bar input { margin: 0; }\n.bf-batch-bar span { color: var(--bf-muted); }\n.bf-temp-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; max-width: 100%; font-size: calc(var(--bf-font) * .85); }\n.bf-temp-filters input { inline-size: 19ch; max-inline-size: 100%; }\n.bf-feedback p { margin: 0 0 8px; }\n\n@container better-files (max-width: 410px) {\n  .bf-temp-filters input { flex-basis: 100%; inline-size: 100%; }\n  .bf-file-row .bf-file-summary { gap: 7px; padding-inline: 5px; }\n  .bf-type-icon { flex-basis: 28px; block-size: 30px; font-size: calc(var(--bf-font) * .6); }\n  .bf-file-detail { padding-inline-start: 40px; }\n}\n\n.bf-search-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }\n.bf-search-controls input { flex: 1 1 185px; max-inline-size: 390px; }\n.bf-search-controls select { min-width: 0; font-size: calc(var(--bf-font) * .85); }\n.bf-search-controls button[aria-pressed=true] { background: var(--bf-active); border-color: var(--bf-strong-line); }\n.bf-actions button[aria-pressed=true] { color: #e0a800; }\n.bf-override { display: grid; gap: 10px; }\n.bf-override p { margin: 0; color: var(--bf-muted); font-size: calc(var(--bf-font) * .9); }\n.bf-cross-search { flex: 1; width: 100%; max-width: 1280px; margin-inline: auto; padding-inline: 0; }\n.bf-cross-progress {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding: 9px 10px;\n  margin: 0 0 16px;\n  border: 1px solid var(--bf-line);\n  border-radius: 8px;\n  background: var(--bf-surface);\n}\n.bf-cross-progress small { display: block; color: var(--bf-muted); }\n\n.bf-storage:has(+ .bf-status-shortcuts) { margin-bottom: 10px; }\n.bf-status-shortcuts {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin: 0 0 16px;\n}\n.bf-status-shortcuts button {\n  display: flex;\n  align-items: baseline;\n  gap: 7px;\n  min-height: 34px;\n  border-radius: 8px;\n  padding-inline: 10px;\n  font-size: calc(var(--bf-font) * .9);\n}\n.bf-status-shortcuts button[aria-pressed=true] {\n  background: var(--bf-active);\n  border-color: var(--bf-strong-line);\n}\n.bf-status-shortcuts span { color: var(--bf-muted); font-variant-numeric: tabular-nums; }\n\n.bf-list-pagination {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px 9px;\n  margin: 0 0 13px;\n  font-size: calc(var(--bf-font) * .85);\n}\n.bf-list-pagination span { color: var(--bf-muted); font-variant-numeric: tabular-nums; }\n\n.bf-agent-groups { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }\n.bf-agent-chip { padding: 4px 9px; border: 1px solid var(--bf-line); border-radius: 999px; font-size: calc(var(--bf-font) * .78); color: var(--bf-muted); background: var(--bf-surface); cursor: pointer; }\n.bf-agent-chip:hover { border-color: var(--bf-strong-line); }\n.bf-agent-chip[aria-pressed=true] { background: var(--bf-active); border-color: var(--bf-strong-line); color: var(--bf-text); }\n.bf-agent-chip span { margin-inline-start: 4px; }\n.bf-agent-mark { display: inline-flex; align-items: center; gap: 6px; font-size: calc(var(--bf-font) * .82); }\n.bf-agent-mark select { font: inherit; }\n";

// src/client.jsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var panel = "better-files";
var sections = [["deliveries", "\u4EA7\u7269"], ["temporary", "\u4E34\u65F6\u6587\u4EF6"], ["agents", "\u5176\u4ED6\u667A\u80FD\u4F53"]];
var fontSizes = { small: "\u5C0F", standard: "\u6807\u51C6", large: "\u5927" };
var fontPreference = "dsh-better-files.font-size";
var favoritePreference = "dsh-better-files.favorites.v1";
var deliveryPageSize = 48;
function readFavorites() {
  try {
    const raw = JSON.parse(localStorage.getItem(favoritePreference) ?? "[]");
    if (Array.isArray(raw)) return new Set(raw.filter((item) => typeof item === "string"));
  } catch {
  }
  return /* @__PURE__ */ new Set();
}
function writeFavorites(favorites) {
  try {
    localStorage.setItem(favoritePreference, JSON.stringify([...favorites]));
  } catch {
  }
}
function readFontSize() {
  try {
    const size = localStorage.getItem(fontPreference);
    if (Object.hasOwn(fontSizes, size)) return size;
  } catch {
  }
  return "small";
}
var inject = ["slots", "layout", "remote", "remote.session", "sessions", "uiWorkspace"];
var guideDefinition = {
  id: "better-files",
  kind: "better-files",
  priority: "extension",
  title: () => "\u6587\u4EF6\u7BA1\u7406",
  guide: [{
    id: "main",
    order: 30,
    title: () => "\u6587\u4EF6\u7BA1\u7406",
    description: () => "\u4EA4\u4ED8\u4EA7\u7269\u4E0E\u4E34\u65F6\u6587\u4EF6"
  }]
};
function apply(ctx) {
  const registered = {
    refreshSessions: () => ctx.sessions.refresh(),
    history: (sessionId, beforeSeq, signal) => ctx.remote.session.page({
      address: { kind: "session", sessionId },
      beforeSeq,
      maxMessages: 40
    }, signal),
    openSession: (sessionId) => ctx.uiWorkspace.openSession(sessionId)
  };
  ctx.slots.inject("main", () => ctx.slots.register({
    name: "main",
    key: panel,
    inject: () => ({ files: registered })
  }, FileManager));
  ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
    name: "sidebar.panellist",
    id: panel,
    order: 0,
    label: () => "\u6587\u4EF6\u7BA1\u7406"
  }, FolderIcon));
  ctx.slots.inject("sidebar.right.pane.tab", () => {
    try {
      const tabs = ctx.get("sidebarRightTabs");
      if (tabs !== void 0) {
        ctx.effect(() => tabs.register({
          ...guideDefinition,
          guide: [{ ...guideDefinition.guide[0], icon: FolderIcon }]
        }), "better-files: guide card");
        ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
          name: "sidebar.right.pane.tab.title",
          key: "better-files"
        }, () => "\u6587\u4EF6\u7BA1\u7406"));
      }
      return ctx.slots.register({
        name: "sidebar.right.pane.tab",
        key: "better-files",
        inject: () => ({ files: registered })
      }, FileManager);
    } catch {
      return void 0;
    }
  });
  ctx.slots.inject("settings.plugins.tab", () => ctx.slots.register({
    name: "settings.plugins.tab",
    id: panel,
    order: 60,
    label: () => "\u6587\u4EF6\u7BA1\u7406"
  }, AboutFiles));
}
function AboutFiles() {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-override", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u6587\u4EF6\u7BA1\u7406\u63D2\u4EF6\u63D0\u4F9B\u4EA4\u4ED8\u4EA7\u7269\u4E0E\u4E34\u65F6\u6587\u4EF6\u4E24\u4E2A\u89C6\u56FE\uFF0C\u652F\u6301\u8DE8\u4F1A\u8BDD\u641C\u7D22\u3001\u6536\u85CF\u3001\u6279\u91CF\u79FB\u51FA\u4E0E\u6062\u590D\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u5165\u53E3\uFF1A\u5DE6\u4FA7\u680F\u300C\u6587\u4EF6\u7BA1\u7406\u300D\uFF0C\u6216\u5F00\u59CB\u9875\u7684\u300C\u6587\u4EF6\u7BA1\u7406\u300D\u5361\u7247\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: "\u5DE5\u4F5C\u533A\u76EE\u5F55\u6811\u7531\u4FA7\u8FB9\u680F\u63D2\u4EF6\u5355\u72EC\u63D0\u4F9B\uFF0C\u4E0E\u672C\u63D2\u4EF6\u5E76\u5B58\u3002" })
  ] });
}
function FolderIcon({ size }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.6", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("path", { d: "M3.5 7.5V5.75A1.75 1.75 0 0 1 5.25 4h4.5l2 2h6.99a1.76 1.76 0 0 1 1.76 1.76v10.49A1.75 1.75 0 0 1 18.75 20H5.25a1.75 1.75 0 0 1-1.75-1.75V7.5h17", strokeLinejoin: "round" }) });
}
var sessionDate = new Intl.DateTimeFormat("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
function SessionPicker({ sessions, selected, select }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("aside", { className: "bf-sessions", "aria-label": "\u6765\u6E90\u4F1A\u8BDD", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "bf-session-select", children: [
      "\u6765\u6E90\u4F1A\u8BDD",
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: selected, onChange: (event) => select(event.target.value), children: sessions.map((session) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: session.id, children: sessionLabel(session) }, session.id)) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-session-rail", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h2", { children: "\u6765\u6E90\u4F1A\u8BDD" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("ul", { children: sessions.map((session) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", "aria-pressed": session.id === selected, onClick: () => select(session.id), title: sessionLabel(session), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("strong", { children: sessionLabel(session) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("small", { children: session.updatedAt > 0 ? sessionDate.format(session.updatedAt) : "" })
      ] }) }, session.id)) })
    ] })
  ] });
}
function FileManager({ files, useSessions }) {
  const [section, setSection] = (0, import_react5.useState)("deliveries");
  const [chosen, select] = (0, import_react5.useState)("");
  const [crossSearch, showCrossSearch] = (0, import_react5.useState)(false);
  const [fontSize, setFontSize] = (0, import_react5.useState)(readFontSize);
  const cache = (0, import_react5.useRef)(/* @__PURE__ */ new Map()).current;
  const tempCache = (0, import_react5.useRef)(null);
  const agentCache = (0, import_react5.useRef)(null);
  const deliveryViews = (0, import_react5.useRef)(/* @__PURE__ */ new Map());
  const [favorites, setFavorites] = (0, import_react5.useState)(readFavorites);
  const catalog = useSessions((state) => state);
  const sessions = (0, import_react5.useMemo)(
    () => catalog.ids.map((id) => catalog.byId[id]).filter(Boolean).sort((left, right) => Number(left.blank) - Number(right.blank) || right.updatedAt - left.updatedAt),
    [catalog]
  );
  const selected = sessions.find((session) => session.id === chosen) ?? sessions[0];
  function updateFontSize(size) {
    setFontSize(size);
    try {
      localStorage.setItem(fontPreference, size);
    } catch {
    }
  }
  function toggleFavorite(key) {
    setFavorites((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      writeFavorites(next);
      return next;
    });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { className: "better-files", "aria-label": "Better Files", "data-font-size": fontSize, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("style", { children: files_default }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("header", { className: "bf-header", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h1", { children: "\u6587\u4EF6\u7BA1\u7406" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("nav", { "aria-label": "\u6587\u4EF6\u5206\u7C7B", children: sections.map(([kind, label]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", "aria-pressed": section === kind, onClick: () => {
        setSection(kind);
        showCrossSearch(false);
      }, children: label }, kind)) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-header-end", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          "a",
          {
            className: "bf-feedback-link",
            href: "https://github.com/leitingol/dsh-better-files/issues/new",
            target: "_blank",
            rel: "noopener noreferrer",
            title: "\u62A5\u544A\u95EE\u9898\u6216\u63D0\u51FA\u5EFA\u8BAE\uFF08\u5728\u65B0\u7A97\u53E3\u6253\u5F00\uFF09",
            children: "\u53CD\u9988"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("label", { className: "bf-font-setting", children: [
          "\u5B57\u53F7",
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("select", { value: fontSize, onChange: (event) => updateFontSize(event.target.value), children: Object.entries(fontSizes).map(([size, label]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: size, children: label }, size)) })
        ] })
      ] })
    ] }),
    section === "agents" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(AgentPanel, { cache: agentCache }) : section === "temporary" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Temporary, { cache: tempCache }) : crossSearch ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CrossSearch, { sessions, files, favorites, toggleFavorite, onBack: () => showCrossSearch(false) }) : !selected ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-empty", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { children: catalog.phase === "pending" ? "\u6B63\u5728\u8BFB\u53D6\u4F1A\u8BDD\u2026" : "\u6709\u4F1A\u8BDD\u4EA4\u4ED8\u6587\u4EF6\u540E\uFF0C\u53EF\u4EE5\u5728\u8FD9\u91CC\u67E5\u770B\u4EA7\u7269\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => void files.refreshSessions(), children: "\u91CD\u65B0\u8BFB\u53D6\u4F1A\u8BDD" })
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-layout", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SessionPicker, { sessions, selected: selected.id, select }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        SessionFiles,
        {
          session: selected,
          files,
          cache,
          savedViews: deliveryViews,
          favorites,
          toggleFavorite,
          onCrossSearch: () => showCrossSearch(true)
        },
        selected.id
      )
    ] })
  ] });
}
function SessionFiles({ session, files, cache, savedViews, favorites, toggleFavorite, onCrossSearch }) {
  const { id: sessionId } = session;
  const [history, setHistory] = (0, import_react5.useState)(() => cache.get(sessionId) ?? null);
  const [request, load] = (0, import_react5.useState)(() => cache.has(sessionId) ? null : {});
  const [error, setError] = (0, import_react5.useState)(false);
  const [view, setView] = (0, import_react5.useState)(() => initialView(savedViews.current, sessionId));
  const { query, types, sort, favoriteOnly } = view;
  const panelRef = (0, import_react5.useRef)(null);
  const [expanded, expand] = (0, import_react5.useState)("");
  (0, import_react5.useEffect)(() => {
    if (request === null) return;
    const scope = new AbortController();
    files.history(sessionId, request.before, scope.signal).then((result) => {
      if (scope.signal.aborted) return;
      if (!result.ok) throw new Error("History unavailable");
      const next = mergeHistoryPage(cache.get(sessionId) ?? null, result.value, request.before);
      cache.delete(sessionId);
      cache.set(sessionId, next);
      if (cache.size > 8) cache.delete(cache.keys().next().value);
      setHistory(next);
      load(null);
    }).catch(() => {
      if (!scope.signal.aborted) setError(true);
    });
    return () => scope.abort();
  }, [cache, files, request, sessionId]);
  function requestPage(before) {
    setError(false);
    load({ before });
  }
  const pending = request !== null && !error;
  const deliveries = (0, import_react5.useMemo)(() => filterReadableFiles((history?.deliveries ?? []).map((file) => ({ ...file, ...classifyDelivery(file.path), key: file.seq + ":" + file.index }))), [history]);
  const byType = (0, import_react5.useMemo)(() => groupBy(deliveries, (file) => file.type), [deliveries]);
  const documentCount = Object.keys(deliveryTypes).filter(isDocumentType).reduce((sum, id) => sum + (byType.get(id)?.length ?? 0), 0);
  const otherCount = deliveries.length - documentCount;
  const normalized = query.trim().toLowerCase();
  const activeTypes = (types ?? []).filter((id) => byType.has(id));
  const matching = (0, import_react5.useMemo)(
    () => sortDeliveries(deliveries.filter((file) => (activeTypes.length === 0 || activeTypes.includes(file.type)) && (!favoriteOnly || favorites.has(favoriteKey(sessionId, file))) && (!normalized || [file.path, file.description].some((text) => text.toLowerCase().includes(normalized)))), sort),
    [deliveries, types, favoriteOnly, favorites, sessionId, normalized, sort]
  );
  const pages = Math.max(1, Math.ceil(matching.length / deliveryPageSize));
  const page = Math.min(view.page, pages - 1);
  const visibleGroups = groupBy(matching.slice(page * deliveryPageSize, (page + 1) * deliveryPageSize), (file) => file.type);
  function updateView(changes) {
    const next = saveView(savedViews.current, { ...view, ...changes });
    setView(next);
    expand("");
    panelRef.current?.scrollTo({ top: 0 });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { ref: panelRef, className: "bf-results", "aria-label": "\u4EA4\u4ED8\u4EA7\u7269", "aria-busy": pending, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("header", { className: "bf-results-heading", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h2", { title: sessionLabel(session), children: sessionLabel(session) }),
        history && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("small", { children: [
          "\u6587\u6863 ",
          documentCount,
          " \xB7 \u4EE3\u7801\u4E0E\u5176\u4ED6 ",
          otherCount,
          history.hasMore ? " \xB7 \u8FD8\u6709\u66F4\u65E9\u8BB0\u5F55" : ""
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", disabled: pending, onClick: () => requestPage(), children: pending && request.before === void 0 ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5237\u65B0" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => files.openSession(sessionId), children: "\u56DE\u5230\u4F1A\u8BDD" })
      ] })
    ] }),
    deliveries.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_jsx_runtime5.Fragment, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-category-tabs", role: "group", "aria-label": "\u4EA7\u7269\u7C7B\u578B", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("button", { type: "button", "aria-pressed": activeTypes.length === 0, onClick: () => updateView({ types: [], page: 0 }), children: [
        "\u5168\u90E8 ",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: deliveries.length })
      ] }),
      Object.entries(deliveryTypes).filter(([id]) => byType.has(id)).map(([id, label]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "button",
        {
          type: "button",
          "data-document": isDocumentType(id) ? "true" : "false",
          "aria-pressed": activeTypes.includes(id),
          onClick: () => updateView({ types: toggleType(activeTypes, id), page: 0 }),
          children: [
            label,
            " ",
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: byType.get(id).length })
          ]
        },
        id
      ))
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-search bf-search-controls", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("input", { type: "search", "aria-label": "\u641C\u7D22\u5DF2\u52A0\u8F7D\u7684\u4EA7\u7269", placeholder: "\u641C\u7D22\u6587\u4EF6\u540D\u6216\u8BF4\u660E", value: query, onChange: (event) => updateView({ query: event.target.value, page: 0 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", "aria-pressed": favoriteOnly, onClick: () => updateView({ favoriteOnly: !favoriteOnly, page: 0 }), children: "\u2605 \u53EA\u770B\u6536\u85CF" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("select", { "aria-label": "\u6392\u5E8F\u65B9\u5F0F", value: sort, onChange: (event) => updateView({ sort: event.target.value, page: 0 }), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "seq", children: "\u6309\u4EA4\u4ED8\u65F6\u95F4" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "name", children: "\u6309\u6587\u4EF6\u540D" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("option", { value: "type", children: "\u6309\u7C7B\u578B" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: onCrossSearch, children: "\u8DE8\u4F1A\u8BDD\u641C\u7D22" })
    ] }),
    history === null && pending && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-skeleton", role: "status", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: "\u6B63\u5728\u8BFB\u53D6\u6587\u4EF6\u8BB0\u5F55\u2026" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("i", { "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("i", { "aria-hidden": "true" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("i", { "aria-hidden": "true" })
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bf-feedback", role: "alert", children: [
      "\u8BFB\u53D6\u6587\u4EF6\u8BB0\u5F55\u5931\u8D25\u3002 ",
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", onClick: () => requestPage(request.before), children: "\u91CD\u8BD5" })
    ] }),
    history && matching.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "bf-feedback", role: "status", children: deliveries.length > 0 ? "\u5DF2\u52A0\u8F7D\u7684\u4EA7\u7269\u91CC\u6CA1\u6709\u5339\u914D\u7684\u6587\u4EF6\u3002" : "\u5DF2\u8BFB\u53D6\u7684\u8BB0\u5F55\u4E2D\u6CA1\u6709\u4EA4\u4ED8\u4EA7\u7269\u3002" }),
    pages > 1 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("nav", { className: "bf-list-pagination", "aria-label": "\u4EA7\u7269\u5206\u9875", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", disabled: page === 0, onClick: () => updateView({ page: page - 1 }), children: "\u4E0A\u4E00\u9875" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { role: "status", children: [
        "\u7B2C ",
        page + 1,
        "\uFF0F",
        pages,
        " \u9875 \xB7 ",
        matching.length,
        " \u4E2A",
        activeTypes.length || normalized || favoriteOnly ? "\u5339\u914D" : "\u4EA7\u7269"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", disabled: page === pages - 1, onClick: () => updateView({ page: page + 1 }), children: "\u4E0B\u4E00\u9875" })
    ] }),
    [...visibleGroups].map(([id, group]) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("section", { className: "bf-file-group", "aria-label": deliveryTypes[id], children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("h3", { children: [
        deliveryTypes[id],
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { children: group.length })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("ul", { className: "bf-list", children: group.map((file) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        Delivery,
        {
          file,
          sessionId,
          favorite: favorites.has(favoriteKey(sessionId, file)),
          onFavorite: (f) => toggleFavorite(favoriteKey(sessionId, f)),
          expanded: expanded === file.key,
          toggle: () => expand(expanded === file.key ? "" : file.key)
        },
        file.key
      )) })
    ] }, id)),
    history?.hasMore && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("footer", { className: "bf-history-footer", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { type: "button", disabled: pending, onClick: () => requestPage(history.oldest), children: pending && request.before !== void 0 ? "\u6B63\u5728\u52A0\u8F7D\u66F4\u65E9\u8BB0\u5F55\u2026" : "\u52A0\u8F7D\u66F4\u65E9\u8BB0\u5F55" }) })
  ] });
}

return module.exports;
} });
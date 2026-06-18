import React, {
  useState,
  useReducer,
  useMemo,
  useRef,
  useContext,
  createContext,
  Component,
} from "react";
import {
  Folder,
  FolderOpen,
  FileCode,
  GitCommit,
  GitBranch,
  GitMerge,
  Search,
  Users,
  Shield,
  Lock,
  Check,
  X,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Plus,
  Minus,
  Undo2,
  Redo2,
  RotateCcw,
  Eye,
  EyeOff,
} from "lucide-react";
import _ from "lodash";

/* =========================================================================
   GitDiff Board — a version-compare tool for programmers.
   Single-file build demonstrating the 8 required React capabilities.
   ========================================================================= */

/* ----- f. Project Credentials Hub: Context API ----- */
const RepoContext = createContext(null);
const useRepo = () => useContext(RepoContext);

/* =========================================================================
   Mock data: a small React repo with a real commit history.
   Each commit stores before/after content so we can compute true diffs.
   ========================================================================= */
const initialContents = {
  "f-app": `import Header from "./components/Header";
import Footer from "./components/Footer";

export default function App() {
  return (
    <div className="app">
      <Header title="GitDiff Board" />
      <main>Welcome back.</main>
      <Footer year={2026} />
    </div>
  );
}`,
  "f-header": `export default function Header({ title }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      <nav>
        <a href="/repos">Repos</a>
        <a href="/commits">Commits</a>
      </nav>
    </header>
  );
}`,
  "f-footer": `export default function Footer({ year }) {
  return <footer>© {year} GitDiff Board</footer>;
}`,
  "f-utils": `export function formatDate(d) {
  return new Date(d).toLocaleDateString();
}`,
};

const fileTree = [
  {
    id: "d-src",
    name: "src",
    type: "folder",
    children: [
      {
        id: "d-components",
        name: "components",
        type: "folder",
        children: [
          { id: "f-header", name: "Header.jsx", type: "file" },
          { id: "f-footer", name: "Footer.jsx", type: "file" },
        ],
      },
      {
        id: "d-utils",
        name: "utils",
        type: "folder",
        children: [{ id: "f-utils", name: "date.js", type: "file" }],
      },
      { id: "f-app", name: "App.jsx", type: "file" },
      { id: "f-big", name: "generated.routes.js", type: "file" },
    ],
  },
  { id: "f-readme", name: "README.md", type: "file" },
];

const fileNames = {
  "f-app": "src/App.jsx",
  "f-header": "src/components/Header.jsx",
  "f-footer": "src/components/Footer.jsx",
  "f-utils": "src/utils/date.js",
  "f-readme": "README.md",
  "f-big": "src/generated.routes.js",
};

const commits = [
  {
    id: "c5",
    author: "Anurag",
    message: "Add year prop to Footer",
    date: "2026-06-14",
    fileId: "f-footer",
    before: `export default function Footer() {
  return <footer>GitDiff Board</footer>;
}`,
    after: initialContents["f-footer"],
  },
  {
    id: "c4",
    author: "Priya",
    message: "Add navigation links to Header",
    date: "2026-06-12",
    fileId: "f-header",
    before: `export default function Header({ title }) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
    </header>
  );
}`,
    after: initialContents["f-header"],
  },
  {
    id: "c3",
    author: "Anurag",
    message: "Pass year into Footer from App",
    date: "2026-06-11",
    fileId: "f-app",
    before: `import Header from "./components/Header";
import Footer from "./components/Footer";

export default function App() {
  return (
    <div className="app">
      <Header title="GitDiff Board" />
      <Footer />
    </div>
  );
}`,
    after: initialContents["f-app"],
  },
  {
    id: "c2",
    author: "Priya",
    message: "Create date util helper",
    date: "2026-06-10",
    fileId: "f-utils",
    before: "",
    after: initialContents["f-utils"],
  },
  {
    id: "c1",
    author: "Anurag",
    message: "Scaffold App shell",
    date: "2026-06-09",
    fileId: "f-app",
    before: "",
    after: `export default function App() {
  return <div className="app">Welcome back.</div>;
}`,
  },
];

/* A single file with an open merge conflict (ours vs theirs). */
const conflict = {
  fileId: "f-header",
  base: `      <a href="/repos">Repos</a>`,
  ours: `      <a href="/repositories">Repositories</a>
      <a href="/settings">Settings</a>`,
  theirs: `      <a href="/repos">Repos</a>
      <a href="/commits">Commits</a>`,
};

/* =========================================================================
   d. Smooth Code Scroller: list virtualization.
   Only the rows inside the viewport (plus overscan) are mounted.
   ========================================================================= */
const ROW_H = 22;
function VirtualCodeView({ lines, query, useRegex }) {
  const [scrollTop, setScrollTop] = useState(0);
  const viewportH = 420;
  const overscan = 8;

  const total = lines.length;
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - overscan);
  const visibleCount = Math.ceil(viewportH / ROW_H) + overscan * 2;
  const end = Math.min(total, start + visibleCount);

  const matcher = useMemo(() => {
    if (!query) return null;
    try {
      return useRegex
        ? new RegExp(query, "i")
        : new RegExp(_.escapeRegExp(query), "i");
    } catch {
      return null;
    }
  }, [query, useRegex]);

  const slice = [];
  for (let i = start; i < end; i++) {
    const line = lines[i];
    const hit = matcher && matcher.test(line);
    slice.push(
      <div
        key={i}
        className={`flex font-mono text-xs leading-5 ${
          hit ? "bg-amber-500/15" : ""
        }`}
        style={{ position: "absolute", top: i * ROW_H, height: ROW_H, left: 0, right: 0 }}
      >
        <span className="select-none w-12 shrink-0 pr-3 text-right text-zinc-600">
          {i + 1}
        </span>
        <span className="text-zinc-300 whitespace-pre">{line}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5 text-xs text-zinc-500">
        <span className="font-mono">{total.toLocaleString()} lines</span>
        <span>only ~{end - start} rows mounted</span>
      </div>
      <div
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className="overflow-auto bg-zinc-950"
        style={{ height: viewportH }}
      >
        <div style={{ height: total * ROW_H, position: "relative" }}>{slice}</div>
      </div>
    </div>
  );
}

/* =========================================================================
   g. Code Highlighter Safety: an Error Boundary catching highlighter crashes.
   ========================================================================= */
class HighlightBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev) {
    if (prev.codeKey !== this.props.codeKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }
  render() {
    if (this.state.failed) {
      return (
        <div>
          <div className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-400">
            <AlertTriangle size={13} />
            Highlighter failed — showing raw text instead of crashing.
          </div>
          <pre className="overflow-auto p-3 font-mono text-xs leading-5 text-zinc-300">
            {this.props.raw}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}

/* A tiny keyword highlighter that can be forced to throw, to prove the boundary. */
function Highlighter({ code, crash }) {
  if (crash) throw new Error("Tokenizer overflow on malformed token");
  const keywords = /\b(import|from|export|default|function|return|const|let|new)\b/g;
  return (
    <pre className="overflow-auto p-3 font-mono text-xs leading-5 text-zinc-300">
      {code.split("\n").map((line, i) => {
        const parts = line.split(keywords);
        return (
          <div key={i}>
            {parts.map((p, j) =>
              keywords.test(p) ? (
                <span key={j} className="text-amber-400">
                  {p}
                </span>
              ) : (
                <span key={j}>{p}</span>
              )
            )}
          </div>
        );
      })}
    </pre>
  );
}

/* =========================================================================
   Line diff via Longest Common Subsequence.
   Produces same / add / del operations so we can highlight exact changes.
   ========================================================================= */
function diffLines(a, b) {
  const A = a ? a.split("\n") : [];
  const B = b ? b.split("\n") : [];
  const n = A.length,
    m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) out.push({ t: "same", text: A[i], a: i + 1, b: j + 1 }), i++, j++;
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ t: "del", text: A[i], a: i + 1 }), i++;
    else out.push({ t: "add", text: B[j], b: j + 1 }), j++;
  }
  while (i < n) out.push({ t: "del", text: A[i], a: i + 1 }), i++;
  while (j < m) out.push({ t: "add", text: B[j], b: j + 1 }), j++;
  return out;
}

/* =========================================================================
   a. File Structure Viewer: a component that recursively renders itself.
   ========================================================================= */
function FileNode({ node, depth, selected, onSelect }) {
  const [open, setOpen] = useState(true);
  const pad = { paddingLeft: 8 + depth * 14 };

  if (node.type === "folder") {
    return (
      <div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center gap-1.5 py-1 text-left text-sm text-zinc-300 hover:bg-zinc-800/60"
          style={pad}
        >
          {open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          {open ? (
            <FolderOpen size={14} className="text-amber-400/80" />
          ) : (
            <Folder size={14} className="text-amber-400/80" />
          )}
          <span className="font-mono">{node.name}</span>
        </button>
        {open &&
          node.children.map((c) => (
            <FileNode
              key={c.id}
              node={c}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
      </div>
    );
  }
  return (
    <button
      onClick={() => onSelect(node.id)}
      className={`flex w-full items-center gap-1.5 py-1 text-left text-sm hover:bg-zinc-800/60 ${
        selected === node.id ? "bg-zinc-800 text-amber-300" : "text-zinc-400"
      }`}
      style={pad}
    >
      <FileCode size={14} className="ml-3.5 shrink-0" />
      <span className="font-mono">{node.name}</span>
    </button>
  );
}

/* =========================================================================
   e. Author Grouping Tool: groupBy over the commit list.
   ========================================================================= */
function AuthorGroups({ onPick }) {
  const grouped = useMemo(() => _.groupBy(commits, "author"), []);
  return (
    <div className="p-1">
      {Object.entries(grouped).map(([author, list]) => (
        <div key={author} className="mb-2">
          <div className="flex items-center gap-2 px-2 py-1 text-xs uppercase tracking-wide text-zinc-500">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-amber-500/20 text-[10px] font-bold text-amber-400">
              {author[0]}
            </span>
            {author}
            <span className="ml-auto text-zinc-600">{list.length}</span>
          </div>
          {list.map((c) => (
            <button
              key={c.id}
              onClick={() => onPick(c)}
              className="flex w-full items-center gap-2 px-2 py-1 text-left text-sm text-zinc-400 hover:bg-zinc-800/60"
            >
              <GitCommit size={13} className="text-zinc-600" />
              <span className="truncate font-mono text-xs">{c.message}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ----- b. Commit History Log: drives the useReducer + revert flow ----- */
function CommitLog({ active, onPick, onRevert }) {
  return (
    <div className="divide-y divide-zinc-800">
      {commits.map((c) => (
        <div
          key={c.id}
          className={`px-3 py-2 ${active?.id === c.id ? "bg-zinc-800/60" : ""}`}
        >
          <button onClick={() => onPick(c)} className="block w-full text-left">
            <div className="flex items-center gap-2 text-sm text-zinc-200">
              <GitCommit size={14} className="text-amber-400" />
              <span className="font-medium">{c.message}</span>
            </div>
            <div className="mt-0.5 pl-6 font-mono text-xs text-zinc-500">
              {c.author} · {c.date} · {fileNames[c.fileId]}
            </div>
          </button>
          <div className="mt-1.5 pl-6">
            <button
              onClick={() => onRevert(c)}
              className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400 hover:border-amber-500/50 hover:text-amber-400"
            >
              <RotateCcw size={11} /> Revert file to this version
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ----- The diff panel: highlights exactly which lines changed ----- */
function DiffView({ commit }) {
  const rows = useMemo(() => diffLines(commit.before, commit.after), [commit]);
  const adds = rows.filter((r) => r.t === "add").length;
  const dels = rows.filter((r) => r.t === "del").length;
  return (
    <div>
      <div className="flex items-center gap-3 border-b border-zinc-800 px-3 py-2 text-xs">
        <span className="font-mono text-zinc-400">{fileNames[commit.fileId]}</span>
        <span className="flex items-center gap-1 text-emerald-400">
          <Plus size={11} />
          {adds}
        </span>
        <span className="flex items-center gap-1 text-rose-400">
          <Minus size={11} />
          {dels}
        </span>
      </div>
      <div className="overflow-auto bg-zinc-950" style={{ maxHeight: 360 }}>
        {rows.map((r, i) => (
          <div
            key={i}
            className={`flex font-mono text-xs leading-5 ${
              r.t === "add"
                ? "bg-emerald-500/10"
                : r.t === "del"
                ? "bg-rose-500/10"
                : ""
            }`}
          >
            <span className="w-6 shrink-0 select-none text-center text-zinc-600">
              {r.t === "add" ? "+" : r.t === "del" ? "-" : ""}
            </span>
            <span
              className={`whitespace-pre ${
                r.t === "add"
                  ? "text-emerald-300"
                  : r.t === "del"
                  ? "text-rose-300"
                  : "text-zinc-400"
              }`}
            >
              {r.text || " "}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================================
   c. Conflict Fixer Screen: side-by-side, pick which side to keep.
   ========================================================================= */
function ConflictFixer() {
  const [picked, setPicked] = useState(null);
  const merged =
    picked === "ours"
      ? conflict.ours
      : picked === "theirs"
      ? conflict.theirs
      : null;

  const Side = ({ side, label, code }) => (
    <div
      className={`flex-1 rounded-lg border ${
        picked === side ? "border-amber-500/60" : "border-zinc-800"
      }`}
    >
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5">
        <span className="font-mono text-xs text-zinc-400">{label}</span>
        <button
          onClick={() => setPicked(side)}
          className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs ${
            picked === side
              ? "bg-amber-500 text-zinc-950"
              : "border border-zinc-700 text-zinc-400 hover:text-amber-400"
          }`}
        >
          <Check size={11} /> Keep this
        </button>
      </div>
      <pre className="overflow-auto p-3 font-mono text-xs leading-5 text-zinc-300">
        {code}
      </pre>
    </div>
  );

  return (
    <div className="p-3">
      <div className="mb-3 flex items-center gap-2 text-sm text-zinc-300">
        <GitMerge size={15} className="text-amber-400" />
        Conflict in <span className="font-mono">{fileNames[conflict.fileId]}</span>
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        <Side side="ours" label="Current change (ours)" code={conflict.ours} />
        <Side side="theirs" label="Incoming change (theirs)" code={conflict.theirs} />
      </div>
      <div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950">
        <div className="border-b border-zinc-800 px-3 py-1.5 text-xs text-zinc-500">
          Merged result
        </div>
        {merged ? (
          <pre className="p-3 font-mono text-xs leading-5 text-emerald-300">{merged}</pre>
        ) : (
          <div className="p-3 text-xs text-zinc-600">
            Pick a side above to resolve the conflict.
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   f. Project Credentials Hub: reads shared repo data straight from Context.
   ========================================================================= */
function CredentialsModal({ onClose }) {
  const repo = useRepo();
  const [show, setShow] = useState(false);
  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-zinc-200">
            <Shield size={15} className="text-amber-400" /> Project Credentials Hub
          </span>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300">
            <X size={16} />
          </button>
        </div>
        <div className="space-y-3 p-4 text-sm">
          {[
            ["Repository", repo.name],
            ["Default branch", repo.branch],
            ["Remote", repo.remote],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between">
              <span className="text-zinc-500">{k}</span>
              <span className="font-mono text-zinc-300">{v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Access token</span>
            <span className="flex items-center gap-2 font-mono text-zinc-300">
              <Lock size={12} className="text-amber-400" />
              {show ? repo.token : "•".repeat(repo.token.length)}
              <button onClick={() => setShow((s) => !s)} className="text-zinc-500">
                {show ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </span>
          </div>
          <p className="pt-1 text-xs text-zinc-600">
            These values are shared from a single React Context — every panel reads the
            same source of truth.
          </p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   h. Advanced Code Search: regex search across every file's content.
   ========================================================================= */
function searchAll(contents, query, useRegex) {
  if (!query) return [];
  let re;
  try {
    re = useRegex ? new RegExp(query, "gi") : new RegExp(_.escapeRegExp(query), "gi");
  } catch {
    return "invalid";
  }
  const hits = [];
  Object.entries(contents).forEach(([fileId, text]) => {
    text.split("\n").forEach((line, i) => {
      re.lastIndex = 0;
      if (re.test(line)) hits.push({ fileId, line: i + 1, text: line.trim() });
    });
  });
  return hits;
}

/* =========================================================================
   App — owns the reducer (b) and wires every panel together.
   ========================================================================= */
const repoMeta = {
  name: "gitdiff-board",
  branch: "main",
  remote: "github.com/anurag/gitdiff-board",
  token: "ghp_7Qx29Lm4Z",
};

function reducer(state, action) {
  switch (action.type) {
    case "REVERT": {
      const next = { ...state.contents, [action.fileId]: action.content };
      return { contents: next, past: [...state.past, state.contents], future: [] };
    }
    case "UNDO": {
      if (!state.past.length) return state;
      const prev = state.past[state.past.length - 1];
      return {
        contents: prev,
        past: state.past.slice(0, -1),
        future: [state.contents, ...state.future],
      };
    }
    case "REDO": {
      if (!state.future.length) return state;
      const next = state.future[0];
      return {
        contents: next,
        past: [...state.past, state.contents],
        future: state.future.slice(1),
      };
    }
    default:
      return state;
  }
}

export default function App() {
  const bigFile = useMemo(
    () =>
      Array.from(
        { length: 5000 },
        (_unused, i) =>
          `export const route_${i} = { path: "/page/${i}", component: lazy(() => import("./pages/Page${i}")) };`
      ),
    []
  );

  const [state, dispatch] = useReducer(reducer, {
    contents: initialContents,
    past: [],
    future: [],
  });

  const [tab, setTab] = useState("files"); // files | authors
  const [selectedFile, setSelectedFile] = useState("f-app");
  const [activeCommit, setActiveCommit] = useState(commits[0]);
  const [view, setView] = useState("diff"); // diff | conflict | code
  const [crash, setCrash] = useState(false);
  const [creds, setCreds] = useState(false);
  const [query, setQuery] = useState("");
  const [useRegex, setUseRegex] = useState(false);

  const results = useMemo(
    () => searchAll(state.contents, query, useRegex),
    [state.contents, query, useRegex]
  );

  const codeForBoundary =
    view === "code" ? bigFile.slice(0, 60).join("\n") : state.contents[selectedFile] || "";

  const revert = (c) => dispatch({ type: "REVERT", fileId: c.fileId, content: c.after });

  return (
    <RepoContext.Provider value={repoMeta}>
      <div className="min-h-screen bg-zinc-950 font-sans text-zinc-200">
        {/* Toolbar */}
        <header className="flex flex-wrap items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <GitMerge size={18} className="text-amber-400" />
            <span className="font-mono text-sm font-semibold tracking-tight">
              GitDiff<span className="text-amber-400">Board</span>
            </span>
          </div>
          <span className="flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 font-mono text-xs text-zinc-400">
            <GitBranch size={11} /> {repoMeta.branch}
          </span>

          <div className="ml-auto flex flex-1 items-center gap-2 sm:max-w-md">
            <div className="flex flex-1 items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5">
              <Search size={14} className="text-zinc-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={useRegex ? "regex e.g. import.*Footer" : "search code…"}
                className="w-full bg-transparent font-mono text-xs text-zinc-200 outline-none placeholder:text-zinc-600"
              />
              <button
                onClick={() => setUseRegex((r) => !r)}
                title="Toggle regex"
                className={`rounded px-1.5 py-0.5 font-mono text-xs ${
                  useRegex
                    ? "bg-amber-500 text-zinc-950"
                    : "border border-zinc-700 text-zinc-500"
                }`}
              >
                .*
              </button>
            </div>
          </div>

          <button
            onClick={() => setCreds(true)}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-amber-500/50"
          >
            <Shield size={13} className="text-amber-400" /> Credentials
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <aside className="border-r border-zinc-800 bg-zinc-900/40">
            <div className="flex border-b border-zinc-800 text-xs">
              {[
                ["files", "Files", Folder],
                ["authors", "Authors", Users],
              ].map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 py-2 ${
                    tab === id
                      ? "border-b-2 border-amber-400 text-amber-400"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <Icon size={13} /> {label}
                </button>
              ))}
            </div>
            <div className="py-2" style={{ minHeight: 200 }}>
              {tab === "files" ? (
                fileTree.map((n) => (
                  <FileNode
                    key={n.id}
                    node={n}
                    depth={0}
                    selected={selectedFile}
                    onSelect={(id) => {
                      setSelectedFile(id);
                      if (id === "f-big") setView("code");
                    }}
                  />
                ))
              ) : (
                <AuthorGroups
                  onPick={(c) => {
                    setActiveCommit(c);
                    setView("diff");
                  }}
                />
              )}
            </div>
          </aside>

          {/* Main */}
          <main className="min-w-0">
            {/* View switcher */}
            <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 px-3 py-2">
              {[
                ["diff", "Diff"],
                ["conflict", "Conflict fixer"],
                ["code", "Code viewer"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  className={`rounded-md px-2.5 py-1 text-xs ${
                    view === id
                      ? "bg-zinc-800 text-amber-300"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {label}
                </button>
              ))}

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  onClick={() => dispatch({ type: "UNDO" })}
                  disabled={!state.past.length}
                  className="flex items-center gap-1 rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-300 disabled:opacity-30"
                >
                  <Undo2 size={12} /> Undo
                </button>
                <button
                  onClick={() => dispatch({ type: "REDO" })}
                  disabled={!state.future.length}
                  className="flex items-center gap-1 rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-300 disabled:opacity-30"
                >
                  <Redo2 size={12} /> Redo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px]">
              {/* Center content */}
              <section className="min-w-0 border-b border-zinc-800 lg:border-b-0 lg:border-r">
                {query ? (
                  <div className="p-3">
                    <div className="mb-2 text-xs text-zinc-500">
                      {results === "invalid"
                        ? "Invalid regular expression."
                        : `${results.length} match${results.length === 1 ? "" : "es"}`}
                    </div>
                    {Array.isArray(results) &&
                      results.map((r, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setSelectedFile(r.fileId);
                            setQuery("");
                            setView("code");
                          }}
                          className="block w-full rounded px-2 py-1 text-left hover:bg-zinc-800/60"
                        >
                          <span className="font-mono text-xs text-amber-400">
                            {fileNames[r.fileId]}:{r.line}
                          </span>
                          <span className="ml-2 font-mono text-xs text-zinc-400">
                            {r.text}
                          </span>
                        </button>
                      ))}
                  </div>
                ) : view === "diff" ? (
                  <DiffView commit={activeCommit} />
                ) : view === "conflict" ? (
                  <ConflictFixer />
                ) : (
                  <div>
                    <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5">
                      <span className="font-mono text-xs text-zinc-400">
                        {fileNames[selectedFile]}
                      </span>
                      <button
                        onClick={() => setCrash((c) => !c)}
                        className="rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400 hover:text-amber-400"
                      >
                        {crash ? "Recover highlighter" : "Simulate highlighter crash"}
                      </button>
                    </div>
                    {selectedFile === "f-big" ? (
                      <VirtualCodeView
                        lines={bigFile}
                        query={query}
                        useRegex={useRegex}
                      />
                    ) : (
                      <HighlightBoundary raw={codeForBoundary} codeKey={selectedFile}>
                        <Highlighter code={codeForBoundary} crash={crash} />
                      </HighlightBoundary>
                    )}
                  </div>
                )}
              </section>

              {/* Commit history rail */}
              <aside className="bg-zinc-900/40">
                <div className="border-b border-zinc-800 px-3 py-2 text-xs uppercase tracking-wide text-zinc-500">
                  Commit history
                </div>
                <CommitLog
                  active={activeCommit}
                  onPick={(c) => {
                    setActiveCommit(c);
                    setView("diff");
                    setSelectedFile(c.fileId);
                  }}
                  onRevert={revert}
                />
              </aside>
            </div>
          </main>
        </div>

        {creds && <CredentialsModal onClose={() => setCreds(false)} />}
      </div>
    </RepoContext.Provider>
  );
}

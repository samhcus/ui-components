"use client";

/* eslint-disable @next/next/no-img-element -- show original snapshot assets without rewriting their bytes */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Check, Copy, FileCode2, Monitor, RotateCcw, Search, Smartphone } from "lucide-react";
import type { SiteManifest } from "@/lib/site-template-types";

type LoadedFile = { path: string; type: string; bytes: number; content?: string; error?: string };
const size = (bytes: number) => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} bytes`;
const fileURL = (path: string, raw = false, download = false) => `/api/site-template/file?${new URLSearchParams({ path, ...(raw ? { raw: "1" } : {}), ...(download ? { download: "1" } : {}) })}`;

export function SiteTemplate({ manifest, previewOrigin, initialComponent, initialFile, initialQuery }: { manifest: SiteManifest; previewOrigin: string; initialComponent?: string; initialFile?: string; initialQuery?: string }) {
  const first = manifest.components.find(item => item.path === "components/toolbar.tsx") ?? manifest.components[0];
  const [selection, setSelection] = useState({ component: initialComponent ?? first.id, file: initialFile ?? "", query: initialQuery ?? "" });
  const component = manifest.components.find(item => item.id === selection.component) ?? first;
  const file = manifest.files.find(item => item.path === selection.file) ?? manifest.files.find(item => item.path === component.path)!;
  const [loaded, setLoaded] = useState<LoadedFile | null>(null);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [preview, setPreview] = useState({ revision: 0, path: "/", phone: false });
  const frameLoaded = useRef(false);
  const frameReachable = useRef<boolean | null>(null);
  const [frameState, setFrameState] = useState<"loading" | "loaded" | "slow">("loading");
  const previewURL = `${previewOrigin.replace(/\/$/, "")}${preview.path}`;
  const results = useMemo(() => {
    const q = selection.query.trim().toLowerCase();
    return manifest.components.filter(item => !q || `${item.name} ${item.path} ${item.exports.join(" ")}`.toLowerCase().includes(q));
  }, [manifest.components, selection.query]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(fileURL(file.path), { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error("This source file could not be loaded.");
      return response.json();
    }).then(data => setLoaded(data)).catch(error => { if (error.name !== "AbortError") setLoaded({ path: file.path, type: file.type, bytes: file.bytes, error: "Source unavailable. Retry or download the package." }); });
    return () => controller.abort();
  }, [file.path, file.type, file.bytes]);
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.search);
      setSelection({ component: params.get("component") ?? first.id, file: params.get("file") ?? "", query: params.get("q") ?? "" });
      setMessage("");
    };
    addEventListener("popstate", restore);
    return () => removeEventListener("popstate", restore);
  }, [first.id]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => setFrameState(current => current === "loading" ? "slow" : current), 15000);
    fetch(previewOrigin, { method: "HEAD", credentials: "omit", signal: controller.signal }).then(response => {
      frameReachable.current = response.ok;
      setFrameState(response.ok ? frameLoaded.current ? "loaded" : "loading" : "slow");
    }).catch(error => { if (error.name !== "AbortError") { frameReachable.current = false; setFrameState("slow"); } });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [preview.revision, preview.path, previewOrigin]);

  const choose = (next: typeof selection, replace = false) => {
    setSelection(next); setMessage("");
    const url = new URL(location.href);
    for (const [key, value] of Object.entries({ component: next.component, file: next.file, q: next.query })) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    url.hash = "source";
    history[replace ? "replaceState" : "pushState"](null, "", url);
  };
  const current = loaded?.path === file.path ? loaded : null;
  const copy = async () => {
    if (!current?.content) return;
    try { await navigator.clipboard.writeText(current.content); setMessage("File copied."); }
    catch { setMessage("Copy unavailable. Select the code below and copy it manually."); }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4000);
  };
  const restart = () => { frameLoaded.current = false; frameReachable.current = null; setFrameState("loading"); setPreview(value => ({ ...value, revision: value.revision + 1 })); };
  const showContext = () => { frameLoaded.current = false; frameReachable.current = null; setFrameState("loading"); setPreview(value => ({ ...value, path: component.previewPath ?? "/", revision: value.revision + 1 })); };
  const repository = "https://github.com/samhcus/ui-components/tree/main/templates/personal-site";

  return <>
    <header className="template-heading">
      <div><Link className="template-back" href="/">← Components</Link><h1>Personal site</h1><p>The complete samhc.us site. Original components, writing, assets and interactions, packaged together.</p></div>
      <div className="template-actions"><a className="template-button template-primary" href={manifest.archive.path} download><ArrowDownToLine size={16} /> Download full site <span>{size(manifest.archive.bytes)}</span></a><a className="template-button" href={repository} target="_blank" rel="noreferrer">View repository <ArrowUpRight size={14} /></a></div>
    </header>
    <dl className="template-facts"><div><dt>Source</dt><dd><code>{manifest.source.commit.slice(0, 7)}</code></dd></div><div><dt>Components</dt><dd>{manifest.componentCount}</dd></div><div><dt>Files</dt><dd>{manifest.fileCount}</dd></div><div><dt>Snapshot</dt><dd>{manifest.source.capturedAt.slice(0, 10)}</dd></div><div><dt>Code license</dt><dd>MIT</dd></div></dl>
    <nav className="template-jump" aria-label="Template sections"><a href="#preview">Preview</a><a href="#source">Components & source</a><a href="#setup">Run locally</a></nav>

    <section id="preview" className="template-section" aria-labelledby="preview-title">
      <div className="template-section-heading"><div><h2 id="preview-title">Complete site preview</h2><p>The pinned site runs in its own document. Its controls and effects stay inside.</p></div><a className="template-button" href={previewURL} target="_blank" rel="noreferrer">Open preview <ArrowUpRight size={14} /></a></div>
      <div className="template-preview">
        <div className="template-preview-bar"><span>samhc.us <span className="template-secondary">/ {manifest.source.commit.slice(0, 7)}</span></span><div><button className="template-button" aria-label={preview.phone ? "Use desktop preview" : "Use phone preview"} aria-pressed={preview.phone} onClick={() => setPreview(value => ({ ...value, phone: !value.phone }))}>{preview.phone ? <Smartphone size={15} /> : <Monitor size={15} />}</button><button className="template-button" onClick={restart}><RotateCcw size={14} /> Reload preview</button></div></div>
        <div className={`template-preview-stage${preview.phone ? " template-preview-phone" : ""}`}><iframe key={preview.revision} src={previewURL} title="Complete personal site interactive preview" sandbox="allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox" onLoad={() => { frameLoaded.current = true; setFrameState(frameReachable.current === true ? "loaded" : frameReachable.current === false ? "slow" : "loading"); }} /></div>
        <div className="template-preview-status" role="status">{frameState === "loading" ? "Loading the site preview…" : frameState === "slow" ? <>The preview is taking longer than expected. <button onClick={restart}>Retry</button> or <a href={previewURL} target="_blank" rel="noreferrer">open it separately</a>.</> : "Interactive preview. Scroll inside to explore the full site."}</div>
      </div>
    </section>

    <section id="source" className="template-section" aria-labelledby="source-title">
      <div className="template-section-heading"><div><h2 id="source-title">Every site component</h2><p>Exact source from the snapshot. Component downloads include local imports, styles, assets and setup notes.</p></div><a className="template-button" href={fileURL("TEMPLATE.md", true, true)}>Setup notes <ArrowDownToLine size={14} /></a></div>
      <div className="template-explorer">
        <aside className="template-inventory" aria-label="Site component inventory">
          <label className="template-search"><Search size={15} /><input value={selection.query} onChange={event => choose({ ...selection, query: event.target.value }, true)} placeholder="Search site components" aria-label="Search site components" /></label>
          <p className="template-count">{results.length} of {manifest.componentCount} components</p>
          <ul>{results.map(item => <li key={item.id}><button aria-current={component.id === item.id ? "true" : undefined} onClick={() => choose({ ...selection, component: item.id, file: item.path })}><span>{item.name}</span><small>{item.path.replace(/^components\//, "")}</small></button></li>)}</ul>
          {!results.length && <div className="template-empty"><p>No matching components.</p><button className="template-button" onClick={() => choose({ ...selection, query: "" }, true)}>Clear search</button></div>}
        </aside>
        <div className="template-source">
          <div className="template-component-heading"><div><p className="template-secondary">{component.context === "source" ? "Needs parent context" : "Shown in site"}</p><h3>{component.name}</h3><p className="template-entry-path">{component.path}</p></div><div className="template-actions"><a className="template-button" href="#preview" onClick={showContext}>Preview in site <ArrowUpRight size={14} /></a><a className="template-button" href={`/api/site-template/download?component=${encodeURIComponent(component.id)}`} download><ArrowDownToLine size={14} /> Component ZIP</a></div></div>
          <details className="template-support"><summary>Source package · {component.packageFileCount} files</summary><p>Use these files in a Next.js app with the included dependencies and styles. The full site ZIP is the ready-to-run project.</p><p>{component.contextRequirements.join(" · ")}</p>{component.assetSelection.mode === "all" && <p>This package includes the complete asset set for dynamically selected media.</p>}<ul>{component.files.map(path => <li key={path}><button onClick={() => choose({ ...selection, file: path })}>{path}</button></li>)}</ul></details>
          <div className="template-filebar"><label>Source file<select aria-label="Source file" value={file.path} onChange={event => choose({ ...selection, file: event.target.value })}>{manifest.files.map(item => <option key={item.path} value={item.path}>{item.path}</option>)}</select></label><div className="template-actions"><button className="template-button" disabled={!current?.content || Boolean(current.error)} onClick={copy}>{message === "File copied." ? <Check size={14} /> : <Copy size={14} />} Copy file</button><a className="template-button" href={fileURL(file.path, true, true)} download><ArrowDownToLine size={14} /> File</a></div></div>
          <div className="template-copy-status" role="status">{message || `${file.path} · ${size(file.bytes)}`}</div>
          <div className="template-code-region">
            {!current ? <p className="template-empty" role="status">Loading source…</p> : current.error ? <div className="template-empty" role="alert"><p>{current.error}</p><button className="template-button" onClick={() => { setLoaded(null); fetch(fileURL(file.path)).then(response => { if (!response.ok) throw new Error(); return response.json(); }).then(setLoaded).catch(() => setLoaded({ path: file.path, type: file.type, bytes: file.bytes, error: "Source unavailable. Download the package to view it locally." })); }}>Retry source</button></div> : current.type === "text" ? <pre tabIndex={0} aria-label={`Source code for ${file.path}`}><code>{current.content}</code></pre> : <div className="template-binary">{current.type === "image" ? <img src={fileURL(file.path, true)} alt={file.path} /> : current.type === "video" ? <video controls src={fileURL(file.path, true)} /> : current.type === "audio" ? <audio controls src={fileURL(file.path, true)} /> : <FileCode2 size={36} />}<p>{file.path} · {size(file.bytes)}</p><a className="template-button" href={fileURL(file.path, true, true)} download>Download asset <ArrowDownToLine size={14} /></a></div>}
          </div>
        </div>
      </div>
    </section>
    <section id="setup" className="template-section template-setup"><div><h2>Run locally</h2><p>Download and extract the full site ZIP, then open its <code>personal-site</code> folder. Use Node.js 24. The commands below run the pinned pnpm version without a global install.</p><pre><code>{`npx --yes pnpm@${manifest.runtime.pnpm} install --frozen-lockfile\nnpx --yes pnpm@${manifest.runtime.pnpm} dev`}</code></pre><p>For a production build: <code>npx --yes pnpm@{manifest.runtime.pnpm} build</code>. For Docker, use the included Dockerfile. No private credentials are required.</p></div><div><h3>Make it yours</h3><p>The snapshot keeps Samuel’s original site intact. Replace the writing, identity, social links and project information in <code>lib/</code>, <code>components/brand/</code> and <code>public/</code>.</p><p>See <code>TEMPLATE.md</code> for providers, styles, asset notices and the complete setup. SHA-256 hashes in the manifest identify the original source and downloaded files.</p><a className="template-button" href="/api/site-template/manifest">View snapshot manifest <ArrowUpRight size={14} /></a></div></section>
  </>;
}

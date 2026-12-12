export type SiteFileType = "text" | "image" | "video" | "audio" | "binary";
export type SiteFile = {
  path: string;
  sha256: string;
  bytes: number;
  type: SiteFileType;
  language?: string;
};
export type SiteComponent = {
  id: string;
  name: string;
  path: string;
  exports: string[];
  files: string[];
  context: "home" | "writing" | "design" | "projects" | "sandbox" | "chrome" | "source";
  previewPath?: string;
  packageFileCount: number;
  contextRequirements: string[];
  assetSelection: { mode: "references" | "all"; reasons: string[] };
};
export type SiteManifest = {
  name: string;
  title: string;
  source: { repository: string; commit: string; capturedAt: string };
  fileCount: number;
  componentCount: number;
  files: SiteFile[];
  components: SiteComponent[];
  archive: { path: string; sha256: string; bytes: number };
  runtime: { node: string; pnpm: string };
};
export type SiteFileContent = Pick<SiteFile, "path" | "type" | "bytes"> & { content?: string };

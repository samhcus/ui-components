import sections from "@/lib/writing/crisis-governance.json";
import styles from "./crisis-governance.module.css";

const emphasis = [
  "self-preservation through control",
  "economic continuity over biological safety",
  "Heroism becomes an administrative rhetoric",
  "the power to designate who is disposable",
  "Who is protected? Who is exposed?",
  "We must stop milking disasters for power, or control, or money.",
];
const books = ["World War Z: An Oral History of the Zombie War", "World War Z", "Zone One"];
const terms = [...emphasis, ...books, "necropolitics", '"death-worlds"'];
const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const pattern = new RegExp(`(${escaped.join("|")})`, "g");

function EssayText({ text }: { text: string }) {
  return text.split(pattern).map((part, index) => {
    if (emphasis.includes(part)) return <strong key={index}>{part}</strong>;
    if (books.includes(part)) return <cite key={index}>{part}</cite>;
    if (part === "necropolitics" || part === '"death-worlds"') return <em key={index}>{part}</em>;
    return part;
  });
}

function Citation({ text }: { text: string }) {
  // The PDF contains a removed-link placeholder for EO 13917. Restore its
  // official Federal Register destination without changing the citation itself.
  const repaired = text.replace("[suspicious link removed]", "https://www.govinfo.gov/content/pkg/FR-2020-05-01/pdf/2020-09536.pdf");
  return repaired.split(/(https?:\/\/\S+|doi:10\.1001\/jamanetworkopen\.2022\.4016)/g).map((part, index) => {
    if (!/^(https?:\/\/|doi:)/.test(part)) return <EssayText key={index} text={part} />;
    const address = part.replace(/\.$/, "");
    return <span key={index}><a href={address.startsWith("doi:") ? `https://doi.org/${address.slice(4)}` : address}>{address}</a>{part.endsWith(".") ? "." : ""}</span>;
  });
}

/** Original essay, shared by its permanent route and homepage reading overlay. */
export function CrisisGovernance() {
  return (
    <div className={styles.essay}>
      <header className={styles.header}>
        <h1>Crisis Governance: Necropolitics</h1>
        <div className={styles.byline}>
          <span>Samuel Charles</span><span aria-hidden="true">·</span>
          <time dateTime="2026-11-09">November 9, 2026</time>
        </div>
      </header>
      {sections.map((section) => (
        <section key={section.id} aria-labelledby={section.title ? section.id : undefined} className={section.id === "works-cited" ? styles.references : styles.section}>
          {section.title && <h2 id={section.id}>{section.title}</h2>}
          {section.paragraphs.map((text, index) => (
            <div key={index}>
              {section.id === "introduction" && index === 1 && (
                <figure className={styles.books} aria-label="The two novels discussed in this essay">
                  {/* Original cover images extracted from the supplied essay. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/writing/crisis-governance/world-war-z.jpg" alt="World War Z by Max Brooks, book cover" width={292} height={450} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/writing/crisis-governance/zone-one.jpg" alt="Zone One by Colson Whitehead, book cover" width={651} height={1000} />
                </figure>
              )}
              <p>{section.id === "works-cited" ? <Citation text={text} /> : <EssayText text={text} />}</p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

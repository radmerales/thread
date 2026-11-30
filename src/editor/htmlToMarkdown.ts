const blockTags = new Set(["DIV", "SECTION", "ARTICLE", "LI"]);

function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement)) return "";
  const tag = node.tagName;
  if (tag === "BR") return "\n";
  const inner = Array.from(node.childNodes).map(inline).join("");
  if (tag === "STRONG" || tag === "B") return `**${inner}**`;
  if (tag === "EM" || tag === "I") return `*${inner}*`;
  if (tag === "DEL" || tag === "S") return `~~${inner}~~`;
  if (tag === "CODE") return `\`${inner}\``;
  if (tag === "A") {
    const title = node.dataset.wikilink;
    if (title) return `[[${title}]]`;
    const href = node.getAttribute("href");
    return href ? `[${inner}](${href})` : inner;
  }
  if (tag === "IMG") return `![${node.getAttribute("alt") ?? ""}](${node.getAttribute("src") ?? ""})`;
  return inner;
}

const textOf = (node: Node) => inline(node).replace(/\u00a0/g, " ").trim();

function listOf(node: HTMLElement, ordered: boolean): string {
  return Array.from(node.children)
    .filter((child) => child.tagName === "LI")
    .map((child, index) => `${ordered ? `${index + 1}.` : "-"} ${textOf(child)}`)
    .join("\n");
}

function tableOf(node: HTMLElement): string {
  const rows = Array.from(node.querySelectorAll("tr")).map((row) =>
    Array.from(row.querySelectorAll("th,td"))
      .map((cell) => textOf(cell).replace(/\|/g, "\\|"))
      .join(" | "),
  );
  if (!rows.length) return "";
  const columns = rows[0].split(" | ").length;
  const divider = Array.from({ length: columns }, () => "---").join(" | ");
  const body = [rows[0], divider, ...rows.slice(1)].map((row) => `| ${row} |`);
  return body.join("\n");
}

/** Converts the contenteditable DOM back into the markdown stored in the vault. */
export function htmlToMarkdown(root: HTMLElement): string {
  const blocks: string[] = [];
  for (const child of Array.from(root.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const value = child.textContent?.trim();
      if (value) blocks.push(value);
      continue;
    }
    if (!(child instanceof HTMLElement)) continue;
    const tag = child.tagName;
    if (tag === "H1" || tag === "H2" || tag === "H3") {
      blocks.push(`${"#".repeat(Number(tag[1]))} ${textOf(child)}`);
    } else if (tag === "UL") {
      blocks.push(listOf(child, false));
    } else if (tag === "OL") {
      blocks.push(listOf(child, true));
    } else if (tag === "BLOCKQUOTE") {
      blocks.push(
        textOf(child)
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n"),
      );
    } else if (tag === "PRE") {
      const code = child.querySelector("code")?.textContent ?? child.textContent ?? "";
      blocks.push(`\`\`\`\n${code.trim()}\n\`\`\``);
    } else if (tag === "HR") {
      blocks.push("---");
    } else if (tag === "TABLE") {
      blocks.push(tableOf(child));
    } else if (blockTags.has(tag) || tag === "P") {
      blocks.push(textOf(child));
    } else {
      blocks.push(textOf(child));
    }
  }
  return `${blocks.filter(Boolean).join("\n\n").trim()}\n`;
}

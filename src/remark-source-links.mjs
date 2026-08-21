/**
 * Resolve links that point at the Unreal source tree.
 *
 * Docs are authored inside the UE project, so they link to code the way a
 * developer reads it on disk:
 *
 *     [StudentRushNetSubsystem.cpp:11](../../Source/StudentRush/Private/Net/StudentRushNetSubsystem.cpp:11)
 *
 * This repository ships documentation only, so that path resolves to nothing
 * once the portal is built. Rather than rewriting sixty links by hand — and
 * rewriting them back if the source is ever published — the authored form stays
 * put and this plugin decides what it becomes:
 *
 *   SOURCE_BASE_URL set   -> a real link, with `:11` turned into GitHub's `#L11`
 *   SOURCE_BASE_URL unset -> inline code, so the path stays readable but no
 *                            longer claims to be clickable
 *
 * Set it to a blob root, e.g.
 * `https://github.com/bugkodc/StudentRush/blob/main`.
 */

const SOURCE_LINK = /^(?:\.\.\/)+((?:Source|Config|Content|Plugins)\/.*)$/;
const TRAILING_LINE = /:(\d+)$/;

/** Flatten a link node's children down to plain text. */
function textOf(node) {
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  return (node.children ?? []).map(textOf).join('');
}

export default function remarkSourceLinks({ baseUrl = '' } = {}) {
  const root = baseUrl.replace(/\/+$/, '');

  return (tree) => {
    const visit = (node) => {
      const children = node.children;
      if (!children) return;

      for (let index = 0; index < children.length; index += 1) {
        const child = children[index];

        if (child.type === 'link') {
          const match = SOURCE_LINK.exec(child.url);
          if (match) {
            if (root) {
              const target = match[1];
              const line = TRAILING_LINE.exec(target);
              const filePath = line ? target.slice(0, -line[0].length) : target;
              child.url = `${root}/${filePath}${line ? `#L${line[1]}` : ''}`;
            } else {
              children[index] = { type: 'inlineCode', value: textOf(child) };
              continue;
            }
          }
        }

        visit(child);
      }
    };

    visit(tree);
  };
}

/**
 * Markdown image captions: an image on its own line with a title,
 * `![alt](image.png "Caption")`, becomes
 * `<figure><img alt="alt"><figcaption>Caption</figcaption></figure>`.
 * The alt text describes the image for those who can't see it; the caption is
 * what everyone reads under it. A linked image works the same,
 * `[![alt](image.png "Caption")](https://…)`: the link stays around the image.
 * Images without a title stay as they are.
 */
import type { Element, ElementContent, Root, RootContent } from 'hast';

const isBlank = (node: ElementContent) => node.type === 'text' && node.value.trim() === '';

/** The only element among `children`, if there is nothing else (besides whitespace). */
function only(children: ElementContent[], tagName: string): Element | undefined {
  const content = children.filter((child) => !isBlank(child));
  const [element] = content;
  return content.length === 1 && element.type === 'element' && element.tagName === tagName ? element : undefined;
}

/**
 * The paragraph's only image, or only linked image, if it holds nothing else:
 * the image, and what goes in the figure (the image, or the link around it).
 */
function loneImage(node: RootContent): { image: Element; media: Element } | undefined {
  if (node.type !== 'element' || node.tagName !== 'p') return undefined;
  const image = only(node.children, 'img');
  if (image) return { image, media: image };
  const link = only(node.children, 'a');
  const linked = link && only(link.children, 'img');
  return link && linked ? { image: linked, media: link } : undefined;
}

function figure(node: RootContent): RootContent {
  const lone = loneImage(node);
  const caption = lone?.image.properties.title;
  if (!lone || typeof caption !== 'string' || caption === '') {
    if (node.type === 'element') wrap(node);
    return node;
  }
  delete lone.image.properties.title;
  return {
    type: 'element',
    tagName: 'figure',
    properties: {},
    children: [
      lone.media,
      { type: 'element', tagName: 'figcaption', properties: {}, children: [{ type: 'text', value: caption }] },
    ],
  };
}

function wrap(parent: Root | Element) {
  parent.children = (parent.children as RootContent[]).map(figure) as typeof parent.children;
}

export default function rehypeFigure() {
  return (tree: Root) => wrap(tree);
}

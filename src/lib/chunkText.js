export const LOCAL_INPUT_LIMIT = 20_000;
export const LOCAL_CHUNK_LIMIT = 1_800;

function sentenceParts(text) {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
    return Array.from(segmenter.segment(text), ({ segment }) => segment);
  }

  return text.split(/(?<=[.!?])\s+/).filter(Boolean);
}

function splitAtWordBoundaries(text, limit) {
  const pieces = [];
  let current = "";
  const words = text.match(/\S+(?:\s+|$)/g) || [text];

  const flush = () => {
    const value = current.trim();
    if (value) pieces.push(value);
    current = "";
  };

  for (const word of words) {
    if (word.length > limit) {
      flush();
      for (let index = 0; index < word.length; index += limit) {
        const value = word.slice(index, index + limit).trim();
        if (value) pieces.push(value);
      }
      continue;
    }

    if (current && current.length + word.length > limit) flush();
    current += word;
  }

  flush();
  return pieces;
}

function splitLongBlock(text, limit) {
  if (text.length <= limit) return [text];

  const pieces = [];
  let current = "";
  const sentences = sentenceParts(text);

  const flush = () => {
    const value = current.trim();
    if (value) pieces.push(value);
    current = "";
  };

  for (const sentence of sentences) {
    if (sentence.length > limit) {
      flush();
      pieces.push(...splitAtWordBoundaries(sentence, limit));
      continue;
    }

    if (current && current.length + sentence.length > limit) flush();
    current += sentence;
  }

  flush();
  return pieces;
}

/**
 * Splits text into content to rewrite and literal whitespace to preserve.
 * Paragraph separators are never sent through the model, so blank-line layout
 * remains intact when the rewritten sections are reassembled.
 */
export function chunkText(text, limit = LOCAL_CHUNK_LIMIT) {
  if (typeof text !== "string" || !text) return [];
  if (!Number.isInteger(limit) || limit < 100) {
    throw new Error("Chunk limit must be an integer of at least 100 characters.");
  }

  const blocks = text.split(/(\r?\n[\t ]*\r?\n+)/);
  const result = [];

  blocks.forEach((block, index) => {
    if (!block) return;

    if (index % 2 === 1 || !block.trim()) {
      result.push({ kind: "literal", text: block });
      return;
    }

    const leading = block.match(/^\s+/)?.[0] || "";
    const trailing = block.match(/\s+$/)?.[0] || "";
    const contentEnd = trailing ? block.length - trailing.length : block.length;
    const content = block.slice(leading.length, contentEnd);

    if (leading) result.push({ kind: "literal", text: leading });

    const pieces = splitLongBlock(content, limit);
    pieces.forEach((piece, pieceIndex) => {
      if (pieceIndex > 0) result.push({ kind: "literal", text: " " });
      result.push({ kind: "content", text: piece });
    });

    if (trailing) result.push({ kind: "literal", text: trailing });
  });

  return result;
}

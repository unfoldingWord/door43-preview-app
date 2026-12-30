export const insertUnmatchedCurlyBracesInQuote = (quote, scripture, quoteTokenDelimiter = ' … ') => {
  const quoteParts = quote.split(quoteTokenDelimiter);
  quoteParts.forEach((part, idx) => {
    if (/^[^{]*\}/.test(part)) {
      if (scripture.includes(`{${part}`)) {
        quoteParts[idx] = `{${part}`;
      } else {
        quoteParts[idx] = `{${quoteTokenDelimiter}${part}`
      }
    }
    if (/\{[^}]*$/.test(part)) {
      if (scripture.includes(`${part}}`)) {
        quoteParts[idx] = `${part}}`;
      } else {
        quoteParts[idx] = `${part}${quoteTokenDelimiter}}`
      }
    }
  });
  return quoteParts.join(quoteTokenDelimiter);
};

/**
 * Removes every `{` and `}` from the text, keeping the words between them.
 *
 * removeCurlyBrackets('the {things that} are not') // 'the things that are not'
 */
export const removeCurlyBrackets = (text) => (text || '').replace(/[{}]/g, '');

/**
 * Shows the words that ULT/UST put in {curly brackets} (words added for the translation)
 * in grey instead, dropping the brackets.
 *
 * greyBracketedWords('a land {that} {does} not {belong} to them')
 * // 'a land <span style="color:#999">that does</span> not <span style="color:#999">belong</span> to them'
 *
 * Bracketed words that only have white space between them share one span: white space between
 * two tags is removed when the page's HTML is minified, which would run the words together.
 * A bracket without its other half is dropped and its words are left as they are.
 */
export const greyBracketedWords = (text) =>
  removeCurlyBrackets(
    (text || '')
      .replace(/\{([^{}]*)\}/g, '<span style="color:#999">$1</span>')
      .replace(/<\/span>(\s+)<span style="color:#999">/g, '$1')
  );

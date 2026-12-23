// React imports
import { useState, useEffect, useContext, useMemo } from 'react';

// Bible reference imports
import BibleReference, { useBibleReference } from 'bible-reference-rcl';
import { BibleBookData } from '@common/books';

// Helper imports
import { getSupportedBooks } from '@helpers/books';
import { getRepoGitTrees } from '@helpers/dcsApi';
import { encodeHTML, convertNoteFromMD2HTML } from '@helpers/html';

// Hook imports
import useFetchRelationCatalogEntries from '@hooks/useFetchRelationCatalogEntries';
import useFetchCatalogEntriesBySubject from '@hooks/useFetchCatalogEntriesBySubject';
import useFetchBookFiles from '@hooks/useFetchBookFiles';
import useFetchZipFileData from '@hooks/useFetchZipFileData';
import usePivotTsvFileOnReference from '@hooks/usePivotTsvFileOnReference';
import useFetchGLQuotesForTsvData from '@hooks/useFetchGLQuotesForTsvData';
import useGenerateTranslationAcademyFileContents from '@hooks/useGenerateTranslationAcademyFileContents';
import useGenerateTranslationWordsFileContents from '@hooks/useGenerateTranslationWordsFileContents';

// Other imports
import usfm from 'usfm-js';
import { verseObjectsToString } from 'uw-quote-helpers';
import { insertUnmatchedCurlyBracesInQuote } from '@helpers/quotes';
import { generateCopyrightAndLicenseHTML } from '@helpers/html';

// Context imports
import { AppContext } from '@components/App.context';

const webCss = `
pre {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', 'Courier New', monospace;
    font-size: 0.85em;
    padding-left: 2rem;
    background-color: #f8f8f8;
    border-radius: 4px;
    overflow-x: auto;
    border: 1px solid #e9ecef;
    margin: 1em 0;
}

pre code {
    border-radius: unset;
    background: inherit;
    padding: 0;
    margin: 0;
    font-family: inherit;
    font-size: inherit;
    color: inherit;
}

/* Inline code styling */
code {
    background-color: #f4f4f4;
    padding: 2px 6px;
    border-radius: 3px;
    font-family: 'Courier New', monospace;
    font-size: 0.9em;
    color: #d63384;
}

/* Lists (existing + enhanced) */
ol {
    list-style: decimal;
}

ol ol {
    list-style: upper-alpha;
}

ol ol ol {
    list-style: upper-roman;
}

ol ol ol ol {
    list-style: lower-roman;
}

ol ol ol ol ol {
    list-style: lower-alpha;
}

ul, ol {
    margin: 1em 0;
    padding-left: 2em;
}

li {
    margin: 0.5em 0;
}

/* Blockquote (existing style kept) */
blockquote {
    margin-left: 40px;
    margin-right: 40px;
    color: #333;
    padding: 1.5em;
    line-height: 1.6;
    border-left: 4px solid #ccc;
    background-color: #f9f9f9;
    padding-top: 0;
    padding-bottom: 0;
}

blockquote cite {
    display: block;
    text-align: right;
    font-size: .9em;
    color: #666;
    margin-top: 1em;
}

blockquote p {
    margin: 0.5em 0;
}

blockquote p:first-child {
    margin-top: 0;
}

blockquote p:last-child {
    margin-bottom: 0;
}

/* Tables */
table {
    border-collapse: collapse;
    width: 100%;
    margin: 1.5em 0;
    border: 1px solid #dee2e6;
}

th, td {
    border: 1px solid #dee2e6;
    padding: 8px 12px;
    text-align: left;
}

th {
    background-color: #f8f9fa;
    font-weight: bold;
    color: #495057;
}

tbody tr:nth-child(even) {
    background-color: #f9f9f9;
}

/* Headings */
h1, h2, h3, h4, h5, h6 {
    color: #495057;
    margin-top: 1.5em;
    margin-bottom: 0.5em;
    font-weight: bold;
    line-height: 1.2;
}

h1 {
    font-size: 2em;
    padding-bottom: 0.3em;
}

h2 {
    font-size: 1.5em;
}

h3 {
    font-size: 1.25em;
}

/* Paragraphs */
p {
    margin: 1em 0;
    line-height: 1.6;
}

/* Links */
a {
    color: #007acc;
    text-decoration: none;
}

a:hover {
    text-decoration: underline;
}

a.internal-link {
    cursor: s-resize;
}

a.external-link {
    position: relative;
    font-weight: bold !important;
    color: #666 !important;
    border-bottom: dashed 1px #666 !important;
    text-decoration: none !important;
    cursor: ne-resize !important;
}

a.external-link::after {
    content: ' 🔗';
    font-size: 0.8em;
vertical-align: super;
}

.back-refs a {
    position: relative;
    cursor: n-resize;
}

/* Verse references and biblical text */
.verse-ref {
    font-weight: bold;
    color: #0066cc;
    text-decoration: none;
}

.verse-ref:hover {
    text-decoration: underline;
}

/* Translation notes specific styling */
.translation-note {
    background-color: #fff3cd;
    border: 1px solid #ffeaa7;
    padding: 1em;
    margin: 1em 0;
    border-radius: 4px;
    border-left: 4px solid #ffc107;
}

.note-header {
    font-weight: bold;
    color: #856404;
    margin-bottom: 0.5em;
}

/* Cross-references */
.cross-ref {
    font-size: 0.9em;
    color: #6c757d;
    font-style: italic;
}

/* Hebrew/Greek original text */
.original-text,
.hebrew-text {
    font-family: "Ezra", "SBL Hebrew", "Times New Roman", serif;
    font-size: 1.1em;
    font-weight: normal;
    direction: rtl;
}

.greek-text {
    font-family: "CharisSIL", "SBL Greek", "Gentium Plus", "Times New Roman", serif;
    font-size: 1.1em;
    direction: ltr;
}

/* Strong's numbers */
.strongs {
    font-size: 0.8em;
    color: #6c757d;
    font-weight: normal;
}

/* Emphasis and formatting */
strong, b {
    font-weight: bold;
}

em, i {
    font-style: italic;
}

/* Horizontal rules */
hr {
    border: none;
    height: 1px;
    background-color: #dee2e6;
    margin: 2em 0;
}

/* Highlighting for search results or important text */
mark, .highlight {
    background-color: #fff3cd;
    padding: 1px 2px;
    border-radius: 2px;
}

/* Responsive images */
img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 1em auto;
}

/* Definition lists for glossary terms */
dl {
    margin: 1em 0;
}

dt {
    font-weight: bold;
    margin-top: 1em;
    color: #495057;
}

dd {
    margin-left: 2em;
    margin-bottom: 0.5em;
}

/* Footnotes */
.footnote {
    font-size: 0.9em;
    color: #6c757d;
    border-top: 1px solid #dee2e6;
    padding-top: 0.5em;
    margin-top: 2em;
}

.tn-book-section-header {
  break-after: avoid !important;
}

.tn-note-body h3 {
  font-size: 1.3em;
  margin: 10px 0;
}

.tn-note-label {
  font-weight: bold;
}

/* ─── Compact study-Bible layout ──────────────────────────
   Scripture and Translation Words render as parallel columns
   (one per aligned Bible, e.g. ULT | UST). */

.tn-chapter-header,
.tn-verse-header {
  break-after: avoid !important;
}

table.tn-scripture-cols,
table.tn-verse-twl-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  margin: 4px 0 8px 0;
  font-size: 0.95em;
  border: none;
}

table.tn-scripture-cols th.tn-col-label,
table.tn-verse-twl-table th.tn-col-label {
  text-align: left;
  font-size: 0.72em;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #555;
  background: none;
  border: none;
  border-bottom: 1px solid #ccc;
  padding: 1px 6px;
}

table.tn-scripture-cols td,
table.tn-verse-twl-table td {
  vertical-align: top;
  padding: 3px 6px;
  border: none;
  border-right: 1px solid #eee;
}

table.tn-scripture-cols td:last-child,
table.tn-verse-twl-table td:last-child {
  border-right: none;
}

table.tn-scripture-cols {
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  break-inside: avoid;
}

table.tn-scripture-cols tbody tr:nth-child(even),
table.tn-verse-twl-table tbody tr:nth-child(even) {
  background-color: transparent;
}

td.tn-scripture-text {
  font-style: italic;
}

.tn-verse-twl-header {
  font-size: 0.85em;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #555;
  margin: 8px 0 1px 0;
}

.tn-verse-twl-table a {
  text-decoration: none;
}

/* Notes — compact, with a per-Bible quote line and a small Bible tag. */
.tn-note-article {
  break-inside: avoid;
  orphans: 2;
  widows: 2;
}

.tn-note-header {
  font-size: 0.95em;
  margin: 5px 0 1px 0;
  padding: 2px 8px;
  background-color: #f1f1f1;
  border-left: 3px solid #ccc;
}

.tn-note-quote {
  line-height: 1.35;
}

.tn-bible-tag {
  display: inline-block;
  font-size: 0.68em;
  font-weight: bold;
  color: #fff;
  background-color: #8a8a8a;
  border-radius: 3px;
  padding: 0 4px;
  margin-right: 4px;
  vertical-align: middle;
}

.tn-note-orig {
  font-size: 0.85em;
  color: #666;
}

.tn-note-body {
  padding: 2px 0;
}

.tn-note-support-reference {
  font-size: 0.8em;
  color: #555;
  margin: 1px 0 0 0;
}

hr.note-divider {
  border: none;
  height: auto;
  background: none;
  border-top: 1px solid #eee;
  margin: 4px 0;
}

.tn-book-section .article {
  break-after: auto !important;
  orphans: 2;
  widows: 2;
}

hr {
  break-before: avoid !important;
}

.ta.appendex article {
  break-after: page !important;
}

a.header-link {
  font-weight: inherit !important;
  font-size: inherit !important;
  color: #000000;
  text-decoration: none;
}

a.header-link:hover::after {
  content: '#' attr(data-descr);
  padding-left: 5px;
  color: blue;
  display: inline-block;
}

.ta.appendex .article-body h1,
.article-body h2,
.article-body h3,
.article-body h4 {
  font-size: 1em;
}

.title-page {
  text-align: center;
}

.tn-note-body h4 ~ p,
.tn-note-body h4 ~ ul,
.tn-note-body h4 ~ ol {
  margin-left: 20px;
}

.tn-note-body h5 ~ p,
.tn-note-body h5 ~ ul,
.tn-note-body h5 ~ ol {
  margin-left: 40px;
}

.tn-note-body h6 ~ p,
.tn-note-body h6 ~ ul,
.tn-note-body h6 ~ ol {
  margin-left: 60px;
}

.tn-note-body h4 ~ h5 ~ h4 ~ p,
.tn-note-body h4 ~ h5 ~ h4 ~ ul,
.tn-note-body h4 ~ h5 ~ h4 ~ ol {
  margin-left: 40px;
}

.tn-note-body h5 ~ h6 ~ h5 ~ p,
.tn-note-body h5 ~ h6 ~ h5 ~ ul,
.tn-note-body h5 ~ h6 ~ h5 ~ ol {
  margin-left: 40px;
}

.tn-note-body h4 + * {
  margin-left: 20px !important;
}

.tn-note-body h5 + * {
  margin-left: 40px  !important;
}

.tn-note-body h6 + * {
  margin-left: 60px !important;
}

.tn-note-body h4 {
  margin-left: 10px !important;
  font-size: 1.2em !important;
}

.tn-note-body h5 {
  margin-left: 30px !important;
  font-size: 1.1em !important;
}

.tn-note-body h6 {
  margin-left: 50px !important;
  font-size: 1em !important;
}

h4 + h4 {
    margin-top: -0.5em; /* Bring the second h4 closer to the first */
}

h4:has(+ h4),
h4 + h4 {
    border: 1px solid #dee2e6;
    padding: 0.75em 1em;
    margin-top: 0;
    margin-bottom: 0;
    background-color: #f8f9fa;
}

h4:has(+ h4) {
    border-bottom: none;
    border-radius: 4px 4px 0 0;
}

h4 + h4 {
    border-top: none;
    border-radius: 0 0 4px 4px;
    margin-bottom: 1.5em;
}
`;

const requiredSubjects = ['Aligned Bible', 'Translation Academy', 'Translation Words', 'TSV Translation Words Links', 'Hebrew Old Testament', 'Greek New Testament'];
const quoteTokenDelimiter = ' … ';

export default function RcTranslationNotes() {
  const {
    state: { urlInfo, catalogEntry, expandedBooks, bookTitle, navAnchor, authToken, builtWith, renderOptions, supportedBooks, errorMessages, renderNewCopy },
    actions: { setBookTitle, setSupportedBooks, setStatusMessage, setErrorMessage, setHtmlSections, setNavAnchor, setCanChangeColumns, setBuiltWith, setIsDefaultBook },
  } = useContext(AppContext);

  const [html, setHtml] = useState();
  const [copyright, setCopyright] = useState();

  const onBibleReferenceChange = (b, c, v) => {
    if (b && !expandedBooks.includes(b)) {
      const url = new URL(window.location);
      url.hash = '';
      url.searchParams.delete('book');
      url.searchParams.set('book', b);
      window.history.replaceState(null, '', url);
      window.location.reload();
    } else if (setNavAnchor) {
      let anchorParts = [b];
      if (c != '1' || v != '1') {
        anchorParts.push(c);
      }
      if (v != '1') {
        anchorParts.push(v);
      }
      if (!navAnchor.startsWith(anchorParts.join('-'))) {
        setNavAnchor(anchorParts.join('-'));
      }
    }
  };

  const { state: bibleReferenceState, actions: bibleReferenceActions } = useBibleReference({
    initialBook: expandedBooks[0] || catalogEntry?.ingredients?.[0]?.identifier || 'gen',
    initialChapter: parseInt(urlInfo.hashParts[1]) || 1,
    initialVerse: parseInt(urlInfo.hashParts[2]) || 1,
    onChange: onBibleReferenceChange,
  });

  const relationCatalogEntries = useFetchRelationCatalogEntries({
    catalogEntry,
    requiredSubjects,
  });

  const sourceBibleCatalogEntries = useFetchCatalogEntriesBySubject({
    catalogEntries: relationCatalogEntries,
    subject: BibleBookData[expandedBooks[0]]?.testament == 'old' ? 'Hebrew Old Testament' : 'Greek New Testament',
    bookId: expandedBooks[0],
    firstOnly: true,
  });

  const sourceUsfms = useFetchBookFiles({
    catalogEntries: sourceBibleCatalogEntries,
    bookId: expandedBooks[0],
    canFetch: renderNewCopy,
  });

  const targetBibleCatalogEntries = useFetchCatalogEntriesBySubject({
    catalogEntries: relationCatalogEntries,
    subject: 'Aligned Bible',
    bookId: expandedBooks[0],
  });

  const targetUsfms = useFetchBookFiles({
    catalogEntries: targetBibleCatalogEntries,
    bookId: expandedBooks[0],
    canFetch: renderNewCopy,
  });

  const catalogEntries = useMemo(() => (catalogEntry ? [catalogEntry] : []), [catalogEntry]);

  const tnTsvBookFiles = useFetchBookFiles({
    catalogEntries,
    bookId: expandedBooks[0],
    canFetch: renderNewCopy,
  });

  const tnTsvData = usePivotTsvFileOnReference({
    tsvBookFile: tnTsvBookFiles?.[0],
  });

  // Stabilize tnTsvData reference to prevent unnecessary re-renders
  const stableTnTsvData = useMemo(() => tnTsvData, [JSON.stringify(tnTsvData)]);

  const { renderedData: tnTsvDataWithGLQuotes } =
    useFetchGLQuotesForTsvData({
      tsvData: stableTnTsvData,
      sourceUsfm: sourceUsfms?.[0],
      targetUsfms,
      quoteTokenDelimiter,
    }) || {};

  const taCatalogEntries = useFetchCatalogEntriesBySubject({
    catalogEntries: relationCatalogEntries,
    subject: 'Translation Academy',
    firstOnly: true,
  });

  const taZipFileData = useFetchZipFileData({
    catalogEntry: taCatalogEntries?.[0],
    canFetch: renderNewCopy,
  });

  const taFileContents = useGenerateTranslationAcademyFileContents({
    catalogEntry: taCatalogEntries[0],
    zipFileData: taZipFileData,
    useRcLinks: true,
  });

  const twCatalogEntries = useFetchCatalogEntriesBySubject({
    catalogEntries: relationCatalogEntries,
    subject: 'Translation Words',
    firstOnly: true,
  });

  const twZipFileData = useFetchZipFileData({
    catalogEntry: twCatalogEntries?.[0],
    canFetch: renderNewCopy,
  });

  const twFileContents = useGenerateTranslationWordsFileContents({
    catalogEntry: twCatalogEntries?.[0],
    zipFileData: twZipFileData,
    useRcLinks: true,
  });

  const twlCatalogEntries = useFetchCatalogEntriesBySubject({
    catalogEntries: relationCatalogEntries,
    subject: 'TSV Translation Words Links',
    firstOnly: true,
  });

  const twlTSVBookFiles = useFetchBookFiles({
    catalogEntries: twlCatalogEntries,
    bookId: expandedBooks[0],
    canFetch: renderNewCopy,
  });

  const twlTsvData = usePivotTsvFileOnReference({
    tsvBookFile: twlTSVBookFiles?.[0],
  });

  const { renderedData: twlTsvDataWithGLQuotes } =
    useFetchGLQuotesForTsvData({
      tsvData: twlTsvData,
      sourceUsfm: sourceUsfms?.[0],
      targetUsfms,
      quoteTokenDelimiter,
    }) || {};

  useEffect(() => {
    if (navAnchor && !navAnchor.includes('--')) {
      const parts = navAnchor.split('-');
      if (bibleReferenceState.bookId == parts[0] && (bibleReferenceState.chapter != (parts[1] || '1') || bibleReferenceState.verse != (parts[2] || '1'))) {
        bibleReferenceActions.goToBookChapterVerse(parts[0], parts[1] || '1', parts[2] || '1');
      }
    }
  }, [navAnchor]);

  useEffect(() => {
    const setInitialBookIdAndSupportedBooks = async () => {
      let repoFileList = null;
      try {
        repoFileList = (await getRepoGitTrees(catalogEntry.repo.url, catalogEntry.branch_or_tag_name, authToken, false)).map((tree) => tree.path);
      } catch (e) {
        console.log(`Error calling getRepoGitTrees(${catalogEntry.repo.url}, ${catalogEntry.branch_or_tag_name}, false): `, e);
      }

      let sb = getSupportedBooks(catalogEntry, repoFileList);
      if (!sb.length) {
        setErrorMessage('There are no books in this resource to render.');
        return;
      }
      if (!sb.includes(expandedBooks[0])) {
        setErrorMessage(`This resource does not support the rendering of the book \`${expandedBooks[0]}\`. Please choose another book to render.`);
        sb = [expandedBooks[0], ...sb];
      }
      setSupportedBooks(sb);
      if (sb[0] === expandedBooks[0]) {
        setIsDefaultBook(true);
      }
      bibleReferenceActions.applyBooksFilter(sb);

      const title = catalogEntry.ingredients.filter((ingredient) => ingredient.identifier == expandedBooks[0]).map((ingredient) => ingredient.title)[0] || expandedBooks[0];
      setBookTitle(title);

      setStatusMessage(
        <>
          Preparing preview for {title}.
          <br />
          Please wait...
        </>
      );
    };

    if (catalogEntry && !supportedBooks.length && !errorMessages && expandedBooks.length) {
      setHtmlSections((prevState) => {
        return { ...prevState, css: { web: webCss, print: '' } };
      });
      setCanChangeColumns(false);
      setInitialBookIdAndSupportedBooks();
    }
  }, [
    urlInfo,
    catalogEntry,
    expandedBooks,
    errorMessages,
    supportedBooks,
    authToken,
    setCanChangeColumns,
    setErrorMessage,
    setHtmlSections,
    setStatusMessage,
    setBookTitle,
    setSupportedBooks,
    setIsDefaultBook,
  ]);

  useEffect(() => {
    if (
      catalogEntry &&
      sourceBibleCatalogEntries?.length &&
      targetBibleCatalogEntries?.length &&
      taCatalogEntries?.length &&
      twCatalogEntries?.length &&
      twlCatalogEntries?.length
    ) {
      setBuiltWith([
        catalogEntry,
        ...targetBibleCatalogEntries,
        ...(sourceBibleCatalogEntries?.[0] ? [sourceBibleCatalogEntries[0]] : []),
        ...(taCatalogEntries?.[0] ? [taCatalogEntries[0]] : []),
        ...(twCatalogEntries?.[0] ? [twCatalogEntries[0]] : []),
        ...(twlCatalogEntries?.[0] ? [twlCatalogEntries[0]] : []),
      ]);
    }
  }, [catalogEntry, sourceBibleCatalogEntries, targetBibleCatalogEntries, taCatalogEntries, twCatalogEntries, twlCatalogEntries, setBuiltWith]);

  useEffect(() => {
    const searchForRcLinks = (data, article, referenceWithLink = '') => {
      const rcLinkRegex = /rc:\/\/[^/]+\/([^/]+)\/[^/]+\/([A-Za-z0-9/_-]+)/g;
      let match;
      while ((match = rcLinkRegex.exec(article)) !== null) {
        let [rcLink, resource, file] = match;
        if (!data[resource]) {
          data[resource] = {};
        }
        rcLink = rcLink.replace(/rc:\/\/[^/]+\//, 'rc://*/');
        if (!data[resource][rcLink]) {
          data[resource][rcLink] = {
            backRefs: [],
            title: file,
            body: `${resource.toUpperCase()} ARTICLE NOT FOUND`,
            rcLink,
            anchor: `nav-${expandedBooks[0]}--${resource}-${file.replace(/\//g, '-')}`,
          };
          const fileParts = file.split('/');
          switch (resource) {
            case 'ta':
              {
                const manualId = fileParts[0];
                const articleId = fileParts.slice(1).join('/');
                data[resource][rcLink].title = taFileContents?.[manualId]?.articles?.[articleId]?.title || `TA ARTICLE FOR ${manualId} :: ${articleId} NOT FOUND!`;
                data[resource][rcLink].body = taFileContents?.[manualId]?.articles?.[articleId]?.body || '';
              }
              break;
            case 'tw':
              {
                const category = fileParts[1];
                const articleId = fileParts.slice(2).join('/');
                data[resource][rcLink].title = twFileContents?.[category]?.articles?.[articleId]?.title || `TW ARTICLE FOR ${category} :: ${articleId} NOT FOUND!`;
                data[resource][rcLink].body = twFileContents?.[category]?.articles[articleId]?.body || '';
              }
              break;
          }
        }
        if (referenceWithLink && !data[resource][rcLink].backRefs.includes(referenceWithLink)) {
          data[resource][rcLink].backRefs.push(referenceWithLink);
        }
      }
      return data;
    };

    const generateHtml = async () => {
      let html = `
<div class="section tn-book-section" id="nav-${expandedBooks[0]}" data-toc-title="${catalogEntry.title} - ${bookTitle}">
  <h1 class="header tn-book-section-header"><a href="#nav-${expandedBooks[0]}" class="header-link">${catalogEntry.title} - ${bookTitle}</a></h1>
`;
      let usfmJSONs = [];
      for (let targetUsfm of targetUsfms) {
        usfmJSONs.push(usfm.toJSON(targetUsfm));
      }
      const rcLinksData = {};

      if ((!renderOptions.chapters || renderOptions.chapters.includes('front')) && tnTsvDataWithGLQuotes?.['front']?.['intro']) {
        html += `
      <div id="nav-${expandedBooks[0]}-front-intro" class="section tn-front-intro-section" data-toc-title="${bookTitle} Introduciton">
`;
        for (let row of tnTsvDataWithGLQuotes['front']['intro']) {
          const link = `nav-${expandedBooks[0]}-front-intro-${row.ID}`;
          const article = `
        <div class="article tn-front-intro-note" id="${link}">
          <span class="header-title">${catalogEntry.title} :: ${bookTitle} :: Introduction</span>
          <div class="tn-note-body">
${convertNoteFromMD2HTML(row.Note, expandedBooks[0], 'front')}
          </div>
        </div>
`;
          searchForRcLinks(rcLinksData, article, `<a href="#${link}">${row.Reference}</a>`);
          html += article;
        }
        html += `
      </div>
`;
      }

      for (let chapterIdx = 0; chapterIdx < BibleBookData[expandedBooks[0]].chapters.length; chapterIdx++) {
        const numVerses = BibleBookData[expandedBooks[0]].chapters[chapterIdx];
        const chapterStr = String(chapterIdx + 1);
        if (renderOptions.chapters && !renderOptions.chapters.includes(chapterStr)) {
          continue;
        }
        html += `
      <div id="nav-${expandedBooks[0]}-${chapterStr}" class="section tn-chapter-section" data-toc-title="${bookTitle} ${chapterStr}">
        <h2 class="header tn-chapter-header"><a href="#nav-${expandedBooks[0]}-${chapterStr}" class="header-link">${bookTitle} ${chapterStr}</a></h2>
`;
        if (tnTsvDataWithGLQuotes?.[chapterStr]?.['intro']) {
          html += `
        <div class="section tn-chapter-intro-section" id="nav-${expandedBooks[0]}-${chapterStr}-intro">
`;
          for (let row of tnTsvDataWithGLQuotes[chapterStr]['intro']) {
            const link = `nav-${expandedBooks[0]}-${chapterStr}-intro-${row.ID}`;
            const article = `
          <div class="article tn-note-body" id="${link}">
            <span class="header-title">${catalogEntry.title} :: ${bookTitle} Introduction</span>
            ${convertNoteFromMD2HTML(row.Note, expandedBooks[0], chapterStr)}
          </div>
`;
            searchForRcLinks(rcLinksData, article, `<a href="#${link}">${row.Reference}</a>`);
            html += article;
          }
          html += `
        </div>
`;
        }

        // A chapter can have zero or more `<chapter>:front` notes (chapter front matter such as
        // the \d descriptor, e.g. a Psalm's "A Psalm of David"). These behave like verses, so we
        // render them first (only when present) and then the numbered verses.
        const verseStrs = [];
        if (tnTsvDataWithGLQuotes?.[chapterStr]?.['front']) {
          verseStrs.push('front');
        }
        for (let verseIdx = 0; verseIdx < numVerses; verseIdx++) {
          verseStrs.push(String(verseIdx + 1));
        }

        for (let verseStr of verseStrs) {
          const refStr = `${chapterStr}:${verseStr}`;
          const verseLink = `nav-${expandedBooks[0]}-${chapterStr}-${verseStr}`;
          let usfmJSONVerseStr = verseStr;
          html += `
        <div id="${verseLink}" class="section tn-chapter-verse-section">
          <h3 class="header tn-verse-header"><a href="#${verseLink}" class="header-link">${bookTitle} ${chapterStr}:${verseStr}</a></h3>
          <span class="header-title">${catalogEntry.title} :: ${bookTitle} ${chapterStr}:${verseStr}</span>
`;
          let scripture = {};
          const scriptureCells = [];
          for (let targetIdx in targetBibleCatalogEntries) {
            const targetBibleCatalogEntry = targetBibleCatalogEntries[targetIdx];
            if (!(chapterStr in (usfmJSONs[targetIdx]?.chapters || {}))) {
              continue;
            }
            if (!(verseStr in usfmJSONs[targetIdx].chapters[chapterStr])) {
              for (let v of Object.keys(usfmJSONs[targetIdx].chapters[chapterStr])) {
                if (v.includes('-') || v.includes(',')) {
                  let verses = [];
                  const seperateVerseSpans = v.split(',');
                  for (let span of seperateVerseSpans) {
                    span = span.trim();
                    if (span.includes('-')) {
                      const [start, end] = span.split('-').map(Number);
                      for (let i = start; i <= end; i++) {
                        verses.push(String(i));
                      }
                    } else {
                      verses.push(span);
                    }
                  }
                  if (verses.includes(verseStr)) {
                    usfmJSONVerseStr = v;
                  }
                }
              }
            }
            scripture[targetIdx] = verseObjectsToString(usfmJSONs[targetIdx]?.chapters[chapterStr]?.[usfmJSONVerseStr]?.verseObjects || []);
            scriptureCells.push({
              abbr: targetBibleCatalogEntry.abbreviation.toUpperCase(),
              text: scripture[targetIdx] || '',
              bridge: usfmJSONVerseStr != verseStr ? `(vv${usfmJSONVerseStr})` : '',
            });
          }
          // Scripture as parallel columns (one per aligned Bible, e.g. ULT | UST)
          if (scriptureCells.length && scriptureCells.some((c) => c.text)) {
            html += `
          <table class="tn-scripture-cols">
            <thead><tr>${scriptureCells.map((c) => `<th class="tn-col-label">${c.abbr}</th>`).join('')}</tr></thead>
            <tbody><tr>${scriptureCells.map((c) => `<td class="tn-scripture-text">${c.text}${c.bridge ? ` ${c.bridge}` : ''}</td>`).join('')}</tr></tbody>
          </table>
`;
          }
          if (tnTsvDataWithGLQuotes?.[chapterStr]?.[verseStr]) {
            for (let rowIdx in tnTsvDataWithGLQuotes[chapterStr][verseStr]) {
              const row = tnTsvDataWithGLQuotes[chapterStr][verseStr][rowIdx];
              const noteLink = `nav-${expandedBooks[0]}-${chapterStr}-${verseStr}-${row.ID}`;
              let verseBridge = '';
              if (refStr != row.Reference) {
                verseBridge += `(${row.Reference})`;
              }
              let article = `
              <div class="article tn-note-article" id="${noteLink}">
`;
              if (!row.Quote || row.Quote.endsWith(':')) {
                article += `
                <div class="tn-note-header">
                  <div class="tn-note-quote"><strong>Note:</strong>${verseBridge ? ` ${verseBridge}` : ''}</div>
                </div>
`;
              } else {
                // One quote line per aligned Bible (literal Bible bold), tagged with the
                // Bible abbreviation, plus the original-language quote shown once.
                let quoteLines = '';
                let anyGl = false;
                for (let targetIdx in targetBibleCatalogEntries) {
                  const targetBibleCatalogEntry = targetBibleCatalogEntries[targetIdx];
                  const glQuoteCol = `GLQuote${targetIdx}`;
                  if (!row[glQuoteCol]) {
                    continue;
                  }
                  anyGl = true;
                  const quote = insertUnmatchedCurlyBracesInQuote(row[glQuoteCol], scripture[targetIdx], quoteTokenDelimiter);
                  const tag = targetBibleCatalogEntry.abbreviation.toUpperCase();
                  const quoteHtml = Number(targetIdx) === 0 ? `<strong>${quote}</strong>` : quote;
                  quoteLines += `
                  <div class="tn-note-quote"><span class="tn-bible-tag">${tag}</span> ${quoteHtml}</div>`;
                }
                article += `
                <div class="tn-note-header">`;
                if (anyGl) {
                  article += quoteLines;
                  if (row.Quote) {
                    article += `
                  <div class="tn-note-orig">(${row.Quote})${verseBridge ? ` ${verseBridge}` : ''}</div>`;
                  }
                } else {
                  // No GL quotes converted — fall back to the original-language quote alone.
                  article += `
                  <div class="tn-note-quote"><strong>${row.Quote}</strong> <span class="tn-note-orig">(ORIG QUOTE)${verseBridge ? ` ${verseBridge}` : ''}</span></div>`;
                }
                article += `
                </div>
`;
              }
              article += `
              <span class="header-title">${catalogEntry.title} :: ${bookTitle} ${row.Reference}</span>
              <div class="tn-note-body">
                ${convertNoteFromMD2HTML(row.Note, expandedBooks[0], chapterStr)}
              </div>
`;
              if (row.SupportReference) {
                article += `
          <div class="tn-note-support-reference">
            <span class="tn-note-label">Support Reference:&nbsp;</span>
              [[${row.SupportReference}]]
          </div>
`;
              }
              article += `
        <hr class="note-divider"/>
      </div>
`;
              html += article;
              searchForRcLinks(rcLinksData, article, `<a href="#${noteLink}">${row.Reference}</a>`);
            }
          } else {
            html += `
          <div class="article tn-verse-no-content">
            (There are no notes for this verse)
          </div>
`;
          }

          // TW LINKS — parallel columns (one per aligned Bible), one row per linked word.
          if (twlTsvDataWithGLQuotes?.[chapterStr]?.[verseStr]) {
            const twlLink = `twl-${expandedBooks[0]}-${chapterStr}-${verseStr}`;
            const twlRows = twlTsvDataWithGLQuotes[chapterStr][verseStr];
            const head = targetBibleCatalogEntries
              .map((entry) => `<th class="tn-col-label">${entry.abbreviation.toUpperCase()}</th>`)
              .join('');
            let body = '';
            for (let row of twlRows) {
              const cells = targetBibleCatalogEntries
                .map((entry, targetidx) => {
                  const glQuoteCol = `GLQuote${targetidx}`;
                  const glQuote = row[glQuoteCol]
                    ? insertUnmatchedCurlyBracesInQuote(row[glQuoteCol], scripture[targetidx], quoteTokenDelimiter)
                    : `${row.Quote} (ORIG QUOTE)`;
                  return `<td class="tn-verse-twl-cell"><a href="${row.TWLink}">${glQuote}</a></td>`;
                })
                .join('');
              body += `<tr>${cells}</tr>`;
            }
            const article = `
          <div class="article tn-verse-twls" id="${twlLink}">
            <h4 class="header tn-verse-twl-header">${twCatalogEntries?.[0].title}</h4>
            <table class="tn-verse-twl-table">
              <thead><tr>${head}</tr></thead>
              <tbody>${body}</tbody>
            </table>
          </div>
`;
            html += article;
            searchForRcLinks(rcLinksData, article, `<a href="#${verseLink}">${chapterStr}:${verseStr}</a>`);
          }
          html += `
      <hr style="width: 100%"/>
    </div>
`;
        }
        html += `
  </div>
`;
      }

      html += `
</div>
`;

      const existingTAArticles = Object.keys(rcLinksData.ta || {});
      const existingTWArticles = Object.keys(rcLinksData.tw || {});

      if (rcLinksData.ta && taCatalogEntries.length) {
        const taCatalogEntry = taCatalogEntries[0];
        // TA ARTICLES
        html += `
<div class="appendex ta section" id="appendex-ta" data-toc-title="Appendex: ${encodeHTML(taCatalogEntry.title)}">
  <div class="article title-page">
    <span class="header-title"></span>
    <img class="title-logo" src="https://cdn.door43.org/assets/uw-icons/logo-uta-256.png" alt="uta">
    <h1 class="header cover-header section-header">${taCatalogEntry.title} - ${bookTitle}</h1>
    <h3 class="cover-version">${taCatalogEntry.branch_or_tag_name}</h3>
  </div>
`;
        Object.values(rcLinksData.ta)
          .sort((a, b) => (a.title.toLowerCase() < b.title.toLowerCase() ? -1 : a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0))
          .forEach((taArticle) => {
            const article = `
  <div class="article" id="${taArticle.anchor}" data-toc-title="${encodeHTML(taArticle.title)}">
    <h2 class="header article-header">
      <a href="#${taArticle.anchor}" class="header-link">${taArticle.title}</a>
    </h2>
    <span class="header-title">${taCatalogEntry.title} :: ${taArticle.title}</span>
    <div class="article-body">
      ${taArticle.body}
    </div>
    <div class="back-refs">
      <h3>${bookTitle} References:</h3>
      ${taArticle.backRefs.join('; ')}
    </div>
  </div>
`;
            html += article;
            searchForRcLinks(rcLinksData, article);
          });
        html += `
</div>
`;
      }

      if (rcLinksData.tw && twCatalogEntries.length) {
        const twCatalogEntry = twCatalogEntries[0];
        // TW ARTICLES
        html += `
<div class="appendex tw section" id="appendex-tw" data-toc-title="Appendex: ${encodeHTML(twCatalogEntry.title)}">
  <div class="article title-page">
    <span class="header-title"></span>
    <img class="title-logo" src="https://cdn.door43.org/assets/uw-icons/logo-utw-256.png" alt="uta">
    <h1 class="header cover-header section-header">${twCatalogEntry.title} - ${bookTitle}</h1>
    <h3 class="cover-version">${twCatalogEntry.branch_or_tag_name}</h3>
  </div>
`;
        Object.values(rcLinksData.tw)
          .sort((a, b) => (a.title.toLowerCase() < b.title.toLowerCase() ? -1 : a.title.toLowerCase() > b.title.toLowerCase() ? 1 : 0))
          .forEach((twArticle) => {
            const article = `
  <div class="article" id="${twArticle.anchor}" data-toc-title="${encodeHTML(twArticle.title)}">
    <h2 class="header article-header">
      <a href="#${twArticle.anchor}" class="header-link">${twArticle.title}</a>
    </h2>
    <span class="header-title">${twCatalogEntry.title} :: ${twArticle.title}</span>
    <div class="article-body">
      ${twArticle.body}
    </div>
    <div class="back-refs">
      <h3>${bookTitle} References:</h3>
      ${twArticle.backRefs.join('; ')}
    </div>
  </div>
`;
            html += article;
            searchForRcLinks(rcLinksData, article);
          });
        html += `
</div>
`;
      }

      for (let data of Object.values(rcLinksData.ta || {})) {
        if (existingTAArticles.includes(data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://*/'))) {
          let regex = new RegExp(`href="#*${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}"`, 'g');
          html = html.replaceAll(regex, `href="#${data.anchor}" class="internal-link"`);
          regex = new RegExp(`\\[+${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}\\]+`, 'g');
          html = html.replaceAll(regex, `<a href="#${data.anchor}" class="internal-link">${data.title}</a>`);
        } else {
          let regex = new RegExp(`href="#*${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}"`, 'g');
          html = html.replace(regex, `href="https://preview.door43.org/u/${urlInfo.owner}/${taCatalogEntries[0].repo.name}/${taCatalogEntries[0].branch_or_tag_name}#${data.anchor.split('-ta-')[1].replace('-', '--')}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43"`);
          regex = new RegExp(`\\[+${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}\\]+`, 'g');
          html = html.replace(regex, `<a href="https://preview.door43.org/u/${urlInfo.owner}/${taCatalogEntries[0].repo.name}/${taCatalogEntries[0].branch_or_tag_name}#${data.anchor.split('-ta-')[1].replace('-', '--')}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43">${data.title}</a>`);
        }
      }

      for (let data of Object.values(rcLinksData.tw || {})) {
        if (existingTWArticles.includes(data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://*/'))) {
          let regex = new RegExp(`href="#*${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}"`, 'g');
          html = html.replace(regex, `href="#${data.anchor}" class="internal-link"`);
          regex = new RegExp(`\\[+${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}\\]+`, 'g');
          html = html.replace(regex, `<a href="#${data.anchor}" class="internal-link">${data.title}</a>`);
        } else {
          let regex = new RegExp(`href="#*${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}"`, 'g');
          html = html.replace(regex, `href="https://preview.door43.org/u/${urlInfo.owner}/${twCatalogEntries[0].repo.name}/${twCatalogEntries[0].branch_or_tag_name}#${data.anchor.split('-bible-')[1].replace('-', '--')}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43"`);
          regex = new RegExp(`\\[+${data.rcLink.replace(/rc:\/\/[^/]*\//, 'rc://[^/]*/')}\\]+`, 'g');
          html = html.replace(regex, `<a href="https://preview.door43.org/u/${urlInfo.owner}/${twCatalogEntries[0].repo.name}/${twCatalogEntries[0].branch_or_tag_name}#${data.anchor.split('-bible-')[1].replace('-', '--')}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43">${data.title}</a>`);
        }
      }
      let regex = new RegExp(`href="#*rc://[^/]+/tn/help/([^/]+)/0*([^/]+)/0*([^"]+)"`, 'g');
      html = html.replace(regex, (match, book, chapter, verse) => {
        if (expandedBooks.includes(book)) {
          return `href="#nav-${book}-${chapter}-${verse}" class="internal-link"`;
        }
        if (book == "obs") {
          return `href="https://preview.door43.org/u/${urlInfo.owner}/${catalogEntry.repo.name.split('_')[0]}_obs/#${book}-${chapter}-${verse}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43"`;

        } else {
          return `href="https://preview.door43.org/u/${urlInfo.owner}/${catalogEntry.repo.name}/${catalogEntry.branch_or_tag_name}?book=${book}#${book}-${chapter}-${verse}" target="_blank" rel="noopener noreferrer" class="external-link" title="External link. View on Door43"`;
        }
      });
      setHtml(html);
    };

    if (!html && targetBibleCatalogEntries && tnTsvDataWithGLQuotes && targetUsfms?.length && twlTsvDataWithGLQuotes && taFileContents && twFileContents) {
      generateHtml();
    }
  }, [
    catalogEntry,
    html,
    taCatalogEntries,
    expandedBooks,
    bookTitle,
    targetBibleCatalogEntries,
    tnTsvDataWithGLQuotes,
    targetUsfms,
    taFileContents,
    twCatalogEntries,
    twFileContents,
    twlTsvDataWithGLQuotes,
    renderOptions,
    setHtmlSections,
    setErrorMessage,
    setNavAnchor,
  ]);

  useEffect(() => {
    const generateCopyrightPage = async () => {
      const copyrightAndLicense = await generateCopyrightAndLicenseHTML(catalogEntry, builtWith, authToken);
      setCopyright(copyrightAndLicense);
    };

    if (catalogEntry && builtWith.length && renderNewCopy) {
      generateCopyrightPage();
    }
  }, [catalogEntry, builtWith, authToken, renderNewCopy, setCopyright]);

  useEffect(() => {
    if (html && copyright) {
      // Minify HTML by removing unnecessary whitespace while preserving content spacing
      // <pre> blocks (e.g. text diagrams in notes) are set aside so their spaces and newlines survive
      const preBlocks = [];
      const minifiedHtml = html
        .replace(/<pre[\s>][\s\S]*?<\/pre>/g, (match) => {
          preBlocks.push(match);
          return `<!--pre-block-${preBlocks.length - 1}-->`;
        })
        .replace(/>\s+</g, '><') // Remove whitespace between tags
        .replace(/\s{2,}/g, ' ') // Replace multiple spaces with single space
        .trim()
        .replace(/<!--pre-block-(\d+)-->/g, (match, index) => preBlocks[index]);
      
      setHtmlSections((prevState) => ({
        ...prevState,
        cover: `<h3>${bookTitle}</h3>` + (renderOptions.chaptersOrigStr ? `<h4>Chapters: ${renderOptions.chaptersOrigStr}</h4>` : ''),
        copyright,
        body: minifiedHtml,
      }));
      setStatusMessage('');
    }
  }, [html, copyright, bookTitle, renderOptions, setHtmlSections, setStatusMessage]);

  return <BibleReference status={bibleReferenceState} actions={bibleReferenceActions} style={{ minWidth: 'auto' }} />;
}

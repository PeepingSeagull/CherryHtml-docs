# Developer Guide: cherry-html

Welcome to the `cherry-html` developer documentation. This document serves as a comprehensive reference for the library's architecture, APIs, and usage patterns. 

<strong style="color: crimson; font-size: 1.2em;">What is CherryHTML?</strong>

`cherry-html` is a high-performance HTML parser and DOM manipulation library built in Rust using `napi-rs` for Node.js. It was created to solve the performance bottlenecks of parsing and manipulating massive HTML documents in pure JavaScript. By moving the heavy lifting to native Rust implementations (using `html5ever` and `scraper`), `cherry-html` achieves blistering fast speeds while maintaining a low memory footprint.

Whether you need to scrape data from a webpage, manipulate DOM structures on the server, or parse gigabytes of HTML chunks on the fly, `cherry-html` provides the right tools for the job.

<strong style="color: crimson; font-size: 1.2em;">What does it provide?</strong>

To cater to different use cases, `cherry-html` provides three distinct ways to interact with HTML:

1. **The Cheerio-like API**: The recommended, high-level API wrapper. It is designed to mimic the familiar `cheerio` syntax, providing an easy, drop-in replacement that is backed entirely by extreme native Rust performance.
2. **The Streaming API**: A native Node.js `Writable` stream wrapper. It allows you to evaluate CSS selectors on the fly as HTML chunks arrive over the network, without buffering the entire document into JavaScript memory.
3. **The Native API**: Low-level, direct bindings to the Rust engine. This provides maximum control for custom integrations, though it lacks the advanced thread-locking and batching optimizations of the Cheerio wrapper.

---

## Cheerio-like API (Recommended)

The Cheerio-like API provides a familiar `$` interface that enables chaining and bulk operations, heavily optimized via Rust batch operations under the hood.

<strong style="color: crimson; font-size: 1.2em;">Initialization</strong>

To start using the Cheerio-like API, you must load your HTML payload into the system.

```javascript
const { load } = require('cherry-html/cheerio');

// Load HTML string or Buffer
const htmlContent = '<div><p class="text">Hello</p></div>';
const $ = load(htmlContent);
```

`cherry-html` provides several methods to interact with HTML, naviagte to next page to read about it.
### $ (Selector Function)

The core query function. Returns a `CherrySelection` instance containing all matched elements.

- `$(selector: string)`: Finds all elements matching the CSS selector.
- `$(selection: CherrySelection)`: Returns the selection itself.
- `$(element: Element)`: Wraps a native `Element` into a `CherrySelection`.

```javascript
// Querying by tag
const paragraphs = $('p');

// Querying by class
const textNodes = $('.text');
```

### .text()

Gets the combined text content of all matched elements, or sets the text content for all matched elements.

**Signatures:**
- `.text()` : Returns `string`
- `.text(value: string)` : Returns `this`

```javascript
// Get text
console.log($('p').text()); // "Hello"

// Set text (updates all matched elements natively in Rust)
$('p').text('Goodbye');
```

### .html()

Gets the inner HTML of the first matched element, or sets the inner HTML for all matched elements.

**Signatures:**
- `.html()` : Returns `string`
- `.html(value: string)` : Returns `this`

```javascript
// Get HTML
console.log($('div').html()); // '<p class="text">Hello</p>'

// Set HTML (updates all matched elements)
$('div').html('<span>New Content</span>');
```

### .attr()

Gets the attribute value of the first matched element, or sets the attribute for all matched elements.

**Signatures:**
- `.attr(name: string)` : Returns `string | null`
- `.attr(name: string, value: string)` : Returns `this`

```javascript
// Get attribute
const className = $('p').attr('class'); // "text"

// Set attribute
$('p').attr('id', 'my-paragraph');
```

### .removeAttr()

Removes a specific attribute from all matched elements in the selection.

**Signature:**
- `.removeAttr(name: string)` : Returns `this`

```javascript
$('p').removeAttr('class');
```

### .addClass()

Adds a CSS class to all matched elements. Does nothing if the element already possesses the given class.

**Signature:**
- `.addClass(className: string)` : Returns `this`

```javascript
$('p').addClass('highlight');
```

### .removeClass()

Removes a CSS class from all matched elements.

**Signature:**
- `.removeClass(className: string)` : Returns `this`

```javascript
$('p').removeClass('text');
```

### .append()

Appends HTML to the inside of all matched elements. The appended HTML is parsed and attached at the end of the element's existing children.

**Signature:**
- `.append(html: string)` : Returns `this`

```javascript
$('div').append('<footer>End of content</footer>');
```

### .prepend()

Prepends HTML to the inside of all matched elements. The prepended HTML is parsed and attached at the beginning of the element's existing children.

**Signature:**
- `.prepend(html: string)` : Returns `this`

```javascript
$('div').prepend('<header>Start of content</header>');
```

### .remove()

Removes all matched elements from the DOM entirely.

**Signature:**
- `.remove()` : Returns `this`

```javascript
$('.text').remove();
```

### .parent()

Gets the parent elements of all matched elements, returning them as a new `CherrySelection`.

**Signature:**
- `.parent()` : Returns `CherrySelection`

```javascript
const parents = $('p').parent();
```

### .children()

Gets the children elements of all matched elements, returning them as a new `CherrySelection`.

**Signature:**
- `.children()` : Returns `CherrySelection`

```javascript
const children = $('div').children();
```

### .find()

Finds descendant elements matching the provided CSS selector.

**Signature:**
- `.find(selector: string)` : Returns `CherrySelection`

```javascript
const links = $('div').find('a');
```

### .each()

Iterates over the matched native `Element` objects, allowing you to run custom JavaScript on each node.

**Signature:**
- `.each(fn: (index: number, element: Element) => void)` : Returns `this`

```javascript
$('p').each((index, element) => {
  console.log(`Paragraph ${index}:`, element.text());
});
```

### .map()

Maps over the matched elements and returns a native JavaScript array of the results.

**Signature:**
- `.map<T>(fn: (index: number, element: Element) => T)` : Returns `T[]`

```javascript
const texts = $('p').map((index, el) => el.text());
console.log(texts); // ["Hello", "World"]
```

### .length

A property that returns the total number of elements currently in the selection. Array-like indexing is also supported.

```javascript
const count = $('p').length;

// Accessing the first native Element directly
const firstNode = $('p')[0]; 
```

---

## Streaming API

The Streaming API leverages native Node.js `Writable` streams to process HTML as it arrives, applying CSS selectors dynamically. This avoids loading massive HTML files into RAM.

### Streaming Setup

Initialize the stream with a list of selectors to track.

```javascript
const { createStream } = require('cherry-html/stream');
const fs = require('fs');

// Initialize with a list of selectors to track
const stream = createStream({
  selectors: ['h1', '.article-body']
});

// Pipe a large file into the parser
fs.createReadStream('large-file.html').pipe(stream);
```

### Streaming Events

The stream emits standard Node.js stream events, alongside two custom events when parsing completes:

- **`selectors` event**: Fired when the stream finishes. Provides a map of the registered selectors to `CherrySelection` instances containing the matched elements.
  
  ```javascript
  stream.on('selectors', (results) => {
    // results is of type Record<string, CherrySelection>
    const h1s = results['h1'];
    console.log(`Found ${h1s.length} H1 tags.`);
  });
  ```

- **`document` event**: Fired when the stream finishes. Provides the fully parsed native `Document` object.
  
  ```javascript
  stream.on('document', (doc) => {
    // You can query the native Document directly here
    const links = doc.querySelectorAll('a');
  });
  ```

---

## Native API

The native API provides direct bindings to the Rust `napi-rs` backend. It lacks the batching optimizations of the Cheerio wrapper but provides raw access to the underlying engine and individual node IDs.

### Native Initialization

Use the raw `parse` function to return a native Document tree.

```javascript
const { parse } = require('cherry-html');

// Parses HTML and returns a Document
const document = parse('<main>Content</main>');
```

### Document Class

Represents the parsed HTML document tree directly from Rust.

- **`.querySelectorAll(selector: string)`** *(Returns `Array<Element>`)*: Finds elements matching the selector.
- **`.getElementById(id: number)`** *(Returns `Element | null`)*: Fetches an element by its internal Node ID.
- **Batch methods**: The `Document` exposes many low-level batch operation methods (e.g., `.batchSetText(ids, text)`, `.batchRemove(ids)`) which are utilized internally by `CherrySelection`.

### Element Class

Represents a single DOM node within the native tree.

- **`.nodeId`** *(Returns `number`)*: The internal unique Node ID utilized by Rust.
- **`.text()` / `.setText(text: string)`**: Get or set text content.
- **`.html()` / `.setHtml(html: string)`**: Get or set HTML content.
- **`.attr(name: string)` / `.setAttr(name, value)` / `.removeAttr(name)`**: Manage attributes.
- **`.addClass(name: string)` / `.removeClass(name: string)`**: Manage classes.
- **`.append(html: string)` / `.prepend(html: string)`**: Inject HTML into the element.
- **`.remove()`**: Delete this element from the DOM tree.
- **`.parent()`** *(Returns `Element | null`)*: Gets the parent element.
- **`.children()`** *(Returns `Array<Element>`)*: Gets the direct child elements.
- **`.querySelectorAll(selector: string)`** *(Returns `Array<Element>`)*: Queries descendants of this element.

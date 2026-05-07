(function (root) {
  const NS = root.LangApp = root.LangApp || {};

  // el(tag, props, children?)
  // - props: { className, textContent, dataset:{}, attrs:{}, on:{ click: fn } }
  // - children: 배열 of (Element|string|null|undefined). 문자열은 textNode로.
  function el(tag, props, children) {
    const node = document.createElement(tag);
    props = props || {};
    if (props.className) node.className = props.className;
    if (props.textContent != null) node.textContent = props.textContent;
    if (props.id) node.id = props.id;
    if (props.href != null) node.setAttribute('href', props.href);
    if (props.dataset) {
      for (const k in props.dataset) node.dataset[k] = props.dataset[k];
    }
    if (props.attrs) {
      for (const k in props.attrs) node.setAttribute(k, props.attrs[k]);
    }
    if (props.on) {
      for (const evt in props.on) node.addEventListener(evt, props.on[evt]);
    }
    if (children) {
      children.forEach(c => {
        if (c == null) return;
        if (typeof c === 'string') node.appendChild(document.createTextNode(c));
        else node.appendChild(c);
      });
    }
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  NS.dom = { el, clear };
})(window);

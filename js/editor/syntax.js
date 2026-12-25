function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function tokenize(code, rules) {
  let result = '';
  let index = 0;

  while (index < code.length) {
    let matched = false;

    for (const rule of rules) {
      rule.regex.lastIndex = index;
      const match = rule.regex.exec(code);

      if (match && match.index === index) {
        const text = escapeHTML(match[0]);
        if (rule.type) {
          result += `<span class="tok-${rule.type}">${text}</span>`;
        } else {
          result += text;
        }
        index += match[0].length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      result += escapeHTML(code[index]);
      index++;
    }
  }

  return result;
}

const JS_RULES = [
  { type: 'comment', regex: /\/\/[^\n]*|\/\*[\s\S]*?\*\//y },
  { type: 'string', regex: /`(?:\\[\s\S]|[^\\`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y },
  {
    type: 'keyword',
    regex: /\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|super|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|this|void|delete|yield|static|get|set)\b/y
  },
  { type: 'number', regex: /\b(?:true|false|null|undefined|NaN|Infinity|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/y },
  { type: 'type', regex: /\b(?:Array|Object|String|Number|Boolean|Promise|Map|Set|Date|Math|JSON|RegExp|Error|console|window|document|navigator|localStorage|indexedDB|fetch)\b/y },
  { type: 'function', regex: /\b[a-zA-Z_$][\w$]*(?=\s*\()/y },
  { type: 'operator', regex: /===|!==|==|!=|<=|>=|=>|\?\?|\?\.|&&|\|\||[=+\-*/%<>!&|?:]+/y },
  { type: 'punct', regex: /[{}()[\].,;]/y }
];

const CSS_RULES = [
  { type: 'comment', regex: /\/\*[\s\S]*?\*\//y },
  { type: 'string', regex: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y },
  { type: 'keyword', regex: /@[a-zA-Z-]+|!important/y },
  { type: 'number', regex: /#[0-9a-fA-F]{3,8}\b|\b-?\d+(?:\.\d+)?(?:px|rem|em|vh|vw|dvh|dvw|%|ms|s|deg|fr|ch)?\b/y },
  { type: 'function', regex: /\b(?:var|calc|rgb|rgba|hsl|hsla|linear-gradient|radial-gradient|clamp|min|max|blur|saturate|translate3d|translateX|translateY|scale|cubic-bezier|env)\b(?=\s*\()/y },
  { type: 'type', regex: /--[a-zA-Z0-9_-]+/y },
  { type: 'attr', regex: /[a-zA-Z-]+(?=\s*:)/y },
  { type: 'tag', regex: /::?[a-zA-Z-]+|[.#]?[a-zA-Z_-][\w-]*(?=\s*[{,])/y },
  { type: 'punct', regex: /[{}():;,>~+*]/y }
];

const HTML_RULES = [
  { type: 'comment', regex: /<!--[\s\S]*?-->/y },
  { type: 'keyword', regex: /<!DOCTYPE\s+html>/iy },
  { type: 'string', regex: /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y },
  { type: 'tag', regex: /<\/?[a-zA-Z][\w-]*/y },
  { type: 'tag', regex: /\/?>/y },
  { type: 'attr', regex: /\b[a-zA-Z_:][\w.:-]*(?=\s*=)/y },
  { type: 'type', regex: /&[a-zA-Z0-9#]+;/y },
  { type: 'operator', regex: /=/y }
];

const JSON_RULES = [
  { type: 'attr', regex: /"(?:\\.|[^"\\])*"(?=\s*:)/y },
  { type: 'string', regex: /"(?:\\.|[^"\\])*"/y },
  { type: 'number', regex: /\b(?:true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/y },
  { type: 'punct', regex: /[{}[\]:,]/y }
];

const MD_RULES = [
  { type: 'comment', regex: /<!--[\s\S]*?-->/y },
  { type: 'keyword', regex: /^#{1,6}[^\n]*/my },
  { type: 'string', regex: /```[\s\S]*?```|`[^`\n]+`/y },
  { type: 'tag', regex: /\*\*[^*\n]+\*\*|__[^_\n]+__/y },
  { type: 'type', regex: /\*[^*\n]+\*|_[^_\n]+_/y },
  { type: 'attr', regex: /\[[^\]]+\]\([^)]+\)/y },
  { type: 'punct', regex: /^[-*+]\s|^\d+\.\s|^>\s/my }
];

export function highlightCode(code = '', lang = 'text') {
  switch (lang) {
    case 'js':
      return tokenize(code, JS_RULES);
    case 'css':
      return tokenize(code, CSS_RULES);
    case 'html':
      return tokenize(code, HTML_RULES);
    case 'json':
      return tokenize(code, JSON_RULES);
    case 'md':
      return tokenize(code, MD_RULES);
    default:
      return escapeHTML(code);
  }
}

export function getSupportedLanguages() {
  return ['html', 'css', 'js', 'json', 'md', 'text'];
}

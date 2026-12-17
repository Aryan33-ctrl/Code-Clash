/**
 * LeetCode-style starter code generator & backend driver wrapper.
 * Wraps user-written Solution classes/functions into complete runnable programs
 * so they execute seamlessly on OnlineCompiler.io (or any stdin/stdout runner)
 * without forcing students to write boilerplate I/O parsers.
 */

const TYPE_MAP = {
  python: {
    int: 'int',
    long: 'int',
    double: 'float',
    bool: 'bool',
    string: 'str',
    'int[]': 'List[int]',
    'long[]': 'List[int]',
    'double[]': 'List[float]',
    'bool[]': 'List[bool]',
    'string[]': 'List[str]',
    'int[][]': 'List[List[int]]',
    'string[][]': 'List[List[str]]',
    ListNode: 'Optional[ListNode]',
    TreeNode: 'Optional[TreeNode]',
    void: 'None',
  },
  javascript: {
    int: 'number',
    long: 'number',
    double: 'number',
    bool: 'boolean',
    string: 'string',
    'int[]': 'number[]',
    'long[]': 'number[]',
    'double[]': 'number[]',
    'bool[]': 'boolean[]',
    'string[]': 'string[]',
    'int[][]': 'number[][]',
    'string[][]': 'string[][]',
    ListNode: 'ListNode | null',
    TreeNode: 'TreeNode | null',
    void: 'void',
  },
  cpp: {
    int: 'int',
    long: 'long long',
    double: 'double',
    bool: 'bool',
    string: 'string',
    'int[]': 'vector<int>',
    'long[]': 'vector<long long>',
    'double[]': 'vector<double>',
    'bool[]': 'vector<bool>',
    'string[]': 'vector<string>',
    'int[][]': 'vector<vector<int>>',
    'string[][]': 'vector<vector<string>>',
    ListNode: 'ListNode*',
    TreeNode: 'TreeNode*',
    void: 'void',
  },
  java: {
    int: 'int',
    long: 'long',
    double: 'double',
    bool: 'boolean',
    string: 'String',
    'int[]': 'int[]',
    'long[]': 'long[]',
    'double[]': 'double[]',
    'bool[]': 'boolean[]',
    'string[]': 'String[]',
    'int[][]': 'int[][]',
    'string[][]': 'String[][]',
    ListNode: 'ListNode',
    TreeNode: 'TreeNode',
    void: 'void',
  },
};

export const STDIO_STARTER_CODE = {
  python:
    '# Read from stdin, write to stdout\nimport sys\n\ndef solve():\n    data = sys.stdin.read().split()\n    if not data:\n        return\n    # Write your solution here\n\nif __name__ == "__main__":\n    solve()\n',
  javascript:
    '// Read from stdin, write to stdout\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim().split(/\\s+/);\n\nfunction solve() {\n  // Write your solution here\n}\n\nsolve();\n',
  cpp:
    '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \n    return 0;\n}\n',
  java:
    'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n\n    }\n}\n',
};

function cppParamType(type) {
  const t = TYPE_MAP.cpp[type] || 'int';
  if (['string', 'int[]', 'long[]', 'double[]', 'bool[]', 'string[]', 'int[][]', 'string[][]'].includes(type)) {
    return `${t}&`;
  }
  return t;
}

/**
 * Generate LeetCode-style starter code for all 4 languages from a functionSignature.
 * @param {{ name: string, params: Array<{name: string, type: string}>, returnType: string, className?: string }} sig
 */
export function generateStarterCode(sig) {
  if (!sig || !sig.name) {
    return { ...STDIO_STARTER_CODE };
  }

  const className = sig.className || 'Solution';
  const params = sig.params || [];
  const ret = sig.returnType || 'int';
  const usesList = params.some((p) => p.type === 'ListNode') || ret === 'ListNode';
  const usesTree = params.some((p) => p.type === 'TreeNode') || ret === 'TreeNode';

  // Python
  const pyComment = [
    usesList ? '# class ListNode:\n#     def __init__(self, val=0, next=None):\n#         self.val = val\n#         self.next = next\n' : '',
    usesTree ? '# class TreeNode:\n#     def __init__(self, val=0, left=None, right=None):\n#         self.val = val\n#         self.left = left\n#         self.right = right\n' : '',
  ]
    .filter(Boolean)
    .join('');
  const pyParams = params
    .map((p) => `${p.name}: ${TYPE_MAP.python[p.type] || 'Any'}`)
    .join(', ');
  const pyRet = TYPE_MAP.python[ret] || 'Any';
  const python = `${pyComment}class ${className}:\n    def ${sig.name}(self${pyParams ? `, ${pyParams}` : ''}) -> ${pyRet}:\n        pass\n`;

  // JavaScript
  const jsComment = [
    usesList ? '// function ListNode(val, next) { this.val = (val===undefined ? 0 : val); this.next = (next===undefined ? null : next); }\n' : '',
    usesTree ? '// function TreeNode(val, left, right) { this.val = (val===undefined ? 0 : val); this.left = (left===undefined ? null : left); this.right = (right===undefined ? null : right); }\n' : '',
  ]
    .filter(Boolean)
    .join('');
  const jsDocParams = params
    .map((p) => ` * @param {${TYPE_MAP.javascript[p.type] || 'any'}} ${p.name}`)
    .join('\n');
  const jsParams = params.map((p) => p.name).join(', ');
  const jsRet = TYPE_MAP.javascript[ret] || 'any';
  const javascript = `${jsComment}/**\n${jsDocParams ? `${jsDocParams}\n` : ''} * @return {${jsRet}}\n */\nvar ${sig.name} = function(${jsParams}) {\n    \n};\n`;

  // C++
  const cppComment = [
    usesList ? '// struct ListNode { int val; ListNode *next; ListNode(int x) : val(x), next(nullptr) {} };\n' : '',
    usesTree ? '// struct TreeNode { int val; TreeNode *left; TreeNode *right; TreeNode(int x) : val(x), left(nullptr), right(nullptr) {} };\n' : '',
  ]
    .filter(Boolean)
    .join('');
  const cppParams = params.map((p) => `${cppParamType(p.type)} ${p.name}`).join(', ');
  const cppRet = TYPE_MAP.cpp[ret] || 'int';
  const cpp = `${cppComment}class ${className} {\npublic:\n    ${cppRet} ${sig.name}(${cppParams}) {\n        \n    }\n};\n`;

  // Java
  const javaComment = [
    usesList ? '// public class ListNode { int val; ListNode next; ListNode(int val) { this.val = val; } }\n' : '',
    usesTree ? '// public class TreeNode { int val; TreeNode left; TreeNode right; TreeNode(int val) { this.val = val; } }\n' : '',
  ]
    .filter(Boolean)
    .join('');
  const javaParams = params.map((p) => `${TYPE_MAP.java[p.type] || 'int'} ${p.name}`).join(', ');
  const javaRet = TYPE_MAP.java[ret] || 'int';
  const java = `${javaComment}public class ${className} {\n    public ${javaRet} ${sig.name}(${javaParams}) {\n        \n    }\n}\n`;

  return { python, javascript, cpp, java };
}

/**
 * Wrap user source code with backend driver code when executionMode === 'function'.
 * Passes through unchanged for 'stdio'.
 */
export function wrapSourceForExecution({ sourceCode, language, problem }) {
  if (!problem || problem.executionMode !== 'function' || !problem.functionSignature?.name) {
    return sourceCode;
  }

  const sig = problem.functionSignature;
  switch (language) {
    case 'python':
      return wrapPython(sourceCode, sig);
    case 'javascript':
      return wrapJavaScript(sourceCode, sig);
    case 'cpp':
      return wrapCpp(sourceCode, sig);
    case 'java':
      return wrapJava(sourceCode, sig);
    default:
      return sourceCode;
  }
}

function wrapPython(userCode, sig) {
  const className = sig.className || 'Solution';
  const params = sig.params || [];
  const ret = sig.returnType || 'int';

  const header = `from typing import List, Optional, Dict, Set, Tuple, Any
import sys, json, math, collections, heapq, bisect, itertools, functools
from collections import deque, defaultdict, Counter

class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
`;

  const footer = `
def _cc_to_listnode(arr):
    if not arr:
        return None
    dummy = ListNode(0)
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next

def _cc_from_listnode(head):
    out = []
    seen = set()
    while head is not None and id(head) not in seen:
        seen.add(id(head))
        out.append(head.val)
        head = head.next
    return out

def _cc_to_treenode(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def _cc_from_treenode(root):
    if not root:
        return []
    out = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node is None:
            out.append(None)
        else:
            out.append(node.val)
            q.append(node.left)
            q.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out

def _cc_parse(raw, typ):
    if typ == "string":
        if len(raw) >= 2 and raw.startswith('"') and raw.endswith('"'):
            try:
                return json.loads(raw)
            except Exception:
                return raw
        return raw
    if raw == "":
        return [] if "[]" in typ or typ in ("ListNode", "TreeNode") else 0
    val = json.loads(raw)
    if typ == "ListNode":
        return _cc_to_listnode(val)
    if typ == "TreeNode":
        return _cc_to_treenode(val)
    if typ == "bool":
        return bool(val)
    return val

def _cc_format(val, typ):
    if typ == "bool":
        return "true" if val else "false"
    if typ == "string":
        return "" if val is None else str(val)
    if typ == "ListNode":
        return json.dumps(_cc_from_listnode(val), separators=(",", ":"))
    if typ == "TreeNode":
        return json.dumps(_cc_from_treenode(val), separators=(",", ":"))
    if "[]" in typ:
        return json.dumps(val, separators=(",", ":"))
    if typ == "double":
        return repr(val)
    return str(val)

if __name__ == "__main__":
    _raw_lines = sys.stdin.read().splitlines()
    _types = ${JSON.stringify(params.map((p) => p.type))}
    _args = [_cc_parse(_raw_lines[i] if i < len(_raw_lines) else "", _types[i]) for i in range(len(_types))]
    _sol = ${className}()
    _res = _sol.${sig.name}(*_args)
    _ret_type = ${JSON.stringify(ret)}
    if _ret_type == "void":
        _res = _args[0] if _args else None
        _ret_type = _types[0] if _types else "int"
    sys.stdout.write(_cc_format(_res, _ret_type))
`;

  return `${header}\n${userCode}\n${footer}`;
}

function wrapJavaScript(userCode, sig) {
  const params = sig.params || [];
  const ret = sig.returnType || 'int';

  const header = `function ListNode(val, next) {
  this.val = val === undefined ? 0 : val;
  this.next = next === undefined ? null : next;
}
function TreeNode(val, left, right) {
  this.val = val === undefined ? 0 : val;
  this.left = left === undefined ? null : left;
  this.right = right === undefined ? null : right;
}
`;

  const footer = `
function _ccToListNode(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const dummy = new ListNode(0);
  let cur = dummy;
  for (const v of arr) { cur.next = new ListNode(v); cur = cur.next; }
  return dummy.next;
}
function _ccFromListNode(head) {
  const out = [];
  const seen = new Set();
  while (head && !seen.has(head)) { seen.add(head); out.push(head.val); head = head.next; }
  return out;
}
function _ccToTreeNode(arr) {
  if (!Array.isArray(arr) || arr.length === 0 || arr[0] === null) return null;
  const root = new TreeNode(arr[0]);
  const q = [root];
  let i = 1;
  while (q.length && i < arr.length) {
    const node = q.shift();
    if (i < arr.length && arr[i] !== null) { node.left = new TreeNode(arr[i]); q.push(node.left); }
    i++;
    if (i < arr.length && arr[i] !== null) { node.right = new TreeNode(arr[i]); q.push(node.right); }
    i++;
  }
  return root;
}
function _ccFromTreeNode(root) {
  if (!root) return [];
  const out = [];
  const q = [root];
  while (q.length) {
    const node = q.shift();
    if (!node) { out.push(null); }
    else { out.push(node.val); q.push(node.left ?? null); q.push(node.right ?? null); }
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}
function _ccParse(raw, typ) {
  if (typ === "string") {
    if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
      try { return JSON.parse(raw); } catch { return raw; }
    }
    return raw;
  }
  if (raw === "") return (typ.includes("[]") || typ === "ListNode" || typ === "TreeNode") ? [] : 0;
  const val = JSON.parse(raw);
  if (typ === "ListNode") return _ccToListNode(val);
  if (typ === "TreeNode") return _ccToTreeNode(val);
  if (typ === "bool") return Boolean(val);
  return val;
}
function _ccFormat(val, typ) {
  if (typ === "bool") return val ? "true" : "false";
  if (typ === "string") return val == null ? "" : String(val);
  if (typ === "ListNode") return JSON.stringify(_ccFromListNode(val));
  if (typ === "TreeNode") return JSON.stringify(_ccFromTreeNode(val));
  if (typ.includes("[]")) return JSON.stringify(val);
  return String(val);
}
(function() {
  const fs = require("fs");
  const raw = fs.readFileSync(0, "utf8");
  const lines = raw.length ? raw.replace(/\\r\\n/g, "\\n").split("\\n") : [];
  const types = ${JSON.stringify(params.map((p) => p.type))};
  const args = types.map((t, i) => _ccParse(lines[i] !== undefined ? lines[i] : "", t));
  let res = ${sig.name}(...args);
  let retType = ${JSON.stringify(ret)};
  if (retType === "void") {
    res = args[0];
    retType = types[0] || "int";
  }
  process.stdout.write(_ccFormat(res, retType));
})();
`;

  return `${header}\n${userCode}\n${footer}`;
}

function wrapCpp(userCode, sig) {
  const className = sig.className || 'Solution';
  const params = sig.params || [];
  const ret = sig.returnType || 'int';

  const header = `#include <bits/stdc++.h>
using namespace std;

struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};
`;

  const cppParsers = `
namespace _cc {
static string trim(const string& s) {
    size_t a = s.find_first_not_of(" \\t\\r\\n");
    if (a == string::npos) return "";
    size_t b = s.find_last_not_of(" \\t\\r\\n");
    return s.substr(a, b - a + 1);
}
static vector<string> splitTop(const string& inner) {
    vector<string> res;
    int depth = 0; bool inStr = false; bool esc = false;
    string cur;
    for (char c : inner) {
        if (esc) { cur += c; esc = false; continue; }
        if (c == '\\\\' && inStr) { cur += c; esc = true; continue; }
        if (c == '"') inStr = !inStr;
        if (!inStr) {
            if (c == '[' || c == '{') depth++;
            else if (c == ']' || c == '}') depth--;
            else if (c == ',' && depth == 0) {
                res.push_back(trim(cur)); cur.clear(); continue;
            }
        }
        cur += c;
    }
    if (!trim(cur).empty()) res.push_back(trim(cur));
    return res;
}
static string stripBrackets(const string& s) {
    string t = trim(s);
    if (t.size() >= 2 && t.front() == '[' && t.back() == ']') return t.substr(1, t.size() - 2);
    return t;
}
static int parseInt(const string& s) { string t = trim(s); return t.empty() ? 0 : stoi(t); }
static long long parseLong(const string& s) { string t = trim(s); return t.empty() ? 0LL : stoll(t); }
static double parseDouble(const string& s) { string t = trim(s); return t.empty() ? 0.0 : stod(t); }
static bool parseBool(const string& s) { string t = trim(s); return t == "true" || t == "1"; }
static string parseString(const string& s) {
    if (s.size() >= 2 && s.front() == '"' && s.back() == '"') {
        string out;
        for (size_t i = 1; i + 1 < s.size(); ++i) {
            if (s[i] == '\\\\' && i + 1 < s.size() - 1) {
                char nxt = s[++i];
                if (nxt == 'n') out += '\\n';
                else if (nxt == 't') out += '\\t';
                else out += nxt;
            } else out += s[i];
        }
        return out;
    }
    return s;
}
static vector<int> parseIntArr(const string& s) {
    vector<int> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) if (!tok.empty()) out.push_back(stoi(tok));
    return out;
}
static vector<long long> parseLongArr(const string& s) {
    vector<long long> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) if (!tok.empty()) out.push_back(stoll(tok));
    return out;
}
static vector<double> parseDoubleArr(const string& s) {
    vector<double> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) if (!tok.empty()) out.push_back(stod(tok));
    return out;
}
static vector<bool> parseBoolArr(const string& s) {
    vector<bool> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) if (!tok.empty()) out.push_back(parseBool(tok));
    return out;
}
static vector<string> parseStrArr(const string& s) {
    vector<string> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) out.push_back(parseString(tok));
    return out;
}
static vector<vector<int>> parseInt2D(const string& s) {
    vector<vector<int>> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) out.push_back(parseIntArr(tok));
    return out;
}
static vector<vector<string>> parseStr2D(const string& s) {
    vector<vector<string>> out; string inner = stripBrackets(s);
    for (auto& tok : splitTop(inner)) out.push_back(parseStrArr(tok));
    return out;
}
static ListNode* parseListNode(const string& s) {
    auto arr = parseIntArr(s); ListNode dummy(0); ListNode* cur = &dummy;
    for (int v : arr) { cur->next = new ListNode(v); cur = cur->next; }
    return dummy.next;
}
static TreeNode* parseTreeNode(const string& s) {
    string inner = stripBrackets(s); auto toks = splitTop(inner);
    if (toks.empty() || toks[0] == "null") return nullptr;
    TreeNode* root = new TreeNode(stoi(toks[0]));
    queue<TreeNode*> q; q.push(root); size_t i = 1;
    while (!q.empty() && i < toks.size()) {
        TreeNode* n = q.front(); q.pop();
        if (i < toks.size() && toks[i] != "null") { n->left = new TreeNode(stoi(toks[i])); q.push(n->left); }
        i++;
        if (i < toks.size() && toks[i] != "null") { n->right = new TreeNode(stoi(toks[i])); q.push(n->right); }
        i++;
    }
    return root;
}
static string escStr(const string& s) {
    string out = "\\"";
    for (char c : s) {
        if (c == '"' || c == '\\\\') out += '\\\\';
        out += c;
    }
    out += "\\"";
    return out;
}
static string fmt(int v) { return to_string(v); }
static string fmt(long long v) { return to_string(v); }
static string fmt(double v) { ostringstream oss; oss << v; return oss.str(); }
static string fmt(bool v) { return v ? "true" : "false"; }
static string fmt(const string& v) { return v; }
static string fmt(const vector<int>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += to_string(v[i]); } return s + "]";
}
static string fmt(const vector<long long>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += to_string(v[i]); } return s + "]";
}
static string fmt(const vector<double>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += fmt(v[i]); } return s + "]";
}
static string fmt(const vector<bool>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += (v[i] ? "true" : "false"); } return s + "]";
}
static string fmt(const vector<string>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += escStr(v[i]); } return s + "]";
}
static string fmt(const vector<vector<int>>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += fmt(v[i]); } return s + "]";
}
static string fmt(const vector<vector<string>>& v) {
    string s = "["; for (size_t i = 0; i < v.size(); ++i) { if (i) s += ","; s += fmt(v[i]); } return s + "]";
}
static string fmt(ListNode* h) {
    vector<int> v; unordered_set<ListNode*> seen;
    while (h && !seen.count(h)) { seen.insert(h); v.push_back(h->val); h = h->next; }
    return fmt(v);
}
static string fmt(TreeNode* root) {
    if (!root) return "[]";
    vector<string> vals; queue<TreeNode*> q; q.push(root);
    while (!q.empty()) {
        TreeNode* n = q.front(); q.pop();
        if (!n) vals.push_back("null");
        else { vals.push_back(to_string(n->val)); q.push(n->left); q.push(n->right); }
    }
    while (!vals.empty() && vals.back() == "null") vals.pop_back();
    string s = "["; for (size_t i = 0; i < vals.size(); ++i) { if (i) s += ","; s += vals[i]; } return s + "]";
}
} // namespace _cc
`;

  const parseFn = (type) => {
    const map = {
      int: '_cc::parseInt',
      long: '_cc::parseLong',
      double: '_cc::parseDouble',
      bool: '_cc::parseBool',
      string: '_cc::parseString',
      'int[]': '_cc::parseIntArr',
      'long[]': '_cc::parseLongArr',
      'double[]': '_cc::parseDoubleArr',
      'bool[]': '_cc::parseBoolArr',
      'string[]': '_cc::parseStrArr',
      'int[][]': '_cc::parseInt2D',
      'string[][]': '_cc::parseStr2D',
      ListNode: '_cc::parseListNode',
      TreeNode: '_cc::parseTreeNode',
    };
    return map[type] || '_cc::parseInt';
  };

  const argDecl = params
    .map((p, i) => `    auto _arg${i} = ${parseFn(p.type)}(_lines.size() > ${i} ? _lines[${i}] : "");`)
    .join('\n');
  const argNames = params.map((_, i) => `_arg${i}`).join(', ');
  const callLine =
    ret === 'void'
      ? `    _sol.${sig.name}(${argNames});\n    cout << _cc::fmt(_arg0);`
      : `    auto _res = _sol.${sig.name}(${argNames});\n    cout << _cc::fmt(_res);`;

  const mainFn = `
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    vector<string> _lines;
    string _line;
    while (getline(cin, _line)) {
        if (!_line.empty() && _line.back() == '\\r') _line.pop_back();
        _lines.push_back(_line);
    }
${argDecl}
    ${className} _sol;
${callLine}
    return 0;
}
`;

  return `${header}\n${userCode}\n${cppParsers}\n${mainFn}`;
}

function wrapJava(userCode, sig) {
  const className = sig.className || 'Solution';
  const params = sig.params || [];
  const ret = sig.returnType || 'int';

  // Hoist any user import statements above helper classes and ensure only Main is public
  const userImports = [];
  const codeWithoutImports = userCode
    .split(/\r?\n/)
    .filter((line) => {
      if (/^\s*import\s+[\w.*]+\s*;\s*$/.test(line)) {
        userImports.push(line.trim());
        return false;
      }
      if (/^\s*package\s+[\w.]+\s*;\s*$/.test(line)) {
        return false;
      }
      return true;
    })
    .join('\n');
  const sanitizedUserCode = codeWithoutImports.replace(/public\s+class\s+/g, 'class ');

  const header = `import java.util.*;
import java.io.*;
import java.math.*;
${userImports.join('\n')}

class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}

class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
`;

  const javaParseExpr = (type, idx) => {
    const lineExpr = `(_lines.size() > ${idx} ? _lines.get(${idx}) : "")`;
    switch (type) {
      case 'int': return `_CC.parseInt(${lineExpr})`;
      case 'long': return `_CC.parseLong(${lineExpr})`;
      case 'double': return `_CC.parseDouble(${lineExpr})`;
      case 'bool': return `_CC.parseBool(${lineExpr})`;
      case 'string': return `_CC.parseString(${lineExpr})`;
      case 'int[]': return `_CC.parseIntArr(${lineExpr})`;
      case 'long[]': return `_CC.parseLongArr(${lineExpr})`;
      case 'double[]': return `_CC.parseDoubleArr(${lineExpr})`;
      case 'bool[]': return `_CC.parseBoolArr(${lineExpr})`;
      case 'string[]': return `_CC.parseStrArr(${lineExpr})`;
      case 'int[][]': return `_CC.parseInt2D(${lineExpr})`;
      case 'string[][]': return `_CC.parseStr2D(${lineExpr})`;
      case 'ListNode': return `_CC.parseListNode(${lineExpr})`;
      case 'TreeNode': return `_CC.parseTreeNode(${lineExpr})`;
      default: return `_CC.parseInt(${lineExpr})`;
    }
  };

  const argDecl = params
    .map((p, i) => `        ${TYPE_MAP.java[p.type] || 'int'} _arg${i} = ${javaParseExpr(p.type, i)};`)
    .join('\n');
  const argNames = params.map((_, i) => `_arg${i}`).join(', ');
  const retJavaType = TYPE_MAP.java[ret] || 'int';
  const callLine =
    ret === 'void'
      ? `        _sol.${sig.name}(${argNames});\n        System.out.print(_CC.fmt(_arg0));`
      : `        ${retJavaType} _res = _sol.${sig.name}(${argNames});\n        System.out.print(_CC.fmt(_res));`;

  const driver = `
class _CC {
    static List<String> splitTop(String inner) {
        List<String> res = new ArrayList<>();
        int depth = 0; boolean inStr = false; boolean esc = false;
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i < inner.length(); i++) {
            char c = inner.charAt(i);
            if (esc) { cur.append(c); esc = false; continue; }
            if (c == '\\\\' && inStr) { cur.append(c); esc = true; continue; }
            if (c == '"') inStr = !inStr;
            if (!inStr) {
                if (c == '[' || c == '{') depth++;
                else if (c == ']' || c == '}') depth--;
                else if (c == ',' && depth == 0) {
                    res.add(cur.toString().trim()); cur.setLength(0); continue;
                }
            }
            cur.append(c);
        }
        String last = cur.toString().trim();
        if (!last.isEmpty()) res.add(last);
        return res;
    }
    static String stripBrackets(String s) {
        String t = s.trim();
        if (t.length() >= 2 && t.charAt(0) == '[' && t.charAt(t.length() - 1) == ']') {
            return t.substring(1, t.length() - 1);
        }
        return t;
    }
    static int parseInt(String s) { String t = s.trim(); return t.isEmpty() ? 0 : Integer.parseInt(t); }
    static long parseLong(String s) { String t = s.trim(); return t.isEmpty() ? 0L : Long.parseLong(t); }
    static double parseDouble(String s) { String t = s.trim(); return t.isEmpty() ? 0.0 : Double.parseDouble(t); }
    static boolean parseBool(String s) { String t = s.trim(); return "true".equals(t) || "1".equals(t); }
    static String parseString(String s) {
        if (s.length() >= 2 && s.charAt(0) == '"' && s.charAt(s.length() - 1) == '"') {
            StringBuilder sb = new StringBuilder();
            for (int i = 1; i < s.length() - 1; i++) {
                char c = s.charAt(i);
                if (c == '\\\\' && i + 1 < s.length() - 1) {
                    char n = s.charAt(++i);
                    if (n == 'n') sb.append('\\n');
                    else if (n == 't') sb.append('\\t');
                    else sb.append(n);
                } else sb.append(c);
            }
            return sb.toString();
        }
        return s;
    }
    static int[] parseIntArr(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        int[] out = new int[toks.size()];
        for (int i = 0; i < toks.size(); i++) out[i] = Integer.parseInt(toks.get(i));
        return out;
    }
    static long[] parseLongArr(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        long[] out = new long[toks.size()];
        for (int i = 0; i < toks.size(); i++) out[i] = Long.parseLong(toks.get(i));
        return out;
    }
    static double[] parseDoubleArr(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        double[] out = new double[toks.size()];
        for (int i = 0; i < toks.size(); i++) out[i] = Double.parseDouble(toks.get(i));
        return out;
    }
    static boolean[] parseBoolArr(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        boolean[] out = new boolean[toks.size()];
        for (int i = 0; i < toks.size(); i++) out[i] = parseBool(toks.get(i));
        return out;
    }
    static String[] parseStrArr(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        String[] out = new String[toks.size()];
        for (int i = 0; i < toks.size(); i++) out[i] = parseString(toks.get(i));
        return out;
    }
    static int[][] parseInt2D(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        int[][] out = new int[toks.size()][];
        for (int i = 0; i < toks.size(); i++) out[i] = parseIntArr(toks.get(i));
        return out;
    }
    static String[][] parseStr2D(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        String[][] out = new String[toks.size()][];
        for (int i = 0; i < toks.size(); i++) out[i] = parseStrArr(toks.get(i));
        return out;
    }
    static ListNode parseListNode(String s) {
        int[] arr = parseIntArr(s);
        ListNode dummy = new ListNode(0), cur = dummy;
        for (int v : arr) { cur.next = new ListNode(v); cur = cur.next; }
        return dummy.next;
    }
    static TreeNode parseTreeNode(String s) {
        List<String> toks = splitTop(stripBrackets(s));
        if (toks.isEmpty() || "null".equals(toks.get(0))) return null;
        TreeNode root = new TreeNode(Integer.parseInt(toks.get(0)));
        Queue<TreeNode> q = new ArrayDeque<>(); q.add(root);
        int i = 1;
        while (!q.isEmpty() && i < toks.size()) {
            TreeNode n = q.poll();
            if (i < toks.size() && !"null".equals(toks.get(i))) { n.left = new TreeNode(Integer.parseInt(toks.get(i))); q.add(n.left); }
            i++;
            if (i < toks.size() && !"null".equals(toks.get(i))) { n.right = new TreeNode(Integer.parseInt(toks.get(i))); q.add(n.right); }
            i++;
        }
        return root;
    }
    static String esc(String s) {
        StringBuilder sb = new StringBuilder("\\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\\\') sb.append('\\\\');
            sb.append(c);
        }
        sb.append('"');
        return sb.toString();
    }
    static String fmt(int v) { return String.valueOf(v); }
    static String fmt(long v) { return String.valueOf(v); }
    static String fmt(double v) { return String.valueOf(v); }
    static String fmt(boolean v) { return v ? "true" : "false"; }
    static String fmt(String v) { return v == null ? "" : v; }
    static String fmt(int[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String fmt(long[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String fmt(double[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i]); }
        return sb.append("]").toString();
    }
    static String fmt(boolean[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(v[i] ? "true" : "false"); }
        return sb.append("]").toString();
    }
    static String fmt(String[] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(esc(v[i])); }
        return sb.append("]").toString();
    }
    static String fmt(int[][] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(fmt(v[i])); }
        return sb.append("]").toString();
    }
    static String fmt(String[][] v) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < v.length; i++) { if (i > 0) sb.append(","); sb.append(fmt(v[i])); }
        return sb.append("]").toString();
    }
    static String fmt(ListNode h) {
        List<Integer> vals = new ArrayList<>();
        Set<ListNode> seen = new HashSet<>();
        while (h != null && seen.add(h)) { vals.add(h.val); h = h.next; }
        int[] arr = new int[vals.size()];
        for (int i = 0; i < vals.size(); i++) arr[i] = vals.get(i);
        return fmt(arr);
    }
    static String fmt(TreeNode root) {
        if (root == null) return "[]";
        List<String> vals = new ArrayList<>();
        Queue<TreeNode> q = new LinkedList<>();
        q.add(root);
        while (!q.isEmpty()) {
            TreeNode n = q.poll();
            if (n == null) vals.add("null");
            else { vals.add(String.valueOf(n.val)); q.add(n.left); q.add(n.right); }
        }
        while (!vals.isEmpty() && "null".equals(vals.get(vals.size() - 1))) vals.remove(vals.size() - 1);
        return "[" + String.join(",", vals) + "]";
    }
}

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        List<String> _lines = new ArrayList<>();
        String _line;
        while ((_line = br.readLine()) != null) _lines.add(_line);
${argDecl}
        ${className} _sol = new ${className}();
${callLine}
    }
}
`;

  return `${header}\n${sanitizedUserCode}\n${driver}`;
}

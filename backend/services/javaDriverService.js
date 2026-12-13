const javaExecutionMetadata = require("../seed/javaExecutionMetadata.json");

const SPECIAL_ADAPTER_ORDERS = new Set([161, 162, 163, 170, 178, 179, 322, 325, 344]);

function getMetadataBySheetOrder(sheetOrder) {
  if (!Number.isInteger(sheetOrder)) return null;
  return javaExecutionMetadata[String(sheetOrder)] || null;
}

function stripCommentsForCheck(code) {
  return String(code || "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*/g, "");
}

function hasStandaloneMain(code) {
  if (typeof code !== "string") return false;
  const uncommented = stripCommentsForCheck(code);
  const hasMainClass = /\bclass\s+Main\b/.test(uncommented);
  const hasMainMethod = /\bpublic\s+static\s+void\s+main\s*\(\s*String(\s*\[\s*\]|\s*\.\.\.)\s+\w+\s*\)/.test(uncommented)
    || /\bstatic\s+public\s+void\s+main\s*\(\s*String(\s*\[\s*\]|\s*\.\.\.)\s+\w+\s*\)/.test(uncommented);
  return hasMainClass && hasMainMethod;
}

function splitImportsAndBody(sourceCode, className = "Solution") {
  const imports = new Set([
    "import java.util.*;",
    "import java.io.*;",
  ]);
  const bodyLines = [];
  const lines = sourceCode.replace(/\r\n/g, "\n").split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^package\s+[\w.]+\s*;/.test(trimmed)) {
      continue;
    }
    if (/^import\s+(static\s+)?[\w.*]+\s*;/.test(trimmed)) {
      imports.add(trimmed);
      continue;
    }
    bodyLines.push(line);
  }

  let cleanedBody = bodyLines.join("\n").trim();
  // Remove leading `public` from the target class so it compiles inside Main.java
  const safeClass = String(className || "Solution").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const publicClassRegex = new RegExp(`\\bpublic\\s+(final\\s+|abstract\\s+)?class\\s+${safeClass}\\b`, "g");
  cleanedBody = cleanedBody.replace(publicClassRegex, "$1class " + (className || "Solution"));

  return {
    importsBlock: Array.from(imports).join("\n"),
    cleanedBody,
  };
}

function buildHelperDefinitions(helpers, userBody) {
  const blocks = [];
  const uncommented = stripCommentsForCheck(userBody);

  if (helpers.includes("ListNode") && !/\bclass\s+ListNode\b/.test(uncommented)) {
    blocks.push(`class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}`);
  }

  if (helpers.includes("TreeNode") && !/\bclass\s+TreeNode\b/.test(uncommented)) {
    blocks.push(`class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) {
        this.val = val;
        this.left = left;
        this.right = right;
    }
}`);
  }

  if (helpers.includes("Node_DLL") && !/\bclass\s+Node\b/.test(uncommented)) {
    blocks.push(`class Node {
    int val;
    Node prev;
    Node next;
    Node() {}
    Node(int val) { this.val = val; }
    Node(int val, Node prev, Node next) { this.val = val; this.prev = prev; this.next = next; }
}`);
  }

  if (helpers.includes("Node_Child") && !/\bclass\s+Node\b/.test(uncommented)) {
    blocks.push(`class Node {
    int val;
    Node next;
    Node child;
    Node() {}
    Node(int val) { this.val = val; }
    Node(int val, Node next, Node child) { this.val = val; this.next = next; this.child = child; }
}`);
  }

  if (helpers.includes("Node_Random") && !/\bclass\s+Node\b/.test(uncommented)) {
    blocks.push(`class Node {
    int val;
    Node next;
    Node random;
    Node(int val) { this.val = val; this.next = null; this.random = null; }
}`);
  }

  return blocks.join("\n\n");
}

function getDriverUtilClass(helpers) {
  const hasListNode = helpers.includes("ListNode");
  const hasTreeNode = helpers.includes("TreeNode");
  const hasNodeDll = helpers.includes("Node_DLL");
  const hasNodeChild = helpers.includes("Node_Child");
  const hasNodeRandom = helpers.includes("Node_Random");

  return `final class _DriverUtil {
    private final String src;
    private int pos = 0;

    private _DriverUtil(String src) {
        this.src = src == null ? "" : src;
    }

    static Object parseJson(String text) {
        _DriverUtil p = new _DriverUtil(text);
        p.skipWs();
        if (p.pos >= p.src.length()) return null;
        return p.readValue();
    }

    private void skipWs() {
        while (pos < src.length() && Character.isWhitespace(src.charAt(pos))) pos++;
    }

    private Object readValue() {
        skipWs();
        if (pos >= src.length()) throw new IllegalArgumentException("Unexpected end of JSON");
        char c = src.charAt(pos);
        if (c == '[') return readArray();
        if (c == '"') return readString();
        if (c == 't') { pos += 4; return Boolean.TRUE; }
        if (c == 'f') { pos += 5; return Boolean.FALSE; }
        if (c == 'n') { pos += 4; return null; }
        return readNumber();
    }

    private List<Object> readArray() {
        pos++; // skip '['
        List<Object> list = new ArrayList<>();
        skipWs();
        if (pos < src.length() && src.charAt(pos) == ']') {
            pos++;
            return list;
        }
        while (pos < src.length()) {
            list.add(readValue());
            skipWs();
            if (pos < src.length() && src.charAt(pos) == ',') {
                pos++;
            } else if (pos < src.length() && src.charAt(pos) == ']') {
                pos++;
                return list;
            } else {
                throw new IllegalArgumentException("Malformed JSON array at " + pos);
            }
        }
        throw new IllegalArgumentException("Unterminated JSON array");
    }

    private String readString() {
        pos++; // skip '"'
        StringBuilder sb = new StringBuilder();
        while (pos < src.length()) {
            char c = src.charAt(pos++);
            if (c == '"') return sb.toString();
            if (c == '\\\\' && pos < src.length()) {
                char esc = src.charAt(pos++);
                switch (esc) {
                    case '"': sb.append('"'); break;
                    case '\\\\': sb.append('\\\\'); break;
                    case '/': sb.append('/'); break;
                    case 'b': sb.append('\\b'); break;
                    case 'f': sb.append('\\f'); break;
                    case 'n': sb.append('\\n'); break;
                    case 'r': sb.append('\\r'); break;
                    case 't': sb.append('\\t'); break;
                    case 'u':
                        String hex = src.substring(pos, pos + 4);
                        sb.append((char) Integer.parseInt(hex, 16));
                        pos += 4;
                        break;
                    default: sb.append(esc);
                }
            } else {
                sb.append(c);
            }
        }
        throw new IllegalArgumentException("Unterminated JSON string");
    }

    private Number readNumber() {
        int start = pos;
        if (src.charAt(pos) == '-') pos++;
        while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        boolean isFloat = false;
        if (pos < src.length() && src.charAt(pos) == '.') {
            isFloat = true;
            pos++;
            while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        }
        if (pos < src.length() && (src.charAt(pos) == 'e' || src.charAt(pos) == 'E')) {
            isFloat = true;
            pos++;
            if (pos < src.length() && (src.charAt(pos) == '+' || src.charAt(pos) == '-')) pos++;
            while (pos < src.length() && Character.isDigit(src.charAt(pos))) pos++;
        }
        String raw = src.substring(start, pos);
        return isFloat ? Double.valueOf(raw) : Long.valueOf(raw);
    }

    static int asInt(Object o) { return ((Number) o).intValue(); }
    static long asLong(Object o) { return ((Number) o).longValue(); }
    static double asDouble(Object o) { return ((Number) o).doubleValue(); }
    static boolean asBoolean(Object o) { return ((Boolean) o).booleanValue(); }
    static String asString(Object o) { return o == null ? null : String.valueOf(o); }

    static char asChar(Object o) {
        String s = String.valueOf(o);
        return s.isEmpty() ? '\\0' : s.charAt(0);
    }

    @SuppressWarnings("unchecked")
    static int[] asIntArray(Object o) {
        List<Object> list = (List<Object>) o;
        int[] arr = new int[list.size()];
        for (int i = 0; i < list.size(); i++) arr[i] = asInt(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static int[][] asInt2DArray(Object o) {
        List<Object> list = (List<Object>) o;
        int[][] arr = new int[list.size()][];
        for (int i = 0; i < list.size(); i++) arr[i] = asIntArray(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static String[] asStringArray(Object o) {
        List<Object> list = (List<Object>) o;
        String[] arr = new String[list.size()];
        for (int i = 0; i < list.size(); i++) arr[i] = asString(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static String[][] asString2DArray(Object o) {
        List<Object> list = (List<Object>) o;
        String[][] arr = new String[list.size()][];
        for (int i = 0; i < list.size(); i++) arr[i] = asStringArray(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static char[] asCharArray(Object o) {
        List<Object> list = (List<Object>) o;
        char[] arr = new char[list.size()];
        for (int i = 0; i < list.size(); i++) arr[i] = asChar(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static char[][] asChar2DArray(Object o) {
        List<Object> list = (List<Object>) o;
        char[][] arr = new char[list.size()][];
        for (int i = 0; i < list.size(); i++) arr[i] = asCharArray(list.get(i));
        return arr;
    }

    @SuppressWarnings("unchecked")
    static Stack<Integer> asStackInt(Object o) {
        List<Object> list = (List<Object>) o;
        Stack<Integer> st = new Stack<>();
        for (Object item : list) st.push(asInt(item));
        return st;
    }

    static String serialize(int v) { return String.valueOf(v); }
    static String serialize(long v) { return String.valueOf(v); }
    static String serialize(boolean v) { return v ? "true" : "false"; }
    static String serialize(double v) {
        double rounded = Math.round(v * 100000.0) / 100000.0;
        if (rounded == 0.0) rounded = 0.0;
        return String.valueOf(rounded);
    }

    static String serialize(String s) {
        if (s == null) return "null";
        StringBuilder sb = new StringBuilder();
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\\\\""); break;
                case '\\\\': sb.append("\\\\\\\\"); break;
                case '\\b': sb.append("\\\\b"); break;
                case '\\f': sb.append("\\\\f"); break;
                case '\\n': sb.append("\\\\n"); break;
                case '\\r': sb.append("\\\\r"); break;
                case '\\t': sb.append("\\\\t"); break;
                default: sb.append(c);
            }
        }
        sb.append('"');
        return sb.toString();
    }

    static String serialize(int[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(arr[i]);
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(int[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(serialize(arr[i]));
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(String[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(serialize(arr[i]));
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(String[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(serialize(arr[i]));
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(char[] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(serialize(String.valueOf(arr[i])));
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(char[][] arr) {
        if (arr == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < arr.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(serialize(arr[i]));
        }
        sb.append(']');
        return sb.toString();
    }

    static String serialize(Stack<Integer> st) {
        if (st == null) return "null";
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < st.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(st.get(i));
        }
        sb.append(']');
        return sb.toString();
    }
${hasListNode ? `
    @SuppressWarnings("unchecked")
    static List<ListNode> asListNodeChain(Object o) {
        List<Object> list = (List<Object>) o;
        List<ListNode> nodes = new ArrayList<>();
        for (Object item : list) nodes.add(new ListNode(asInt(item)));
        for (int i = 0; i + 1 < nodes.size(); i++) nodes.get(i).next = nodes.get(i + 1);
        return nodes;
    }

    static ListNode asListNode(Object o) {
        if (o == null) return null;
        List<ListNode> nodes = asListNodeChain(o);
        return nodes.isEmpty() ? null : nodes.get(0);
    }

    @SuppressWarnings("unchecked")
    static ListNode[] asListNodeArray(Object o) {
        List<Object> list = (List<Object>) o;
        ListNode[] arr = new ListNode[list.size()];
        for (int i = 0; i < list.size(); i++) arr[i] = asListNode(list.get(i));
        return arr;
    }

    static String serializeListNode(ListNode head) {
        StringBuilder sb = new StringBuilder("[");
        ListNode cur = head;
        boolean first = true;
        int guard = 0;
        while (cur != null && guard++ < 100000) {
            if (!first) sb.append(',');
            first = false;
            sb.append(cur.val);
            cur = cur.next;
        }
        sb.append(']');
        return sb.toString();
    }
` : ""}${hasNodeDll ? `
    @SuppressWarnings("unchecked")
    static Node asDoublyList(Object o) {
        if (o == null) return null;
        List<Object> list = (List<Object>) o;
        if (list.isEmpty()) return null;
        Node head = new Node(asInt(list.get(0)));
        Node cur = head;
        for (int i = 1; i < list.size(); i++) {
            Node nxt = new Node(asInt(list.get(i)));
            cur.next = nxt;
            nxt.prev = cur;
            cur = nxt;
        }
        return head;
    }

    static String serializeDoublyList(Node head) {
        StringBuilder sb = new StringBuilder("[");
        Node cur = head;
        boolean first = true;
        int guard = 0;
        while (cur != null && guard++ < 100000) {
            if (!first) sb.append(',');
            first = false;
            sb.append(cur.val);
            cur = cur.next;
        }
        sb.append(']');
        return sb.toString();
    }
` : ""}${hasNodeChild ? `
    @SuppressWarnings("unchecked")
    static Node asChildList(Object o) {
        if (o == null) return null;
        List<Object> chains = (List<Object>) o;
        Node dummy = new Node(0);
        Node hCur = dummy;
        for (Object chObj : chains) {
            List<Object> vals = (List<Object>) chObj;
            if (vals.isEmpty()) continue;
            Node colHead = new Node(asInt(vals.get(0)));
            Node vCur = colHead;
            for (int i = 1; i < vals.size(); i++) {
                vCur.child = new Node(asInt(vals.get(i)));
                vCur = vCur.child;
            }
            hCur.next = colHead;
            hCur = colHead;
        }
        return dummy.next;
    }

    static String serializeChildList(Node head) {
        StringBuilder sb = new StringBuilder("[");
        Node cur = head;
        boolean first = true;
        boolean useChild = head != null && head.child != null;
        int guard = 0;
        while (cur != null && guard++ < 100000) {
            if (!first) sb.append(',');
            first = false;
            sb.append(cur.val);
            cur = useChild ? cur.child : (cur.next != null ? cur.next : cur.child);
        }
        sb.append(']');
        return sb.toString();
    }
` : ""}${hasNodeRandom ? `
    @SuppressWarnings("unchecked")
    static Node asRandomList(Object o) {
        if (o == null) return null;
        List<Object> pairs = (List<Object>) o;
        if (pairs.isEmpty()) return null;
        Node[] nodes = new Node[pairs.size()];
        for (int i = 0; i < pairs.size(); i++) {
            List<Object> pair = (List<Object>) pairs.get(i);
            nodes[i] = new Node(asInt(pair.get(0)));
        }
        for (int i = 0; i < pairs.size(); i++) {
            if (i + 1 < pairs.size()) nodes[i].next = nodes[i + 1];
            List<Object> pair = (List<Object>) pairs.get(i);
            Object r = pair.get(1);
            if (r != null) nodes[i].random = nodes[asInt(r)];
        }
        return nodes[0];
    }

    static String serializeRandomList(Node head) {
        List<Node> nodes = new ArrayList<>();
        IdentityHashMap<Node, Integer> idxMap = new IdentityHashMap<>();
        Node cur = head;
        int guard = 0;
        while (cur != null && guard++ < 100000) {
            idxMap.put(cur, nodes.size());
            nodes.add(cur);
            cur = cur.next;
        }
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < nodes.size(); i++) {
            if (i > 0) sb.append(',');
            Node n = nodes.get(i);
            sb.append('[').append(n.val).append(',');
            Integer rIdx = n.random == null ? null : idxMap.get(n.random);
            sb.append(rIdx == null ? "null" : String.valueOf(rIdx));
            sb.append(']');
        }
        sb.append(']');
        return sb.toString();
    }
` : ""}${hasTreeNode ? `
    @SuppressWarnings("unchecked")
    static TreeNode asTreeNode(Object o) {
        if (o == null) return null;
        List<Object> vals = (List<Object>) o;
        if (vals.isEmpty() || vals.get(0) == null) return null;
        TreeNode root = new TreeNode(asInt(vals.get(0)));
        Queue<TreeNode> q = new LinkedList<>();
        q.offer(root);
        int i = 1;
        while (!q.isEmpty() && i < vals.size()) {
            TreeNode cur = q.poll();
            if (i < vals.size()) {
                Object leftVal = vals.get(i++);
                if (leftVal != null) {
                    cur.left = new TreeNode(asInt(leftVal));
                    q.offer(cur.left);
                }
            }
            if (i < vals.size()) {
                Object rightVal = vals.get(i++);
                if (rightVal != null) {
                    cur.right = new TreeNode(asInt(rightVal));
                    q.offer(cur.right);
                }
            }
        }
        return root;
    }

    static TreeNode findTreeNodeByVal(TreeNode root, int targetVal) {
        if (root == null) return null;
        Queue<TreeNode> q = new LinkedList<>();
        q.offer(root);
        while (!q.isEmpty()) {
            TreeNode cur = q.poll();
            if (cur.val == targetVal) return cur;
            if (cur.left != null) q.offer(cur.left);
            if (cur.right != null) q.offer(cur.right);
        }
        return null;
    }

    static String serializeTreeNode(TreeNode root) {
        if (root == null) return "[]";
        List<String> out = new ArrayList<>();
        Queue<TreeNode> q = new LinkedList<>();
        q.offer(root);
        while (!q.isEmpty()) {
            TreeNode cur = q.poll();
            if (cur == null) {
                out.add("null");
            } else {
                out.add(String.valueOf(cur.val));
                q.offer(cur.left);
                q.offer(cur.right);
            }
        }
        int end = out.size() - 1;
        while (end >= 0 && "null".equals(out.get(end))) end--;
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i <= end; i++) {
            if (i > 0) sb.append(',');
            sb.append(out.get(i));
        }
        sb.append(']');
        return sb.toString();
    }
` : ""}
}`;
}

function getObjectConvertExpression(type, objExpr, helpers) {
  switch (type) {
    case "int": return `_DriverUtil.asInt(${objExpr})`;
    case "long": return `_DriverUtil.asLong(${objExpr})`;
    case "double": return `_DriverUtil.asDouble(${objExpr})`;
    case "boolean": return `_DriverUtil.asBoolean(${objExpr})`;
    case "String": return `_DriverUtil.asString(${objExpr})`;
    case "int[]": return `_DriverUtil.asIntArray(${objExpr})`;
    case "int[][]": return `_DriverUtil.asInt2DArray(${objExpr})`;
    case "String[]": return `_DriverUtil.asStringArray(${objExpr})`;
    case "String[][]": return `_DriverUtil.asString2DArray(${objExpr})`;
    case "char[]": return `_DriverUtil.asCharArray(${objExpr})`;
    case "char[][]": return `_DriverUtil.asChar2DArray(${objExpr})`;
    case "Stack<Integer>": return `_DriverUtil.asStackInt(${objExpr})`;
    case "ListNode": return `_DriverUtil.asListNode(${objExpr})`;
    case "ListNode[]": return `_DriverUtil.asListNodeArray(${objExpr})`;
    case "TreeNode": return `_DriverUtil.asTreeNode(${objExpr})`;
    case "Node":
      if (helpers.includes("Node_DLL")) return `_DriverUtil.asDoublyList(${objExpr})`;
      if (helpers.includes("Node_Child")) return `_DriverUtil.asChildList(${objExpr})`;
      if (helpers.includes("Node_Random")) return `_DriverUtil.asRandomList(${objExpr})`;
      throw new Error("Unsupported Node helper type");
    default:
      throw new Error(`Unsupported Java parameter type: ${type}`);
  }
}

function getArgParseExpression(type, lineExpr, helpers) {
  return getObjectConvertExpression(type, `_DriverUtil.parseJson(${lineExpr})`, helpers);
}

function getSerializeExpression(type, expr, helpers) {
  switch (type) {
    case "int":
    case "long":
    case "double":
    case "boolean":
    case "String":
    case "int[]":
    case "int[][]":
    case "String[]":
    case "String[][]":
    case "char[]":
    case "char[][]":
    case "Stack<Integer>":
      return `_DriverUtil.serialize(${expr})`;
    case "ListNode":
      return `_DriverUtil.serializeListNode(${expr})`;
    case "TreeNode":
      return `_DriverUtil.serializeTreeNode(${expr})`;
    case "Node":
      if (helpers.includes("Node_DLL")) return `_DriverUtil.serializeDoublyList(${expr})`;
      if (helpers.includes("Node_Child")) return `_DriverUtil.serializeChildList(${expr})`;
      if (helpers.includes("Node_Random")) return `_DriverUtil.serializeRandomList(${expr})`;
      throw new Error("Unsupported Node return helper");
    default:
      throw new Error(`Unsupported Java return type: ${type}`);
  }
}

function buildSpecialAdapterMainBody(metadata) {
  const order = metadata.problemSheetOrder;
  const { methodName } = metadata;

  if (order === 161 || order === 162 || order === 163) {
    const invokeExpr = `sol.${methodName}(head)`;
    const outputExpr =
      order === 162
        ? `(res == null ? -1 : _nodeToIdx.getOrDefault(res, -1))`
        : invokeExpr;
    const resultDecl =
      order === 162
        ? `ListNode res = ${invokeExpr};\n            String _out = _DriverUtil.serialize(${outputExpr});`
        : order === 161
          ? `boolean res = ${invokeExpr};\n            String _out = _DriverUtil.serialize(res);`
          : `int res = ${invokeExpr};\n            String _out = _DriverUtil.serialize(res);`;

    return `        List<ListNode> _nodes = _DriverUtil.asListNodeChain(_DriverUtil.parseJson(_lines.get(0)));
        int _pos = _DriverUtil.asInt(_DriverUtil.parseJson(_lines.get(1)));
        if (!_nodes.isEmpty() && _pos >= 0 && _pos < _nodes.size()) {
            _nodes.get(_nodes.size() - 1).next = _nodes.get(_pos);
        }
        IdentityHashMap<ListNode, Integer> _nodeToIdx = new IdentityHashMap<>();
        for (int i = 0; i < _nodes.size(); i++) _nodeToIdx.put(_nodes.get(i), i);
        ListNode head = _nodes.isEmpty() ? null : _nodes.get(0);

        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            ${resultDecl}
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (order === 170) {
    return `        List<ListNode> _a = _DriverUtil.asListNodeChain(_DriverUtil.parseJson(_lines.get(0)));
        List<ListNode> _b = _DriverUtil.asListNodeChain(_DriverUtil.parseJson(_lines.get(1)));
        List<ListNode> _shared = _DriverUtil.asListNodeChain(_DriverUtil.parseJson(_lines.get(2)));
        ListNode _sharedHead = _shared.isEmpty() ? null : _shared.get(0);
        if (!_a.isEmpty()) _a.get(_a.size() - 1).next = _sharedHead;
        if (!_b.isEmpty()) _b.get(_b.size() - 1).next = _sharedHead;
        ListNode headA = _a.isEmpty() ? _sharedHead : _a.get(0);
        ListNode headB = _b.isEmpty() ? _sharedHead : _b.get(0);

        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            ListNode res = sol.${methodName}(headA, headB);
            String _out = res == null ? "null" : _DriverUtil.serialize(res.val);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (order === 178) {
    return `        Node head = _DriverUtil.asChildList(_DriverUtil.parseJson(_lines.get(0)));
        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            Node res = sol.${methodName}(head);
            String _out = _DriverUtil.serializeChildList(res);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (order === 179) {
    return `        Node head = _DriverUtil.asRandomList(_DriverUtil.parseJson(_lines.get(0)));
        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            Node res = sol.${methodName}(head);
            String _out = _DriverUtil.serializeRandomList(res);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (order === 322 || order === 344) {
    return `        TreeNode root = _DriverUtil.asTreeNode(_DriverUtil.parseJson(_lines.get(0)));
        int _pVal = _DriverUtil.asInt(_DriverUtil.parseJson(_lines.get(1)));
        int _qVal = _DriverUtil.asInt(_DriverUtil.parseJson(_lines.get(2)));
        TreeNode p = _DriverUtil.findTreeNodeByVal(root, _pVal);
        TreeNode q = _DriverUtil.findTreeNodeByVal(root, _qVal);

        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            TreeNode res = sol.${methodName}(root, p, q);
            String _out = res == null ? "null" : _DriverUtil.serialize(res.val);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (order === 325) {
    return `        TreeNode root = _DriverUtil.asTreeNode(_DriverUtil.parseJson(_lines.get(0)));
        int _targetVal = _DriverUtil.asInt(_DriverUtil.parseJson(_lines.get(1)));
        int k = _DriverUtil.asInt(_DriverUtil.parseJson(_lines.get(2)));
        TreeNode target = _DriverUtil.findTreeNodeByVal(root, _targetVal);

        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            int[] res = sol.${methodName}(root, target, k);
            String _out = _DriverUtil.serialize(res);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  throw new Error(`No special adapter implemented for #${order}`);
}

function buildStandardMethodMainBody(metadata) {
  const { methodName, parameterTypes, returnType, outputMode, helpers } = metadata;

  const argDecls = parameterTypes.map((type, idx) => {
    const expr = getArgParseExpression(type, `_lines.get(${idx})`, helpers);
    return `        ${type} arg${idx} = ${expr};`;
  });
  const callArgs = parameterTypes.map((_, idx) => `arg${idx}`).join(", ");
  const callStmt = `sol.${methodName}(${callArgs})`;

  if (outputMode === "stdout") {
    return `${argDecls.join("\n")}
        ${callStmt};`;
  }

  if (outputMode === "mutate_arg_0") {
    if (parameterTypes.length === 0) {
      throw new Error("mutate_arg_0 requires at least one parameter");
    }
    const serializeMutated = getSerializeExpression(parameterTypes[0], "arg0", helpers);
    return `${argDecls.join("\n")}
        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            ${callStmt};
            String _out = ${serializeMutated};
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  if (outputMode === "return") {
    const serializeReturn = getSerializeExpression(returnType, "_res", helpers);
    return `${argDecls.join("\n")}
        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            ${returnType} _res = ${callStmt};
            String _out = ${serializeReturn};
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
  }

  throw new Error(`Unsupported outputMode: ${outputMode}`);
}

function buildDesignMainBody(metadata) {
  const { className, constructorParams = [], operations = {}, helpers = [] } = metadata;

  const ctorArgs = constructorParams
    .map((type, idx) => getObjectConvertExpression(type, `_ctorArgs.get(${idx})`, helpers))
    .join(", ");

  const cases = Object.entries(operations)
    .map(([opName, opMeta]) => {
      const opArgs = (opMeta.parameterTypes || [])
        .map((type, idx) => getObjectConvertExpression(type, `_opArgs.get(${idx})`, helpers))
        .join(", ");
      const invoke = `_instance.${opName}(${opArgs})`;

      if (opMeta.returnType === "void") {
        return `                    case "${opName}":
                        ${invoke};
                        _results.add("null");
                        break;`;
      }
      const serialized = getSerializeExpression(opMeta.returnType, "_r", helpers);
      return `                    case "${opName}": {
                        ${opMeta.returnType} _r = ${invoke};
                        _results.add(${serialized});
                        break;
                    }`;
    })
    .join("\n");

  return `        @SuppressWarnings("unchecked")
        List<Object> _cmds = (List<Object>) _DriverUtil.parseJson(_lines.get(0));
        @SuppressWarnings("unchecked")
        List<Object> _allArgs = (List<Object>) _DriverUtil.parseJson(_lines.get(1));

        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            @SuppressWarnings("unchecked")
            List<Object> _ctorArgs = (List<Object>) _allArgs.get(0);
            ${className} _instance = new ${className}(${ctorArgs});
            List<String> _results = new ArrayList<>();
            _results.add("null");

            for (int _i = 1; _i < _cmds.size(); _i++) {
                String _cmd = String.valueOf(_cmds.get(_i));
                @SuppressWarnings("unchecked")
                List<Object> _opArgs = (List<Object>) _allArgs.get(_i);
                switch (_cmd) {
${cases}
                    default:
                        throw new IllegalArgumentException("Unknown operation: " + _cmd);
                }
            }

            String _out = "[" + String.join(",", _results) + "]";
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
}

function buildCodecMainBody() {
  return `        TreeNode _root = _DriverUtil.asTreeNode(_DriverUtil.parseJson(_lines.get(0)));
        PrintStream _origOut = System.out;
        ByteArrayOutputStream _cap = new ByteArrayOutputStream();
        System.setOut(new PrintStream(_cap));
        try {
            Codec _codec = new Codec();
            String _serialized = _codec.serialize(_root);
            TreeNode _rebuilt = _codec.deserialize(_serialized);
            String _out = _DriverUtil.serializeTreeNode(_rebuilt);
            System.setOut(_origOut);
            System.out.println(_out);
        } finally {
            System.setOut(_origOut);
        }`;
}

function buildJavaDriverSource(userCode, metadata) {
  const { importsBlock, cleanedBody } = splitImportsAndBody(userCode, metadata.className);
  const helpersBlock = buildHelperDefinitions(metadata.helpers || [], cleanedBody);
  const utilClass = getDriverUtilClass(metadata.helpers || []);

  let mainBody;
  if (metadata.kind === "design") {
    mainBody = buildDesignMainBody(metadata);
  } else if (metadata.kind === "codec") {
    mainBody = buildCodecMainBody(metadata);
  } else {
    const methodBody = SPECIAL_ADAPTER_ORDERS.has(metadata.problemSheetOrder)
      ? buildSpecialAdapterMainBody(metadata)
      : buildStandardMethodMainBody(metadata);
    mainBody = `        Solution sol = new Solution();\n${methodBody}`;
  }

  const mainClass = `public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader _br = new BufferedReader(new InputStreamReader(System.in));
        List<String> _lines = new ArrayList<>();
        String _line;
        while ((_line = _br.readLine()) != null) {
            _lines.add(_line);
        }
${mainBody}
    }
}`;

  return [
    importsBlock,
    helpersBlock,
    cleanedBody,
    utilClass,
    mainClass,
  ]
    .filter(Boolean)
    .join("\n\n");
}

function prepareJavaSubmissionSource(userCode, problem) {
  if (hasStandaloneMain(userCode)) {
    return userCode;
  }

  const sheetOrder = problem?.sheetOrder;
  const metadata = getMetadataBySheetOrder(sheetOrder);

  if (!metadata || metadata.outputMode === null) {
    const reason = metadata?.note
      ? metadata.note
      : "Problem is unclassified or unsupported for automated Java Solution wrapping.";
    const err = new Error(`Unsupported problem for automated Java evaluation: ${reason}`);
    err.code = "UNSUPPORTED_JAVA_PROBLEM";
    throw err;
  }

  return buildJavaDriverSource(userCode, metadata);
}

module.exports = {
  getMetadataBySheetOrder,
  hasStandaloneMain,
  buildJavaDriverSource,
  prepareJavaSubmissionSource,
};

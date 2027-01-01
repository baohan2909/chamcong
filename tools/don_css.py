#!/usr/bin/env python3
"""DỌN CSS CŨ (css/01 … css/40) mà KHÔNG đổi hình — chạy lại được bất cứ lúc nào.
   python3 tools/don_css.py            → chỉ báo cáo (không ghi)
   python3 tools/don_css.py --ghi      → ghi vào tệp
   python3 tools/don_css.py --chitiet  → in thêm danh sách lớp/id bị coi là chết
Chỉ bỏ khi CHẮC CHẮN theo luật tầng của CSS:
  A. bộ chọn cần một lớp/id không còn ở index.html và js/** (giữ nếu lớp có thể được ghép động)
  B. khai báo luôn thua một khai báo khác: bộ chọn kia bao trùm, điều kiện @media bao trùm, mạnh hơn
     (trong @layer ns có !important · hoặc !important hơn · hoặc độ cụ thể ≥ và nạp sau)
  C. biến --x không ai đọc, @keyframes không ai gọi, khối @media rỗng, chú thích của đoạn đã bỏ
Không đụng: css/00, css/50, css/ns/*, css/33 (Tết, không nạp), @font-face, @media print."""
import re, sys, os, glob, collections
GOC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
GHI, CHITIET = '--ghi' in sys.argv, '--chitiet' in sys.argv
doc = lambda p: open(os.path.join(GOC, p), encoding='utf-8').read()

# ───────── 1. Tệp nạp theo thứ tự trong index.html ─────────
HTML = doc('index.html')
NAP = re.findall(r'<link rel="stylesheet" href="(css/[^"?]+)', HTML)
DON = [p for p in NAP if re.match(r'css/(0[1-9]|[1-3]\d|40)-', p)]
CAM = re.compile(r'dvh|svh|lvh|dvw|color-mix|oklch|\bclip\b|fit-content|-content|balance|pretty|stretch|-webkit-|-moz-|image-set|\bmin\(|\bmax\(|clamp\(|env\(|subgrid|safe |anchor|safe-area', re.I)

# ───────── 2. Bóc CSS ─────────
def bo_qua(s, i):
    """i ở đầu chú thích/chuỗi → vị trí sau nó; không thì None"""
    if s.startswith('/*', i):
        j = s.find('*/', i + 2); return len(s) if j < 0 else j + 2
    if s[i] in '"\'':
        q = s[i]; j = i + 1
        while j < len(s) and s[j] != q: j += 2 if s[j] == '\\' else 1
        return j + 1
    if s[i] == '\\': return i + 2
    return None
def dong_ngoac(s, i):
    d = 0
    while i < len(s):
        k = bo_qua(s, i)
        if k: i = k; continue
        if s[i] == '{': d += 1
        elif s[i] == '}':
            d -= 1
            if d == 0: return i
        i += 1
    return len(s)
def tach(s, dau):
    """tách theo ký tự dau ở mức ngoài cùng → [(đầu, cuối)]"""
    ra, d, a, i = [], 0, 0, 0
    while i < len(s):
        k = bo_qua(s, i)
        if k: i = k; continue
        c = s[i]
        if c in '([': d += 1
        elif c in ')]': d -= 1
        elif c == dau and d == 0: ra.append((a, i)); a = i + 1
        i += 1
    ra.append((a, len(s))); return ra
sach = lambda t: re.sub(r'\s+', ' ', re.sub(r'/\*.*?\*/', ' ', t, flags=re.S)).strip()

class Luat:   # một khối { } có khai báo
    __slots__ = 'tep dau cuoi sel_goc sels decl ctx lop tt dungyen'.split()
class Khoi:   # @media / @layer / @keyframes …
    __slots__ = 'tep dau cuoi ten con loai'.split()
TT = [0]
def boc(s, tep, a, b, ctx, lop, cha, luats):
    i = a; muc = []
    while i < b:
        if s[i].isspace() or s[i] == ';' : i += 1; continue
        if s.startswith('/*', i):
            j = bo_qua(s, i); muc.append(('cmt', i, j, None)); i = j; continue
        j = i
        while j < b and s[j] != '{' and not (s[j] == ';' and s[i] == '@'):
            j = bo_qua(s, j) or j + 1
        if j >= b or s[j] == ';': muc.append(('khac', i, j + 1, None)); i = j + 1; continue
        ten = sach(s[i:j]); k = dong_ngoac(s, j)
        if ten.startswith('--') or ';' in re.sub(r'"[^"]*"|\'[^\']*\'', '', ten): muc.append(('rac', i, k + 1, None)); i = k + 1; continue   # bộ chọn hỏng → trình duyệt bỏ cả luật
        if ten.startswith('@'):
            kh = Khoi(); kh.tep, kh.dau, kh.cuoi, kh.ten = tep, i, k + 1, ten
            if re.match(r'@media|@supports|@layer', ten):
                kh.loai = 'nhom'
                c2 = ctx + ((ten,) if not ten.startswith('@layer') else ())
                kh.con = boc(s, tep, j + 1, k, c2, lop or ten.startswith('@layer'), kh, luats)
            else: kh.loai, kh.con = 'kin', []
            muc.append(('khoi', i, k + 1, kh))
        else:
            r = Luat(); r.tep, r.dau, r.cuoi, r.ctx, r.lop = tep, i, k + 1, ctx, lop
            TT[0] += 1; r.tt = TT[0]
            r.sel_goc = [(i + x, i + y, sach(s[i + x:i + y])) for x, y in tach(s[i:j], ',')]
            r.sels = [phan_tich(t) for _, _, t in r.sel_goc]
            r.decl = []
            for x, y in tach(s[j + 1:k], ';'):
                t = sach(s[j + 1 + x:j + 1 + y])
                if not t: continue
                m = re.match(r'([-\w]+)\s*:\s*(.*)$', t, re.S)
                if not m: r.decl = None; break
                v = m.group(2); im = bool(re.search(r'!\s*important\s*$', v, re.I))
                r.decl.append((m.group(1) if m.group(1).startswith('--') else m.group(1).lower(), re.sub(r'\s*!\s*important\s*$', '', v, flags=re.I), im, j + 1 + x, j + 1 + y))
            r.dungyen = r.decl is None or any('print' in c or '@supports' in c for c in ctx)
            if r.decl is None: r.decl = []
            luats.append(r); muc.append(('luat', i, k + 1, r))
        i = k + 1
    return muc

# ───────── 3. Bộ chọn: [(nối, [đơn…])] trái→phải; đơn = chuỗi chuẩn hoá ─────────
NHO = {}
def phan_tich(t):
    if t in NHO: return NHO[t]
    ra, don, noi, i, n = [], [], '', 0, len(t)
    def day():
        nonlocal don
        if don: ra.append((noi, don)); don = []
    while i < n:
        c = t[i]
        if c.isspace() or c in '>+~':
            j = i
            while j < n and (t[j].isspace() or t[j] in '>+~'): j += 1
            day(); noi = t[i:j].strip() or ' '; i = j; continue
        j = i + 1
        if c == '[':
            while t[j] != ']': j = bo_qua(t, j) or j + 1
            j += 1
        else:
            if c == ':' and t[j:j + 1] == ':': j += 1
            while j < n and (re.match(r'[-\w\\]|[^\x00-\x7f]', t[j])): j += 2 if t[j] == '\\' else 1
            if j < n and t[j] == '(':
                d = 0
                while True:
                    k = bo_qua(t, j)
                    if k: j = k; continue
                    if t[j] == '(': d += 1
                    if t[j] == ')':
                        d -= 1
                        if d == 0: break
                    j += 1
                j += 1
        don.append(t[i:j]); i = j
    day(); NHO[t] = ra; return ra
def doi_so(d):
    m = re.match(r'(:[-\w]+)\((.*)\)$', d, re.S)
    if not m: return None, []
    ten, b = m.group(1).lower(), m.group(2)
    if ten in (':is', ':where', ':not', ':has', ':matches', ':-webkit-any'):
        return ten, [b[x:y].strip() for x, y in tach(b, ',')]
    return ten, []
def do_ct(sel):
    a = b = c = 0
    for _, ds in sel:
        for d in ds:
            if d[0] == '#': a += 1
            elif d[0] in '.[': b += 1
            elif d.startswith('::') or d in (':before', ':after', ':first-line', ':first-letter'): c += 1
            elif d[0] == ':':
                ten, ds2 = doi_so(d)
                if ten == ':where': continue
                if ds2: x = max(do_ct(phan_tich(q)) for q in ds2); a += x[0]; b += x[1]; c += x[2]
                else: b += 1
            elif d != '*': c += 1
    return a, b, c

# ───────── 4. Lớp/id còn dùng ─────────
JS = {}
for p in sorted(glob.glob(os.path.join(GOC, 'js/**/*.js'), recursive=True)):
    if 'vendor' in p: continue
    JS[os.path.relpath(p, GOC)] = open(p, encoding='utf-8').read()
def bo_cmt_js(t):   # chỉ bỏ chú thích chiếm trọn dòng (chắc ăn)
    t = re.sub(r'^\s*//.*$', '', t, flags=re.M)
    return re.sub(r'^\s*/\*(?:(?!\*/).)*?\*/\s*$', '', t, flags=re.M | re.S)
NOI = re.sub(r'<!--.*?-->', '', HTML, flags=re.S) + '\n' + '\n'.join(bo_cmt_js(t) for t in JS.values())
TU = {w.lower() for w in re.findall(r'[-\w]+', NOI)}
TU |= {x for w in list(TU) for x in (w.strip('-'),)}
# tên ghép động: 'dau-'+x, `dau-${x}`, `dau-${x}-duoi`, x+'-duoi' → mẫu (đầu, đuôi)
BIEN = r'(?:\$\{[^{}]*\}|[\'"`]\s*\+\s*[\w.$\[\]]+(?:\([^()]*\))?\s*\+\s*[\'"`])'
MAU = {(m.group(1).lower(), m.group(2).lower()) for m in re.finditer(r'(?<![-\w])([-\w]+)' + BIEN + r'([-_][-\w]+)', NOI)}
TIEN = {m.group(1).lower() for m in re.finditer(r'([-\w]+)(?:\$\{|[\'"`]\s*\)?\s*\+|[\'"`]\s*\.concat)', NOI)
        if not re.match(r'(?<![-\w])([-\w]+)' + BIEN + r'[-_][-\w]', NOI[m.start():m.start() + 200])} \
     | {m.lower() for m in re.findall(r'[\'"`\s]([-\w]+[-_])[\'"`](?!\s*\+)', NOI)}
HAU = {m.group(1).lower() for m in re.finditer(r'(?:\}|\+\s*\(?[\'"`])([-_][-\w]+)', NOI)
       if not re.search(r'[-\w]' + BIEN + '$', NOI[max(0, m.start() - 120):m.start(1)])}
TIEN = {t for t in TIEN if t.strip('-_')}
# đầu không có gạch cuối chỉ tính khi nằm trong ngữ cảnh lớp/id
NGUCANH = {m.lower() for m in re.findall(r'(?:class(?:Name)?\s*\+?=\s*\\?[\'"`][^\'"`<>]*?|classList\.\w+\([\'"`]|id=\\?[\'"`]|ById\([\'"`]|querySelector(?:All)?\([\'"`][^\'"`]*?[.#])([-\w]+)(?:\$\{|[\'"`]\s*\+)', NOI)}
TIEN_SO = {t for t in TIEN if t[-1] not in '-_'}          # 'top' + (i+1) → top1, top2…
TIEN = {t for t in TIEN if t[-1] in '-_' or t in NGUCANH or len(t) >= 3}
hop_dau = lambda t, p: t.startswith(p) and len(t) > len(p) and (p[-1] in '-_' or len(p) >= 3 or '-' not in t[len(p):])
LY = {}
def con_dung(ten):
    t = ten.replace('\\', '').lower()
    if t in LY: return LY[t]
    ok = t in TU or any(hop_dau(t, p) for p in TIEN) or (t[-1:].isdigit() and t.rstrip('0123456789') in TIEN_SO) or any(t.endswith(h) and len(t) > len(h) for h in HAU) or any(t.startswith(x) and t.endswith(y) and len(t) > len(x) + len(y) for x, y in MAU)
    LY[t] = ok; return ok
CHET = collections.Counter()
def chet_don(d):
    if d[0] in '.#':
        if not con_dung(d[1:]): CHET[d] += 1; return True
        return False
    if d[0] == '[':
        m = re.match(r'\[\s*([-\w]+)', d)
        return bool(m) and m.group(1).lower() not in TU and m.group(1).lower() not in ('open', 'hidden', 'style', 'type', 'disabled')  and not con_dung(m.group(1))
    if d[0] == ':':
        ten, ds = doi_so(d)
        if ten in (':is', ':where', ':has', ':matches') and ds: return all(chet_sel(phan_tich(q)) for q in ds)
    return False
chet_sel = lambda sel: any(chet_don(d) for _, ds in sel for d in ds)

# ───────── 5. Bao trùm ─────────
LOP_GOC = {'.ns-moi'}      # lớp luôn có ở <html> từ dòng đầu tiên
TREN_BODY = {'.' + x for m in re.findall(r'(?:document\.body|documentElement|\bbody|\bde|\broot)\.classList\.\w+\(([^)]*)\)', NOI) for x in re.findall(r'[-\w]+', m)} | {'.ns18-shell', '.ns-moi', '.dang-mo', '.co-phien', '.ns18'}
TUONG_DUONG = {':before': '::before', ':after': '::after'}
ch = lambda d: TUONG_DUONG.get(d, d)
def la_goc(don):   # html / body / :root, kèm lớp luôn có
    return all(d in ('html', 'body', ':root') or d in LOP_GOC for d in don)
def co_the_goc(don):   # phần tử này có thể chính là html/body?
    for d in don:
        if d[0] == ':' and not d.startswith('::') and doi_so(d)[0] in (':is', ':where') and not any(co_the_goc(phan_tich(q)[-1][1]) for q in doi_so(d)[1]): return False
        if d[0] == '#' : return False
        if d[0] == '.' and d not in TREN_BODY: return False
        if re.match(r'[a-z]', d) and d not in ('html', 'body'): return False
    return True
def don_bao(kd, S, i):
    """đơn kd của K có chắc chắn đúng với phần tử S[i] không"""
    ds = S[i][1]; kd = ch(kd)
    if kd == '*': return True
    if any(ch(d) == kd for d in ds): return True
    if kd[0] == ':' and not kd.startswith('::'):
        ten, a = doi_so(kd)
        if ten in (':is', ':where'):
            return any(bao(phan_tich(q), S, i) for q in a)
        if ten == ':not':
            def khong(q):
                q = phan_tich(q)
                if chet_sel(q): return True
                if len(q) == 1 and len(q[0][1]) == 1:      # :not(X) đã có sẵn nguyên văn trong S
                    x = q[0][1][0]
                    for d in ds:
                        t2, a2 = doi_so(d)
                        if t2 == ':not' and x in a2: return True
                    # :not(tag) khi S đã là tag khác
                    if re.match(r'[a-z]', x) and any(re.match(r'[a-z]', d) and d != x for d in ds): return True
                return False
            return all(khong(q) for q in a)
    # S có :is(a,b): đúng nếu mọi nhánh đều kéo theo kd
    for d in ds:
        ten, a = doi_so(d) if d[0] == ':' else (None, [])
        if ten in (':is', ':where') and a and all(any(ch(x) == kd for x in (phan_tich(q) or [('', [])])[-1][1]) for q in a): return True
    return False
def bao(K, S, i=None, kj=None):
    """mọi phần tử khớp S (tới vị trí i) đều khớp K"""
    if i is None: i = len(S) - 1
    if kj is None: kj = len(K) - 1
    if not K or not S: return False
    if not all(don_bao(d, S, i) for d in K[kj][1]): return False
    # phần tử giả phải trùng
    pg = lambda ds: sorted(ch(d) for d in ds if d.startswith('::') or d in TUONG_DUONG)
    if i == len(S) - 1 and kj == len(K) - 1 and pg(K[kj][1]) != pg(S[i][1]): return False
    if kj == 0: return True
    noi = K[kj][0]
    if noi == '>': return i > 0 and S[i][0] == '>' and bao(K, S, i - 1, kj - 1)
    if noi == '+': return i > 0 and S[i][0] == '+' and bao(K, S, i - 1, kj - 1)
    if noi == '~': return i > 0 and S[i][0] in '+~' and bao(K, S, i - 1, kj - 1)
    j = i
    while j > 0:
        anh = S[j][0] in ('+', '~'); j -= 1
        if not anh and bao(K, S, j, kj - 1): return True
    # tổ tiên html/body luôn có
    return all(la_goc(K[q][1]) and K[q][0] in ('', ' ') for q in range(kj)) and not co_the_goc(S[i][1])
def khoang(c):
    """@media chỉ có min/max-width px → (lo,hi); khác → None"""
    m = re.fullmatch(r'@media\s*(?:(?:only\s+)?(?:screen|all)\s+and\s*)?((?:\(\s*(?:min|max)-width\s*:\s*[\d.]+px\s*\)(?:\s*and\s*)?)+)', c)
    if not m: return None
    lo, hi = 0, 1e9
    for k, v in re.findall(r'(min|max)-width\s*:\s*([\d.]+)px', m.group(1)):
        if k == 'min': lo = max(lo, float(v))
        else: hi = min(hi, float(v))
    return lo, hi
def ctx_bao(ck, cs):
    for c in ck:
        if c in cs: continue
        k = khoang(c)
        if not k: return False
        lo, hi = 0, 1e9
        for x in cs:
            q = khoang(x)
            if q: lo, hi = max(lo, q[0]), min(hi, q[1])
        if not (lo >= k[0] and hi <= k[1]): return False
    return True

# ───────── 6. Thuộc tính gộp → lẻ ─────────
B4 = lambda f: [f % c for c in ('top', 'right', 'bottom', 'left')]
VIEN = [f'border-{c}-{k}' for c in ('top', 'right', 'bottom', 'left') for k in ('width', 'style', 'color')]
GOP = {
 'margin': B4('margin-%s'), 'padding': B4('padding-%s'), 'inset': ['top', 'right', 'bottom', 'left'],
 'border': VIEN + ['border-image'], 'border-width': B4('border-%s-width'), 'border-style': B4('border-%s-style'), 'border-color': B4('border-%s-color'),
 **{f'border-{c}': [f'border-{c}-{k}' for k in ('width', 'style', 'color')] for c in ('top', 'right', 'bottom', 'left')},
 'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'],
 'background': ['background-' + k for k in ('color', 'image', 'position-x', 'position-y', 'size', 'repeat', 'attachment', 'origin', 'clip')],
 'background-position': ['background-position-x', 'background-position-y'],
 'font': ['font-' + k for k in ('style', 'variant', 'weight', 'stretch', 'size', 'family')] + ['line-height'],
 'flex': ['flex-grow', 'flex-shrink', 'flex-basis'], 'flex-flow': ['flex-direction', 'flex-wrap'], 'gap': ['row-gap', 'column-gap'],
 'overflow': ['overflow-x', 'overflow-y'], 'outline': ['outline-width', 'outline-style', 'outline-color'],
 'transition': ['transition-' + k for k in ('property', 'duration', 'timing-function', 'delay', 'behavior')],
 'animation': ['animation-' + k for k in ('name', 'duration', 'timing-function', 'delay', 'iteration-count', 'direction', 'fill-mode', 'play-state')],
 'list-style': ['list-style-type', 'list-style-position', 'list-style-image'],
 'text-decoration': ['text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'text-decoration-thickness'],
 'grid-template': ['grid-template-columns', 'grid-template-rows', 'grid-template-areas'],
 'grid-column': ['grid-column-start', 'grid-column-end'], 'grid-row': ['grid-row-start', 'grid-row-end'],
 'grid-area': ['grid-row-start', 'grid-row-end', 'grid-column-start', 'grid-column-end'],
 'place-items': ['align-items', 'justify-items'], 'place-content': ['align-content', 'justify-content'], 'place-self': ['align-self', 'justify-self'],
}
LE = lambda p: GOP.get(p, [p])

# ───────── 7. Nạp mọi tệp, lập chỉ mục khai báo mạnh ─────────
VB = {p: doc(p) for p in NAP}; LUAT = []; CAY = {}
for p in NAP:
    CAY[p] = boc(VB[p], p, 0, len(VB[p]), (), False, None, LUAT)
khoa_chu = lambda sel: sel[-1][1] if sel else []
CHIMUC = collections.defaultdict(list)     # (thuộc tính lẻ, khoá) → [(luật, sel, im, ct)]
def khoa(don):   # khoá nhóm: một đơn "đại diện" của phần tử chủ
    for d in don:
        if d[0] in '#.': return d
    for d in don:
        if re.match(r'[a-z*]', d): return d
    return '?'
for r in LUAT:
    if any('print' in c or '@supports' in c for c in r.ctx): continue
    for sel, (_, _, t) in zip(r.sels, r.sel_goc):
        if ':has(' in t or not sel: continue
        ct = do_ct(sel); dd = [khoa(khoa_chu(sel))]
        for p, v, im, _, _ in r.decl:
            if CAM.search(v) or (' ' in v and re.search(r'\b(inherit|initial|unset|revert)\b', v)) or p.startswith(('-webkit-', '-moz-')): continue
            for q in (['*all'] if p == 'all' else LE(p)): CHIMUC[q].append((r, sel, im, ct))
def manh_hon(k, e):
    """k=(luật,im,ct) thắng chắc e"""
    (kr, kim, kct), (er, eim, ect) = k, e
    if kr is er: return False
    if kim != eim: return kim
    if kr.lop != er.lop: return kr.lop if kim else er.lop     # !important trong lớp thắng; thường thì ngoài lớp thắng
    return kct > ect or (kct == ect and kr.tt > er.tt)
NHO2 = {}
def nhom(q):
    if q not in NHO2:
        m = collections.defaultdict(list)
        for x in CHIMUC.get(q, []):
            ds = khoa_chu(x[1]); m[khoa(ds)].append(x)
        NHO2[q] = m
    return NHO2[q]
def bi_de(r, sel, p, im, ct):
    for q in LE(p):
        ok = False
        for nguon in ((q,) if q.startswith('--') or q in ('direction', 'unicode-bidi') else (q, '*all')):
            m = nhom(nguon)
            ds = khoa_chu(sel)
            ks = {d for d in ds if d[0] in '#.'} | {d for d in ds if re.match(r'[a-z]', d)} | {'*', '?'}
            for kk in ks:
                for kr, ksel, kim, kct in m.get(kk, ()):
                    if manh_hon((kr, kim, kct), (r, im, ct)) and ctx_bao(kr.ctx, r.ctx) and bao(ksel, sel): ok = True; break
                if ok: break
            if ok: break
        if not ok: return False
    return True
DOC_BIEN = {m for t in list(VB.values()) + [HTML] + list(JS.values()) for m in re.findall(r'var\(\s*(--[-\w]+)', t)} | {m for t in [HTML] + list(JS.values()) for m in re.findall(r'(?:setProperty|getPropertyValue)\([\'"`](--[-\w]+)', t)}
TIEN_BIEN = {m for t in [HTML] + list(JS.values()) for m in re.findall(r'(--[-\w]+-?)\$\{', t)}

# ───────── 8. Quyết định ─────────
BO = collections.defaultdict(list)    # tệp → [(đầu, cuối)]
THONGKE = collections.Counter(); BORULE = set()
PG_LA = re.compile(r':-moz|::-moz|:-ms|::-ms|:host|::-webkit-(?!scrollbar|slider|date|details|color|inner|outer|search|calendar|appearance|input|file)')
for r in LUAT:
    if r.tep not in DON or r.dungyen or not r.decl and VB[r.tep][r.dau:r.cuoi].count(':') > 0 and r.decl is None: continue
    if any(PG_LA.search(t) for _, _, t in r.sel_goc): continue
    song = [not chet_sel(s) for s in r.sels]; THONGKE['bộ chọn chết'] += song.count(False)
    ma = []
    for n, s in enumerate(r.sels):
        ct = do_ct(s) if s else (0, 0, 0)
        ma.append([song[n] and not bi_de(r, s, p, im, ct) and not (p.startswith('--') and p not in DOC_BIEN and not any(p.startswith(x) for x in TIEN_BIEN)) for p, v, im, _, _ in r.decl])
    # lặp trong cùng luật: khai báo trước bị khai báo sau cùng tên đè
    for a, (p, v, im, _, _) in enumerate(r.decl):
        for p2, v2, im2, _, _ in r.decl[a + 1:]:
            if p2 == p and im2 >= im and not CAM.search(v2) and not (' ' in v2 and 'inherit' in v2):
                for m in ma: m[a] = False
    giu_sel = [any(m) for m in ma]; giu_dec = [any(m[i] for m in ma) for i in range(len(r.decl))]
    if not any(giu_sel): BORULE.add(id(r)); THONGKE['luật bỏ hẳn'] += 1; continue
    T = VB[r.tep]
    if not all(giu_sel):
        THONGKE['bộ chọn bỏ'] += giu_sel.count(False)
        con = [T[a:b].strip() for (a, b, _), g in zip(r.sel_goc, giu_sel) if g]
        a0, b0 = r.sel_goc[0][0], r.sel_goc[-1][1]
        duoi = re.search(r'\s*$', T[a0:b0]).group(0)
        BO[r.tep].append((a0, b0, ',\n'.join(con) + duoi if sum(map(len, con)) > 160 else ','.join(con) + duoi))
    for g, (p, v, im, a, b) in zip(giu_dec, r.decl):
        if not g:
            THONGKE['khai báo bỏ'] += 1
            BO[r.tep].append((a, b + 1 if T[b:b + 1] == ';' else b, ''))
def quet(tep, muc):
    """bỏ luật/khối rỗng + chú thích chỉ đi kèm đoạn đã bỏ. Trả True nếu còn gì"""
    T = VB[tep]; con = False; cho = []; co_bo = False
    def xa_cmt():
        for a, b in cho: BO[tep].append((a, b, ''))
    for loai, a, b, x in muc:
        if loai == 'cmt':
            if cho and not co_bo: cho.append((a, b))      # chú thích nối nhau
            else:
                if co_bo: xa_cmt()
                cho = [(a, b)]; co_bo = False
            continue
        bo = False
        if loai == 'luat': bo = id(x) in BORULE
        elif loai == 'rac': bo = True
        elif loai == 'khoi' and x.loai == 'nhom': bo = not quet(tep, x.con)
        elif loai == 'khoi' and x.ten.startswith(('@keyframes', '@-webkit-keyframes')): bo = x.ten.split()[-1] in KF_CHET
        if bo: BO[tep].append((a, b, '')); co_bo = True
        else: con = True; cho = []; co_bo = False
    if co_bo: xa_cmt()
    return con
def ap(tep):
    T = VB[tep]; ra = []; vt = 0
    ds = sorted(BO[tep], key=lambda x: (x[0], -x[1]))
    for a, b, moi in ds:
        if a < vt: continue
        ra.append(T[vt:a]); ra.append(moi); vt = b
    ra.append(T[vt:]); t = ''.join(ra)
    t = re.sub(r'[ \t]+$', '', t, flags=re.M); t = re.sub(r'\n{3,}', '\n\n', t)
    return re.sub(r'\{\s*\n\s*\n', '{\n', t).strip() + '\n'
KF_CHET = set()
KF = {k.ten.split()[-1] for p in NAP for _, _, _, k in CAY[p] if isinstance(k, Khoi) and 'keyframes' in k.ten}
import copy
goc_bo = copy.deepcopy(BO)
tam = {}
for p in DON: quet(p, CAY[p]); tam[p] = ap(p)
con_lai = '\n'.join(re.sub(r'@(?:-webkit-)?keyframes\s+[-\w]+', '', tam.get(p, VB[p])) for p in NAP)
tim = con_lai + NOI
KF_CHET = {k for k in KF if not re.search(r'(?<![-\w])' + re.escape(k) + r'(?![-\w])', tim)}
BO = goc_bo
tong0 = tong1 = d0 = d1 = 0
print(f"{'tệp':34}{'dòng':>12}{'KB':>16}")
for p in DON:
    con = quet(p, CAY[p]); t = ap(p) if con else ''
    a, b = VB[p].count('\n'), t.count('\n'); x, y = len(VB[p].encode()), len(t.encode())
    tong0 += x; tong1 += y; d0 += a; d1 += b
    print(f'{p[4:]:34}{a:>5} → {b:<5}{x/1024:>7.1f} → {y/1024:<6.1f}' + ('' if t else '  RỖNG'))
    if GHI:
        if t: open(os.path.join(GOC, p), 'w', encoding='utf-8').write(t)
        else:
            os.remove(os.path.join(GOC, p)); HTML = re.sub(r'<link rel="stylesheet" href="' + re.escape(p) + r'[^>]*>(?:<!--.*?-->)?\n?', '', HTML)
if GHI: open(os.path.join(GOC, 'index.html'), 'w', encoding='utf-8').write(HTML)
print(f"{'TỔNG':34}{d0:>5} → {d1:<5}{tong0/1024:>7.1f} → {tong1/1024:<6.1f}"); print(dict(THONGKE), '· keyframes chết:', len(KF_CHET))
if CHITIET: print('LỚP/ID CHẾT:', ' '.join(sorted(CHET)))
if '--dong' in sys.argv:   # lớp được giữ chỉ vì có thể ghép động
    g = collections.defaultdict(list)
    for t, ok in sorted(LY.items()):
        if ok and t not in TU:
            vi = [p + '*' for p in TIEN if hop_dau(t, p)] or [p + '<số>' for p in TIEN_SO if t.rstrip('0123456789') == p] or ['*' + h for h in HAU if t.endswith(h)] or ['%s*%s' % m for m in MAU if t.startswith(m[0]) and t.endswith(m[1])]
            g[max(vi, key=len)].append(t)
    for k, v in sorted(g.items(), key=lambda x: -len(x[1])): print(f'{k:22}{len(v):>4}  ' + ' '.join(v)[:230])

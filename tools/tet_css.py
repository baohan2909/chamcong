A='../assets/tet/'
V={
 'mai':dict(ten='Mai vàng',
   grad='linear-gradient(140deg,#5C0710 0%,#96101A 40%,#C41822 76%,#DE3127 100%)',g1='rgba(255,206,92,.38)',g2='rgba(255,150,60,.18)',
   hinh=[('canh-mai',170,150,'right -8px top 6px','right -4px top 4px')],gl='day-long-vang',gls='day-long-nho-vang',song='song-vang',vien='vien-do',nen='nen-do',goc=('nhanh-mai','li-xi','nhanh-mai'),
   td=('#96101A','#E0A526','224,165,38','150,16,26','#FFF4EC','linear-gradient(135deg,#7A0C14 0%,#B3161F 55%,#DE3127 100%)'),
   tok='--track:#F5EBDD;--magenta:#A3131C;--gold:#E0A526;--line:#F0E2C8;--bg:#FFF9EF;--grad-mag:linear-gradient(135deg,#7A0C14,#D3202A)',
   btn='linear-gradient(135deg,#D9950F 0%,#F3C03C 52%,#FFE08A 100%)',btnc='#4A1206',glow='243,192,60',
   nav='linear-gradient(135deg,#7A0C14,#D3202A)',navc='#fff',lbl='#FFDF8E',bg='#FFF9EF',ic=('#A3131C','#B07A0A','#2C7A46'),meta='#5C0710'),
 'giaothua':dict(ten='Giao thừa',
   grad='linear-gradient(150deg,#040B1C 0%,#0A1B3A 42%,#12305A 78%,#1D4A80 100%)',g1='rgba(255,190,92,.30)',g2='rgba(90,140,220,.22)',
   hinh=[('long-den-lon',120,129,'right 2px top 2px','right 14px top 2px'),('phao-hoa',240,120,'right -22px top 62px','right 150px top 18px')],gl='',gls='day-long-nho-do',song='song-dem',vien='vien-lam',nen='nen-lam',goc=('li-xi','nhanh-mai','li-xi'),
   td=('#12305A','#C9983A','201,152,58','18,48,90','#EEF3FA','linear-gradient(135deg,#0A1B3A 0%,#12305A 55%,#2A629F 100%)'),
   tok='--track:#E6ECF3;--magenta:#B5142F;--gold:#D9A93E;--line:#DEE6F0;--bg:#F4F7FB;--grad-mag:linear-gradient(135deg,#8E0E1B,#D0252E)',
   btn='linear-gradient(135deg,#8E0E1B 0%,#B81822 52%,#DC3A34 100%)',btnc='#fff',glow='208,37,46',
   nav='linear-gradient(135deg,#0A1B3A,#1D4A80)',navc='#fff',lbl='#FFDF8E',bg='#F4F7FB',ic=('#12305A','#C41822','#A8770F'),meta='#040B1C'),
 'dao':dict(ten='Đào hồng',
   grad='linear-gradient(140deg,#6E1233 0%,#A32A50 42%,#C8456B 78%,#DD6A86 100%)',g1='rgba(255,214,190,.40)',g2='rgba(255,170,190,.20)',
   hinh=[('canh-dao',170,150,'right -8px top 6px','right -4px top 4px')],gl='day-long-vang',gls='day-long-nho-vang',song='song-hong',vien='vien-hong',nen='nen-hong',goc=('nhanh-dao','li-xi','nhanh-dao'),
   td=('#9A2348','#E08AA0','224,138,160','154,35,72','#FDF0F2','linear-gradient(135deg,#7A1638 0%,#A32A50 55%,#CF5075 100%)'),
   tok='--track:#F5E8EA;--magenta:#A32A50;--gold:#D9A93E;--line:#F5DDE0;--bg:#FFF7F6;--grad-mag:linear-gradient(135deg,#8C1D40,#C2395F)',
   btn='linear-gradient(135deg,#0F4D3A 0%,#17694E 52%,#25835F 100%)',btnc='#fff',glow='63,176,131',
   nav='linear-gradient(135deg,#8C1D40,#C2395F)',navc='#fff',lbl='#FFE6B8',bg='#FFF7F6',ic=('#A32A50','#1E7F5E','#B07A0A'),meta='#6E1233'),
 'chung':dict(ten='Bánh chưng',
   grad='linear-gradient(140deg,#082A17 0%,#10432A 42%,#1D6238 78%,#37874A 100%)',g1='rgba(255,220,120,.30)',g2='rgba(160,210,110,.18)',
   hinh=[('banh-chung',140,121,'right 0 bottom 14px','right 12px bottom 14px')],gl='day-long-do',gls='day-long-nho-do',song='song-xanh',vien='vien-xanh',nen='nen-xanh',goc=('banh-chung-nho','nhanh-mai','li-xi'),
   td=('#14532F','#7FAE4A','127,174,74','20,83,47','#F0F6EC','linear-gradient(135deg,#0B3520 0%,#14532F 55%,#2F8049 100%)'),
   tok='--track:#E9ECDD;--magenta:#B8232B;--gold:#D9A93E;--line:#E3E6CF;--bg:#FAF9EF;--grad-mag:linear-gradient(135deg,#8E0E1B,#D0252E)',
   btn='linear-gradient(135deg,#8E0E1B 0%,#B81822 52%,#DC3A34 100%)',btnc='#fff',glow='208,37,46',
   nav='linear-gradient(135deg,#0B3520,#2C7A46)',navc='#fff',lbl='#FFE39A',bg='#FAF9EF',ic=('#14532F','#B8232B','#A8770F'),meta='#082A17'),
 'son':dict(ten='Sơn mài',
   grad='linear-gradient(140deg,#070403 0%,#170B08 42%,#2B110D 78%,#4A1A14 100%)',g1='rgba(225,184,79,.32)',g2='rgba(160,40,25,.24)',
   hinh=[('canh-kim',170,150,'right -8px top 6px','right -4px top 4px')],gl='day-long-do',gls='day-long-nho-do',song='song-kim',vien='vien-kim',nen='nen-kim',goc=('nhanh-kim','li-xi','nhanh-kim'),
   td=('#5A1F17','#C9A24C','201,162,76','90,31,23','#FAF3E3','linear-gradient(135deg,#170B08 0%,#3A1512 55%,#7A2C20 100%)'),
   tok='--track:#EFE7D6;--magenta:#6E1B14;--gold:#E1B84F;--line:#E9DFC8;--bg:#FBF7EE;--grad-mag:linear-gradient(135deg,#8C6A1F,#E1B84F)',
   btn='linear-gradient(135deg,#B98A24 0%,#E1B84F 50%,#F8E2A0 100%)',btnc='#1E0F0C',glow='225,184,79',
   nav='linear-gradient(135deg,#B98A24,#EBCB72)',navc='#1E0F0C',lbl='#EBCB72',bg='#FBF7EE',ic=('#6E1B14','#8C6A1F','#3A1512'),meta='#070403'),
}
HERO='html.cd-k-{k} body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_),\nhtml.cd-k-{k} body.ns18-shell #page-huongdan .hd-hero:not(#_)'
out=[]
out.append('''/* ============================================================
   33-tet-v18.css — BỘ GIAO DIỆN TẾT ĐINH MÙI, 5 KIỂU (v18.281) — FILE SINH TỰ ĐỘNG (tools/tet_css.py)
   Bật khi <html class="cd-tet cd-k-KIỂU"> (js/core/13-chu-de.js). KIỂU: mai · giaothua · dao · chung · son.
   Phần CHUNG (vị trí dây lồng đèn, sóng nước, cành hoa, khoảng đệm) + phần MÀU riêng từng kiểu.
   Hình sinh bởi tools/tet_hinh.py ở assets/tet/*.svg (pháo hoa lấp lánh bằng SMIL trong SVG).
   ============================================================ */

/* ───────── CHUNG: khung băng tiêu đề ───────── */
html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_),
html.cd-tet body.ns18-shell #page-huongdan .hd-hero:not(#_){
  padding-top:34px!important;padding-bottom:26px!important;padding-right:88px!important;position:relative!important;overflow:hidden!important}
html.cd-tet body.ns18-shell #page-home.ns18 .hub-head:not(#_){padding:44px 122px 28px 18px!important;min-height:140px;position:relative!important;overflow:hidden!important}
@media (min-width:900px){
  html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_),
  html.cd-tet body.ns18-shell #page-huongdan .hd-hero:not(#_){padding-right:120px!important;padding-top:32px!important}
}
html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_)::before,
html.cd-tet body.ns18-shell #page-huongdan .hd-hero:not(#_)::before,
html.cd-tet body.ns18-shell #page-home.ns18 .hub-head:not(#_)::before,
html.cd-tet body.ns18-shell #page-chamcong.ns18 .cc-hero:not(#_)::before{
  content:''!important;display:block!important;position:absolute!important;left:0!important;right:0!important;top:-3px!important;bottom:auto!important;
  width:auto!important;height:40px!important;border-radius:0!important;opacity:1!important;transform:none!important;pointer-events:none;z-index:-1!important}
html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_)::after,
html.cd-tet body.ns18-shell #page-huongdan .hd-hero:not(#_)::after,
html.cd-tet body.ns18-shell #page-home.ns18 .hub-head:not(#_)::after,
html.cd-tet body.ns18-shell #page-chamcong.ns18 .cc-hero:not(#_)::after{
  content:''!important;display:block!important;position:absolute!important;left:0!important;right:0!important;bottom:-1px!important;top:auto!important;
  width:auto!important;height:16px!important;border-radius:0!important;opacity:1!important;transform:none!important;pointer-events:none;z-index:-1!important}
/* Dây lồng đèn + sóng nước nằm SAU nội dung nhờ z-index:-1 trong khung tự cô lập (isolation).
   KHÔNG ép con cháu position:relative — thẻ "Ca hôm nay" có hình trang trí đặt tuyệt đối,
   ép relative thì chúng rơi vào dòng chảy → thẻ phình cao gấp 3 (lỗi v18.237–v18.239). */
html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner,.hub-head):not(#_),
html.cd-tet body.ns18-shell #page-huongdan .hd-hero:not(#_),
html.cd-tet body.ns18-shell #page-chamcong.ns18 .cc-hero:not(#_){isolation:isolate}
html.cd-tet body.ns18-shell #page-chamcong.ns18 .cc-hero:not(#_){padding-top:16px!important}
html.cd-tet body.ns18-shell .ns18 :is(.cc-hero-page-title,.hub-head-title,.ct-banner-title):not(#_),
html.cd-tet body.ns18-shell .ns18 .lsc-hero h1:not(#_),
html.cd-tet body.ns18-shell #page-huongdan .hd-hero h2:not(#_){text-shadow:0 1px 12px rgba(0,0,0,.25);text-wrap:balance}
html.cd-tet body.ns18-shell .page.ns18{background:transparent!important}

/* ───────── CHUNG: nút lớn có vệt sáng lướt qua ───────── */
html.cd-tet body.ns18-shell .ns18 .btn-ai:not(#_){position:relative;overflow:hidden}
html.cd-tet body.ns18-shell .ns18 .btn-ai:not(#_)::after{content:'';position:absolute;top:0;bottom:0;left:-60%;width:40%;pointer-events:none;
  background:linear-gradient(100deg,transparent,rgba(255,255,255,.30),transparent);transform:skewX(-18deg);animation:tetAnh 5.5s ease-in-out infinite}
@keyframes tetAnh{0%,70%{left:-60%}100%{left:130%}}

/* ───────── CHUNG: điều hướng ───────── */
html.cd-tet body.ns18-shell #main-header:not(#_){overflow:visible!important}
html.cd-tet body.ns18-shell #main-header:not(#_)::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:6px;pointer-events:none;z-index:3}
html.cd-tet body.ns18-shell #ns18-bnav:not(#_)::before{content:'';position:absolute;left:0;right:0;top:-5px;height:6px;pointer-events:none}
html.cd-tet body.ns18-shell #ns18-sidebar:not(#_){padding-top:14px!important}
html.cd-tet body.ns18-shell #ns18-sidebar:not(#_)::before{content:'';position:absolute;left:0;right:0;top:0;height:6px;pointer-events:none}

/* ───────── CHUNG: trang chủ — nhành hoa / lì xì góc thẻ ───────── */
html.cd-tet body.ns18-shell #page-home.ns18 .hub-card:not(#_){position:relative}
html.cd-tet body.ns18-shell #page-home.ns18 .hub-card:not(:has(.hub-bdg)):not(#_)::after{content:'';position:absolute;top:7px;right:8px;width:40px;height:33px;pointer-events:none;
  background:center/contain no-repeat}

/* ───────── CHUNG: hoa rơi + đăng nhập ───────── */
#cd-hoa{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45}
html:not(.cd-tet) #cd-hoa{display:none}
html.cd-tet #login-screen::before{content:'';position:absolute;left:0;right:0;top:-3px;height:40px;pointer-events:none}
html.cd-tet #login-screen::after{content:'';position:absolute;left:0;right:0;bottom:0;height:40px;pointer-events:none}
html.cd-tet #login-screen .login-title{color:#fff!important}
html.cd-tet #login-screen .login-sub{color:rgba(255,255,255,.8)!important}
html.cd-tet #login-screen .login-box{position:relative;z-index:1;box-shadow:0 18px 50px -12px rgba(0,0,0,.45)!important}
@media (prefers-reduced-motion: reduce){ html.cd-tet body.ns18-shell .ns18 .btn-ai::after{animation:none;display:none} }
''')
def lop(v,co,may):
    """các lớp nền băng tiêu đề; co = tỉ lệ hình, may = 0 điện thoại, 1 máy tính"""
    h=[f"url({A}{n}.svg) {p1 if may else p0}/{round(w*co)}px {round(hh*co)}px no-repeat" for n,w,hh,p0,p1 in v['hinh']]
    return ',\n    '.join(h+[f"url({A}van-bang.svg) 0 0/160px 160px repeat",f"radial-gradient(ellipse at 82% -10%,{v['g1']},transparent 58%)",f"radial-gradient(ellipse at -5% 110%,{v['g2']},transparent 55%)",v['grad']])
for k,v in V.items():
    g=v['glow']; d=v['td']; nen=f"{v['bg']} url({A}{v['nen']}.svg) 0 0/260px 260px repeat"
    bong='box-shadow:0 1px 2px rgba(0,0,0,.08),0 12px 30px -10px rgba(%s,.45)!important'%d[3]
    day=lambda n,w,h: f"url({A}{n}.svg) 0 0/{w}px {h}px repeat-x" if n else 'none'
    P=f'html.cd-k-{k} body.ns18-shell'
    out.append(f'''
/* ═════════ KIỂU: {v['ten'].upper()} (cd-k-{k}) ═════════ */
html.cd-k-{k}{{--td-so:{d[0] if k in ('giaothua','chung') else '#14213A'};--td-dam:{d[0]};--td-sang:{d[1]};--td-rgb:{d[2]};--td-rgb2:{d[3]};--td-nhat:{d[4]};--td-grad:{d[5]};--tp-teal:{d[1]};--tp-teal-deep:{d[0]};--tp-tint:{d[4]};--tp-grad:{d[5]};--tp-glow:0 0 10px rgba({d[2]},.30)}}
html.cd-k-{k} .ns18, {P}{{--teal:{d[1]};--teal-deep:{d[0]};--teal-tint:{d[4]};--grad:{d[5]};{v['tok']};--glow:0 0 12px rgba({d[2]},.36)}}
{P}{{background:{nen}!important}}
{HERO.format(k=k)}{{
  background:{lop(v,.58,0)}!important;
  {bong}}}
{P} #page-home.ns18 .hub-head:not(#_){{
  background:{lop(v,.88,0)}!important;
  {bong}}}
@media (min-width:900px){{
{HERO.format(k=k)}{{
  background:{lop(v,.72,1)}!important}}
{P} #page-home.ns18 .hub-head:not(#_){{
  background:{lop(v,1.12,1)}!important}}
}}
{P} #page-chamcong.ns18 .cc-hero:not(#_){{
  background:url({A}van-bang.svg) 0 0/160px 160px repeat,radial-gradient(ellipse at 85% -10%,{v['g1']},transparent 58%),radial-gradient(ellipse at -5% 110%,{v['g2']},transparent 55%),{v['grad']}!important}}
{P} .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_)::before,
{P} #page-huongdan .hd-hero:not(#_)::before,
{P} #page-home.ns18 .hub-head:not(#_)::before,
{P} #page-chamcong.ns18 .cc-hero:not(#_)::before,
html.cd-k-{k} #login-screen::before{{background:{day(v['gl'],364,40)}!important}}
{P} .ns18 :is(.cc-hero-page,.lsc-hero,.ct-banner):not(#_)::after,
{P} #page-huongdan .hd-hero:not(#_)::after,
{P} #page-home.ns18 .hub-head:not(#_)::after,
{P} #page-chamcong.ns18 .cc-hero:not(#_)::after{{background:url({A}{v['song']}.svg) 0 100%/80px 16px repeat-x!important}}
html.cd-k-{k} #login-screen::after{{background:url({A}{v['song']}.svg) 0 100%/200px 40px repeat-x}}
{P} #main-header:not(#_)::after,
{P} #ns18-sidebar:not(#_)::before,
{P} #ns18-bnav:not(#_)::before{{background:url({A}{v['vien']}.svg) 0 0/28px 6px repeat-x}}
{P} .ns18 .cc-hero-page-label:not(#_),
{P} #page-home.ns18 .hub-head-label:not(#_),
{P} .ns18 .ct-banner-tag:not(#_),
{P} #page-huongdan .hd-hero .hd-eye:not(#_),
{P} #page-home.ns18 .hub-tet:not(#_){{color:{v['lbl']}!important}}
{P} .ns18 .btn-ai:not(#_),html.cd-k-{k} #login-screen .login-btn:not(#_){{background:{v['btn']}!important;color:{v['btnc']}!important;box-shadow:0 0 10px rgba({g},.34)!important}}
{P} .ns18 .btn-ai:not(#_) svg{{stroke:{v['btnc']}!important}}
{P} .ns18 .btn-ai:not(#_):hover{{box-shadow:0 0 16px rgba({g},.48)!important}}
{P} .ns18 .btn-ai:not(#_):active{{box-shadow:0 0 8px rgba({g},.25)!important}}
{P} #page-home.ns18 .hub-avatar:not(#_){{background:{v['nav']}!important;color:{v['navc']}!important;box-shadow:0 0 10px rgba({d[3]},.26)!important}}
{P} #ns18-bnav .bi.on:not(#_),
{P} :is(#ns18-sidebar,#ns18-drawer) .side-item.on:not(#_){{background:{v['nav']}!important;color:{v['navc']}!important;box-shadow:0 0 10px rgba({d[3]},.28)!important}}
{P} :is(#ns18-sidebar,#ns18-drawer) .side-item.on:not(#_) svg,
{P} #ns18-bnav .bi.on:not(#_) svg{{stroke:{v['navc']}!important}}
{P} #ns18-sidebar:not(#_){{background:#FFFFFF url({A}{v['nen']}.svg) 0 0/260px 260px repeat!important}}
'''+''.join(f"{P} #page-home.ns18 .hub-card:nth-child(3n{'+'+str(n+1) if n<2 else ''}) .hub-ic svg{{stroke:{v['ic'][n]}!important}}\n{P} #page-home.ns18 .hub-card:nth-child(3n{'+'+str(n+1) if n<2 else ''}):not(#_)::after{{background-image:url({A}{v['goc'][n]}.svg)}}\n" for n in range(3))+f'''{P} #page-home.ns18 .hub-bdg:not(#_){{background:{v['nav']}!important;color:{v['navc']}!important}}
html.cd-k-{k} #login-screen{{background:url({A}{v['hinh'][0][0]}.svg) right -14px top 40px/{round(v['hinh'][0][1]*1.24)}px auto no-repeat,url({A}van-bang.svg) 0 0/160px 160px repeat,radial-gradient(ellipse at 50% -10%,{v['g1']},transparent 60%),{v['grad']}!important}}
''')
    if k=='son':
        out.append(f'''/* Sơn mài: tiêu đề chữ ánh kim */
html.cd-k-son body.ns18-shell .ns18 :is(.cc-hero-page-title,.hub-head-title,.ct-banner-title):not(#_),
html.cd-k-son body.ns18-shell .ns18 .lsc-hero h1:not(#_),
html.cd-k-son body.ns18-shell #page-huongdan .hd-hero h2:not(#_){{
  background:linear-gradient(100deg,#B8892B 0%,#F6E3A1 38%,#D4AF37 55%,#FFF1C1 70%,#B8892B 100%);background-size:220% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:none!important;animation:kimAnh 6s linear infinite}}
@keyframes kimAnh{{0%{{background-position:0% 0}}100%{{background-position:220% 0}}}}
html.cd-k-son body.ns18-shell .ns18 .cc-hero-page-sub:not(#_){{color:rgba(241,215,138,.78)!important}}
''')
# THẺ CHỌN (luôn có)
out.append('''
/* ───────── THẺ CHỌN CHỦ ĐỀ (màn Giao diện) ───────── */
.cd-the{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:10px 0 4px}
@media (min-width:900px){.cd-the{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cd-o{position:relative;border:1.5px solid var(--line,#E6E2D8);border-radius:14px;background:#fff;padding:8px;cursor:pointer;text-align:left;font-family:inherit;
  transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease;-webkit-appearance:none;appearance:none}
.cd-o:hover{border-color:#3FB6A8;transform:translateY(-1px)}
.cd-o.on{border-color:var(--teal-deep,#1E5F63);box-shadow:0 0 0 3px rgba(30,95,99,.14)}
.cd-o .cd-xem{height:96px;border-radius:10px;overflow:hidden;position:relative;background:#F7F5F1}
.cd-o .cd-xem .h{position:absolute;left:6px;right:6px;top:6px;height:44px;border-radius:8px;overflow:hidden}
.cd-o .cd-xem .b{position:absolute;left:6px;width:46%;bottom:8px;height:16px;border-radius:6px}
.cd-o .cd-xem .c{position:absolute;right:6px;width:36%;bottom:8px;height:16px;border-radius:6px;background:#fff;border:1px solid #E6E2D8}
.cd-o .cd-xem .h::before{content:'';position:absolute;left:0;right:0;top:-2px;height:16px}
.cd-o .cd-xem .h::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:8px}
.cd-o.k-mac_dinh .cd-xem .h{background:linear-gradient(135deg,#182D3D,#1E5F63 50%,#3FB6A8)}
.cd-o.k-mac_dinh .cd-xem .b{background:linear-gradient(135deg,#182D3D,#1E5F63 50%,#3FB6A8);box-shadow:0 0 8px rgba(63,182,168,.35)}
.cd-o .cd-ten{display:flex;align-items:center;gap:6px;margin:8px 2px 0;font-size:13.5px;font-weight:800;color:var(--ink,#14213A)}
.cd-o .cd-mo{margin:2px 2px 2px;font-size:11.5px;color:var(--ink-3,#8A93A5);line-height:1.35}
.cd-o .cd-tick{position:absolute;top:14px;left:14px;width:22px;height:22px;border-radius:50%;background:#fff;color:var(--teal-deep,#1E5F63);display:none;align-items:center;justify-content:center;z-index:2;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.cd-o.on .cd-tick{display:flex}
.cd-hang{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 2px;border-top:1px solid var(--line,#E6E2D8);margin-top:10px}
.cd-hang .t{font-size:13.5px;font-weight:600;color:var(--ink,#14213A)}
.cd-hang .s{font-size:11.5px;color:var(--ink-3,#8A93A5);margin-top:2px}
.cd-sw{position:relative;width:44px;height:26px;flex:none;border-radius:13px;background:#D5DBE0;border:none;cursor:pointer;transition:background .16s ease;-webkit-appearance:none;appearance:none}
.cd-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .16s ease}
.cd-sw.on{background:var(--teal-deep,#1E5F63)}
.cd-sw.on::after{left:21px}
.cd-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0}
.cd-chips::-webkit-scrollbar{display:none}
.cd-chips button{flex:none;height:32px;padding:0 14px;border:1px solid var(--line,#E6E2D8);border-radius:999px;background:#fff;font:inherit;font-size:12.5px;font-weight:600;color:var(--ink-2,#4A5670);cursor:pointer;white-space:nowrap}
.cd-chips button.on{background:var(--teal-deep,#1E5F63);border-color:var(--teal-deep,#1E5F63);color:#fff}
.cd-seg{display:flex;gap:4px;padding:4px;background:var(--track,#EAEEF0);border-radius:12px}
.cd-seg button{flex:1;height:34px;border:none;border-radius:9px;background:transparent;font:inherit;font-size:13px;font-weight:600;color:var(--ink-2,#4A5670);cursor:pointer;-webkit-appearance:none;appearance:none}
.cd-seg button.on{background:var(--teal-deep,#1E5F63);color:#fff}
/* Băng chào trang chủ: hỏi xưng hô 1 lần (nền tối → nút kính mờ chữ trắng) */
#page-home .hub-dx{position:relative;z-index:1;display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px}
#page-home .hub-dx .t{font-size:12.5px;color:rgba(255,255,255,.82);font-weight:600}
#page-home .hub-dx button{height:32px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.34);background:rgba(255,255,255,.15);color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-appearance:none;appearance:none;transition:background .16s ease,transform .16s ease}
#page-home .hub-dx button:hover{background:rgba(255,255,255,.26);transform:translateY(-1px)}
.cd-link{border:none;background:none;padding:0;font:inherit;font-size:12px;font-weight:600;color:var(--teal-deep,#1E5F63);cursor:pointer;text-decoration:underline;text-underline-offset:2px}
''')
def xem(v,grad=None):
    h=v['hinh'][0]; hh=40; w=round(h[1]*hh/h[2])
    return f"url({A}{h[0]}.svg) right 0 top 1px/{w}px {hh}px no-repeat,url({A}van-bang.svg) 0 0/80px 80px,"+(grad or f"radial-gradient(ellipse at 82% -10%,{v['g1']},transparent 60%),{v['grad']}")
for k,v in V.items():
    out.append(f".cd-o.k-{k} .cd-xem{{background:{v['bg']} url({A}{v['nen']}.svg) 0 0/130px 130px}}\n"
      f".cd-o.k-{k} .cd-xem .h{{background:{xem(v)}}}\n"
      f".cd-o.k-{k} .cd-xem .h::after{{background:url({A}{v['song']}.svg) 0 100%/40px 8px repeat-x}}\n"
      f".cd-o.k-{k} .cd-xem .b{{background:{v['btn']};box-shadow:0 0 8px rgba({v['glow']},.35)}}\n")
out.append('''
/* Thẻ Ca hôm nay: sóng nước nằm DƯỚI nội dung (không che thanh tiến độ) */
html.cd-tet body.ns18-shell #page-chamcong.ns18 .cc-hero:not(#_)::after{height:16px!important}
''')
a,b=V['mai'],V['giaothua']
out.append(f'''
/* Ô xem trước "Ngày – đêm": nửa trái Mai vàng (ngày), nửa phải Giao thừa (tối) */
.cd-o.k-tu_dong .cd-xem{{background:linear-gradient(90deg,{a['bg']} 50%,{b['bg']} 50%)}}
.cd-o.k-tu_dong .cd-xem .h{{background:url({A}long-den-lon.svg) right 2px top 1px/37px 40px no-repeat,url({A}canh-mai.svg) left 34% top 1px/45px 40px no-repeat,url({A}van-bang.svg) 0 0/80px 80px,linear-gradient(90deg,#7A0C14 0%,#C41822 50%,#0A1B3A 50%,#1D4A80 100%)}}
.cd-o.k-tu_dong .cd-xem .h::after{{background:url({A}song-vang.svg) 0 100%/40px 8px repeat-x}}
.cd-o.k-tu_dong .cd-xem .b{{background:linear-gradient(90deg,#D9950F 0%,#FFE08A 50%,#8E0E1B 50%,#DC3A34 100%)}}
/* Biểu tượng thẻ canh trái thẳng hàng chữ, tránh đụng cành hoa góc phải */
html.cd-tet body.ns18-shell #page-home.ns18 .hub-card .hub-ic:not(#_){{justify-content:flex-start!important;margin-left:0!important}}
/* Bảng mời chọn giao diện */
.cd-o{{display:flex;flex-direction:column;justify-content:flex-start}}.cd-o .cd-xem{{width:100%;flex:none}}
html.cd-tet #page-home .hub-dx{{flex-wrap:nowrap;gap:6px}}html.cd-tet #page-home .hub-dx .t{{white-space:nowrap}}html.cd-tet #page-home .hub-dx button{{padding:0 11px}}
#cd-moi{{position:fixed;inset:0;z-index:2200;background:rgba(20,10,8,.52);display:flex;align-items:flex-end;justify-content:center;font-family:'Inter','Be Vietnam Pro',system-ui,sans-serif}}
#cd-moi .cd-moi-hop{{width:100%;max-width:560px;max-height:88vh;max-height:88dvh;background:#fff;border-radius:22px 22px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -12px 40px rgba(40,10,6,.28);animation:cdMoiLen .22s ease}}
@keyframes cdMoiLen{{from{{transform:translateY(24px);opacity:.4}}to{{transform:none;opacity:1}}}}
#cd-moi .cd-moi-dau{{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 16px 8px}}
#cd-moi .cd-moi-dau .t{{font-size:18px;font-weight:800;color:#14213A}}
#cd-moi .s{{font-size:12.5px;color:#5F6880;margin-top:3px}}
#cd-moi .x{{width:40px;height:40px;flex:none;border:0;border-radius:50%;background:#F3F1EC;color:#4A5670;display:flex;align-items:center;justify-content:center;cursor:pointer}}
#cd-moi .cd-moi-than{{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 16px 8px}}
#cd-moi .cd-moi-chan{{padding:12px 16px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #EFE9DD;text-align:center}}
#cd-moi .cd-moi-chan .s{{margin-top:8px}}
#cd-moi .ok{{width:100%;height:50px;border:0;border-radius:14px;font:inherit;font-size:15.5px;font-weight:800;color:#fff;background:var(--td-grad,linear-gradient(135deg,#182D3D 0%,#1E5F63 50%,#3FB6A8 100%));cursor:pointer}}
@media (min-width:900px){{#cd-moi{{align-items:center}}#cd-moi .cd-moi-hop{{max-width:760px;border-radius:22px}}}}
@media (prefers-reduced-motion:reduce){{#cd-moi .cd-moi-hop{{animation:none}}}}
/* Chip đếm ngày tới Tết ở băng chào trang chủ */
.hub-tet{{display:none}}
html.cd-tet body.ns18-shell #page-home.ns18 .hub-tet.co:not(#_){{display:inline-flex;align-items:center;height:24px;margin-top:9px;padding:0 10px;border-radius:12px;background:rgba(0,0,0,.30);border:1px solid rgba(255,223,142,.5);font-size:11.5px;font-weight:600;line-height:1;white-space:nowrap}}
''')
open(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','css','33-tet-v18.css'),'w').write('\n'.join(out))
import json
print(json.dumps({k:{'ten':v['ten'],'meta':v['meta']} for k,v in V.items()},ensure_ascii=False))

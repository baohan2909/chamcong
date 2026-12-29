# Sinh bộ hình Tết (assets/tet/*.svg). Chạy: python3 tools/tet_hinh.py
import math, random, os
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','tet'); os.makedirs(O,exist_ok=True)
f=lambda v:('%.2f'%v).rstrip('0').rstrip('.')
def ghi(t,w,h,body,defs='',vb=None,extra=''): open(f'{O}/{t}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{vb or f"0 0 {w} {h}"}"{extra}><defs>{defs}</defs>{body}</svg>')
CANH='M0,0C-3.2,-2.6 -8.6,-7 -7,-12.4C-5.8,-16 -2,-16.6 0,-14.6C2,-16.6 5.8,-16 7,-12.4C8.6,-7 3.2,-2.6 0,0Z'
def dhoa():
    return ('<radialGradient id="m" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop offset="0" stop-color="#F2A20C"/><stop offset=".45" stop-color="#FFC92E"/><stop offset="1" stop-color="#FFEE9C"/></radialGradient>'
     '<radialGradient id="d" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop offset="0" stop-color="#D93A63"/><stop offset=".4" stop-color="#F58CA6"/><stop offset="1" stop-color="#FFE1E8"/></radialGradient>'
     '<radialGradient id="k" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="16"><stop offset="0" stop-color="#8A5F12"/><stop offset=".5" stop-color="#D9AE4A"/><stop offset="1" stop-color="#FBE9B0"/></radialGradient>')
NHI={'m':('#B4501A','#8E2A12'),'d':('#B01C46','#FFE9A8'),'k':('#6E4A0C','#FFF3C8')}
def hoa(x,y,s,q=0,l='m',ng=1.0):
    vien={'m':'#E39A0B','d':'#E0708C','k':'#A97B1F'}[l]; a,b=NHI[l]
    p=''.join(f'<path d="{CANH}" transform="rotate({i*72})"/>' for i in range(5))
    lop=f'<g fill="url(#{l})" stroke="{vien}" stroke-width=".5">{p}</g>'
    if l=='d': lop=f'<g fill="url(#d)" stroke="{vien}" stroke-width=".4" transform="rotate(36) scale(1.06)">{p}</g>'+f'<g transform="scale(.82)">{lop}</g>'
    n=''.join(f'<path d="M0,0L{f(math.sin(t)*r)},{f(-math.cos(t)*r)}" stroke="{a}" stroke-width=".6"/><circle cx="{f(math.sin(t)*r)}" cy="{f(-math.cos(t)*r)}" r=".95" fill="{b}"/>' for t,r in ((i*math.pi/5+.2,5.6 if i%2 else 4.4) for i in range(10)))
    return f'<g transform="translate({f(x)},{f(y)}) rotate({f(q)}) scale({f(s)},{f(s*ng)})">{lop}{n}<circle r="1.5" fill="{a}"/></g>'
def nu(x,y,s,q,l='m'):
    c={'m':('#FFD84F','#5E7A2C'),'d':('#EE6E8D','#6B2A35'),'k':('#E3BE62','#7A5A1C')}[l]
    return f'<g transform="translate({f(x)},{f(y)}) rotate({f(q)}) scale({f(s)})"><path d="M0,0C-4.6,-2.4 -4.6,-8.4 0,-11.4C4.6,-8.4 4.6,-2.4 0,0Z" fill="{c[0]}"/><path d="M-3.2,-1.6C-3,-4 -1.6,-5 0,-3.4C1.6,-5 3,-4 3.2,-1.6L0,1.4Z" fill="{c[1]}"/></g>'
def la(x,y,s,q,l='m'):
    c={'m':'#6E9B3A','d':'#5C9A57','k':'#C99B3A'}[l]
    return f'<g transform="translate({f(x)},{f(y)}) rotate({f(q)}) scale({f(s)})"><path d="M0,0C-4.4,-4.4 -3.6,-12 0,-17C3.6,-12 4.4,-4.4 0,0Z" fill="{c}"/><path d="M0,-1L0,-14" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/></g>'
def nhanh(ds,go,sang):
    s=''
    for d,w in ds: s+=f'<path d="{d}" fill="none" stroke="{go}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{sang}" stroke-width="{f(w*.28)}" stroke-linecap="round" stroke-opacity=".5" transform="translate(-.5,-.8)"/>'
    return s
# Cành lớn vươn từ mép phải (viewBox 170x150)
def canh(t,l,go,sang):
    ds=[('M172,150C160,124 152,108 134,92C116,76 96,72 74,52',6.2),('M134,92C136,70 128,48 132,22',3.6),('M108,75C92,80 74,92 52,92',3),('M74,52C62,42 50,38 34,38',2.6),('M150,112C160,92 160,76 164,58',3),('M131,48C118,38 112,28 108,14',2.2),('M88,63C86,50 88,40 84,28',2)]
    b=nhanh(ds,go,sang)
    for a in ((60,91,.62,-120),(98,74,.7,150),(120,40,.6,-60),(158,84,.7,40),(48,40,.55,-30),(142,100,.8,-160),(86,40,.6,30)): b+=la(*a,l)
    for a in ((30,37,.72,-80),(108,12,.78,-10),(166,56,.72,20),(50,93,.7,-110),(84,26,.66,0),(133,20,.7,14),(116,30,.55,-60),(66,46,.5,-20)): b+=nu(*a,l)
    for a in ((74,54,1.22,8,1),(131,48,1.3,-14,1),(104,78,1.02,30,1),(150,110,1.35,12,1),(56,90,.86,-20,.94),(46,39,.74,40,.9),(160,74,.95,-30,.95),(112,24,.74,18,.9),(131,84,.82,44,1),(88,40,.66,-12,.92)): b+=hoa(a[0],a[1],a[2],a[3],l,a[4])
    ghi(t,170,150,b,dhoa())
canh('canh-mai','m','#5A3520','#B98256'); canh('canh-dao','d','#4A2A2A','#A8736A'); canh('canh-kim','k','#8A6420','#F3D98B')
# Nhành nhỏ góc thẻ (44x36)
def sprig(t,l,go,sang):
    b=nhanh([('M44,2C34,8 26,14 12,17',2),('M29,12C27,20 24,25 19,30',1.5)],go,sang)+la(36,7,.55,-160,l)+la(20,16,.5,-30,l)+nu(9,18,.55,-95,l)+nu(18,32,.5,-150,l)+hoa(28,13,.68,10,l)+hoa(16,17,.46,-20,l)+hoa(23,26,.42,30,l)
    ghi(t,44,36,b,dhoa())
sprig('nhanh-mai','m','#5A3520','#B98256'); sprig('nhanh-dao','d','#4A2A2A','#A8736A'); sprig('nhanh-kim','k','#8A6420','#F3D98B')
# Đèn lồng
def dlong(k):
    c={'do':('#FF7A54','#D8232B','#8E0C16'),'vang':('#FFF0B0','#F4BE3A','#C07A10')}[k]
    return f'<radialGradient id="l{k}" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="{c[0]}"/><stop offset=".55" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></radialGradient><radialGradient id="q{k}"><stop offset="0" stop-color="#FFC45A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC45A" stop-opacity="0"/></radialGradient>'
def long(x,y,s,k,dur=4,bg=0,chu=False):
    g={'do':'#F0C14B','vang':'#FFF1C0'}[k]; r={'do':'#7A0A12','vang':'#A8660C'}[k]; t={'do':'#F0C14B','vang':'#FFE08A'}[k]
    song=''.join(f'<ellipse cx="0" cy="13" rx="{rx}" ry="8.6" fill="none" stroke="{r}" stroke-opacity=".38" stroke-width=".6"/>' for rx in (3.4,7.4))
    ch=hoa(0,13,.36,0,'m') if chu else ''
    return (f'<g transform="translate({f(x)},{f(y)})"><g><animateTransform attributeName="transform" type="rotate" values="-5;5;-5" dur="{dur}s" begin="-{bg}s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/><g transform="scale({f(s)})">'
     f'<circle cx="0" cy="13" r="19" fill="url(#q{k})"/><path d="M0,0V4" stroke="{g}" stroke-width=".9"/><ellipse cx="0" cy="13" rx="10.6" ry="8.8" fill="url(#l{k})"/>{song}{ch}<rect x="-4.6" y="3" width="9.2" height="2.4" rx="1" fill="{g}"/><rect x="-4.6" y="20.6" width="9.2" height="2.4" rx="1" fill="{g}"/>'
     f'<path d="M0,23V26M-1.8,26L-2.2,32M0,26V33M1.8,26L2.2,32" stroke="{t}" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="0" cy="25.6" r="1.4" fill="{g}"/></g></g></g>')
def lx(x,y,s,q,dur=5,bg=0):
    return f'<g transform="translate({f(x)},{f(y)})"><g><animateTransform attributeName="transform" type="rotate" values="{q-6};{q+6};{q-6}" dur="{dur}s" begin="-{bg}s" repeatCount="indefinite"/><g transform="scale({f(s)})"><path d="M0,0V4" stroke="#F0C14B" stroke-width=".9"/><rect x="-6" y="4" width="12" height="17" rx="1.6" fill="#D3202A" stroke="#F6D47A" stroke-width=".7"/><path d="M-6,5.6C-2,10 2,10 6,5.6" fill="none" stroke="#F6D47A" stroke-width=".8"/><circle cx="0" cy="14" r="3" fill="#F3C84F"/><path d="M0,12.2V15.8M-1.8,14H1.8" stroke="#B3161F" stroke-width=".7"/></g></g></g>'
def day(t,w,h,k,ds,go):
    n=len(ds); seg=w/ (n/2 if n%2==0 else n)
    y=lambda x:2+5.4*math.sin(math.pi*((x%100)/100)) if w==400 else 1.5+3.6*math.sin(math.pi*((x%75)/75))
    b2=100 if w==400 else 75; dai=5.4 if w==400 else 3.6; top=2 if w==400 else 1.5
    p=f'M0,{top}'+''.join(f'Q{i*b2+b2/2},{top+dai*2} {(i+1)*b2},{top}' for i in range(w//b2))
    b=f'<path d="{p}" fill="none" stroke="{go}" stroke-width="1.3"/>'
    for i,(x,loai,s) in enumerate(ds): b+=lx(x,y(x),s,0,4.6+i*.3,i*.7) if loai=='x' else long(x,y(x),s,k,3.8+i*.37,i*.9)
    ghi(t,w,h,b,dlong(k))
for k,go in(('do','#D9A93A'),('vang','#F0C766')):
    day(f'day-long-{k}',400,44,k,[(24,'l',.82),(76,'l' if k=='do' else 'x',.98),(126,'x' if k=='do' else 'l',.92),(176,'l',1.06),(226,'l',.84),(276,'x',.92),(326,'l',1.04),(376,'l',.88)],go)
    day(f'day-long-nho-{k}',300,26,k,[(18,'l',.58),(57,'l',.68),(94,'x',.62),(131,'l',.66),(168,'l',.6),(206,'l',.7),(244,'x',.62),(282,'l',.62)],go)
# Lồng đèn lớn cho đêm giao thừa
ghi('long-den-lon',130,140,'<path d="M4,3C40,12 90,12 128,2" stroke="#D9A93A" stroke-width="1.4" fill="none"/>'+long(92,9,2.7,'do',5.2,0,True)+long(44,10,1.9,'do',4.4,1.6,True),dhoa()+dlong('do'))
# Pháo hoa (240x120)
def phao(t,mau):
    random.seed(9); b=''
    for i,(x,y,r,mm,bd) in enumerate(((58,46,34,0,0),(150,34,28,1,1.1),(206,72,22,2,2.2),(108,82,18,1,2.9))):
        n=18 if r>25 else 14; tia='';c=mau[mm]
        for j in range(n):
            a=2*math.pi*j/n; r1=r*(1 if j%2 else .74)
            tia+=f'<path d="M{f(math.sin(a)*r*.22)},{f(-math.cos(a)*r*.22)}L{f(math.sin(a)*r1)},{f(-math.cos(a)*r1)}" stroke="{c}" stroke-width="{1.3 if j%2 else .9}" stroke-linecap="round" stroke-dasharray="{f(r*.5)} {f(r)}"/><circle cx="{f(math.sin(a)*r1)}" cy="{f(-math.cos(a)*r1)}" r="{1.3 if j%2 else .9}" fill="#FFF4CF"/>'
        k='keyTimes="0;.12;.42;.8;1"'
        b+=f'<g transform="translate({x},{y})" opacity=".55"><animate attributeName="opacity" values="0;1;.85;0;0" {k} dur="4.4s" begin="{bd}s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="scale" values=".15;.8;1;1.08;1.08" {k} dur="4.4s" begin="{bd}s" repeatCount="indefinite"/>{tia}</g></g>'
    ghi(t,240,120,b)
phao('phao-hoa',('#FFD36B','#FF7B6B','#8FD8FF'))
# Lấp lánh vàng
random.seed(4); b=''
for i in range(11):
    x,y,s=random.uniform(8,232),random.uniform(10,108),random.uniform(2.2,5.4)
    b+=f'<path transform="translate({f(x)},{f(y)}) scale({f(s)})" d="M0,-1.3L.24,-.24L1.3,0L.24,.24L0,1.3L-.24,.24L-1.3,0L-.24,-.24Z" fill="#FFE9A8"><animate attributeName="opacity" values="0;1;0" dur="{f(2.4+random.random()*2)}s" begin="{f(random.random()*3)}s" repeatCount="indefinite"/></path>'
ghi('lap-lanh',240,120,b)
# Sóng nước (vảy) — chân băng tiêu đề
def song(t,v1,v2,net):
    b=''
    for hang,(oy,c) in enumerate(((14,v1),(23,v2))):
        for i in range(-1,4):
            x=i*40+(20 if hang else 0)
            b+=f'<g fill="none" stroke="{net}" stroke-width="1.1"><circle cx="{x+20}" cy="{oy+8}" r="19" fill="{c}"/><circle cx="{x+20}" cy="{oy+8}" r="13.4"/><circle cx="{x+20}" cy="{oy+8}" r="7.8"/></g>'
    ghi(t,120,24,b)
song('song-vang','#F7D98C','#FFF1C9','#C98E1E'); song('song-hong','#FFD3DC','#FFF0F2','#D9778E'); song('song-xanh','#CFE3B6','#F1F6E2','#6B9550'); song('song-dem','#20497A','#2F629B','#E5C063'); song('song-kim','#3A2412','#5A3A18','#E1B84F')
# Hoa văn chìm trên băng (160x160) và trên nền trang (260x260)
def may(x,y,s,c,o): return f'<path transform="translate({x},{y}) scale({s})" d="M0,10H34C40,10 40,2 33,2C31,-6 19,-7 16,0C12,-4 5,-2 6,4C0,4 -2,10 0,10M22,5C22,1 28,1 28,5C28,8 24,8 24,5.6" fill="none" stroke="{c}" stroke-opacity="{o}" stroke-width="1.3" stroke-linecap="round"/>'
def mvien(x,y,s,q,c,o): return f'<g transform="translate({x},{y}) rotate({q}) scale({s})" fill="none" stroke="{c}" stroke-opacity="{o}" stroke-width="{f(1/s)}">'+''.join(f'<path d="{CANH}" transform="rotate({i*72})"/>' for i in range(5))+f'<circle r="2.4"/></g>'
ghi('van-bang',160,160,may(8,24,1,'#fff',.17)+mvien(112,34,1,12,'#fff',.15)+may(92,92,1.1,'#fff',.15)+mvien(36,98,.7,-20,'#fff',.16)+may(20,142,.8,'#fff',.13)+mvien(136,136,.55,30,'#fff',.15))
for t,c,o in(('do','#B8232B',.075),('hong','#C2395F',.085),('xanh','#2C7A46',.085),('lam','#1B4F86',.075),('kim','#9C7A22',.10)):
    ghi(f'nen-{t}',260,260,mvien(48,52,1.25,10,c,o)+may(150,40,1.3,c,o)+mvien(206,122,.9,-16,c,o)+may(26,150,1.2,c,o)+mvien(120,196,1.1,28,c,o)+may(180,222,1,c,o)+mvien(28,236,.6,0,c,o))
# Viền hồi văn trên thanh điều hướng (28x6)
def vien(t,n,k): ghi(t,28,6,f'<rect width="28" height="6" fill="{n}"/><path d="M1,5V1H11V4H5V2.8H8M15,5V1H25V4H19V2.8H22" fill="none" stroke="{k}" stroke-width=".9"/>')
vien('vien-do','#A3131C','#F6D47A'); vien('vien-lam','#12305A','#F0C766'); vien('vien-hong','#B03055','#FFE1B0'); vien('vien-xanh','#14532F','#F2D27A'); vien('vien-kim','#1E0F0C','#E1B84F')
# Lì xì góc thẻ (34x38)
ghi('li-xi',38,38,'<g transform="rotate(12 19 19)"><rect x="8" y="3" width="21" height="31" rx="2.6" fill="url(#a)" stroke="#F6D47A" stroke-width="1"/><path d="M8,6C14,15 23,15 29,6" fill="#B3161F" stroke="#F6D47A" stroke-width="1"/><circle cx="18.5" cy="12.6" r="2.4" fill="#F3C84F"/>'+hoa(18.5,23.5,.42,0,'m')+'</g>',dhoa()+'<linearGradient id="a" x2="1" y2="1"><stop stop-color="#E93A3A"/><stop offset="1" stop-color="#B3161F"/></linearGradient>')
# Bánh chưng + nhành mai (150x130) và bản nhỏ (38x38)
def banh(x,y,s,q=0):
    lat=''.join(f'<path d="M{p},-1V61" /><path d="M-1,{p}H61"/>' for p in (20,40))
    return f'<g transform="translate({x},{y}) rotate({q}) scale({s})"><path d="M4,60L10,72H68L60,60Z" fill="#1E5A2C"/><path d="M60,4L70,12V70L60,60Z" fill="#184A25"/><rect width="60" height="60" rx="5" fill="url(#ld)"/><g stroke="#0F3F20" stroke-opacity=".28" stroke-width=".8"><path d="M6,2V58M13,2V58M27,2V58M33,2V58M47,2V58M54,2V58"/></g><g stroke="#C9A55A" stroke-width="3.2">{lat}</g><g stroke="#F6E3AE" stroke-width="1.8">{lat}</g><rect x="20" y="20" width="20" height="20" transform="rotate(45 30 30)" fill="#D3202A" stroke="#F6D47A" stroke-width="1.2"/>{hoa(30,30,.5,0,"m")}</g>'
LD='<linearGradient id="ld" x2="1" y2="1"><stop stop-color="#6DA84A"/><stop offset=".5" stop-color="#3F8038"/><stop offset="1" stop-color="#27602C"/></linearGradient>'
ghi('banh-chung',150,130,nhanh([('M150,8C126,20 112,34 86,38',3.4),('M120,26C112,14 104,10 94,8',2.2)],'#5A3520','#B98256')+la(134,18,.8,-140)+nu(92,8,.8,-60)+banh(74,50,.94,4)+banh(22,64,.76,-7)+hoa(112,30,1.05,10)+hoa(90,38,.8,-20)+hoa(136,14,.78,30),dhoa()+LD)
ghi('banh-chung-nho',38,38,banh(6,4,.42,6),dhoa()+LD)
print(len(os.listdir(O)),sum(os.path.getsize(O+'/'+x) for x in os.listdir(O)))

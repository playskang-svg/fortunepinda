// 운세핀다(fortune.pinda.kr) 정적 허브 & 운세 종류별 하위 페이지 생성기
import fs from 'node:fs';
import path from 'node:path';
import { lastmodStore } from './tools/lastmod.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const PUB = path.join(ROOT, 'public');
const ORIGIN = 'https://fortune.pinda.kr';
const TODAY = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonLd = obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const ANALYTICS = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-V0SNJ0D0Y9"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-V0SNJ0D0Y9');gtag('config','G-T83ZWG5KN1');</script><script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zc1l5z2vah");</script>`;

const FAMILY = [
  { id: 'saju', name: '사주핀다AI', url: 'https://saju.pinda.kr/', desc: 'AI 사주 선생님 1:1 상담·심화 풀이' },
  { id: 'palja', name: '팔자핀다', url: 'https://palja.pinda.kr/', desc: '사주×MBTI 무료 풀이·2027 신년운세' },
  { id: 'taro', name: '타로핀다', url: 'https://taro.pinda.kr/', desc: '고민을 떠올리며 고르는 타로' },
  { id: 'insang', name: '인생핀다', url: 'https://insang.pinda.kr/', desc: '만세력·대운표·관상·오늘의 운세' },
  { id: 'fortune', name: '운세핀다', url: 'https://fortune.pinda.kr/', desc: '무료 사주·타로·신년운세 허브' },
];

const BASE_CSS = `*{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#e9e2d2;--card:#fffbf5;--dark:#262b38;--muted:#6b7280;
  --accent:#d4574a;--gold:#c49a3a;--green:#3d8b6e;--blue:#4a6fa5;--purple:#7c5295;
  --radius:1.1rem;--shadow:0 2px 12px rgba(0,0,0,.08)
}
html{font-family:Pretendard,-apple-system,sans-serif;background:var(--bg);color:var(--dark);line-height:1.6}
body{min-height:100dvh;padding-bottom:env(safe-area-inset-bottom)}
header{display:flex;align-items:center;justify-content:space-between;gap:.8rem;padding:.85rem 1rem;background:var(--bg);position:sticky;top:0;z-index:90;border-bottom:1px solid rgba(0,0,0,.05)}
.logo{display:flex;align-items:center;gap:.4rem;font-weight:800;font-size:1.05rem;color:var(--dark);text-decoration:none;flex-shrink:0}
.logo svg{width:26px;height:26px}
header nav{display:flex;gap:.45rem;overflow-x:auto;-webkit-overflow-scrolling:touch}
header nav::-webkit-scrollbar{display:none}
header nav a{font-size:.78rem;color:var(--dark);padding:.38rem .68rem;border-radius:2rem;border:1px solid rgba(0,0,0,.1);text-decoration:none;white-space:nowrap;transition:background .15s}
header nav a:hover,header nav a[aria-current="page"]{background:var(--dark);color:#fff;border-color:var(--dark)}
main{max-width:1080px;margin:0 auto}
header{padding-left:max(1rem,calc((100% - 1080px)/2 + 1rem));padding-right:max(1rem,calc((100% - 1080px)/2 + 1rem))}
.intro-band{padding:1.2rem 1rem 1rem}
.intro-band h1{font-size:1.55rem;font-weight:800;line-height:1.3;margin-bottom:.45rem;letter-spacing:-.02em}
.intro-band p{font-size:.92rem;color:#4b5563;max-width:720px}
.car{display:flex;flex-direction:column;gap:1rem;padding:0 1rem 1.5rem}
.hero{display:flex;flex-direction:column;background:var(--card);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden;text-decoration:none;color:inherit;transition:transform .15s,box-shadow .15s}
.hero:hover{transform:translateY(-3px);box-shadow:0 6px 20px rgba(0,0,0,.12)}
.hero.palja{background:linear-gradient(135deg,#fff8f0 0%,#ffecd9 100%)}
.hero.saju{background:linear-gradient(135deg,#f5f0ff 0%,#ede4ff 100%)}
.hero.insang{background:linear-gradient(135deg,#f0f7f4 0%,#dff0e8 100%)}
.hero.taro{background:linear-gradient(135deg,#f8f4ff 0%,#efe6ff 100%)}
.hero-top{padding:1.25rem 1.25rem .5rem;display:flex;justify-content:space-between;align-items:flex-start}
.hero-txt{flex:1}
.badge{display:inline-block;font-size:.65rem;font-weight:700;padding:.25rem .6rem;border-radius:2rem;margin-bottom:.5rem}
.badge.new{background:var(--accent);color:#fff}
.badge.ai{background:var(--purple);color:#fff}
.badge.free{background:var(--green);color:#fff}
.badge.taro{background:var(--blue);color:#fff}
.hero h3{font-size:1.3rem;font-weight:800;margin-bottom:.35rem;line-height:1.3}
.hero p{font-size:.85rem;color:var(--muted);line-height:1.5}
.hero-img{width:90px;height:90px;flex-shrink:0;margin-left:.5rem}
.hero-img img{width:100%;height:100%;object-fit:cover;border-radius:.8rem;display:block}
.hero-bottom{display:flex;align-items:center;gap:.5rem;padding:.75rem 1.25rem 1.1rem;flex-wrap:wrap}
.tag{font-size:.7rem;color:var(--muted);background:rgba(0,0,0,.04);padding:.2rem .55rem;border-radius:1rem}
.cta{margin-left:auto;font-size:.8rem;font-weight:600;color:var(--accent)}
.quick{display:flex;gap:.6rem;padding:0 1rem 1.5rem;overflow-x:auto;-webkit-overflow-scrolling:touch}
.quick::-webkit-scrollbar{display:none}
.qlink{flex-shrink:0;display:flex;flex-direction:column;align-items:center;gap:.35rem;padding:.8rem 1rem;background:var(--card);border-radius:.9rem;box-shadow:var(--shadow);text-decoration:none;color:var(--dark);font-size:.75rem;min-width:72px;text-align:center;transition:transform .12s}
.qlink:hover{transform:scale(1.04)}
.qlink .icon{font-size:1.5rem}
.sec{padding:1.25rem 1rem;scroll-margin-top:64px}
.sec h2{font-size:1.1rem;font-weight:800;margin-bottom:.85rem;display:flex;align-items:center;gap:.5rem}
.sec h2 .more{margin-left:auto;font-size:.75rem;font-weight:500;color:var(--muted);text-decoration:none}
.hub-grid{display:grid;grid-template-columns:1fr;gap:.75rem}
.hub-card{display:flex;flex-direction:column;gap:.35rem;padding:1.05rem 1.15rem;background:var(--card);border-radius:.95rem;box-shadow:var(--shadow);text-decoration:none;color:inherit;border:1px solid rgba(0,0,0,.04);transition:transform .12s}
.hub-card:hover{transform:translateY(-2px)}
.hub-card .hub-k{font-size:.72rem;font-weight:700;color:var(--accent)}
.hub-card h3{font-size:1rem;font-weight:700;line-height:1.35}
.hub-card p{font-size:.82rem;color:var(--muted);line-height:1.5}
.list{display:flex;flex-direction:column;gap:.6rem}
.item{display:flex;align-items:center;gap:.85rem;padding:.9rem 1rem;background:var(--card);border-radius:.8rem;box-shadow:var(--shadow);text-decoration:none;color:inherit;transition:background .12s}
.item:hover{background:#fff}
.item .icon{font-size:1.55rem;flex-shrink:0}
.item-txt{flex:1}
.item-txt strong{font-size:.9rem;font-weight:600;display:block;margin-bottom:.15rem}
.item-txt span{font-size:.76rem;color:var(--muted)}
.item .arrow{color:var(--muted);font-size:.9rem}
.features{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;padding:0 1rem 1.5rem}
.feat{display:flex;flex-direction:column;align-items:center;text-align:center;padding:1.1rem .8rem;background:var(--card);border-radius:.9rem;box-shadow:var(--shadow);text-decoration:none;color:inherit}
.feat .icon{font-size:1.8rem;margin-bottom:.4rem}
.feat strong{font-size:.85rem;font-weight:600;margin-bottom:.2rem}
.feat span{font-size:.72rem;color:var(--muted)}
.sit{display:grid;grid-template-columns:1fr;gap:.6rem}
.sit a{display:flex;align-items:center;gap:.75rem;padding:.85rem 1rem;background:var(--card);border-radius:.8rem;box-shadow:var(--shadow);text-decoration:none;color:inherit;font-size:.85rem}
.sit a b{font-weight:700}
.sit a em{font-style:normal;margin-left:auto;color:var(--accent);font-weight:600;font-size:.78rem;white-space:nowrap}
.sit a .icon{font-size:1.4rem}
.reads{display:grid;grid-template-columns:1fr;gap:.55rem}
.reads a{display:block;padding:.85rem 1rem;background:var(--card);border-radius:.8rem;box-shadow:var(--shadow);text-decoration:none;color:inherit;font-size:.86rem;line-height:1.45}
.reads a small{display:block;color:var(--muted);font-size:.72rem;margin-top:.2rem}
.faq details{background:var(--card);border-radius:.85rem;padding:.9rem 1.05rem;box-shadow:var(--shadow);margin-bottom:.6rem}
.faq summary{font-weight:700;font-size:.92rem;cursor:pointer}
.faq details p{margin-top:.5rem;font-size:.86rem;color:#4b5563}
.article-wrap{max-width:780px;margin:0 auto;padding:1.2rem 1rem 2rem}
.crumb{font-size:.8rem;color:var(--muted);margin-bottom:.7rem}
.crumb a{color:var(--muted);text-decoration:none}
.crumb a:hover{text-decoration:underline}
.article-wrap h1{font-size:1.65rem;font-weight:800;line-height:1.32;margin-bottom:.6rem}
.article-lead{font-size:.95rem;color:#4b5563;margin-bottom:1.25rem;line-height:1.7}
.article-box{background:var(--card);border-radius:1rem;padding:1.2rem 1.25rem;box-shadow:var(--shadow);margin-bottom:1rem}
.article-box h2{font-size:1.12rem;font-weight:800;margin-bottom:.6rem}
.article-box h3{font-size:.96rem;font-weight:700;margin:1rem 0 .35rem}
.article-box p{font-size:.9rem;color:#374151;margin-bottom:.65rem;line-height:1.7}
.article-box ul{padding-left:1.15rem;margin-bottom:.65rem}
.article-box li{font-size:.88rem;color:#374151;margin-bottom:.35rem}
.tbl-wrap{overflow-x:auto;margin:.6rem 0}
table{width:100%;border-collapse:collapse;font-size:.85rem}
th,td{border:1px solid rgba(0,0,0,.09);padding:.55rem .65rem;text-align:left;vertical-align:top}
th{background:#f4ede0;font-weight:700}
.cta-row{display:flex;flex-wrap:wrap;gap:.55rem;margin-top:.9rem}
.cta-btn{display:inline-flex;align-items:center;gap:.3rem;padding:.65rem 1.05rem;border-radius:.75rem;background:var(--accent);color:#fff;font-weight:700;font-size:.86rem;text-decoration:none}
.cta-btn.sub{background:var(--dark)}
.rel-grid{display:grid;grid-template-columns:1fr;gap:.6rem;margin-top:.6rem}
.rel-grid a{display:block;padding:.85rem 1rem;background:var(--card);border-radius:.8rem;box-shadow:var(--shadow);text-decoration:none;color:inherit}
.rel-grid b{display:block;font-size:.9rem;margin-bottom:.15rem}
.rel-grid span{font-size:.76rem;color:var(--muted)}
.family{display:flex;flex-wrap:wrap;justify-content:center;gap:.45rem .95rem;margin:.9rem 0 .35rem}
.family a{text-decoration:none;font-weight:700;color:var(--dark)}
.family a:hover{text-decoration:underline}
footer{text-align:center;padding:2rem 1rem 2.5rem;color:var(--muted);font-size:.74rem;border-top:1px solid rgba(0,0,0,.06)}
footer a{color:inherit}
@media(min-width:600px){
  .car,.sit,.reads,.hub-grid,.rel-grid{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
  .quick{display:grid;grid-template-columns:repeat(6,1fr);overflow:visible}
  .qlink{min-width:0}
  .features{grid-template-columns:repeat(4,1fr)}
}
@media(min-width:900px){
  .hub-grid{grid-template-columns:repeat(3,1fr)}
  .hero-img{width:120px;height:120px}
}`;

const TRACK_SCRIPT = `<script>
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[data-family]');if(!a)return;
  var place=a.getAttribute('data-place')||(a.classList.contains('hero')?'hero':'link');
  if(typeof gtag==='function')gtag('event','family_click',{to:a.getAttribute('data-family'),from:'fortune',placement:place,link_url:a.href,transport_type:'beacon'});
},true);
</script>`;

const SUBPAGES = [
  {
    slug: 'today',
    nav: '오늘의 운세',
    kicker: '매일 확인하는 하루 흐름',
    title: '오늘의 운세 무료 보는 법 | 일진·띠별·타로 하루 흐름 - 운세핀다',
    h1: '오늘의 운세, 내 생일과 띠로 무료로 보는 법',
    desc: '오늘의 운세를 일진(간지), 12띠, 하루 한 장 타로까지 세 가지 방식으로 비교하고 회원가입 없이 생년월일만으로 무료로 바로 확인하는 방법을 알기 쉽게 정리했어요.',
    lead: '오늘 하루가 왜 유독 가볍거나 막히는지 궁금할 때가 있어요. 오늘의 운세는 내 사주의 일간과 오늘의 일진이 만나는 흐름, 12띠별 하루 운세, 그리고 지금 고민에 답하는 타로 한 장까지 세 가지 시선으로 나눠 보면 훨씬 또렷해져요.',
    sections: [
      {
        h2: '오늘의 운세를 보는 3가지 기준',
        p: [
          '같은 날짜라도 사람마다 체감하는 흐름이 달라요. 어떤 기준으로 보느냐에 따라 오늘 챙겨야 할 포인트가 달라지거든요.',
        ],
        table: {
          head: ['방식', '필요한 정보', '이런 날에 잘 맞아요', '바로 보기'],
          rows: [
            ['일간 × 오늘 일진 운세', '양력 생년월일', '오늘의 에너지, 일·돈·관계 강약을 알고 싶을 때', '<a href="https://insang.pinda.kr/today" data-family="insang" data-place="today_tbl">인생핀다 오늘의 운세</a>'],
            ['12띠 오늘의 운세', '출생 연도(띠)', '생일 입력 없이 빠르게 하루 분위기를 훑고 싶을 때', '<a href="https://saju.pinda.kr/today" data-family="saju" data-place="today_tbl">사주핀다AI 띠별 운세</a>'],
            ['오늘의 타로 한 장', '고민 한 줄', '오늘 앞두고 있는 약속·연락·결정이 신경 쓰일 때', '<a href="https://taro.pinda.kr/?genre=today" data-family="taro" data-place="today_tbl">타로핀다 오늘의 타로</a>'],
          ],
        },
      },
      {
        h2: '오늘의 운세를 잘 활용하는 팁',
        ul: [
          '아침에 한 번만 가볍게 읽고, 오늘 조심할 행동 한 가지만 기억해 두세요.',
          '띠별 운세는 큰 분위기를, 일간 기준 오늘의 운세는 내 성향에 맞춘 세부 흐름을 보여 줘요.',
          '중요한 미팅이나 연락을 앞뒀다면 사주 일진으로 흐름을 보고, 타로 한 장으로 타이밍을 함께 점검해 보세요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://insang.pinda.kr/today', fam: 'insang', label: '일진 기준 오늘의 운세 보기 →' },
      { href: 'https://saju.pinda.kr/today', fam: 'saju', label: '12띠 오늘의 운세 보기 →', sub: true },
      { href: 'https://taro.pinda.kr/?genre=today', fam: 'taro', label: '오늘의 타로 한 장 뽑기 →', sub: true },
    ],
    faq: [
      ['오늘의 운세는 매일 몇 시에 바뀌나요?', '한국 표준시(KST) 자정(00:00)을 기준으로 날짜와 오늘의 일진이 새로 바뀝니다.'],
      ['태어난 시간을 몰라도 오늘의 운세를 볼 수 있나요?', '네. 오늘의 운세는 태어난 날의 일간과 오늘 일진을 비교하므로, 시간을 몰라도 양력 생년월일만으로 정확히 볼 수 있어요.'],
      ['무료 오늘의 운세는 회원가입이 필요한가요?', '핀다 운세 서비스는 가입이나 이메일 입력 없이 바로 무료로 확인할 수 있어요.'],
    ],
  },
  {
    slug: 'ddi',
    nav: '띠별 운세',
    kicker: '12지신 띠별 흐름과 삼재',
    title: '띠별 운세 무료 총정리 | 12띠 성향과 2027년 흐름 - 운세핀다',
    h1: '띠별 운세 총정리: 12띠 기질과 2027 정미년 흐름',
    desc: '쥐띠부터 돼지띠까지 12띠의 기본 성향과 2027년 정미년 핵심 흐름, 1~2월생 입춘 기준 띠 확인법과 날삼재 띠까지 한눈에 무료로 확인할 수 있게 정리했어요.',
    lead: '띠별 운세는 태어난 해의 지지(12지신)를 바탕으로 한 해의 흐름과 일상의 리듬을 살피는 가장 친숙한 운세예요. 특히 1월과 2월 초에 태어났다면 양력 새해가 아니라 입춘 시각을 기준으로 내 진짜 띠를 먼저 확인하는 게 중요해요.',
    sections: [
      {
        h2: '12띠 한눈에 보기 (2027 정미년 기준)',
        p: ['2027년은 정미년(丁未年, 양의 해)이에요. 12띠마다 미(未)와 만나는 합·충·삼합의 결이 달라 한 해의 핵심 포인트도 달라져요.'],
        table: {
          head: ['띠', '2027 정미년 핵심 키워드', '상세 보기'],
          rows: [
            ['쥐띠 · 소띠', '관계 조율과 생활 기반 점검이 필요한 해', '<a href="https://palja.pinda.kr/guide/2027-rat-tti-unse/" data-family="palja" data-place="ddi_tbl">쥐띠</a> · <a href="https://palja.pinda.kr/guide/2027-ox-tti-unse/" data-family="palja" data-place="ddi_tbl">소띠</a>'],
            ['호랑이띠 · 토끼띠', '삼합·확장 흐름 속 마무리와 정비가 중요한 해', '<a href="https://palja.pinda.kr/guide/2027-tiger-tti-unse/" data-family="palja" data-place="ddi_tbl">호랑이띠</a> · <a href="https://palja.pinda.kr/guide/2027-rabbit-tti-unse/" data-family="palja" data-place="ddi_tbl">토끼띠</a>'],
            ['용띠 · 뱀띠', '활동 반경이 넓어지고 실속을 챙기는 해', '<a href="https://palja.pinda.kr/guide/2027-dragon-tti-unse/" data-family="palja" data-place="ddi_tbl">용띠</a> · <a href="https://palja.pinda.kr/guide/2027-snake-tti-unse/" data-family="palja" data-place="ddi_tbl">뱀띠</a>'],
            ['말띠 · 양띠', '육합과 본명년, 내 자리를 단단히 다지는 해', '<a href="https://palja.pinda.kr/guide/2027-horse-tti-unse/" data-family="palja" data-place="ddi_tbl">말띠</a> · <a href="https://palja.pinda.kr/guide/2027-sheep-tti-unse/" data-family="palja" data-place="ddi_tbl">양띠</a>'],
            ['원숭이띠 · 닭띠', '실력 발휘와 평가, 재정비의 균형이 좋은 해', '<a href="https://palja.pinda.kr/guide/2027-monkey-tti-unse/" data-family="palja" data-place="ddi_tbl">원숭이띠</a> · <a href="https://palja.pinda.kr/guide/2027-rooster-tti-unse/" data-family="palja" data-place="ddi_tbl">닭띠</a>'],
            ['개띠 · 돼지띠', '정리와 새 판 짜기, 날삼재 마무리 구간', '<a href="https://palja.pinda.kr/guide/2027-dog-tti-unse/" data-family="palja" data-place="ddi_tbl">개띠</a> · <a href="https://palja.pinda.kr/guide/2027-pig-tti-unse/" data-family="palja" data-place="ddi_tbl">돼지띠</a>'],
          ],
        },
      },
      {
        h2: '1~2월생 띠가 헷갈릴 때 확인하는 법',
        p: [
          '사주와 전통 띠 계산에서는 양력 1월 1일이나 설날이 아니라 매년 2월 4일 전후의 입춘(立春) 시각을 기준으로 띠가 바뀌어요.',
          '예를 들어 2월 초에 태어났다면 출생 연도와 시각에 따라 앞 해의 띠일 수도, 해당 해의 띠일 수도 있어요. 팔자핀다 띠 계산기에서 입춘 분 단위 기준으로 바로 확인해 보세요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://insang.pinda.kr/ddi', fam: 'insang', label: '12띠 오늘의 운세 보기 →' },
      { href: 'https://palja.pinda.kr/tti/', fam: 'palja', label: '입춘 기준 내 띠 계산기 →', sub: true },
      { href: 'https://saju.pinda.kr/t/samjae', fam: 'saju', label: '2027 삼재 나이 확인 →', sub: true },
    ],
    faq: [
      ['2027년 삼재에 해당하는 띠는 무엇인가요?', '2027년 정미년은 돼지띠·토끼띠·양띠가 삼재의 마지막 해인 날삼재에 해당합니다.'],
      ['설날 전에 태어나면 전년도 띠인가요?', '사주 명리에서는 설날이 아닌 입춘 시각을 기준으로 띠가 바뀝니다. 입춘 이전에 태어났다면 전년도 띠로 봅니다.'],
      ['같은 띠인데 왜 사람마다 운세가 다를까요?', '띠는 사주 여덟 글자 중 연지(한 글자)만 본 큰 흐름이기 때문이에요. 정확한 흐름은 월주·일주·대운을 함께 봐야 해요.'],
    ],
  },
  {
    slug: '2027',
    nav: '2027 신년운세',
    kicker: '정미년 새해 총운·토정비결',
    title: '2027 신년운세 총정리 | 정미년 입춘·월별 흐름·토정비결 - 운세핀다',
    h1: '2027년 정미년 신년운세 무료 총정리',
    desc: '2027년 정미년(丁未年)의 입춘 시각부터 내 사주 열두 달 흐름, 무료 토정비결 144괘 뽑기, 삼재 띠 확인까지 회원가입 없이 한곳에서 비교해 보세요.',
    lead: '2027년은 천간 정화(丁火)와 지지 미토(未土)가 만나는 정미년(丁未年)이에요. 사주상 새해의 시작인 입춘은 2027년 2월 4일 오전 10시 46분(KST)입니다. 한 해를 미리 설계할 때는 사주 신년운세와 전통 토정비결을 나란히 보면 입체적으로 읽혀요.',
    sections: [
      {
        h2: '2027 신년운세, 사주 vs 토정비결 무엇이 다를까요?',
        table: {
          head: ['구분', '2027 사주 신년운세', '2027 토정비결'],
          rows: [
            ['계산 기준', '생년월일시 만세력(일간·월지·대운)', '출생 연월일 기준 144괘(상·중·하괘)'],
            ['잘 보이는 점', '내 성향 변화, 일·재물·관계의 월별 강약', '한 해 전체의 길흉 분위기와 계절별 조심할 점'],
            ['추천 서비스', '<a href="https://palja.pinda.kr/2027/" data-family="palja" data-place="y2027_tbl">팔자핀다 2027 월별 지수</a>', '<a href="https://saju.pinda.kr/tojeong/2027" data-family="saju" data-place="y2027_tbl">사주핀다AI 2027 토정비결</a>'],
          ],
        },
      },
      {
        h2: '2027년 운세를 볼 때 함께 챙길 4가지',
        ul: [
          '<strong>열두 달 흐름</strong>: 힘써서 밀어붙일 달과 에너지를 아낄 달을 먼저 구분해 두세요.',
          '<strong>삼재 확인</strong>: 돼지·토끼·양띠는 2027년이 날삼재 구간이므로 계약·이동 전 한 번 더 점검하면 좋아요.',
          '<strong>신년 타로</strong>: 사주로 큰 틀을 본 뒤, 2027년 상반기·하반기 고민은 <a href="https://taro.pinda.kr/spreads/2027-sinnyeon/" data-family="taro" data-place="y2027_body">2027 신년 타로 배열법</a>으로 좁혀 보세요.',
          '<strong>토정비결 비교</strong>: <a href="https://insang.pinda.kr/tojeong" data-family="insang" data-place="y2027_body">인생핀다 무료 토정비결</a>에서 144괘 총운도 함께 확인할 수 있어요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://palja.pinda.kr/2027/', fam: 'palja', label: '팔자핀다 2027 열두 달 운세 →' },
      { href: 'https://saju.pinda.kr/tojeong/2027', fam: 'saju', label: '2027 무료 토정비결 보기 →', sub: true },
      { href: 'https://insang.pinda.kr/saju/y2027', fam: 'insang', label: '인생핀다 2027 일주 운세 →', sub: true },
    ],
    faq: [
      ['2027년 정미년 입춘은 언제인가요?', '2027년 입춘은 2027년 2월 4일 10시 46분(한국 표준시)입니다. 사주 명리에서는 이 시각부터 정미년의 기운이 시작된다고 봅니다.'],
      ['신년운세는 양력 1월과 입춘 중 언제 보는 게 맞나요?', '연말·양력 1월에 계획을 세울 때 미리 봐도 좋고, 입춘 전후에 다시 한 번 월별 흐름을 점검하는 분이 많아요.'],
      ['무료 신년운세만 봐도 충분할까요?', '네. 12달 기본 흐름과 괘 총운은 무료로 바로 확인할 수 있고, 더 긴 월별 상세 풀이가 필요할 때만 유료 리포트를 선택하시면 됩니다.'],
    ],
  },
  {
    slug: 'gunghap',
    nav: '궁합·연애운',
    kicker: '사주 궁합·띠궁합·속마음 타로',
    title: '무료 궁합·연애운 가이드 | 사주 궁합·띠궁합·타로 - 운세핀다',
    h1: '무료 궁합과 연애운, 사주와 타로로 함께 보는 법',
    desc: '두 사람의 사주 일주 궁합, 12띠 삼합·육합·충 비교부터 상대방 속마음과 재회 가능성을 보는 연애 타로까지 회원가입 없이 무료로 확인하는 법을 정리했어요.',
    lead: '궁합은 단순히 점수가 높고 낮고를 가르는 시험이 아니라, 두 사람이 어디서 자연스럽게 통하고 어디서 속도가 어긋나는지 미리 알아보는 설명서에 가까워요. 타고난 결은 사주 궁합으로, 지금 당장 상대의 마음은 타로로 나눠 보면 훨씬 정확하게 읽혀요.',
    sections: [
      {
        h2: '상황별 궁합·연애운 추천 보기',
        table: {
          head: ['지금 상황', '어울리는 보기 방식', '바로 가기'],
          rows: [
            ['연인·배우자와 성향·소통 맞추기', '일주·오행·MBTI 항목별 궁합', '<a href="https://palja.pinda.kr/gunghap/" data-family="palja" data-place="gunghap_tbl">팔자핀다 무료 궁합</a>'],
            ['썸·연애가 자꾸 같은 곳에서 멈출 때', 'AI 사주 연애운·재회운 상담', '<a href="https://saju.pinda.kr/t/love" data-family="saju" data-place="gunghap_tbl">사주핀다AI 연애운</a>'],
            ['상대방 속마음·연락 타이밍이 궁금할 때', '연애 3장·재회 5장 타로', '<a href="https://taro.pinda.kr/?genre=love" data-family="taro" data-place="gunghap_tbl">타로핀다 연애·재회 타로</a>'],
            ['두 사람 합·충과 오행 보완 보기', '일주 합·충 무료 궁합', '<a href="https://insang.pinda.kr/match" data-family="insang" data-place="gunghap_tbl">인생핀다 사주 궁합</a>'],
          ],
        },
      },
      {
        h2: '궁합을 볼 때 오해하기 쉬운 3가지',
        ul: [
          '<strong>띠궁합(겉궁합)은 일부일 뿐이에요</strong>: 4살 차이 삼합이나 6살 차이 충보다 태어난 날의 일주와 오행 균형이 실제 생활 호흡에 더 크게 작용해요.',
          '<strong>충(沖)이 있다고 무조건 안 맞는 건 아니에요</strong>: 서로 다른 리듬이 자극이 되어 오래 함께 성장하는 커플도 많아요.',
          '<strong>생년월일을 모르는 썸 단계라면</strong>: 억지로 생일을 추측하지 말고, 지금 관계의 흐름을 짚어 주는 타로부터 가볍게 보세요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://palja.pinda.kr/gunghap/', fam: 'palja', label: '사주×MBTI 무료 궁합 보기 →' },
      { href: 'https://taro.pinda.kr/?genre=reunion', fam: 'taro', label: '속마음·재회 타로 뽑기 →', sub: true },
      { href: 'https://saju.pinda.kr/t/love', fam: 'saju', label: 'AI 연애운 선생님 보기 →', sub: true },
    ],
    faq: [
      ['상대방 태어난 시간을 몰라도 궁합을 볼 수 있나요?', '네. 두 사람의 생년월일만 알면 연주·월주·일주와 오행, 띠궁합까지 충분히 비교할 수 있어요.'],
      ['사주 궁합과 타로 궁합은 무엇이 다른가요?', '사주 궁합은 두 사람의 타고난 기질과 장기적인 호흡을 보고, 타로 궁합은 지금 이 시점의 감정선과 가까운 흐름을 살핍니다.'],
      ['궁합 점수가 낮게 나오면 헤어져야 하나요?', '아니에요. 궁합은 갈등이 생기기 쉬운 지점을 미리 알고 대화 방식을 조율하기 위한 참고 자료입니다.'],
    ],
  },
  {
    slug: 'jaemul',
    nav: '재물·직업운',
    kicker: '돈 그릇·재물 체질·이직 흐름',
    title: '무료 재물운·직업운 가이드 | 사주 돈 그릇과 이직 시기 - 운세핀다',
    h1: '무료 재물운과 직업운: 사주로 보는 돈 그릇과 일의 방향',
    desc: '사주에서 재물운(정재·편재)과 식상·관성을 읽는 법, 내 재물 체질 무료 진단, 이직과 사업 타이밍을 점검하는 타로와 AI 사주 상담까지 한곳에 모았어요.',
    lead: '똑같이 벌어도 모이는 사람이 있고, 큰돈이 들어와도 쉽게 빠져나가는 사람이 있어요. 사주에서는 돈 그릇의 크기보다 "버는 힘(식상), 모으는 힘(정재), 굴리는 힘(편재), 지키는 힘(비겁·인성)"의 균형을 살펴 내 재물 체질과 맞는 일의 방식을 찾아요.',
    sections: [
      {
        h2: '재물운·직업운 핵심 점검 포인트',
        table: {
          head: ['궁금한 질문', '사주·타로에서 보는 지점', '바로 확인하기'],
          rows: [
            ['나는 월급형일까, 사업·투자형일까?', '정재 vs 편재, 식상과 관성의 균형', '<a href="https://palja.pinda.kr/wealth/" data-family="palja" data-place="jaemul_tbl">팔자핀다 무료 재물 체질</a>'],
            ['돈이 자꾸 새는 습관이 궁금해요', '일주별 재물 그릇과 새는 지점', '<a href="https://insang.pinda.kr/saju/money" data-family="insang" data-place="jaemul_tbl">인생핀다 사주 재물운</a>'],
            ['지금 이직할까, 버틸까 고민돼요', '이직 선택 5장 타로 · AI 직업운', '<a href="https://taro.pinda.kr/spreads/career-change/" data-family="taro" data-place="jaemul_tbl">타로핀다 이직 배열법</a>'],
            ['내 사주로 일·돈 흐름을 자세히 묻고 싶어요', 'AI 재물운·직업운 선생님 상담', '<a href="https://saju.pinda.kr/t/career" data-family="saju" data-place="jaemul_tbl">사주핀다AI 직업운</a>'],
          ],
        },
      },
      {
        h2: '무재 사주라고 돈복이 없을까요?',
        p: [
          '사주 원국에 재성(정재·편재)이 없다고 해서 돈을 못 버는 것은 아니에요. 기술·전문성(식상)이나 조직·직위(관성), 자격·문서(인성)를 통해 안정적으로 수입을 만드는 구조가 아주 많거든요.',
          '중요한 것은 대운과 세운에서 재성이 들어오는 시기를 알고, 내 사주에 맞는 수익 방식(고정 수입·전문직·콘텐츠·사업)을 선택하는 거예요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://palja.pinda.kr/wealth/', fam: 'palja', label: '내 재물 체질 무료 진단 →' },
      { href: 'https://insang.pinda.kr/saju/job', fam: 'insang', label: '일주로 보는 직업 적성 →', sub: true },
      { href: 'https://taro.pinda.kr/?genre=money', fam: 'taro', label: '재물·이직 타로 뽑기 →', sub: true },
    ],
    faq: [
      ['사주에 재성이 없으면 정말 돈이 안 모이나요?', '아니에요. 무재 사주라도 식상·관성·인성의 힘으로 전문직이나 조직에서 큰 성과를 내고, 대운에서 재운이 열릴 때 자산을 크게 불리는 경우가 많아요.'],
      ['이직 시기는 사주와 타로 중 무엇으로 보는 게 좋나요?', '1~2년 단위의 큰 이동 운은 사주 대운·세운으로 보고, 특정 회사 지원이나 퇴사 결정처럼 가까운 선택은 타로로 함께 점검하면 좋아요.'],
      ['재물운 풀이는 투자 종목 추천도 해 주나요?', '아니에요. 사주와 타로는 성향과 흐름을 돌아보는 참고 콘텐츠이며, 실제 투자와 재무 결정은 전문가와 상의하셔야 합니다.'],
    ],
  },
  {
    slug: 'tarot',
    nav: '무료 타로',
    kicker: '78장 타로 카드·고민별 배열법',
    title: '무료 타로 가이드 | 연애·재회·이직 고민별 배열법 - 운세핀다',
    h1: '무료 타로 보는 법: 고민별 배열법과 78장 카드 안내',
    desc: '오늘의 타로 한 장부터 예/아니오, 연애 3장, 재회 4장, 이직 선택 5장 배열법까지. 고민을 또렷하게 정리해 78장 카드로 무료 타로를 보는 방법을 안내해요.',
    lead: '사주가 태어난 순간의 큰 지도를 보여 준다면, 타로는 지금 내 눈앞의 고민과 감정을 비추는 거울에 가까워요. 질문을 구체적으로 정하고 내 고민에 맞는 배열(스프레드)을 고르면, 78장 카드가 훨씬 선명한 힌트를 건네줘요.',
    sections: [
      {
        h2: '고민별 추천 타로 배열법',
        table: {
          head: ['고민 주제', '추천 배열', '핵심 질문 예시', '바로 보기'],
          rows: [
            ['오늘의 흐름', '1장 원카드', '오늘 하루 내가 챙겨야 할 태도는?', '<a href="https://taro.pinda.kr/?genre=today" data-family="taro" data-place="tarot_tbl">오늘의 타로</a>'],
            ['빠른 결정', '예/아니오 1장', '지금 먼저 연락해도 괜찮을까?', '<a href="https://taro.pinda.kr/?genre=yesno" data-family="taro" data-place="tarot_tbl">예/아니오 타로</a>'],
            ['연애·썸', '3장 배열', '상대와 나의 마음, 앞으로의 흐름은?', '<a href="https://taro.pinda.kr/spreads/love-3card/" data-family="taro" data-place="tarot_tbl">연애 3장 배열법</a>'],
            ['재회·속마음', '4~5장 배열', '그 사람 속마음과 다시 닿을 기회는?', '<a href="https://taro.pinda.kr/spreads/reunion-4card/" data-family="taro" data-place="tarot_tbl">재회 4장 배열법</a>'],
            ['이직·진로', '5장 선택 배열', '떠났을 때와 남았을 때 어떤 차이가 날까?', '<a href="https://taro.pinda.kr/spreads/career-change/" data-family="taro" data-place="tarot_tbl">이직 5장 배열법</a>'],
          ],
        },
      },
      {
        h2: '타로 카드를 뽑기 전 3가지 요령',
        ul: [
          '질문은 "잘 될까요?"보다 "이번 달 안에 이직 제안을 수락하면 어떨까요?"처럼 기간과 대상을 좁혀 적어 보세요.',
          '같은 질문을 몇 분 간격으로 반복해서 뽑기보다, 첫 번째 결과를 차분히 읽고 내 마음을 정리하는 편이 정확해요.',
          '뽑은 카드의 정방향·역방향 뜻이 궁금하다면 <a href="https://taro.pinda.kr/cards/" data-family="taro" data-place="tarot_body">타로핀다 78장 카드 사전</a>에서 바로 찾아볼 수 있어요.',
        ],
      },
    ],
    ctas: [
      { href: 'https://taro.pinda.kr/', fam: 'taro', label: '타로핀다에서 지금 카드 뽑기 →' },
      { href: 'https://taro.pinda.kr/cards/', fam: 'taro', label: '타로 카드 78장 뜻 사전 →', sub: true },
      { href: 'https://insang.pinda.kr/tarot', fam: 'insang', label: '인생핀다 무료 타로 보기 →', sub: true },
    ],
    faq: [
      ['타로 카드는 총 몇 장으로 구성되어 있나요?', '표준 타로 덱은 큰 흐름과 상징을 담은 메이저 아르카나 22장과 일상의 구체적 상황을 담은 마이너 아르카나 56장, 총 78장입니다.'],
      ['정방향과 역방향은 어떻게 다른가요?', '정방향은 카드의 에너지가 자연스럽게 드러나는 상태를, 역방향은 에너지가 막히거나 과해지거나 안쪽으로 향한 상태를 뜻합니다. 무조건 나쁜 뜻은 아니에요.'],
      ['생년월일을 몰라도 타로를 볼 수 있나요?', '네. 타로는 생년월일 없이 지금 떠오른 고민만으로도 바로 볼 수 있어요.'],
    ],
  },
];

function headerHtml(activeSlug = '') {
  const nav = [
    ['/', '홈', ''],
    ['/today/', '오늘의 운세', 'today'],
    ['/ddi/', '띠별 운세', 'ddi'],
    ['/2027/', '2027 운세', '2027'],
    ['/gunghap/', '궁합·연애', 'gunghap'],
    ['/jaemul/', '재물·직업', 'jaemul'],
    ['/tarot/', '무료 타로', 'tarot'],
  ].map(([href, label, slug]) => `<a href="${href}"${activeSlug === slug ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<header>
  <a href="/" class="logo">
    <svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="#d4574a"/><text x="16" y="21" text-anchor="middle" fill="#fff" font-size="14" font-weight="700">運</text></svg>
    운세핀다
  </a>
  <nav aria-label="운세 메뉴">${nav}</nav>
</header>`;
}

function footerHtml() {
  const links = FAMILY.map(f =>
    f.id === 'fortune'
      ? `<a href="${f.url}" aria-current="page">${f.name}</a>`
      : `<a href="${f.url}" data-family="${f.id}" data-place="footer" rel="noopener">${f.name}</a>`
  ).join('\n    ');
  return `<footer>
  <p><strong>운세핀다</strong> · 무료 사주·타로·2027 신년운세 모음</p>
  <nav class="family" aria-label="핀다 사주 패밀리 5곳">
    ${links}
  </nav>
  <p style="margin-top:.4rem">사주·타로 풀이는 자기이해를 돕는 참고 콘텐츠이며 의료·법률·투자 조언이 아니에요.</p>
  <p style="margin-top:.55rem">애드블스 · 대표 박서희 · 479-93-02093 · cosmos0302@kakao.com</p>
</footer>`;
}

function shell({ pathUrl, title, desc, ogType = 'website', ld, body, activeSlug = '', noindex = false }) {
  const canonical = ORIGIN + pathUrl;
  const robots = noindex ? '<meta name="robots" content="noindex,follow">' : `<meta name="robots" content="index,follow">\n<link rel="canonical" href="${canonical}">`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="naver-site-verification" content="3067f8f027d91ba117b0d6fe21aba46dc96ac0cf">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${ORIGIN}/og.jpg">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="운세핀다">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e9e2d2">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net">
<link href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard-dynamic-subset.css" rel="stylesheet">
${ld ? jsonLd(ld) : ''}
${ANALYTICS}
<style>${BASE_CSS}</style>
</head>
<body>
${headerHtml(activeSlug)}
<main>
${body}
</main>
${footerHtml()}
${TRACK_SCRIPT}
</body>
</html>`;
}

const HOME_FAQ = [
  ['운세핀다에서 무료로 볼 수 있는 운세는 무엇인가요?', '만세력, 사주×MBTI 풀이, 12띠 오늘의 운세, 2027년 신년운세·토정비결, 사주 궁합, 재물 체질, 78장 타로 카드까지 회원가입 없이 무료로 볼 수 있어요.'],
  ['생년월일을 입력하면 개인정보가 저장되나요?', '무료 사주·만세력·오늘의 운세 결과는 브라우저에서 계산하거나 조회만 하며, 별도 회원가입이나 이메일을 요구하지 않습니다.'],
  ['사주핀다AI, 팔자핀다, 인생핀다, 타로핀다는 각각 어떤 차이가 있나요?', '팔자핀다는 사주×MBTI와 2027 월별 지수, 사주핀다AI는 AI 선생님 1:1 상담, 인생핀다는 만세력·관상·오늘의 운세 앱, 타로핀다는 78장 전용 덱 타로에 특화되어 있어요.'],
];

function buildHome() {
  const title = '운세핀다 | 무료 사주·타로·2027 신년운세 모음';
  const desc = '무료 사주, 타로, 띠별 운세, 2027 신년운세와 궁합까지 한곳에서 비교하고 바로 볼 수 있는 운세핀다 허브예요. 가입 없이 생년월일만으로 시작해 보세요.';
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization', '@id': `${ORIGIN}/#org`, name: '운세핀다', url: `${ORIGIN}/`,
        logo: `${ORIGIN}/favicon.svg`, email: 'cosmos0302@kakao.com',
        sameAs: ['https://saju.pinda.kr/', 'https://palja.pinda.kr/', 'https://taro.pinda.kr/', 'https://insang.pinda.kr/', 'https://pinda.kr/'],
      },
      {
        '@type': 'WebSite', '@id': `${ORIGIN}/#site`, name: '운세핀다', alternateName: '핀다 운세',
        url: `${ORIGIN}/`, inLanguage: 'ko-KR', description: desc, publisher: { '@id': `${ORIGIN}/#org` },
      },
      {
        '@type': 'ItemList', name: '운세핀다 종류별 무료 운세 가이드',
        itemListElement: SUBPAGES.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.nav, description: p.desc, url: `${ORIGIN}/${p.slug}/` })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };

  const body = `
<section class="intro-band">
  <h1>운세핀다 — 무료 사주·타로·2027 신년운세 모음</h1>
  <p>가입이나 이메일 없이 생년월일과 고민만으로 바로 보는 핀다 운세 허브예요. 오늘의 운세, 띠별 운세, 2027 정미년 신년운세, 궁합, 재물운, 무료 타로까지 원하는 주제를 골라 시작해 보세요.</p>
</section>

<section class="sec" id="guides">
  <h2>🗂️ 운세 종류별 무료 가이드</h2>
  <div class="hub-grid">
    ${SUBPAGES.map(p => `<a href="/${p.slug}/" class="hub-card"><span class="hub-k">${esc(p.kicker)}</span><h3>${esc(p.nav)}</h3><p>${esc(p.desc)}</p></a>`).join('\n    ')}
  </div>
</section>

<section class="sec" id="sites">
  <h2>✨ 핀다 사주·타로 서비스 바로가기</h2>
  <div class="car" style="padding:0">
    <a href="https://palja.pinda.kr/" class="hero palja" target="_blank" rel="noopener" data-family="palja">
      <div class="hero-top">
        <div class="hero-txt"><span class="badge new">NEW · MBTI</span><h3>팔자핀다</h3><p>사주 × MBTI로 보는<br>나 사용설명서</p></div>
        <div class="hero-img"><img src="/img/palja.webp" alt="팔자핀다" width="120" height="120"></div>
      </div>
      <div class="hero-bottom"><span class="tag">만세력</span><span class="tag">2027운세</span><span class="tag">재물</span><span class="tag">궁합</span><span class="cta">바로가기 →</span></div>
    </a>
    <a href="https://saju.pinda.kr/" class="hero saju" target="_blank" rel="noopener" data-family="saju">
      <div class="hero-top">
        <div class="hero-txt"><span class="badge ai">AI 풀이</span><h3>사주핀다AI</h3><p>고민에 맞는 AI 선생님을<br>골라서 물어보세요</p></div>
        <div class="hero-img"><img src="/img/saju.webp" alt="사주핀다AI" width="120" height="120"></div>
      </div>
      <div class="hero-bottom"><span class="tag">연애운</span><span class="tag">재물운</span><span class="tag">60갑자</span><span class="tag">심화풀이</span><span class="cta">바로가기 →</span></div>
    </a>
    <a href="https://insang.pinda.kr/" class="hero insang" target="_blank" rel="noopener" data-family="insang">
      <div class="hero-top">
        <div class="hero-txt"><span class="badge free">무료</span><h3>인생핀다</h3><p>만세력, 관상, 대운표, 타로<br>한 앱에서 무료로</p></div>
        <div class="hero-img"><img src="/img/insang.webp" alt="인생핀다" width="120" height="120"></div>
      </div>
      <div class="hero-bottom"><span class="tag">만세력</span><span class="tag">관상·손금</span><span class="tag">오늘운세</span><span class="tag">타로</span><span class="cta">바로가기 →</span></div>
    </a>
    <a href="https://taro.pinda.kr/" class="hero taro" target="_blank" rel="noopener" data-family="taro">
      <div class="hero-top">
        <div class="hero-txt"><span class="badge taro">타로</span><h3>타로핀다</h3><p>고민을 떠올리며<br>78장 카드를 골라 보세요</p></div>
        <div class="hero-img"><img src="/img/taro.webp" alt="타로핀다" width="120" height="120"></div>
      </div>
      <div class="hero-bottom"><span class="tag">연애</span><span class="tag">진로</span><span class="tag">결정</span><span class="tag">속마음</span><span class="cta">바로가기 →</span></div>
    </a>
  </div>
</section>

<section class="quick" aria-label="빠른 메뉴">
  <a href="/today/" class="qlink"><span class="icon">☀️</span>오늘 운세</a>
  <a href="/ddi/" class="qlink"><span class="icon">🐑</span>띠별 운세</a>
  <a href="/2027/" class="qlink"><span class="icon">✨</span>2027 운세</a>
  <a href="/gunghap/" class="qlink"><span class="icon">💑</span>궁합·연애</a>
  <a href="/jaemul/" class="qlink"><span class="icon">💰</span>재물·직업</a>
  <a href="/tarot/" class="qlink"><span class="icon">🃏</span>무료 타로</a>
</section>

<section class="sec" id="today">
  <h2>☀️ 오늘 바로 보기</h2>
  <div class="list">
    <a href="https://saju.pinda.kr/today" class="item" target="_blank" rel="noopener" data-family="saju" data-place="today"><span class="icon">📅</span><div class="item-txt"><strong>띠별 오늘의 운세</strong><span>12띠 오늘 흐름을 한 줄씩 확인해요</span></div><span class="arrow">›</span></a>
    <a href="https://saju.pinda.kr/tojeong/2027" class="item" target="_blank" rel="noopener" data-family="saju" data-place="today"><span class="icon">📕</span><div class="item-txt"><strong>2027 토정비결 무료</strong><span>정미년 내 괘와 총운을 바로 봐요</span></div><span class="arrow">›</span></a>
    <a href="https://palja.pinda.kr/2027/" class="item" target="_blank" rel="noopener" data-family="palja" data-place="today"><span class="icon">🐑</span><div class="item-txt"><strong>2027 정미년 열두 달 운세</strong><span>내 사주로 본 월별 흐름 지수를 확인해요</span></div><span class="arrow">›</span></a>
    <a href="https://insang.pinda.kr/guide/face" class="item" target="_blank" rel="noopener" data-family="insang" data-place="today"><span class="icon">🧭</span><div class="item-txt"><strong>관상·손금 보는 법</strong><span>삼정(이마·코·입)과 손바닥 다섯 선 정리</span></div><span class="arrow">›</span></a>
    <a href="https://taro.pinda.kr/" class="item" target="_blank" rel="noopener" data-family="taro" data-place="today"><span class="icon">🃏</span><div class="item-txt"><strong>오늘 고민 타로 한 장</strong><span>고민을 떠올리며 카드를 골라 보세요</span></div><span class="arrow">›</span></a>
  </div>
</section>

<section class="sec" id="situation">
  <h2>🤔 지금 궁금한 게 뭐예요?</h2>
  <div class="sit">
    <a href="/tarot/"><span class="icon">💘</span><span><b>그 사람 마음이 궁금해요</b></span><em>무료 타로 가이드 →</em></a>
    <a href="/gunghap/"><span class="icon">👫</span><span><b>우리 잘 맞는지 알고 싶어요</b></span><em>궁합·연애 가이드 →</em></a>
    <a href="/2027/"><span class="icon">🗓️</span><span><b>2027년 흐름이 궁금해요</b></span><em>2027 신년운세 →</em></a>
    <a href="/jaemul/"><span class="icon">💰</span><span><b>재물운과 이직 시기가 궁금해요</b></span><em>재물·직업 가이드 →</em></a>
    <a href="/ddi/"><span class="icon">🐑</span><span><b>내 띠와 2027 삼재가 헷갈려요</b></span><em>띠별 운세 →</em></a>
    <a href="/today/"><span class="icon">☀️</span><span><b>오늘 하루 흐름을 보고 싶어요</b></span><em>오늘의 운세 →</em></a>
  </div>
</section>

<section class="sec" id="reads">
  <h2>📚 많이 읽는 사주·타로 가이드 <a class="more" href="https://palja.pinda.kr/guide/" target="_blank" rel="noopener" data-family="palja" data-place="reads">더 보기 ›</a></h2>
  <div class="reads">
    <a href="https://palja.pinda.kr/guide/2027-sinnyeon-unse/" target="_blank" rel="noopener" data-family="palja" data-place="reads">2027 신년운세 총정리: 정미년 12띠 한 줄 요약과 달별 흐름<small>팔자핀다 가이드</small></a>
    <a href="https://palja.pinda.kr/guide/2027-samjae-tti/" target="_blank" rel="noopener" data-family="palja" data-place="reads">2027년 삼재띠는 돼지·토끼·양띠, 날삼재에 챙길 것은?<small>팔자핀다 가이드</small></a>
    <a href="https://taro.pinda.kr/cards/" target="_blank" rel="noopener" data-family="taro" data-place="reads">타로 카드 78장 뜻 총정리: 메이저 22장·마이너 56장 정·역방향<small>타로핀다 카드 사전</small></a>
    <a href="https://insang.pinda.kr/guide/face" target="_blank" rel="noopener" data-family="insang" data-place="reads">관상 보는 법: 이마·눈·코·입 삼정 순서대로 읽기<small>인생핀다 관상 가이드</small></a>
    <a href="https://palja.pinda.kr/guide/manseryeok-boneun-beop/" target="_blank" rel="noopener" data-family="palja" data-place="reads">만세력 보는법, 일간 찾기부터 대운수까지 어떻게 읽나요?<small>팔자핀다 가이드</small></a>
    <a href="https://saju.pinda.kr/blog/marriage-timing" target="_blank" rel="noopener" data-family="saju" data-place="reads">사주로 보는 결혼 시기: 배우자운이 들어오는 해의 신호<small>사주핀다AI 블로그</small></a>
  </div>
</section>

<section class="sec faq" id="faq">
  <h2>❓ 자주 묻는 질문</h2>
  ${HOME_FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n  ')}
</section>`;

  return shell({ pathUrl: '/', title, desc, ld, body, activeSlug: '' });
}

function buildSubpage(p) {
  const pathUrl = `/${p.slug}/`;
  const canonical = ORIGIN + pathUrl;
  const related = SUBPAGES.filter(x => x.slug !== p.slug);
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article', headline: p.h1, description: p.desc, inLanguage: 'ko-KR',
        image: `${ORIGIN}/og.jpg`, mainEntityOfPage: canonical,
        datePublished: TODAY, dateModified: TODAY,
        author: { '@type': 'Organization', name: '운세핀다', url: `${ORIGIN}/` },
        publisher: { '@type': 'Organization', name: '운세핀다', url: `${ORIGIN}/`, logo: `${ORIGIN}/favicon.svg` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: '운세핀다', item: `${ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: p.nav, item: canonical },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };

  const secHtml = p.sections.map(s => `<section class="article-box">
  <h2>${esc(s.h2)}</h2>
  ${(s.p || []).map(t => `<p>${t}</p>`).join('\n  ')}
  ${s.table ? `<div class="tbl-wrap"><table><thead><tr>${s.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  ${s.ul ? `<ul>${s.ul.map(li => `<li>${li}</li>`).join('')}</ul>` : ''}
</section>`).join('\n');

  const body = `<article class="article-wrap">
  <nav class="crumb" aria-label="현재 위치"><a href="/">운세핀다</a> › <span>${esc(p.nav)}</span></nav>
  <h1>${esc(p.h1)}</h1>
  <p class="article-lead">${esc(p.lead)}</p>
  ${secHtml}
  <section class="article-box">
    <h2>바로 무료로 확인하기</h2>
    <p>아래 핀다 운세 서비스에서 회원가입 없이 바로 결과를 확인해 보세요.</p>
    <div class="cta-row">
      ${p.ctas.map(c => `<a href="${c.href}" class="cta-btn${c.sub ? ' sub' : ''}" target="_blank" rel="noopener" data-family="${c.fam}" data-place="sub_${p.slug}">${esc(c.label)}</a>`).join('\n      ')}
    </div>
  </section>
  <section class="article-box faq">
    <h2>자주 묻는 질문</h2>
    ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n    ')}
  </section>
  <section class="article-box">
    <h2>함께 보면 좋은 운세 가이드</h2>
    <div class="rel-grid">
      ${related.map(r => `<a href="/${r.slug}/"><b>${esc(r.nav)}</b><span>${esc(r.desc)}</span></a>`).join('\n      ')}
    </div>
  </section>
</article>`;

  return shell({ pathUrl, title: p.title, desc: p.desc, ogType: 'article', ld, body, activeSlug: p.slug });
}

// 1) 홈 + 하위 페이지 6개 쓰기
// lastmod·dateModified 는 내용이 실제로 바뀐 날, datePublished 는 처음 만든 날로 고정
const LM = lastmodStore(path.join(ROOT, 'lastmod.json'), TODAY);
const MOD = {};
const put = (u, file, html) => { const r = LM.stamp(u, html, { pub: true }); MOD[u] = r.mod; fs.writeFileSync(file, r.html); };
put('/', path.join(PUB, 'index.html'), buildHome());
for (const p of SUBPAGES) {
  const dir = path.join(PUB, p.slug);
  fs.mkdirSync(dir, { recursive: true });
  put(`/${p.slug}/`, path.join(dir, 'index.html'), buildSubpage(p));
}
LM.save();

// 2) sitemap.xml & robots.txt
const urls = [['/', '1.0', 'weekly'], ...SUBPAGES.map(p => [`/${p.slug}/`, '0.8', 'weekly'])];
fs.writeFileSync(path.join(PUB, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, pr, cf]) => `  <url><loc>${ORIGIN}${u}</loc><lastmod>${MOD[u]}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`
);
fs.writeFileSync(path.join(PUB, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nUser-agent: Yeti\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`
);

console.log(`FortunePinda built: 1 home + ${SUBPAGES.length} subpages, sitemap=${urls.length} URLs`);

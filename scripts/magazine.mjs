/* 매거진 글: scripts/build.mjs가 /magazine/ 목록과 /magazine/<id>/ 글 페이지로 만들어요.
   주종 페이지(도수 · 제조법)와 겹치지 않게, 상황별 큐레이션과 실전 팁을 다뤄요.
   - title: <title> (40자 안, " | 지거바" 포함) · desc: 80자 안 · h1: 본문 제목
   - date / updated: 게시일 · 수정일 (YYYY-MM-DD)
   - cover: 대표 사진 [폴더, id] (images/<폴더>/<id>.webp)
   - cocktails / foods: 글 끝에 카드로 보여줄 레시피 id
   - sections: [제목, 본문 HTML]. 본문의 링크는 아래 r() · f() · s() · p()로 만들어요 (없는 id면 빌드가 멈춰요)
   - memo: 운영자가 직접 해 보고 남길 한마디 (비어 있으면 안 보여요) */
export default function magazine({R, F, S, P, AFF, esc, img, has}){
  const need = (by, id, kind) => { if (!by[id]) throw new Error(`매거진: 없는 ${kind} id "${id}"`); return by[id]; };
  const r = (id, text) => `<a href="/cocktails/${id}/">${esc(text || need(R, id, '칵테일').ko)}</a>`;
  const f = (id, text) => `<a href="/food/${id}/">${esc(text || need(F, id, '안주').ko)}</a>`;
  const s = (id, text) => `<a href="/spirits/${id}/">${esc(text || need(S, id, '주종').ko)}</a>`;
  const p = (id, text) => `<a href="/party/${id}/">${esc(text || need(P, id, '파티').ko)}</a>`;
  const rec = id => need(R, id, '칵테일');
  // 사진 묶음: g(['c', 칵테일 id, '설명'], ['f', 안주 id, '설명'], ...) → 2~4장 그리드, 사진을 누르면 레시피로 가요
  const g = (...items) => `<div class="mgrid n${items.length}">${items.map(([k, id, note]) => {
    const [dir, x] = k === 'c' ? ['cocktails', need(R, id, '칵테일')] : ['food', need(F, id, '안주')];
    return `<figure><a href="/${dir}/${id}/"><img src="${img([dir, id], true)}" alt="${esc(x.ko)}" width="640" height="640" loading="lazy" decoding="async"></a>
          <figcaption>${x.noLabel ? `<i class="cnum">${x.noLabel}</i>` : ''}<a href="/${dir}/${id}/">${esc(x.ko)}</a>${note ? `<span>${esc(note)}</span>` : ''}</figcaption></figure>`;
  }).join('')}</div>`;
  // 상품 카드: pk([종류, 이름, 영문, 한 줄 설명, [태그…], [[항목, 내용]…], 쿠팡 키], …)
  // 앞면은 한눈에 보는 요약, 누르면 자세한 설명이 펼쳐져요. affiliate.js shop에 url이 있으면 '쿠팡에서 보기' 버튼이 붙어요.
  // 사진: images/magazine/<사진 이름>.webp가 있으면 카드 위에 보여요 (치즈는 cheese-<키>, 샤퀴테리는 ham-<키>)
  const PK_HAM = ['prosciutto', 'jamon', 'salami', 'chorizo', 'coppa', 'pepperoni'];
  const pkPhoto = key => key ? `${PK_HAM.includes(key) ? 'ham' : 'cheese'}-${key}` : '';
  const pk = (...items) => `<div class="pk">${items.map(([type, name, en, line, tags, rows, key]) => {
    const shop = key && AFF.shop[key];
    if (key && !shop) throw new Error(`매거진: affiliate.js shop에 없는 상품 "${key}"`);
    const ph = pkPhoto(key);
    return `<details${key ? ` id="pk-${key}"` : ''}><summary>${ph && has('magazine', ph) ? `<img class="pimg" src="${img(['magazine', ph], true)}" alt="${esc(name)}" width="640" height="640" loading="lazy" decoding="async">` : ''}<span class="pt">${esc(type)}</span><span class="pn">${esc(name)}</span><span class="pe">${esc(en)}</span>
          <span class="ps">${esc(line)}</span><span class="pm">${tags.map(t=>`<span>${esc(t)}</span>`).join('')}</span></summary>
          <dl>${rows.map(([k, v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${shop && shop.url ? `
          <a class="buy" href="${esc(shop.url)}" target="_blank" rel="sponsored noopener">쿠팡에서 ${esc(shop.name)} 보기 →</a>` : ''}</details>`;
  }).join('')}</div>`;
  // 상품 버튼 줄: buy('crackers', 'figjam') → url이 있는 것만 링크로
  const buy = (...keys) => { const ls = keys.map(k=>{ if (!AFF.shop[k]) throw new Error(`매거진: affiliate.js shop에 없는 상품 "${k}"`); return AFF.shop[k]; }).filter(x=>x.url);
    return ls.length ? `<p class="buys">${ls.map(x=>`<a class="buy" href="${esc(x.url)}" target="_blank" rel="sponsored noopener">쿠팡에서 ${esc(x.name)} 보기 →</a>`).join('')}</p>` : ''; };
  // 도구 버튼 (affiliate.js items: 지거 · 셰이커 · 믹싱 글라스)
  const tool = (...keys) => { const ls = keys.map(k=>AFF.items[k]).filter(x=>x && x.url);
    return ls.length ? `<p class="buys">${ls.map(x=>`<a class="buy" href="${esc(x.url)}" target="_blank" rel="sponsored noopener">쿠팡에서 ${esc(x.name)} 보기 →</a>`).join('')}</p>` : ''; };
  const ingLine = id => rec(id).ing.map(([n, a, u]) => `${n} ${a}${u && u !== 'dash' ? u : u === 'dash' ? ' dash' : ''}`).join(' · ');

  return [
  {
    id:'highball-at-home', date:'2026-10-08', updated:'2026-10-12',
    eyebrow:'Highball at Home',
    title:'하이볼 만드는 법 · 위스키 비율과 편의점 재료 조합 | 지거바',
    h1:'집에서 만드는 하이볼, 비율 하나만 기억하세요',
    desc:'하이볼 황금비율 1:3~4, 맛있게 만드는 순서, 편의점 탄산 · 과일 조합 5가지와 위스키 고르는 법.',
    lead:'하이볼은 증류주에 탄산을 길게 채운 술이에요. 재료는 단순한데, 비율과 온도, 탄산을 붓는 방법에 따라 맛이 크게 달라져요. 처음 만드는 날에도 바에서 마시는 맛에 가깝게 만드는 방법을 정리했어요.',
    cover:['magazine', 'highball-at-home-cover'],
    keywords:['하이볼 만들기', '하이볼 비율', '위스키 하이볼', '하이볼 레시피', '편의점 하이볼'],
    sections:[
      ['황금비율은 위스키 1 : 탄산 3~4', `
        <p>가장 무난한 시작점은 <b>위스키 45ml에 탄산수 135~180ml</b>예요. 진하게 마시고 싶으면 1:3, 가볍게 오래 마시려면 1:4로 맞추세요. 계량컵이 없다면 소주잔 한 잔이 약 50ml라서 그대로 기준으로 써도 돼요. 잔 수에 맞춘 계량은 ${r('whisky-highball')} 레시피에서 바로 볼 수 있어요.</p>
        <table class="ptable"><thead><tr><th>스타일</th><th>위스키</th><th>탄산</th><th>느낌</th></tr></thead><tbody>
          <tr><th scope="row">진하게</th><td>45ml</td><td>135ml (1:3)</td><td>위스키 향이 또렷해요</td></tr>
          <tr><th scope="row">기본</th><td>45ml</td><td>160ml</td><td>향과 청량감의 균형</td></tr>
          <tr><th scope="row">가볍게</th><td>45ml</td><td>180ml (1:4)</td><td>식사와 함께 오래 마시기 좋아요</td></tr>
        </tbody></table>
        <p class="note">이 비율로 만들면 얼음이 녹는 것까지 쳐서 대략 맥주보다 조금 센 정도(7~10%)가 돼요. 위스키 자체의 도수와 종류는 ${s('whisky', '위스키 주류 상식')}에 정리돼 있어요.</p>`],
      ['맛있게 만드는 순서', `
        <ol class="steps">
          <li>잔과 탄산수를 미리 차갑게 해 두세요. 미지근한 탄산은 붓는 순간 김이 빠져요.</li>
          <li>하이볼 잔에 얼음을 잔 끝까지 가득 채워요. 얼음이 적으면 빨리 녹아서 맛이 묽어져요.</li>
          <li>위스키를 넣고 바 스푼으로 10번쯤 저어 위스키를 먼저 차갑게 만들어요. 녹은 만큼 얼음을 다시 채워요.</li>
          <li>탄산수는 얼음에 직접 닿지 않게 잔 벽을 따라 천천히 부어요.</li>
          <li>마지막으로 스푼을 바닥까지 넣어 한 번만 살짝 들어 올리듯 섞어요. 여러 번 저으면 탄산이 날아가요.</li>
          <li>레몬 껍질을 잔 위에서 비틀어 향을 뿌리면 완성이에요.</li>
        </ol>
        ${g(['c', 'tom-collins', '얼음은 잔 끝까지 가득'], ['c', 'paloma', '탄산은 잔 벽을 따라'])}`],
      ['편의점에서 사는 재료로 5가지 조합', `
        <p>위스키 한 병만 있으면 편의점 음료로 맛을 바꿀 수 있어요. 탄산수는 <b>무가당</b>을 고르세요. 단맛이 있는 탄산수는 위스키 향을 덮어요.</p>
        <table class="ptable"><thead><tr><th>조합</th><th>더하는 것</th><th>맛</th></tr></thead><tbody>
          <tr><th scope="row">클래식</th><td>탄산수 + 레몬 조각</td><td>깔끔하고 드라이해요. 기본으로 시작하기 좋아요</td></tr>
          <tr><th scope="row">진저</th><td>진저에일</td><td>달콤하고 알싸해요. 버번처럼 단맛 있는 위스키와 잘 맞아요</td></tr>
          <tr><th scope="row">토닉</th><td>토닉워터 + 라임</td><td>쌉쌀한 끝맛. 단 걸 싫어하는 분께 좋아요</td></tr>
          <tr><th scope="row">콜라</th><td>콜라 + 레몬</td><td>달고 친숙한 맛. 위스키를 처음 마시는 친구에게</td></tr>
          <tr><th scope="row">과일청</th><td>탄산수 + 유자청이나 자몽청 1큰술</td><td>상큼하고 향긋해요. 청을 먼저 녹인 뒤 탄산을 부어요</td></tr>
        </tbody></table>
        <p class="note">컵얼음은 편의점 얼음컵 2개면 하이볼 2~3잔이 나와요.</p>
        ${g(['c', 'gin-tonic', '토닉 조합의 원조'], ['c', 'cuba-libre', '콜라 조합은 이런 색'], ['c', 'moscow-mule', '진저 조합의 친척'])}`],
      ['위스키는 이렇게 고르세요', `
        <ul class="plist">
          <li><b>블렌디드 스카치</b>: 맛이 둥글고 무난해서 하이볼 입문용으로 가장 많이 써요.</li>
          <li><b>버번</b>: 바닐라 · 캐러멜 같은 단 향이 있어서 진저에일, 콜라와 특히 잘 어울려요.</li>
          <li><b>재패니즈 위스키</b>: 가볍고 섬세한 편이라 탄산수와 레몬만으로 깔끔하게 마시기 좋아요.</li>
          <li><b>피트(스모키) 위스키</b>: 훈연 향이 강해서 호불호가 있어요. 익숙해지면 탄산이 향을 확 퍼뜨려 줘서 매력이 커져요.</li>
        </ul>
        <p>비싼 싱글몰트를 쓸 필요는 없어요. 탄산이 섞이면 섬세한 차이는 줄어들어서, 하이볼은 오히려 가격 부담이 적은 위스키로 자주 만들어 마시는 게 좋아요.</p>`],
      ['자주 하는 실수', `
        <ul class="plist">
          <li><b>얼음을 조금만 넣기</b>: 얼음이 적을수록 더 빨리 녹아요. 잔 가득 채우는 게 오히려 덜 묽어요.</li>
          <li><b>탄산을 먼저 붓기</b>: 위스키를 나중에 부으면 섞으려고 많이 젓게 되고 탄산이 빠져요.</li>
          <li><b>남은 탄산수를 다음 날 쓰기</b>: 한 번 연 탄산수는 금방 김이 빠져요. 작은 병이나 캔을 쓰세요.</li>
        </ul>`],
      ['하이볼이 마음에 들었다면', `
        <p>위스키 대신 다른 술을 쓰면 하이볼 스타일의 다른 칵테일이 돼요. 진에 토닉워터를 채우면 ${r('gin-tonic')}, 럼에 콜라는 ${r('cuba-libre')}, 보드카에 진저비어는 ${r('moscow-mule')}, 다크 럼에 진저비어는 ${r('dark-n-stormy')}예요. 술 없이 같은 기분을 내고 싶다면 <a href="/magazine/mocktail-party/">무알콜 칵테일 가이드</a>를 참고하세요.</p>
        <p>하이볼은 기름진 안주와 잘 맞아요. 탄산이 입안을 씻어 줘서 ${f('karaage')}, ${f('wings')}, ${f('french-fries')}처럼 튀긴 음식과 함께 먹기 좋아요.</p>
        ${g(['f', 'karaage', '탄산과 튀김은 단짝'], ['f', 'wings', '달고 매운 양념에도'], ['f', 'french-fries', '가장 쉬운 짝꿍'])}`]
    ],
    cocktails:['whisky-highball', 'dark-n-stormy', 'whiskey-sour', 'old-fashioned'],
    foods:['gizzards', 'edamame', 'nuts', 'dried-snacks'],
    memo:''
  },
  {
    id:'halloween-party', date:'2026-10-08', updated:'2026-10-08',
    eyebrow:'Halloween at Home',
    title:'할로윈 홈파티 칵테일 · 안주와 준비 체크리스트 | 지거바',
    h1:'집에서 즐기는 할로윈 파티, 색으로 고르는 칵테일과 안주',
    desc:'핏빛 · 검정 · 초록 칵테일 고르는 법, 무알콜 메뉴, 손 덜 가는 할로윈 안주와 일주일 전부터의 준비 순서.',
    lead:'할로윈 파티는 메뉴를 새로 배울 필요가 없어요. 익숙한 칵테일과 안주도 색과 장식만 바꾸면 충분히 할로윈다워져요. 붐비는 거리 대신 집에서 편하게 즐기는 할로윈 홈파티를 준비해 보세요.',
    cover:['magazine', 'halloween-party-cover'],
    keywords:['할로윈 칵테일', '할로윈 홈파티', '할로윈 파티 음식', '할로윈 파티 준비'],
    sections:[
      ['칵테일은 색으로 고르세요', `
        <p>할로윈의 색은 빨강 · 검정 · 주황 · 초록 · 보라예요. 맛보다 색을 먼저 정하면 메뉴가 쉽게 정리돼요.</p>
        <table class="ptable"><thead><tr><th>색</th><th>칵테일</th><th>연출</th></tr></thead><tbody>
          <tr><th scope="row">핏빛 빨강</th><td>${r('bloody-mary')}</td><td>셀러리 스틱을 꽂고, 잔 가장자리에 그레나딘을 흘려요</td></tr>
          <tr><th scope="row">검정</th><td>${r('black-russian')}</td><td>작은 온더록 잔에 큰 얼음 하나. 가장 쉽고 분위기가 좋아요</td></tr>
          <tr><th scope="row">폭풍우 회색</th><td>${r('dark-n-stormy')}</td><td>다크 럼을 마지막에 천천히 띄워 구름 같은 층을 만들어요</td></tr>
          <tr><th scope="row">주황</th><td>${r('tequila-sunrise')}</td><td>호박색 노을. 젓지 않고 그대로 내요</td></tr>
          <tr><th scope="row">마녀의 초록</th><td>${r('grasshopper')}</td><td>민트 초콜릿 맛 디저트 칵테일. 마지막 잔으로 좋아요</td></tr>
          <tr><th scope="row">밤샘용</th><td>${r('espresso-martini')}</td><td>커피가 들어가서 밤 늦게까지 노는 파티에 어울려요</td></tr>
        </tbody></table>
        ${g(['c', 'black-russian', '한밤의 검정'], ['c', 'dark-n-stormy', '먹구름 같은 층'], ['c', 'tequila-sunrise', '호박빛 노을'], ['c', 'grasshopper', '마녀의 초록'])}`],
      ['술을 안 마시는 손님 메뉴', `
        <p>무알콜 메뉴도 같은 색으로 맞추면 함께 건배하기 좋아요. 블러디 메리 대신 ${r('virgin-mary')}, 주황은 ${r('cinderella')}, 빨강은 그레나딘이 들어간 ${r('shirley-temple')}를 추천해요. 더 많은 무알콜 메뉴는 <a href="/magazine/mocktail-party/">무알콜 칵테일 가이드</a>에 모아 두었어요.</p>
        ${g(['c', 'virgin-mary', '핏빛 그대로, 술만 빼고'], ['c', 'cinderella', '주황 과일 칵테일'], ['c', 'shirley-temple', '아이도 함께 건배'])}`],
      ['한 번에 분위기 내는 장식 팁', `
        <ul class="plist">
          <li><b>눈알 가니시</b>: 통조림 리치 속에 블루베리를 넣어 칵테일 픽에 꽂으면 눈알처럼 보여요.</li>
          <li><b>핏빛 테두리</b>: 잔 가장자리를 그레나딘이나 딸기 시럽에 살짝 담갔다 세워 두면 흘러내리는 모양이 나요.</li>
          <li><b>귤 호박</b>: 귤 껍질에 네임펜으로 호박 얼굴을 그리면 과일 접시가 바로 할로윈 테이블이 돼요.</li>
          <li><b>조명</b>: 주황색 전구나 LED 캔들을 쓰세요. 코스튬과 장식이 많은 날에는 진짜 촛불보다 안전해요.</li>
        </ul>
        <p class="note">연기 효과를 내는 드라이아이스는 음료에 직접 넣지 마세요. 삼키면 다칠 수 있어서, 쓰려면 음료와 닿지 않는 별도 그릇에만 두는 게 안전해요.</p>`],
      ['손이 덜 가는 할로윈 안주', `
        <p>파티 당일에는 칵테일 만들기에 손이 많이 가요. 안주는 미리 만들어 두거나 데우기만 하면 되는 메뉴가 좋아요.</p>
        <ul class="plist">
          <li>${f('wings')}: 빨간 양념이 그대로 할로윈 색이에요. 미리 튀겨 두고 먹기 직전에 양념에 버무려요.</li>
          <li>${f('nachos')}와 ${f('guacamole')}: 초록 과카몰리는 ‘늪’, 살사는 ‘피’. 손님이 직접 찍어 먹어서 편해요.</li>
          <li>${f('stuffed-mushrooms')}: 오븐에 넣어 두기만 하면 돼서 칵테일 만드는 동안 완성돼요.</li>
          <li>${f('sausage-stir-fry')}: 아이가 있는 집 파티에 좋아요. 소시지에 칼집을 내면 손가락 모양이 돼요.</li>
          <li>${f('chocolate')}: 마지막 디저트. 그래스호퍼나 에스프레소 마티니와 잘 맞아요.</li>
        </ul>
        ${g(['f', 'wings', '빨간 양념 그대로'], ['f', 'nachos', '찍어 먹는 재미'], ['f', 'guacamole', '초록 늪 소스'], ['f', 'stuffed-mushrooms', '오븐에 맡기기'])}`],
      ['일주일 전부터 준비 순서', `
        <ol class="ptime">
          <li><b>1주 전</b><span>인원과 시간 정하기, 코스튬 여부 알리기. 메뉴는 칵테일 3가지 + 무알콜 1가지 정도가 적당해요</span></li>
          <li><b>3일 전</b><span>술 · 리큐르 · 그레나딘 · 리치 통조림 · 장식 소품 장보기</span></li>
          <li><b>전날</b><span>시럽과 가니시 준비, 안주 밑손질, 잔과 탄산 음료 냉장</span></li>
          <li><b>당일 오전</b><span>얼음 넉넉히 사 두기 (한 사람당 1kg 정도), 조명과 플레이리스트 세팅</span></li>
          <li><b>시작 1시간 전</b><span>오븐 안주 굽기, 첫 잔 재료를 바 위에 꺼내 두기</span></li>
        </ol>
        <p>인원과 예산을 넣으면 수량과 장보기 목록을 계산해 주는 <a href="/party/plan/">내 파티 만들기</a>도 함께 써 보세요. 영화를 같이 볼 계획이라면 ${p('game-night')} 준비물도 참고가 돼요.</p>`]
    ],
    cocktails:['bloody-mary', 'espresso-martini', 'blue-hawaiian', 'b-52'],
    foods:['sausage-stir-fry', 'chocolate', 'fruit-platter', 'garlic-bread'],
    memo:''
  },
  {
    id:'mocktail-party', date:'2026-10-08', updated:'2026-11-23',
    eyebrow:'Zero-Proof Party',
    title:'목테일 레시피 8가지 · 무알콜 칵테일 만드는 법 | 지거바',
    h1:'술 없이도 파티처럼, 무알콜 칵테일 8가지',
    desc:'목테일(무알콜 칵테일) 레시피 8가지. 버진 모히토, 셜리 템플 등 집에서 쉽게 만드는 법과 술 같은 맛을 내는 팁.',
    lead:'요즘은 술자리에서 무알콜 음료를 고르는 사람이 많아졌어요. 운전하는 친구, 임신 중인 손님, 술을 쉬고 있는 사람도 같은 잔으로 건배할 수 있게 집에서 쉽게 만드는 무알콜 칵테일(목테일)을 모았어요.',
    cover:['magazine', 'mocktail-party-cover'],
    keywords:['무알콜 칵테일', '목테일 레시피', '논알콜 칵테일', '무알콜 음료 파티'],
    sections:[
      ['무알콜과 비알콜은 달라요', `
        <p>시판 음료를 살 때는 표기를 확인하세요. <b>무알코올</b>은 알코올이 전혀 없는(0.00%) 제품이고, <b>비알코올</b>은 1% 미만의 알코올이 들어 있을 수 있는 제품이에요. 임신 중이거나 알코올을 완전히 피해야 하는 손님에게는 무알코올 제품이나 직접 만든 목테일을 내세요.</p>`],
      ['집에서 만드는 무알콜 칵테일 8가지', `
        ${g(['c', 'ginger-mule', '알싸한 진저'], ['c', 'shirley-temple', '달콤한 첫 잔'], ['c', 'cinderella', '과일 주스처럼'], ['c', 'arnold-palmer', '식사와 함께'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>이런 분께</th></tr></thead><tbody>
          <tr><th scope="row">${r('virgin-mojito')}</th><td>${esc(ingLine('virgin-mojito'))}</td><td>상쾌한 민트를 좋아한다면</td></tr>
          <tr><th scope="row">${r('ginger-mule')}</th><td>${esc(ingLine('ginger-mule'))}</td><td>알싸하고 어른스러운 맛</td></tr>
          <tr><th scope="row">${r('shirley-temple')}</th><td>${esc(ingLine('shirley-temple'))}</td><td>달콤한 첫 잔, 아이와 함께</td></tr>
          <tr><th scope="row">${r('cinderella')}</th><td>${esc(ingLine('cinderella'))}</td><td>과일 주스 같은 편안한 맛</td></tr>
          <tr><th scope="row">${r('arnold-palmer')}</th><td>${esc(ingLine('arnold-palmer'))}</td><td>식사와 함께 마시기 좋아요</td></tr>
          <tr><th scope="row">${r('virgin-mary')}</th><td>${esc(ingLine('virgin-mary'))}</td><td>달지 않은 짭짤한 맛</td></tr>
          <tr><th scope="row">${r('fresh-lemon-squash')}</th><td>${esc(ingLine('fresh-lemon-squash'))}</td><td>재료가 가장 간단해요</td></tr>
          <tr><th scope="row">${r('virgin-colada')}</th><td>${esc(ingLine('virgin-colada'))}</td><td>디저트처럼 진하고 부드럽게</td></tr>
        </tbody></table>
        <p class="note">레시피를 누르면 잔 수에 맞춘 계량과 만드는 순서를 볼 수 있어요.</p>`],
      ['술 같은 맛을 내는 4가지 요령', `
        <ul class="plist">
          <li><b>쓴맛 더하기</b>: 술이 빠지면 단맛만 남기 쉬워요. 토닉워터, 진하게 우린 홍차, 자몽 껍질처럼 쌉쌀한 재료를 조금 넣으면 맛이 단단해져요.</li>
          <li><b>매운맛으로 ‘술 기운’</b>: 진저비어의 생강 맛이나 후추, 타바스코가 목을 데우는 느낌을 대신해 줘요.</li>
          <li><b>신선한 산미</b>: 시판 주스 대신 생레몬 · 라임을 직접 짜면 훨씬 칵테일다워요.</li>
          <li><b>잔과 가니시는 똑같이</b>: 술 마시는 손님과 같은 잔, 같은 장식으로 내면 무알콜이라는 게 티 나지 않아요.</li>
        </ul>
        ${g(['c', 'virgin-mary', '짭짤 · 매콤'], ['c', 'fresh-lemon-squash', '생레몬의 산미'], ['c', 'virgin-colada', '진하고 부드럽게'])}`],
      ['홈파티에서 대량으로 만들기', `
        <p>손님이 많으면 한 잔씩 만들기보다 피처로 미리 섞어 두세요. 탄산은 마지막에 넣어야 해요.</p>
        <ol class="steps">
          <li>시럽 · 주스 · 과일즙만 피처에 먼저 섞어 냉장고에 넣어 둬요. 예를 들어 셜리 템플 10잔이면 그레나딘 150ml와 라임즙 100ml예요.</li>
          <li>손님이 오면 얼음을 채운 잔에 베이스를 3분의 1쯤 붓고 차가운 진저에일 · 탄산수를 채워요.</li>
          <li>민트, 레몬 슬라이스, 체리 같은 가니시를 작은 그릇에 두면 손님이 직접 꾸밀 수 있어요.</li>
        </ol>
        <p>무알콜 음료 코너를 칵테일 옆에 따로 만들어 두면 손님이 눈치 보지 않고 골라 마실 수 있어요. 메뉴판에 술이 없는 메뉴를 같은 크기로 적어 두는 것도 좋은 배려예요.</p>`],
      ['함께 내기 좋은 안주', `
        <p>무알콜 칵테일은 산뜻한 음식과 잘 어울려요. ${f('fruit-platter')}, ${f('caprese')}, ${f('bruschetta')}처럼 가볍게 집어 먹는 메뉴를 추천해요. 하이볼처럼 탄산으로 즐기고 싶다면 <a href="/magazine/highball-at-home/">하이볼 가이드</a>의 편의점 조합에서 위스키만 빼고 만들어도 돼요.</p>
        ${g(['f', 'fruit-platter', '가볍게 집어 먹기'], ['f', 'caprese', '산뜻한 토마토'], ['f', 'bruschetta', '한입 크기'])}`]
    ],
    cocktails:[],
    foods:['guacamole', 'fish-tacos', 'ceviche', 'prosciutto-melon'],
    memo:''
  },
  {
    id:'beaujolais-nouveau', date:'2026-10-20', updated:'2026-10-20',
    eyebrow:'Beaujolais Nouveau',
    title:'보졸레 누보 출시일과 마시는 법 · 어울리는 안주 | 지거바',
    h1:'보졸레 누보, 올해 첫 와인을 집에서 맛있게',
    desc:'2026년 보졸레 누보는 11월 19일 출시. 살짝 차게 마시는 온도, 잔 고르기, 치즈부터 족발까지 어울리는 안주.',
    lead:'보졸레 누보는 그해 수확한 포도로 만든 첫 와인이에요. 무겁고 복잡한 와인이 아니라서 와인을 잘 몰라도 부담 없이 즐기기 좋아요. 출시일에 맞춰 집에서 가볍게 열어 보는 법을 정리했어요.',
    cover:['magazine', 'beaujolais-nouveau-cover'],
    keywords:['보졸레 누보', '보졸레 누보 출시일', '보졸레 누보 마시는 법', '보졸레 누보 안주'],
    sections:[
      ['보졸레 누보는 어떤 와인인가요', `
        <p>프랑스 부르고뉴 남쪽 보졸레 지역에서 <b>가메(Gamay)</b> 품종으로 만든 레드 와인이에요. 포도를 송이째 발효시키는 방식으로 짧게 만들어서 색이 밝고, 딸기 · 체리 · 바나나 같은 과일 향이 나고, 떫은맛(탄닌)이 적어요.</p>
        <p>해마다 <b>11월 셋째 목요일</b>에 전 세계에서 같은 날 판매를 시작해요. 2026년은 <b>11월 19일(목)</b>이에요. 오래 두고 숙성시키는 와인이 아니라서 사면 몇 달 안에 마시는 게 가장 맛있어요.</p>
        <table class="ptable"><thead><tr><th>이름</th><th>특징</th></tr></thead><tbody>
          <tr><th scope="row">보졸레 누보</th><td>그해 첫 와인. 가볍고 과일 향이 가장 신선해요</td></tr>
          <tr><th scope="row">보졸레 빌라주</th><td>지정된 마을의 포도로 만들어 조금 더 진해요</td></tr>
          <tr><th scope="row">보졸레 크뤼</th><td>이름난 10개 마을 와인. 숙성도 할 수 있어요</td></tr>
        </tbody></table>
        <p class="note">와인 종류와 도수는 ${s('wine', '와인 주류 상식')}에 정리돼 있어요.</p>`],
      ['맛있게 마시는 세 가지', `
        <ul class="plist">
          <li><b>살짝 차갑게</b>: 레드 와인이지만 12~14℃ 정도로 시원하게 마시면 과일 향이 살아나요. 상온에 있던 병이면 냉장고에 20~30분 넣었다 꺼내세요.</li>
          <li><b>잔은 일반 와인잔이면 충분</b>: 향이 모이는 볼이 있는 와인잔이 좋지만, 없으면 물잔도 괜찮아요. 디캔팅은 필요 없어요.</li>
          <li><b>한 번 열면 그날 마시기</b>: 가벼운 와인이라 열어 두면 향이 빨리 빠져요. 남으면 마개를 막아 냉장고에 두고 1~2일 안에 마시세요.</li>
        </ul>`],
      ['어울리는 안주', `
        <p>보졸레 누보는 가볍고 산미가 있어서 무거운 고기보다 짭짤하고 기름기가 적당한 음식과 잘 맞아요.</p>
        <ul class="plist">
          <li><b>치즈 · 햄</b>: ${f('cheese')}의 부드러운 치즈, ${f('prosciutto-melon')}처럼 짭짤한 햄이 가장 쉬운 짝이에요.</li>
          <li><b>한식과도 잘 맞아요</b>: 기름기를 뺀 ${f('suyuk')}이나 ${f('jokbal')}, ${f('beef-jeon')}처럼 간이 세지 않은 음식과 함께 마셔 보세요.</li>
          <li><b>피해야 할 것</b>: 아주 매운 음식은 와인의 과일 향을 덮어요.</li>
        </ul>
        ${g(['f', 'cheese', '부드러운 치즈부터'], ['f', 'prosciutto-melon', '짭짤함과 단맛'], ['f', 'jokbal', '의외의 단짝'], ['f', 'beef-jeon', '간이 순한 전'])}`],
      ['와인 나이트로 즐기기', `
        <p>출시일 저녁에 친구 몇 명과 한 병씩 가져와 비교해 보는 것도 재미있어요. 와인잔, 치즈 플레이트, 준비 순서는 ${p('wine-cheese')} 준비물을 그대로 쓰면 돼요. 인원과 예산을 넣으면 와인 병 수까지 계산해 주는 <a href="/party/plan/">내 파티 만들기</a>도 함께 써 보세요.</p>`],
      ['남은 와인은 뱅쇼로', `
        <p>다 못 마신 보졸레 누보는 오렌지와 시나몬을 넣고 데워 ${r('mulled-wine')}로 만들면 좋아요. 과일 향이 진한 가벼운 레드 와인이라 뱅쇼와 특히 잘 어울려요. 추운 날 위스키로 만드는 따뜻한 술은 ${r('hot-toddy')}예요.</p>
        ${g(['c', 'mulled-wine', '남은 와인의 변신'], ['c', 'hot-toddy', '위스키로 만드는 한 잔'])}`]
    ],
    cocktails:['kir', 'mimosa', 'aperol-spritz'],
    foods:['olives', 'salmon', 'suyuk', 'nuts'],
    memo:''
  },
  {
    id:'suneung-party', date:'2026-10-27', updated:'2026-10-27',
    eyebrow:'After the Exam',
    title:'수능 끝 홈파티 · 무알콜 칵테일과 분식 메뉴 | 지거바',
    h1:'수능 끝난 날, 술 없이 신나는 홈파티',
    desc:'수능 끝난 수험생을 위한 무알콜 칵테일 4가지와 분식 · 튀김 메뉴, 영화 · 게임 홈파티 준비 순서.',
    lead:'시험이 끝난 날은 그동안 고생한 만큼 신나게 축하해 주고 싶죠. 고3 수험생은 대부분 아직 청소년이라 술은 빼고, 대신 칵테일처럼 예쁜 무알콜 음료와 좋아하는 음식으로 파티를 차려 보세요.',
    cover:['magazine', 'suneung-party-cover'],
    keywords:['수능 끝 파티', '수능 끝나고', '수험생 파티 음식', '무알콜 칵테일'],
    sections:[
      ['칵테일 잔에 담는 무알콜 4가지', `
        <p>잔과 장식만 칵테일처럼 갖추면 무알콜이어도 특별한 날 기분이 나요. 재료가 간단하고 편의점에서 다 살 수 있는 4가지를 골랐어요.</p>
        ${g(['c', 'shirley-temple', '달콤한 첫 건배'], ['c', 'cinderella', '과일 주스처럼'], ['c', 'virgin-mojito', '상쾌한 민트'], ['c', 'virgin-colada', '디저트처럼 진하게'])}
        <p>더 많은 레시피와 술 같은 맛을 내는 요령은 <a href="/magazine/mocktail-party/">무알콜 칵테일 가이드</a>에 모아 두었어요.</p>`],
      ['좋아하는 음식이 최고의 메뉴', `
        <p>시험 기간 내내 참았던 음식을 차려 주세요. 여럿이 나눠 먹기 좋은 분식과 튀김이 무난해요.</p>
        ${g(['f', 'tteokbokki', '모두가 좋아하는 맛'], ['f', 'wings', '손으로 집어 먹기'], ['f', 'french-fries', '영화엔 감자튀김'], ['f', 'nachos', '나눠 먹는 재미'])}
        <p class="note">${f('sausage-stir-fry')}처럼 10분이면 되는 메뉴를 하나 넣어 두면 늦게 오는 친구 몫도 금방 만들 수 있어요.</p>`],
      ['파티를 채우는 아이디어', `
        <ul class="plist">
          <li><b>그동안 못 본 영화 몰아 보기</b>: 미리 2~3편 골라 두고 투표로 정해요. 준비물은 ${p('game-night')}를 참고하세요.</li>
          <li><b>보드게임 · 노래방 앱</b>: 시험 이야기에서 자연스럽게 벗어나게 해 줘요.</li>
          <li><b>수험표 사진 찍기</b>: 마지막 수험표를 들고 찍는 기념사진은 나중에 좋은 추억이 돼요.</li>
          <li><b>결과 이야기는 꺼내지 않기</b>: 가채점 이야기는 다음 날로 미뤄 두는 게 모두에게 편해요.</li>
        </ul>`],
      ['준비 순서', `
        <ol class="ptime">
          <li><b>2~3일 전</b><span>인원 정하기, 음료 재료(진저에일 · 그레나딘 · 주스 · 민트) 장보기</span></li>
          <li><b>전날</b><span>잔과 음료 차게 두기, 떡볶이 양념 미리 섞어 두기</span></li>
          <li><b>당일</b><span>얼음 넉넉히 준비, 튀김류는 먹기 직전에 데우기</span></li>
        </ol>
        <p>인원과 예산을 넣으면 수량과 장보기 목록을 계산해 주는 <a href="/party/plan/">내 파티 만들기</a>에서 ‘술 없이’ 조건을 골라 보세요.</p>`]
    ],
    cocktails:['ginger-mule', 'arnold-palmer', 'fresh-lemon-squash', 'virgin-mary'],
    foods:['sausage-stir-fry', 'chocolate', 'fruit-platter', 'garlic-bread'],
    memo:''
  },
  {
    id:'year-end-party', date:'2026-11-10', updated:'2026-11-10',
    eyebrow:'Year-End Party',
    title:'송년회 홈파티 준비 · 술 한 병으로 칵테일 4가지 | 지거바',
    h1:'집에서 하는 송년회, 술 한 병으로 칵테일 네 가지',
    desc:'진 한 병으로 만드는 칵테일 4가지, 미리 섞어 두는 피처 칵테일, 든든한 안주와 손님 귀가까지 챙기는 송년회 준비.',
    lead:'연말 모임을 집에서 하면 시끄러운 식당보다 이야기하기 편하고, 비용도 아낄 수 있어요. 술을 여러 병 사지 않고 한 병으로 여러 칵테일을 만드는 방법과 호스트가 덜 바쁜 진행 순서를 정리했어요.',
    cover:['magazine', 'year-end-party-cover'],
    keywords:['송년회 홈파티', '연말 홈파티', '홈파티 칵테일', '송년회 메뉴'],
    sections:[
      ['진 한 병이면 네 가지가 돼요', `
        <p>700ml 진 한 병이면 칵테일 한 잔에 45~50ml씩 <b>14잔 정도</b>를 만들 수 있어요. 섞는 재료만 바꿔서 네 가지 메뉴를 준비하면 손님이 골라 마시는 재미가 생겨요.</p>
        ${g(['c', 'gin-tonic', '토닉워터만 있으면'], ['c', 'tom-collins', '레몬 · 시럽 · 소다'], ['c', 'gimlet', '라임과 시럽, 셰이크'], ['c', 'negroni', '진 · 캄파리 · 베르무트'])}
        <p class="note">셰이커가 없다면 진 토닉과 톰 콜린스만으로도 충분해요. 진의 종류와 맛은 ${s('gin', '진 주류 상식')}에 있어요.</p>`],
      ['미리 섞어 두는 피처 칵테일', `
        <p>손님이 오면 호스트는 잔을 채우느라 바빠요. 탄산이 없는 부분만 미리 섞어 두면 따르기만 하면 돼요.</p>
        <ul class="plist">
          <li><b>네그로니 한 병</b>: 진 · 캄파리 · 스위트 베르무트를 같은 양으로 빈 병에 섞어 냉장고에. 낼 때 얼음 잔에 따르고 오렌지 껍질만 올려요.</li>
          <li><b>아페롤 스프리츠 피처</b>: 아페롤만 피처에 담아 두고, 낼 때 얼음 · 프로세코 · 소다수를 차례로 부어요. 탄산은 마지막에.</li>
          <li><b>뱅쇼 한 냄비</b>: 추운 날 손님이 들어오자마자 건네기 좋아요. 약불에 올려 두면 따뜻하게 유지돼요.</li>
        </ul>
        <p>레시피는 ${r('negroni')}, ${r('aperol-spritz')}, ${r('mulled-wine')}에서 잔 수에 맞춰 계량할 수 있어요.</p>
        ${g(['c', 'negroni', '병째 섞어 두기'], ['c', 'aperol-spritz', '탄산은 마지막에'], ['c', 'mulled-wine', '약불에 올려 두기'])}`],
      ['안주는 든든한 메인 하나 + 집어 먹기', `
        <p>저녁을 겸하는 자리라면 든든한 메인 하나에 손으로 집어 먹는 메뉴 두세 가지가 적당해요.</p>
        ${g(['f', 'suyuk', '미리 삶아 두는 메인'], ['f', 'shrimp', '15분이면 완성'], ['f', 'cheese', '자르기만 하면'], ['f', 'garlic-bread', '오븐에 맡기기'])}`],
      ['손님 귀가까지 챙기기', `
        <ul class="plist">
          <li><b>무알콜 메뉴 하나</b>: 운전하는 손님, 술을 쉬는 손님을 위해 ${r('ginger-mule')} 같은 메뉴를 같은 잔으로 준비해요.</li>
          <li><b>물은 눈에 보이는 곳에</b>: 칵테일 사이사이 물을 마시면 다음 날이 훨씬 편해요.</li>
          <li><b>막차 시간 미리 확인</b>: 연말엔 택시 잡기가 어려워요. 시작할 때 각자 막차 시간을 알려 두면 마무리가 자연스러워요.</li>
          <li><b>운전은 절대 안 돼요</b>: 차를 가져온 손님에게는 처음부터 대리운전이나 다음 날 찾아가기를 안내해요.</li>
        </ul>`],
      ['준비 순서', `
        <ol class="ptime">
          <li><b>1주 전</b><span>인원 · 시간 확정, 칵테일 메뉴 4가지 정하기</span></li>
          <li><b>3일 전</b><span>진 · 캄파리 · 토닉워터 · 레몬 · 라임 장보기</span></li>
          <li><b>전날</b><span>네그로니 병 섞어 두기, 수육 고기 손질, 잔 닦아 두기</span></li>
          <li><b>당일 오후</b><span>얼음 넉넉히(한 사람당 1kg 정도), 수육 삶기</span></li>
          <li><b>시작 30분 전</b><span>뱅쇼 데우기, 바 위에 재료 꺼내 두기</span></li>
        </ol>
        <p>연말 분위기 준비물은 ${p('holiday')}, 수량 계산은 <a href="/party/plan/">내 파티 만들기</a>를 함께 보세요.</p>`]
    ],
    cocktails:['whisky-highball', 'hot-toddy', 'ginger-mule', 'old-fashioned'],
    foods:['jokbal', 'nuts', 'olives', 'karaage'],
    memo:''
  },
  {
    id:'christmas-cocktails', date:'2026-11-17', updated:'2026-11-17',
    eyebrow:'Christmas at Home',
    title:'크리스마스 칵테일 추천 · 홈파티 메뉴 12가지 | 지거바',
    h1:'크리스마스 홈파티 칵테일, 분위기별 12가지',
    desc:'따뜻한 뱅쇼와 핫 토디, 빨강 · 초록 칵테일, 디저트 칵테일, 아이와 함께 마시는 무알콜까지 크리스마스 메뉴 12가지.',
    lead:'크리스마스 파티 메뉴는 분위기로 고르면 쉬워요. 들어오자마자 건네는 따뜻한 한 잔, 사진이 예쁜 빨강 · 초록 칵테일, 케이크와 함께하는 디저트 칵테일, 아이와 함께 마실 무알콜까지 순서대로 골랐어요.',
    cover:['magazine', 'christmas-cocktails-cover'],
    keywords:['크리스마스 칵테일', '크리스마스 홈파티', '뱅쇼 만들기', '연말 칵테일'],
    sections:[
      ['들어오자마자 건네는 따뜻한 한 잔', `
        <p>추운 날 손님을 맞을 때는 따뜻한 술이 가장 반가워요. 와인으로 만드는 ${r('mulled-wine')}는 한 냄비 끓여 두면 여러 잔을 바로 낼 수 있고, 위스키에 꿀과 레몬을 넣은 ${r('hot-toddy')}는 한 잔씩 금방 만들 수 있어요.</p>
        ${g(['c', 'mulled-wine', '한 냄비로 여러 잔'], ['c', 'hot-toddy', '위스키 · 꿀 · 레몬'])}
        <p class="note">뱅쇼는 끓이지 말고 김이 오를 정도로만 데우세요. 펄펄 끓이면 향이 날아가고 떫어져요.</p>
        ${buy('mulledkit', 'heatmug')}`],
      ['사진이 예쁜 빨강 · 초록', `
        ${g(['c', 'cosmopolitan', '크랜베리 빨강'], ['c', 'kir', '와인빛 분홍'], ['c', 'grasshopper', '민트 초콜릿 초록'], ['c', 'apple-martini', '사과 초록'])}
        <p>로즈마리 한 줄기를 꽂으면 작은 트리처럼 보이고, 잔 테두리에 설탕을 묻히면 눈이 쌓인 것 같은 장식이 돼요.</p>
        ${buy('martini')}`],
      ['케이크와 함께하는 디저트 칵테일', `
        ${g(['c', 'brandy-alexander', '초콜릿 · 크림'], ['c', 'espresso-martini', '커피와 함께'], ['c', 'b-52', '층이 예쁜 한 잔'])}
        <p>달콤하고 진해서 식사 뒤 작은 잔으로 한 잔씩 내기 좋아요. ${f('chocolate')}와도 잘 어울려요.</p>`],
      ['파티를 여는 가벼운 한 잔', `
        ${g(['c', 'mimosa', '브런치 파티라면'], ['c', 'aperol-spritz', '쌉쌀한 주황'])}
        <p>도수가 낮은 스파클링 칵테일로 시작하면 긴 저녁 동안 부담이 적어요.</p>`],
      ['아이도 함께 건배', `
        <p>가족 파티라면 같은 잔에 담은 무알콜 메뉴를 꼭 준비하세요. 빨간 ${r('shirley-temple')}는 크리스마스 색 그대로예요. 더 많은 메뉴는 <a href="/magazine/mocktail-party/">무알콜 칵테일 가이드</a>에 있어요.</p>
        ${buy('grenadine')}`],
      ['크리스마스 안주', `
        ${g(['f', 'steak', '파티의 메인'], ['f', 'salmon', '한입 카나페'], ['f', 'cheese', '와인과 함께'], ['f', 'garlic-bread', '모두가 좋아하는'])}
        <p>연말 홈파티 준비물과 순서는 ${p('holiday')}, 인원에 맞춘 장보기 계산은 <a href="/party/plan/">내 파티 만들기</a>에서 볼 수 있어요. 송년 모임이라면 <a href="/magazine/year-end-party/">송년회 홈파티 준비</a>도 참고하세요.</p>`]
    ],
    cocktails:['shirley-temple', 'manhattan', 'old-fashioned', 'whisky-highball'],
    foods:['shrimp', 'prosciutto-melon', 'fruit-platter', 'nuts'],
    memo:''
  },
  {
    id:'vodka-cocktails', date:'2026-11-23', updated:'2026-11-23',
    eyebrow:'Vodka Cocktails',
    title:'보드카 칵테일 추천 · 집에서 만드는 8가지 | 지거바',
    h1:'보드카 한 병으로 만드는 칵테일 8가지',
    desc:'모스코 뮬, 코스모폴리탄, 블랙 러시안까지 보드카 칵테일 8가지를 난이도와 도수별로 골랐어요. 편의점 조합도 함께.',
    lead:'보드카는 향과 맛이 거의 없어서 무엇과 섞어도 재료 맛을 그대로 살려 줘요. 그래서 칵테일을 처음 만들 때 가장 실패가 적은 술이에요. 셰이커 없이 잔에 붓기만 하면 되는 것부터 홈파티에서 분위기를 내는 한 잔까지, 보드카 칵테일 8가지를 골랐어요.',
    cover:['magazine', 'vodka-cocktails-cover'],
    keywords:['보드카 칵테일', '보드카 칵테일 추천', '보드카 칵테일 레시피', '보드카 섞어 마시기'],
    sections:[
      ['잔에 붓기만 하면 되는 4가지', `
        <p>셰이커가 없어도 괜찮아요. 얼음을 채운 잔에 재료를 차례로 붓고 저어 주면 끝이에요.</p>
        ${g(['c', 'moscow-mule', '보드카 + 진저비어'], ['c', 'seabreeze', '크랜베리 · 자몽'], ['c', 'bloody-mary', '짭짤한 토마토'], ['c', 'black-russian', '커피 리큐르'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>도수</th></tr></thead><tbody>
          <tr><th scope="row">${r('moscow-mule')}</th><td>${esc(ingLine('moscow-mule'))}</td><td>약 ${rec('moscow-mule').abv}%</td></tr>
          <tr><th scope="row">${r('seabreeze')}</th><td>${esc(ingLine('seabreeze'))}</td><td>약 ${rec('seabreeze').abv}%</td></tr>
          <tr><th scope="row">${r('bloody-mary')}</th><td>${esc(ingLine('bloody-mary'))}</td><td>약 ${rec('bloody-mary').abv}%</td></tr>
          <tr><th scope="row">${r('black-russian')}</th><td>${esc(ingLine('black-russian'))}</td><td>약 ${rec('black-russian').abv}%</td></tr>
        </tbody></table>
        <p class="note">블랙 러시안은 도수가 약 ${rec('black-russian').abv}%로 높아요. 달콤해서 금방 마시게 되니 천천히 즐기세요.</p>`],
      ['셰이커로 분위기 내는 3가지', `
        <p>셰이커로 흔들어 마티니 잔에 따르면 바에서 마시는 것 같은 한 잔이 돼요. 셰이커가 없으면 뚜껑이 꽉 닫히는 텀블러나 잼 병으로 10초쯤 세게 흔들어도 돼요.</p>
        ${g(['c', 'cosmopolitan', '크랜베리 빨강'], ['c', 'apple-martini', '새콤한 사과'], ['c', 'espresso-martini', '커피 한 잔처럼'])}
        <ul class="plist">
          <li><b>${r('cosmopolitan')}</b>: 크랜베리의 새콤한 맛과 예쁜 빨간색 덕분에 연말 파티 첫 잔으로 좋아요.</li>
          <li><b>${r('apple-martini')}</b>: 초록빛 사과 맛이라 칵테일을 처음 마시는 사람도 편하게 마셔요.</li>
          <li><b>${r('espresso-martini')}</b>: 식사 뒤 디저트 대신 내기 좋아요. 흔들어서 생긴 거품이 맛을 살려요.</li>
        </ul>`],
      ['파티의 센 한 잔', `
        <p>${r('long-island-iced-tea')}는 이름과 달리 홍차가 들어가지 않아요. 보드카, 진, 럼, 테킬라를 조금씩 넣고 콜라로 색을 내서 아이스티처럼 보여요. 맛은 가볍지만 도수가 약 ${rec('long-island-iced-tea').abv}%라 한 잔으로 충분해요.</p>
        ${g(['c', 'long-island-iced-tea', '아이스티처럼 보여요'])}`],
      ['편의점 재료로 섞어 마시기', `
        <p>레시피가 번거로우면 보드카 1, 음료 3~4 비율만 기억하세요. 얼음을 가득 채운 잔에 보드카를 먼저 붓고 음료를 채워요.</p>
        <table class="ptable"><thead><tr><th>섞을 음료</th><th>맛</th></tr></thead><tbody>
          <tr><th scope="row">오렌지 주스</th><td>스크루드라이버라고 부르는 가장 쉬운 보드카 칵테일이에요</td></tr>
          <tr><th scope="row">토닉워터</th><td>쌉쌀하고 깔끔해요. 라임이나 레몬 한 조각을 꼭 넣으세요</td></tr>
          <tr><th scope="row">자몽 에이드 · 자몽 주스</th><td>새콤쌉쌀한 맛이 시브리즈와 비슷해요</td></tr>
          <tr><th scope="row">진저에일</th><td>모스코 뮬을 가볍게 즐기는 방법이에요</td></tr>
          <tr><th scope="row">탄산수 + 레몬</th><td>달지 않아서 식사와 함께 마시기 좋아요</td></tr>
        </tbody></table>
        <p>보드카의 도수와 종류는 ${s('vodka', '보드카 주류 상식')}에, 스트레이트로 마시는 법과 보관법은 <a href="/magazine/how-to-drink-vodka/">보드카 마시는 법</a>에 정리했어요.</p>`],
      ['보드카 칵테일과 어울리는 안주', `
        <p>깔끔한 보드카 칵테일은 짭짤하고 산뜻한 안주와 잘 맞아요.</p>
        ${g(['f', 'salmon', '훈제연어 카나페'], ['f', 'ceviche', '라임에 절인 해산물'], ['f', 'olives', '짭짤한 한입'])}`]
    ],
    cocktails:['gin-tonic', 'mojito', 'margarita', 'whisky-highball'],
    foods:['shrimp', 'cheese', 'nachos', 'fruit-platter'],
    memo:''
  },
  {
    id:'how-to-drink-vodka', date:'2026-11-23', updated:'2026-11-23',
    eyebrow:'How to Drink Vodka',
    title:'보드카 마시는 법 · 스트레이트부터 섞어 마시기 | 지거바',
    h1:'보드카 맛있게 마시는 법, 온도와 비율이 전부예요',
    desc:'보드카는 냉동실에 차갑게 두고 마셔요. 스트레이트로 마시는 법, 섞어 마시는 비율, 어울리는 안주와 보관법.',
    lead:'보드카는 도수가 40도 안팎이라 처음 마시면 독하게 느껴져요. 하지만 온도만 잘 맞추면 훨씬 부드러워지고, 섞는 비율만 알면 어떤 음료와도 잘 어울려요. 보드카를 맛있게 마시는 법을 차근차근 정리했어요.',
    cover:['magazine', 'how-to-drink-vodka-cover'],
    keywords:['보드카 마시는 법', '보드카 맛있게 먹는 법', '보드카 냉동실', '보드카 섞어 마시기'],
    sections:[
      ['먼저, 냉동실에 넣어 두세요', `
        <p>보드카를 맛있게 마시는 첫 번째 방법은 차갑게 하는 거예요. 차가울수록 알코올의 톡 쏘는 맛이 줄고 질감이 살짝 걸쭉해져서 부드럽게 넘어가요.</p>
        <ul class="plist">
          <li><b>냉동실에 넣어도 얼지 않아요</b>: 도수 40도 보드카는 영하 25℃ 아래에서야 얼어요. 집 냉동실(영하 18℃ 안팎)에 병째 넣어 두면 돼요.</li>
          <li><b>잔도 차갑게</b>: 작은 샷 잔이나 리큐르 잔을 함께 냉동실에 넣어 두면 끝까지 차갑게 마실 수 있어요.</li>
          <li><b>플레이버드 보드카도 같아요</b>: 레몬 · 베리 향 보드카도 차갑게 마시면 향이 더 깔끔해요.</li>
        </ul>`],
      ['스트레이트로 마시는 법', `
        <ol class="steps">
          <li>차갑게 둔 보드카를 샷 잔에 20~30ml쯤 따라요.</li>
          <li>마시기 전에 숨을 한 번 내쉬고, 한 모금에 마시거나 두세 번에 나눠 천천히 마셔요.</li>
          <li>마신 뒤에 바로 안주를 먹거나 물, 탄산수를 한 모금 마셔 입안을 정리해요.</li>
        </ol>
        <p>러시아 같은 보드카 본고장에서는 피클, 절인 생선, 호밀빵처럼 짭짤하고 새콤한 안주를 곁들여 마셔요. 집에서는 ${f('olives')}, ${f('salmon')}, ${f('cheese')}로 비슷하게 차릴 수 있어요.</p>
        ${g(['f', 'salmon', '짭짤한 훈제연어'], ['f', 'olives', '새콤 짭짤'], ['f', 'cheese', '천천히 곁들이기'])}
        <p class="note">보드카 한 잔(30ml)은 알코올 양으로 소주 한 잔 반쯤이에요. 물을 함께 마시며 천천히 즐기세요.</p>`],
      ['섞어 마시기: 1 대 3이 기본', `
        <p>스트레이트가 부담스러우면 음료와 섞어 마시세요. <b>보드카 1, 음료 3~4</b>가 가장 무난한 비율이에요. 이렇게 섞으면 도수가 8~10% 정도로 맥주보다 조금 센 정도가 돼요.</p>
        <ul class="plist">
          <li><b>얼음은 가득</b>: 얼음이 적으면 빨리 녹아서 맛이 묽어져요. 잔 끝까지 채우세요.</li>
          <li><b>보드카 먼저, 음료는 나중에</b>: 탄산 음료는 마지막에 잔 벽을 따라 부어야 탄산이 덜 빠져요.</li>
          <li><b>시트러스 한 조각</b>: 레몬이나 라임을 짜 넣으면 맛이 훨씬 산뜻해져요.</li>
        </ul>
        ${g(['c', 'moscow-mule', '진저비어와 함께'], ['c', 'seabreeze', '과일 주스와 함께'], ['c', 'bloody-mary', '토마토 주스와 함께'])}
        <p>어떤 음료와 섞으면 좋은지, 제대로 만드는 보드카 칵테일은 <a href="/magazine/vodka-cocktails/">보드카 칵테일 8가지</a>에 모았어요.</p>`],
      ['보드카 고르는 법과 보관', `
        <p>칵테일에 섞어 마실 거라면 비싼 보드카가 아니어도 괜찮아요. 스트레이트로 마실 때는 여러 번 증류하고 여과해 부드러운 제품을 고르면 좋아요. 도수와 종류별 차이는 ${s('vodka', '보드카 도수와 종류')}에서 볼 수 있어요.</p>
        <p>보드카는 도수가 높아서 뚜껑을 연 뒤에도 오래 두고 마실 수 있어요. 뚜껑을 꼭 닫아 햇빛이 들지 않는 곳에 세워 두거나, 자주 마신다면 냉동실에 넣어 두세요.</p>`]
    ],
    cocktails:['moscow-mule', 'cosmopolitan', 'black-russian', 'espresso-martini'],
    foods:['shrimp', 'prosciutto-melon', 'nuts', 'smoked-duck'],
    memo:''
  },
  {
    id:'convenience-store-mocktails', date:'2026-11-23', updated:'2026-11-23',
    eyebrow:'Zero-Proof from the Store',
    title:'편의점 무알콜 칵테일 · 음료 조합 6가지 | 지거바',
    h1:'편의점 음료로 만드는 무알콜 칵테일 6가지',
    desc:'사이다, 진저에일, 아이스티처럼 편의점에서 파는 음료만 섞어 만드는 무알콜 칵테일 6가지와 맛있게 섞는 요령.',
    lead:'무알콜 칵테일을 만들려고 시럽과 재료를 따로 살 필요는 없어요. 편의점에서 파는 음료 두세 가지와 얼음컵만 있으면 충분해요. 연말 모임에서 운전하는 친구, 술을 쉬는 사람과 함께 마시기 좋은 조합 6가지를 골랐어요.',
    cover:['magazine', 'convenience-store-mocktails-cover'],
    keywords:['편의점 무알콜 칵테일', '무알콜 칵테일 만들기', '편의점 음료 조합', '논알콜 칵테일'],
    sections:[
      ['준비물은 얼음컵 하나', `
        <ul class="plist">
          <li><b>얼음컵</b>: 편의점 얼음컵에 바로 섞으면 잔도 따로 필요 없어요. 집에서는 잔에 얼음을 가득 채우세요.</li>
          <li><b>레몬즙</b>: 작은 병 레몬즙 하나가 있으면 어떤 조합이든 훨씬 칵테일다워져요.</li>
          <li><b>차갑게</b>: 음료는 냉장 코너에서 차가운 것으로 고르세요. 미지근하면 얼음이 금방 녹아 맛이 묽어져요.</li>
        </ul>`],
      ['편의점 음료 조합 6가지', `
        ${g(['c', 'virgin-mojito', '사이다 + 레몬 + 민트'], ['c', 'shirley-temple', '진저에일 + 석류'], ['c', 'arnold-palmer', '아이스티 + 레몬에이드'], ['c', 'cinderella', '오렌지 + 파인애플'])}
        <table class="ptable"><thead><tr><th>이렇게 섞으면</th><th>편의점 조합</th><th>요령</th></tr></thead><tbody>
          <tr><th scope="row">${r('virgin-mojito')}</th><td>사이다 + 레몬즙 + 민트(또는 라임)</td><td>제로 사이다를 쓰면 덜 달고 깔끔해요</td></tr>
          <tr><th scope="row">${r('shirley-temple')}</th><td>진저에일 + 석류 · 체리 음료 조금</td><td>빨간 음료를 마지막에 부으면 층이 생겨요</td></tr>
          <tr><th scope="row">${r('arnold-palmer')}</th><td>레몬 아이스티 + 레몬에이드 반반</td><td>복숭아 아이스티로 바꿔도 맛있어요</td></tr>
          <tr><th scope="row">${r('cinderella')}</th><td>오렌지 주스 + 파인애플 주스 + 레몬즙</td><td>탄산수를 조금 더하면 가벼워져요</td></tr>
          <tr><th scope="row">${r('virgin-mary')}</th><td>토마토 주스 + 레몬즙 + 후추 · 핫소스</td><td>달지 않아서 식사와 잘 어울려요</td></tr>
          <tr><th scope="row">${r('virgin-colada')}</th><td>파인애플 주스 + 바닐라 아이스크림 한 스쿱</td><td>코코넛 크림 대신 아이스크림으로 부드럽게</td></tr>
        </tbody></table>
        <p class="note">레시피를 누르면 정확한 비율과 만드는 순서를 볼 수 있어요.</p>`],
      ['더 맛있게 섞는 요령', `
        <ul class="plist">
          <li><b>탄산은 마지막에</b>: 주스나 시럽을 먼저 붓고 탄산 음료는 잔 벽을 따라 천천히 채워야 탄산이 오래가요.</li>
          <li><b>단맛 줄이기</b>: 시판 음료는 생각보다 달아요. 제로 음료를 섞거나 탄산수를 3분의 1쯤 더하면 균형이 맞아요.</li>
          <li><b>쌉쌀한 맛 한 방울</b>: 토닉워터나 자몽 음료를 조금 넣으면 단맛만 남지 않고 어른스러운 맛이 돼요.</li>
          <li><b>가니시로 마무리</b>: 레몬 슬라이스나 민트 한 잎만 올려도 술 마시는 손님과 같은 칵테일처럼 보여요.</li>
        </ul>
        ${g(['c', 'virgin-mary', '짭짤한 토마토'], ['c', 'virgin-colada', '디저트처럼'])}`],
      ['무알콜과 비알콜, 꼭 확인하세요', `
        <p>시판 무알콜 맥주나 와인을 함께 낼 때는 표기를 확인하세요. <b>무알코올</b>은 알코올이 전혀 없는(0.00%) 제품이고, <b>비알코올</b>은 1% 미만의 알코올이 들어 있을 수 있어요. 임신 중이거나 운전해야 하는 사람에게는 무알코올 제품이나 직접 섞은 음료를 내세요.</p>
        <p>직접 만드는 정식 레시피와 대량으로 만드는 법은 <a href="/magazine/mocktail-party/">목테일 레시피 8가지</a>에, 연말 모임 메뉴는 <a href="/magazine/year-end-party/">송년회 홈파티 준비</a>에 정리했어요.</p>`]
    ],
    cocktails:['ginger-mule', 'fresh-lemon-squash', 'virgin-fruit-punch'],
    foods:['nachos', 'french-fries', 'fruit-platter', 'edamame'],
    memo:''
  },
  {
    id:'charcuterie-board-guide', date:'2026-12-01', updated:'2026-12-01',
    eyebrow:'Charcuterie Board',
    title:'샤퀴테리 보드 만드는 법 · 치즈와 햄 고르기 | 지거바',
    h1:'샤퀴테리 보드, 치즈 3 · 고기 3 · 과일 2면 돼요',
    desc:'치즈 8종과 샤퀴테리 6종의 맛과 고르는 법, 짝꿍 조합, 담는 순서, 예산별 장바구니까지 샤퀴테리 보드 완벽 가이드.',
    lead:'샤퀴테리 보드는 요리를 하지 않아도 연말 테이블을 가장 화려하게 만들어 주는 메뉴예요. 어려워 보이지만 공식은 간단해요. 질감이 다른 치즈 세 가지, 맛이 다른 고기 세 가지, 과일 두 가지에 크래커와 견과류를 곁들이면 돼요. 무엇을 고르고 어떻게 담는지 하나씩 정리했어요.',
    cover:['magazine', 'charcuterie-cover'],
    keywords:['샤퀴테리 보드', '샤퀴테리 보드 만들기', '치즈 플래터', '치즈 종류', '연말 홈파티 안주'],
    sections:[
      ['한눈에 보는 공식 (4인 기준)', `
        <table class="ptable"><thead><tr><th>구성</th><th>양</th><th>고르는 법</th></tr></thead><tbody>
          <tr><th scope="row">치즈 3가지</th><td>200~250g</td><td>부드러운 것, 단단한 것, 개성 있는 것(블루 · 숙성)을 하나씩</td></tr>
          <tr><th scope="row">샤퀴테리 3가지</th><td>150~200g</td><td>얇고 순한 햄 하나, 짭짤한 살라미 하나, 매콤하거나 향이 센 것 하나</td></tr>
          <tr><th scope="row">과일 2가지</th><td>두 줌</td><td>달콤한 것(포도 · 무화과)과 아삭한 것(서양배 · 사과)</td></tr>
          <tr><th scope="row">크래커 · 빵 2가지</th><td>넉넉히</td><td>담백한 크래커와 바게트처럼 결이 다른 것</td></tr>
          <tr><th scope="row">곁들임</th><td>조금씩</td><td>무염 견과류, 꿀이나 잼, 올리브</td></tr>
        </tbody></table>
        <p class="note">술과 함께 먹는 안주로 낼 때 기준이에요. 식사 대신이라면 치즈와 고기를 1.5배로 늘리세요.</p>`],
      ['치즈 고르기: 질감이 다른 것으로 하나씩', `
        <p>치즈는 수분이 많을수록 부드럽고 순하고, 오래 숙성할수록 단단하고 짭짤해져요. 질감이 다른 치즈를 고르면 맛이 겹치지 않아 끝까지 질리지 않아요. 처음이라면 표시된 <b>초보 추천</b> 치즈부터 시작하세요.</p>
        ${pk(
          ['프레시', '부라타', 'Burrata', '겉은 모차렐라, 속은 크림. 우유 맛 그대로예요.', ['초보 추천', '순한 맛'],
            [['식감', '겉은 쫄깃하고 속은 크림처럼 흘러요'], ['먹는 법', '접시째 내고 먹기 직전에 갈라요'], ['짝꿍', '올리브유 · 소금 · 딸기 · 토마토'], ['어울리는 술', '스파클링 와인, 산뜻한 화이트 와인'], ['보관', '유통기한이 짧아요. 사 온 날이나 다음 날 드세요']], 'burrata'],
          ['프레시', '리코타', 'Ricotta', '두부처럼 포슬포슬하고 담백해요.', ['순한 맛', '잼과 함께'],
            [['식감', '부드럽고 몽글몽글해요'], ['먹는 법', '작은 그릇에 담아 숟가락을 꽂아요'], ['짝꿍', '꿀 · 무화과잼 · 유자청 · 크래커'], ['어울리는 술', '스파클링 와인, 로제 와인']], 'ricotta'],
          ['소프트', '브리', 'Brie', '흰 곰팡이 껍질 속이 버터처럼 부드러워요.', ['초보 추천', '크리미'],
            [['식감', '실온에 두면 속이 녹진하게 흘러요'], ['자르는 법', '케이크처럼 부채꼴로 잘라요. 하얀 껍질도 먹어요'], ['짝꿍', '꿀 · 호두 · 청포도 · 바게트'], ['어울리는 술', '샴페인, 샤르도네, 가벼운 레드 와인']], 'brie'],
          ['소프트', '까망베르', 'Camembert', '브리와 비슷하지만 더 진하고 버섯 향이 나요.', ['진한 맛', '크리미'],
            [['식감', '브리보다 작고 촘촘해요'], ['먹는 법', '부채꼴로 자르거나, 통째로 오븐에 10분 구워 찍어 먹어요'], ['짝꿍', '사과 · 바게트 · 크랜베리'], ['어울리는 술', '사과주(시드르), 피노 누아']], 'camembert'],
          ['세미하드', '고다', 'Gouda', '고소하고 살짝 달큰해서 누구나 좋아해요.', ['초보 추천', '고소한 맛'],
            [['식감', '쫀득하고 탄탄해요. 오래 숙성한 것은 단단하고 캐러멜 맛이 나요'], ['자르는 법', '막대 모양이나 삼각형으로 잘라요'], ['짝꿍', '청포도 · 사과 · 머스터드'], ['어울리는 술', '맥주, 위스키 하이볼, 메를로']], 'gouda'],
          ['세미하드', '숙성 체다', 'Aged Cheddar', '짭짤하고 진한 감칠맛. 피자 치즈와는 전혀 달라요.', ['짭짤한 맛', '감칠맛'],
            [['식감', '단단하면서 부서지듯 갈라져요'], ['자르는 법', '두껍게 막대 모양으로'], ['짝꿍', '사과 · 다크초콜릿 · 처트니'], ['어울리는 술', '레드 와인, 버번, 에일 맥주']], 'cheddar'],
          ['하드', '그라나 파다노', 'Grana Padano', '오래 숙성해 짭짤하고 고소해요. 씹으면 결정이 오독해요.', ['짭짤한 맛', '오래 숙성'],
            [['식감', '단단하고 바삭한 결정이 씹혀요'], ['자르는 법', '칼끝으로 쪼개듯 덩어리로 부숴요'], ['짝꿍', '발사믹 · 꿀 · 서양배 · 호두'], ['어울리는 술', '이탈리아 레드 와인, 스파클링 와인'], ['참고', '파르미지아노 레지아노와 비슷하고 값이 더 부담 없어요']], 'grana'],
          ['블루', '고르곤졸라 돌체', 'Gorgonzola Dolce', '푸른 곰팡이 치즈 중 가장 부드럽고 덜 짜요.', ['개성 있는 맛', '꿀과 함께'],
            [['식감', '크림처럼 부드러워요'], ['먹는 법', '작은 덩어리째 두고 꿀을 곁들여요'], ['짝꿍', '꿀 · 서양배 · 무화과 · 피칸'], ['어울리는 술', '달콤한 디저트 와인, 진한 레드 와인'], ['참고', '처음이라면 매콤한 피칸테 말고 돌체부터 시작하세요']], 'gorgonzola']
        )}`],
      ['샤퀴테리 고르기: 순한 것부터 센 것까지', `
        <p>샤퀴테리는 소금에 절이거나 훈연해서 오래 두고 먹는 고기를 말해요. 다리를 통째로 말린 햄(프로슈토 · 하몽)은 얇고 순하고, 다진 고기를 채워 말린 소시지(살라미 · 초리소)는 짭짤하고 향이 진해요. 하나씩 섞으면 보드가 풍성해 보여요.</p>
        ${pk(
          ['통햄 · 순한 맛', '프로슈토', 'Prosciutto Crudo', '얇고 부드러운 이탈리아 생햄. 가장 무난한 첫 샤퀴테리예요.', ['초보 추천', '짭짤 · 달큰'],
            [['맛', '짠맛 뒤에 은은한 단맛과 고소한 기름 맛'], ['담는 법', '한 장씩 느슨하게 접어 리본이나 장미 모양으로'], ['짝꿍', '멜론 · 무화과 · 브리 · 그라나 파다노'], ['어울리는 술', '스파클링 와인, 산뜻한 화이트 와인']], 'prosciutto'],
          ['통햄 · 진한 맛', '하몽 세라노', 'Jamón Serrano', '스페인 생햄. 프로슈토보다 단단하고 진해요.', ['짭짤한 맛', '쫄깃'],
            [['맛', '숙성 향이 진하고 짠맛이 또렷해요'], ['담는 법', '넓게 펼쳐 겹쳐 놓아요'], ['짝꿍', '만체고 · 고다 · 올리브 · 바게트'], ['어울리는 술', '스페인 레드 와인, 셰리, 까바']], 'jamon'],
          ['살라미 · 순한 맛', '밀라노 살라미', 'Salame Milano', '곱게 간 고기로 만들어 부드럽고 담백해요.', ['초보 추천', '담백'],
            [['맛', '짭짤하고 은은한 마늘 · 후추 향'], ['담는 법', '반으로 접어 부채처럼, 또는 겹쳐 물결 모양으로'], ['짝꿍', '고다 · 체다 · 올리브 · 크래커'], ['어울리는 술', '레드 와인, 맥주, 위스키 하이볼']], 'salami'],
          ['살라미 · 매콤', '초리소', 'Chorizo', '파프리카로 붉게 물든 스페인 소시지. 훈연 향과 매콤함이 있어요.', ['매콤한 맛', '훈연 향'],
            [['맛', '파프리카의 단맛과 매운맛, 진한 훈연 향'], ['담는 법', '얇게 썬 것을 겹쳐 놓아요'], ['짝꿍', '하몽 · 올리브 · 그라나 파다노'], ['어울리는 술', '스페인 레드 와인, 맥주, 감바스와 함께']], 'chorizo'],
          ['목살 · 향이 센 맛', '코파', 'Coppa', '돼지 목살을 통째로 말려 지방 결이 고와요.', ['진한 맛', '고소한 지방'],
            [['맛', '향신료 향이 진하고 지방이 고소하게 녹아요'], ['담는 법', '두세 장씩 겹쳐 반달 모양으로'], ['짝꿍', '고르곤졸라 · 서양배 · 바게트'], ['어울리는 술', '진한 레드 와인, 버번']], 'coppa'],
          ['살라미 · 친숙한 맛', '페퍼로니', 'Pepperoni', '피자에 올라가는 그 맛. 아이와 함께하는 파티에도 좋아요.', ['친숙한 맛', '살짝 매콤'],
            [['맛', '짭짤하고 살짝 매콤해요'], ['담는 법', '동그란 모양을 그대로 겹쳐 줄지어 놓아요'], ['짝꿍', '체다 · 크래커 · 피클'], ['어울리는 술', '맥주, 콜라 칵테일(쿠바 리브레)']], 'pepperoni']
        )}
        <p class="note">샤퀴테리는 짜기 때문에 1인당 40~50g이면 충분해요. 먹기 15분 전에 꺼내 두면 기름이 부드러워져 더 고소해요.</p>`],
      ['치즈별 짝꿍 공식', `
        <p>치즈 옆에 무엇을 둘지 막막하다면 이 조합만 기억하세요. 짠맛에는 단맛, 진한 맛에는 아삭함과 산미를 곁들이면 돼요.</p>
        <table class="ptable"><thead><tr><th>치즈</th><th>필승 짝꿍</th><th>이유</th></tr></thead><tbody>
          <tr><th scope="row">브리 · 까망베르</th><td>꿀 + 호두, 청포도</td><td>크리미한 맛에 단맛과 고소한 식감을 더해요</td></tr>
          <tr><th scope="row">고다</th><td>청포도, 사과</td><td>달큰한 맛에 과일의 산뜻함이 잘 맞아요</td></tr>
          <tr><th scope="row">숙성 체다</th><td>사과, 다크초콜릿</td><td>진한 감칠맛을 새콤함과 쌉쌀함이 받쳐 줘요</td></tr>
          <tr><th scope="row">그라나 파다노</th><td>발사믹, 서양배</td><td>짭짤한 결정에 새콤달콤한 맛이 어울려요</td></tr>
          <tr><th scope="row">고르곤졸라</th><td>꿀, 서양배, 무화과</td><td>톡 쏘는 맛을 단맛이 부드럽게 감싸요</td></tr>
          <tr><th scope="row">부라타 · 리코타</th><td>올리브유, 잼, 딸기</td><td>순한 우유 맛을 살려 줘요</td></tr>
        </tbody></table>`],
      ['곁들임 고르기', `
        <ul class="plist">
          <li><b>과일</b>: 붉은 포도, 무화과, 서양배, 블랙베리처럼 색이 다른 과일을 고르면 사진이 예뻐요. 사과와 배는 갈변하니 먹기 직전에 썰어 레몬즙을 살짝 뿌려요.</li>
          <li><b>크래커</b>: 맛이 강하지 않은 통밀 크래커나 얇은 크리스프브레드가 치즈 맛을 가리지 않아요. 바게트를 얇게 썰어 구워도 좋아요.</li>
          <li><b>견과류</b>: 치즈와 고기가 짜니 무염 아몬드나 호두를 고르세요. 건무화과, 건살구를 함께 두면 한층 고급스러워요.</li>
          <li><b>꿀 · 잼</b>: 블루치즈와 하드 치즈를 위해 꿀이나 무화과잼을 작은 그릇에 담아요.</li>
          <li><b>짭짤한 한입</b>: 올리브, 코니숑(작은 오이 피클)이 기름진 맛을 정리해 줘요.</li>
        </ul>
        ${buy('crackers', 'figjam', 'nuts', 'olives')}`],
      ['담는 순서 5단계', `
        <ol class="steps">
          <li><b>그릇부터</b>: 큰 도마나 쟁반에 잼 · 꿀 · 올리브를 담을 작은 그릇 2~3개를 먼저 흩어 놓아요. 이게 보드의 뼈대가 돼요.</li>
          <li><b>치즈</b>: 치즈를 서로 멀리 떨어뜨려 놓아요. 부채꼴, 막대, 덩어리처럼 모양을 다르게 자르면 리듬이 생겨요.</li>
          <li><b>고기</b>: 프로슈토는 리본처럼 접고, 살라미는 물결처럼 겹쳐 치즈 사이를 강물처럼 이어요.</li>
          <li><b>과일 · 크래커</b>: 남은 큰 자리를 과일과 크래커로 채워요. 크래커는 부채처럼 펼쳐 놓아요.</li>
          <li><b>빈틈 메우기</b>: 견과류, 블랙베리, 로즈마리나 타임으로 작은 틈을 메우면 꽉 차 보여요.</li>
        </ol>
        <p>도마가 없다면 큰 접시나 오븐 팬에 유산지를 깔아도 충분해요. 치즈마다 작은 나이프를 따로 두면 맛이 섞이지 않아요.</p>
        ${buy('board')}`],
      ['예산별 장바구니', `
        <table class="ptable"><thead><tr><th>예산 (4인)</th><th>치즈</th><th>샤퀴테리</th><th>나머지</th></tr></thead><tbody>
          <tr><th scope="row">3만 원 안팎</th><td>브리, 고다</td><td>프로슈토, 밀라노 살라미</td><td>청포도, 크래커, 꿀</td></tr>
          <tr><th scope="row">5만 원 안팎</th><td>브리, 고다, 그라나 파다노</td><td>프로슈토, 살라미, 초리소</td><td>포도, 서양배, 크래커 2종, 무화과잼, 견과류</td></tr>
          <tr><th scope="row">8만 원 안팎</th><td>부라타, 까망베르, 숙성 체다, 고르곤졸라</td><td>하몽, 코파, 살라미, 초리소</td><td>무화과, 블랙베리, 서양배, 크래커 2종, 잼, 견과, 올리브</td></tr>
        </tbody></table>
        <p class="note">가격은 시기와 판매처에 따라 달라져요. 치즈는 작은 조각(100~150g) 상품을 여러 개 사는 편이 남기지 않아요.</p>`],
      ['어울리는 술', `
        <p>샤퀴테리 보드는 와인과 가장 잘 맞지만, 술 종류를 가리지 않아요. 연말이라면 기포가 있는 ${r('kir-royal')}나 ${r('french-75')}로 시작하고, 레드 와인으로 이어 가세요. 위스키를 좋아한다면 숙성 체다와 고다에 ${r('whisky-highball')}가 잘 어울려요.</p>
        ${g(['c', 'mimosa', '가볍게 시작'], ['c', 'whisky-highball', '체다 · 고다와 함께'])}
        <p>더 손이 가는 따뜻한 요리를 곁들이고 싶다면 ${f('gambas')}를, 사진이 예쁜 한 접시를 더하고 싶다면 ${f('caprese-wreath')}를 추천해요. 와인 고르는 기본은 ${s('wine', '와인 주류 상식')}에 정리했어요.</p>`]
    ],
    cocktails:['kir-royal', 'french-75', 'mimosa', 'whisky-highball'],
    foods:['charcuterie-board', 'gambas', 'caprese-wreath', 'olives'],
    memo:''
  },
  {
    id:'winter-seafood-pairing', date:'2026-12-04', updated:'2026-12-05',
    eyebrow:'Winter Seafood & Drinks',
    title:'겨울 제철 안주와 어울리는 술 · 방어 · 굴 · 과메기 | 지거바',
    h1:'방어 · 굴 · 과메기, 겨울 제철 안주에 맞는 술',
    desc:'기름이 오른 대방어, 제철 굴, 과메기와 문어까지 겨울 해산물 안주별로 어울리는 소주 · 사케 · 와인과 맛있게 먹는 법.',
    lead:'찬바람이 불면 바다 생선에 기름이 오르고 굴이 통통해져요. 겨울은 해산물 안주가 가장 맛있는 계절이에요. 대방어, 굴, 과메기처럼 이맘때만 제대로 즐길 수 있는 안주와, 그 맛을 살려 주는 술을 짝지어 정리했어요.',
    cover:['magazine', 'winter-seafood-cover'],
    keywords:['겨울 제철 안주', '대방어', '굴 와인', '과메기 술', '방어회 소스'],
    sections:[
      ['겨울 해산물에는 왜 산미와 기포일까', `
        <p>겨울 생선은 추위를 견디려고 지방을 몸에 쌓아서 고소하고 기름져요. 기름진 맛에는 입안을 씻어 주는 술이 잘 맞아요. 산미가 있는 화이트 와인, 기포가 있는 스파클링 와인, 깔끔한 소주와 사케가 모두 같은 역할을 해요. 반대로 떫은맛이 강한 레드 와인은 생선과 만나면 비린 맛을 키울 수 있어요.</p>`],
      ['대방어: 부위마다 소스를 다르게', `
        <p>대방어는 12월부터 2월까지가 가장 맛있어요. 10kg 넘는 큰 방어일수록 기름이 많아요. 담백한 등살, 고소한 뱃살, 쫄깃한 꼬리살의 맛이 모두 달라서 소스를 두세 가지 준비하면 끝까지 질리지 않아요.</p>
        <table class="ptable"><thead><tr><th>부위</th><th>맛</th><th>잘 맞는 소스</th></tr></thead><tbody>
          <tr><th scope="row">등살</th><td>담백하고 탄탄해요</td><td>와사비 간장, 양파 초간장</td></tr>
          <tr><th scope="row">뱃살</th><td>기름이 많아 고소해요</td><td>김에 싸서 쌈장 마요, 참기름 소금장</td></tr>
          <tr><th scope="row">꼬리살 · 가마살</th><td>쫄깃하고 진해요</td><td>초간장, 묵은지에 싸 먹기</td></tr>
        </tbody></table>
        <p>소스 3가지 만드는 법은 ${f('bangeo')} 레시피에 정리했어요. 술은 차갑게 한 소주나 맑은 사케(청주)가 가장 무난하고, 산미 있는 소비뇽 블랑도 뱃살의 기름을 깔끔하게 정리해 줘요. ${s('yakju', '청주와 약주')} 이야기도 함께 보세요.</p>
        ${g(['f', 'bangeo', '등살 · 뱃살과 소스 3가지'])}`],
      ['굴: 레몬 한 조각과 산뜻한 화이트 와인', `
        <p>굴은 11월부터 2월이 제철이에요. 생굴의 짭짤한 바다 맛에는 산미가 높은 화이트 와인이 가장 잘 어울려요. 프랑스의 샤블리나 기포가 섬세한 샴페인이 굴과의 궁합으로 유명해요. 레몬즙이나 와인 식초로 만든 미뇨네트 소스를 한 숟갈 올리면 비린 맛 없이 단맛이 살아나요.</p>
        <ul class="plist">
          <li><b>생굴</b>: ${f('oysters')}처럼 얼음 위에 올려 레몬과 미뇨네트 소스로. 샤블리, 샴페인, 차가운 소주.</li>
          <li><b>굴전 · 굴튀김</b>: 고소한 기름 맛에 맥주나 스파클링 와인.</li>
          <li><b>굴 보쌈</b>: 수육, 김치와 함께라면 막걸리나 소주.</li>
        </ul>
        <p class="note">겨울철 굴에는 노로바이러스가 있을 수 있어요. 꼭 생식용 표시를 확인하고, 임산부나 면역력이 약한 사람은 85℃ 이상에서 1분 넘게 익혀 드세요.</p>
        ${g(['f', 'oysters', '얼음 위에 레몬과 미뇨네트 소스'])}`],
      ['과메기: 쌈 채소와 소주 · 막걸리', `
        <p>과메기는 꽁치나 청어를 겨울 바닷바람에 얼렸다 녹였다 하며 말린 경북 포항의 겨울 별미예요. 기름이 많고 쫀득해서 김, 생미역, 쪽파, 마늘, 고추를 함께 싸서 초고추장에 찍어 먹어요.</p>
        <ul class="plist">
          <li><b>소주</b>: 진한 기름 맛을 깔끔하게 씻어 줘요. 가장 대표적인 조합이에요.</li>
          <li><b>막걸리</b>: 새콤달콤한 막걸리가 비린 맛을 덮고 고소함을 살려요.</li>
          <li><b>먹는 요령</b>: 과메기는 먹기 직전까지 냉장고에 두고, 껍질이 붙어 있으면 손으로 벗겨요. 처음이라면 손질된 야채 세트 상품이 편해요.</li>
        </ul>`],
      ['문어 · 수육: 데워 먹는 겨울 안주', `
        <p>날것이 부담스러운 손님이 있다면 익힌 해산물과 고기를 함께 내세요. 쫄깃한 ${f('octopus')}는 참기름장과 함께 소주나 화이트 와인에, ${f('suyuk')}은 굴과 김치를 곁들여 보쌈처럼 즐기면 좋아요.</p>
        ${g(['f', 'octopus', '참기름장과 함께'], ['f', 'suyuk', '굴 보쌈으로'])}`],
      ['술 고르는 요령 한눈에', `
        <table class="ptable"><thead><tr><th>안주</th><th>첫 번째 추천</th><th>다른 선택</th></tr></thead><tbody>
          <tr><th scope="row">대방어회</th><td>차가운 소주</td><td>사케, 소비뇽 블랑</td></tr>
          <tr><th scope="row">생굴</th><td>샤블리 · 샴페인</td><td>차가운 소주, 드라이한 사케</td></tr>
          <tr><th scope="row">과메기</th><td>소주</td><td>막걸리</td></tr>
          <tr><th scope="row">문어숙회</th><td>화이트 와인</td><td>소주, 하이볼</td></tr>
          <tr><th scope="row">굴 보쌈 · 수육</th><td>막걸리</td><td>소주, 가벼운 레드 와인</td></tr>
        </tbody></table>
        <p>소주를 더 맛있게 마시는 법과 도수는 ${s('soju', '소주 주류 상식')}에, 샴페인 고르는 법은 12월 중순 매거진에서 이어서 다룰게요.</p>`]
    ],
    cocktails:['gin-tonic', 'whisky-highball'],
    foods:['bangeo', 'oysters', 'octopus', 'suyuk'],
    memo:''
  },
  {
    id:'warm-winter-drinks', date:'2026-12-08', updated:'2026-12-08',
    eyebrow:'Warm Winter Drinks',
    title:'따뜻한 겨울 칵테일 7가지 · 무알콜 핫드링크까지 | 지거바',
    h1:'추운 날 손이 가는 따뜻한 칵테일 7가지',
    desc:'뱅쇼, 핫 토디, 아이리시 커피, 에그노그와 무알콜 뱅쇼 · 핫 애플 사이다까지 겨울 핫드링크 7가지와 맛있게 데우는 요령.',
    lead:'추운 날 손님이 들어서자마자 따뜻한 잔을 건네면 그것만으로 환영 인사가 돼요. 와인, 위스키, 브랜디로 만드는 따뜻한 칵테일 다섯 가지와, 술 없이도 같은 기분을 낼 수 있는 무알콜 핫드링크 두 가지를 모았어요.',
    cover:['magazine', 'warm-winter-drinks-cover'],
    keywords:['따뜻한 칵테일', '겨울 칵테일', '핫드링크', '뱅쇼 만들기', '아이리시 커피'],
    sections:[
      ['맛있게 데우는 3가지 요령', `
        <ul class="plist">
          <li><b>끓이지 마세요</b>: 술이 들어간 음료를 펄펄 끓이면 향이 날아가고 맛이 떫어져요. 김이 오를 정도(70~80℃)까지만 데워요.</li>
          <li><b>잔을 먼저 데워요</b>: 뜨거운 물을 부었다 버리면 마지막 한 모금까지 따뜻해요. 손잡이가 있는 내열 잔을 쓰세요.</li>
          <li><b>향신료는 통째로</b>: 시나몬 스틱, 정향, 팔각은 가루보다 통째로 넣어야 맛이 탁해지지 않고 건져 내기 쉬워요.</li>
        </ul>`],
      ['술이 들어간 따뜻한 칵테일 5가지', `
        ${g(['c', 'mulled-wine', '한 냄비로 여러 잔'], ['c', 'hot-toddy', '위스키 · 꿀 · 레몬'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>베이스</th><th>이런 분께</th></tr></thead><tbody>
          <tr><th scope="row">${r('mulled-wine')}</th><td>레드 와인</td><td>손님이 많을 때. 한 냄비 끓여 두면 바로 낼 수 있어요</td></tr>
          <tr><th scope="row">${r('hot-toddy')}</th><td>위스키</td><td>목이 칼칼한 날, 자기 전 한 잔</td></tr>
          <tr><th scope="row">${r('irish-coffee')}</th><td>아이리시 위스키</td><td>식사 뒤 커피 대신. 크림 사이로 마시는 맛</td></tr>
          <tr><th scope="row">${r('eggnog')}</th><td>브랜디</td><td>크리스마스 분위기를 제대로 내고 싶을 때</td></tr>
          <tr><th scope="row">핫초코 + 리큐르</th><td>크림 리큐르</td><td>달콤한 걸 좋아한다면. 핫초코 한 잔에 크림 리큐르나 커피 리큐르 30ml</td></tr>
        </tbody></table>
        <p class="note">에그노그는 날달걀이 들어가요. 임산부나 아이에게는 내지 말고, 걱정되면 레시피의 데워 만드는 방법을 쓰세요.</p>`],
      ['술 없이도 따뜻하게: 무알콜 2가지', `
        <p>운전하는 손님, 아이, 임산부와 함께라면 같은 잔에 담은 무알콜 핫드링크를 준비하세요. 향신료가 같아서 술이 들어간 잔과 나란히 놓아도 어색하지 않아요.</p>
        <ul class="plist">
          <li><b>${r('virgin-mulled-wine')}</b>: 포도주스에 오렌지와 시나몬을 넣고 데워요. 홍차 티백을 하나 넣으면 와인 같은 떫은맛이 살아나요.</li>
          <li><b>${r('hot-apple-cider')}</b>: 사과주스를 시나몬, 정향과 함께 데워요. 사과 향이 진해서 아이들도 좋아해요.</li>
        </ul>`],
      ['여럿이 마실 때는 냄비 하나로', `
        <ol class="steps">
          <li>뱅쇼나 무알콜 뱅쇼는 레시피 양에 손님 수를 곱해 냄비 하나에 한꺼번에 만들어요. 레시피 페이지에서 잔 수를 바꾸면 계량이 자동으로 바뀌어요.</li>
          <li>다 데워지면 불을 가장 약하게 줄이거나, 보온병 · 전기 포트의 보온 기능에 옮겨 두면 1~2시간 따뜻하게 낼 수 있어요.</li>
          <li>국자와 머그, 오렌지 슬라이스, 시나몬 스틱을 옆에 두면 손님이 직접 따라 마셔요.</li>
          <li>술이 들어간 냄비와 무알콜 냄비는 그릇 색이나 이름표로 꼭 구분하세요.</li>
        </ol>`],
      ['함께 내기 좋은 안주', `
        <p>따뜻한 칵테일은 달콤하고 향신료 향이 있어서 짭짤한 치즈나 견과류, 쌉쌀한 초콜릿과 잘 어울려요.</p>
        ${g(['f', 'cheese', '짭짤한 치즈'], ['f', 'nuts', '고소한 견과'], ['f', 'chocolate', '쌉쌀한 초콜릿'])}
        <p>크리스마스 파티 전체 메뉴는 <a href="/magazine/christmas-cocktails/">크리스마스 칵테일 추천</a>에, 연말 모임 준비는 ${p('holiday')}에 정리했어요.</p>`]
    ],
    cocktails:['irish-coffee', 'eggnog', 'virgin-mulled-wine', 'hot-apple-cider'],
    foods:['cheese', 'nuts', 'chocolate', 'charcuterie-board'],
    memo:''
  },
  {
    id:'year-end-gift-liquor', date:'2026-12-11', updated:'2026-12-11',
    eyebrow:'Gifting Spirits',
    title:'연말 술 선물 고르는 법 · 예산별 와인 · 위스키 | 지거바',
    h1:'실패 없는 연말 술 선물, 받는 사람부터 생각해요',
    desc:'받는 사람의 취향과 예산에 맞춰 와인, 위스키, 전통주 선물을 고르는 법. 3만 원대부터 10만 원 이상까지, 함께 주면 좋은 것.',
    lead:'연말에는 고마운 사람에게 술을 선물할 일이 많아요. 하지만 술은 취향을 많이 타서, 비싼 술보다 받는 사람에게 맞는 술이 더 반가워요. 누구에게 주는지, 얼마를 쓸지에 따라 고르는 법을 정리했어요.',
    cover:['magazine', 'year-end-gift-liquor-cover'],
    keywords:['술 선물', '연말 술 선물', '와인 선물 추천', '위스키 선물', '전통주 선물'],
    sections:[
      ['먼저 받는 사람을 떠올려요', `
        <table class="ptable"><thead><tr><th>받는 사람</th><th>추천</th><th>이유</th></tr></thead><tbody>
          <tr><th scope="row">술을 가끔 마셔요</th><td>스파클링 와인, 과일 향 화이트 와인</td><td>도수가 낮고 달콤해서 부담이 없어요</td></tr>
          <tr><th scope="row">와인을 즐겨요</th><td>평소 마시는 나라와 다른 지역의 와인</td><td>새로운 맛을 경험하는 즐거움을 선물해요</td></tr>
          <tr><th scope="row">위스키를 좋아해요</th><td>하이볼용 버번이나 입문용 싱글몰트</td><td>매일 즐길 수 있는 술이 가장 손이 가요</td></tr>
          <tr><th scope="row">부모님 · 어른</th><td>전통 증류주, 약주 선물 세트</td><td>우리 술은 상차림에도 잘 어울리고 포장이 정갈해요</td></tr>
          <tr><th scope="row">취향을 몰라요</th><td>스파클링 와인</td><td>축하하는 자리에 두루 쓰이고 실패가 적어요</td></tr>
        </tbody></table>`],
      ['예산별 고르는 법', `
        <ul class="plist">
          <li><b>3만 원대</b>: 스페인 까바, 이탈리아 프로세코 같은 스파클링 와인이나 칠레 · 호주의 과일 향 진한 레드 와인이 가격 대비 만족도가 높아요. 전통주 미니어처 세트도 좋아요.</li>
          <li><b>5만~10만 원</b>: 입문용 싱글몰트 위스키, 버번, 프랑스 크레망(샴페인 지역 밖에서 같은 방식으로 만든 스파클링), 증류식 소주 선물 세트를 고를 수 있어요.</li>
          <li><b>10만 원 이상</b>: 숙성 연수가 표시된 싱글몰트, 샴페인, 오래 숙성한 전통 증류주처럼 특별한 날 꺼내 마실 술을 고르세요.</li>
        </ul>
        <p>술마다 도수와 맛의 차이는 ${s('wine', '와인')}, ${s('whisky', '위스키')}, ${s('soju', '소주')}, ${s('yakju', '청주 · 약주')} 주류 상식에서 비교해 볼 수 있어요.</p>`],
      ['우리 술 선물이 좋은 이유', `
        <p>전통주는 온라인으로도 살 수 있어서 멀리 사는 부모님께 바로 보내기 편해요. 과일이나 꽃으로 빚은 약주는 달콤하고 향이 좋아 술을 즐기지 않는 분도 좋아하고, 쌀로 빚은 증류식 소주는 깔끔해서 명절과 연말 상차림에 잘 어울려요. 지역 양조장의 술을 고르면 이야깃거리도 함께 선물할 수 있어요.</p>`],
      ['함께 주면 좋은 것', `
        <ul class="plist">
          <li><b>잔 한 쌍</b>: 위스키라면 올드 패션드 잔, 스파클링 와인이라면 플루트 잔을 함께 주면 받자마자 즐길 수 있어요.</li>
          <li><b>어울리는 안주</b>: 치즈, 견과류, 다크초콜릿처럼 오래 두고 먹는 안주를 곁들여요.</li>
          <li><b>레시피 한 장</b>: 위스키 선물이라면 ${r('whisky-highball')}나 ${r('old-fashioned')} 레시피를, 스파클링 와인이라면 ${r('kir-royal')} 레시피를 카드에 적어 보세요.</li>
        </ul>
        ${buy('rocks', 'flute')}`],
      ['선물할 때 알아 둘 것', `
        <ul class="plist">
          <li>미성년자에게는 술을 선물하거나 보낼 수 없어요.</li>
          <li>공직자나 거래처에 주는 선물은 금액 기준이 있을 수 있으니 미리 확인하세요.</li>
          <li>택배로 보낼 때는 병이 깨지지 않게 완충재를 넉넉히 넣고, 받는 사람이 집에 있는 날로 맞춰요.</li>
          <li>와인은 받자마자 마시지 않아도 되도록, 서늘하고 그늘진 곳에 눕혀 보관하라고 한마디 적어 주세요.</li>
        </ul>`]
    ],
    cocktails:['whisky-highball', 'old-fashioned', 'kir-royal', 'french-75'],
    foods:['cheese', 'nuts', 'chocolate', 'charcuterie-board'],
    memo:''
  },
  {
    id:'home-bar-tools', date:'2026-12-15', updated:'2026-12-15',
    eyebrow:'Home Bar Basics',
    title:'홈파티 잔과 칵테일 도구 · 이것만 있으면 돼요 | 지거바',
    h1:'홈파티 잔과 도구, 처음엔 이것만 있으면 돼요',
    desc:'지거, 셰이커, 바 스푼 세 가지와 잔 세 종류면 집에서 웬만한 칵테일을 다 만들어요. 없을 때 쓰는 대체 도구와 얼음 준비까지.',
    lead:'칵테일을 만들려면 도구가 많이 필요할 것 같지만, 처음에는 세 가지면 충분해요. 잔도 세 종류만 있으면 대부분의 칵테일을 담을 수 있어요. 홈파티 전에 무엇을 사고 무엇은 집에 있는 걸로 대신할지 정리했어요.',
    cover:['magazine', 'home-bar-tools-cover'],
    keywords:['칵테일 도구', '홈바 도구', '칵테일 잔 종류', '지거 사용법', '홈파티 준비물'],
    sections:[
      ['꼭 필요한 도구 3가지', `
        <table class="ptable"><thead><tr><th>도구</th><th>하는 일</th><th>고르는 법</th></tr></thead><tbody>
          <tr><th scope="row">지거</th><td>술과 재료를 정확히 계량해요</td><td>한쪽 30ml, 다른 쪽 45ml(또는 15ml)짜리. 안쪽에 눈금이 있으면 더 편해요</td></tr>
          <tr><th scope="row">셰이커</th><td>재료를 얼음과 흔들어 차갑게 섞어요</td><td>처음엔 뚜껑에 거름망이 달린 3단 셰이커(코블러)가 쉬워요</td></tr>
          <tr><th scope="row">바 스푼 · 믹싱 글라스</th><td>흔들지 않고 저어서 섞어요</td><td>마티니, 맨해튼처럼 맑은 칵테일에 필요해요. 처음엔 바 스푼만 있어도 돼요</td></tr>
        </tbody></table>
        ${tool('jigger', 'shaker', 'mixingGlass')}
        <p>지거바의 모든 레시피는 ml로 적혀 있어서 지거 하나만 있으면 그대로 따라 할 수 있어요. 레시피 페이지에서 잔 수를 바꾸면 계량도 자동으로 바뀌어요.</p>`],
      ['잔은 세 종류면 충분해요', `
        <table class="ptable"><thead><tr><th>잔</th><th>담는 칵테일</th><th>대신 쓸 수 있는 잔</th></tr></thead><tbody>
          <tr><th scope="row">하이볼 잔</th><td>${r('gin-tonic')}, ${r('whisky-highball')}, 모히토처럼 탄산을 채우는 칵테일</td><td>길쭉한 유리컵</td></tr>
          <tr><th scope="row">올드 패션드 잔</th><td>${r('old-fashioned')}, 네그로니처럼 얼음 위에 붓는 칵테일</td><td>낮고 두꺼운 유리컵</td></tr>
          <tr><th scope="row">와인 잔</th><td>와인, 스프리츠, 마티니 계열까지</td><td>쿠페 잔이나 작은 와인 잔</td></tr>
        </tbody></table>
        <p>연말에는 여기에 <b>플루트 잔</b>을 더하면 좋아요. ${r('french-75')}, ${r('kir-royal')}, 스파클링 와인을 담으면 기포가 오래가고 건배 사진이 예뻐요. 잔은 손님 수보다 두세 개 넉넉히 준비하세요.</p>
        ${buy('highball', 'rocks', 'flute')}`],
      ['도구가 없을 때 대신 쓰는 것', `
        <ul class="plist">
          <li><b>지거 대신</b>: 소주잔은 보통 50ml 안팎, 밥숟가락은 약 15ml예요. 계량컵의 눈금을 써도 돼요.</li>
          <li><b>셰이커 대신</b>: 뚜껑이 꽉 닫히는 텀블러나 잼 병에 얼음과 재료를 넣고 10초 세게 흔든 뒤, 뚜껑을 살짝 열어 얼음을 막고 따라요.</li>
          <li><b>바 스푼 대신</b>: 손잡이가 긴 숟가락이나 젓가락으로 저어요.</li>
          <li><b>스트레이너 대신</b>: 찻잎 거름망이나 고운 체를 잔 위에 대고 따라요.</li>
        </ul>`],
      ['얼음이 맛의 절반이에요', `
        <p>칵테일은 얼음이 녹으며 맛이 완성돼요. 얼음이 작고 적으면 빨리 녹아 맛이 묽어지니 생각보다 넉넉히 준비하세요. 4명이 2~3시간 즐긴다면 편의점 봉지 얼음 2~3봉이 적당해요.</p>
        <ul class="plist">
          <li><b>큰 얼음</b>: 위스키나 올드 패션드에는 천천히 녹는 큰 얼음이 좋아요. 실리콘 얼음 틀로 미리 얼려 두세요.</li>
          <li><b>맑은 얼음</b>: 한 번 끓여 식힌 물로 얼리면 공기가 덜 들어가 덜 뿌옇고 덜 빨리 녹아요.</li>
          <li><b>보관</b>: 아이스박스나 얼음 버킷을 쓰면 냉동실을 계속 여닫지 않아도 돼요.</li>
        </ul>`],
      ['연말 홈파티 체크리스트', `
        <ul class="plist">
          <li>와인 오프너, 병따개, 샴페인 스토퍼</li>
          <li>얼음 버킷 또는 아이스박스, 얼음 집게</li>
          <li>레몬 · 라임 · 오렌지와 작은 칼, 도마</li>
          <li>칵테일 냅킨, 잔 구분용 이름표나 잔 마커</li>
          <li>무알콜 음료와 생수 (술 한 잔에 물 한 잔)</li>
        </ul>
        <p>파티 인원에 맞춘 장보기와 준비 순서는 <a href="/party/plan/">내 파티 만들기</a>에서 바로 계산할 수 있어요.</p>`]
    ],
    cocktails:['gin-tonic', 'old-fashioned', 'martini', 'french-75'],
    foods:['nuts', 'olives', 'cheese', 'charcuterie-board'],
    memo:''
  },
  {
    id:'sparkling-wine-guide', date:'2026-12-18', updated:'2026-12-18',
    eyebrow:'Sparkling Wine 101',
    title:'스파클링 와인 고르는 법과 안전하게 따는 법 | 지거바',
    h1:'스파클링 와인, 고르는 법부터 펑 소리 없이 따는 법까지',
    desc:'샴페인 · 크레망 · 까바 · 프로세코의 차이, 브뤼 같은 당도 표기 읽는 법, 차갑게 하는 시간, 코르크 안전하게 따는 법과 남은 와인 보관.',
    lead:'연말 건배에는 역시 기포가 있어야 해요. 그런데 와인 코너에 가면 샴페인, 까바, 프로세코, 브뤼, 엑스트라 드라이 같은 말이 한꺼번에 쏟아져요. 무엇을 고르면 되는지, 그리고 다치지 않고 안전하게 따는 법까지 정리했어요.',
    cover:['magazine', 'sparkling-wine-guide-cover'],
    keywords:['스파클링 와인 추천', '샴페인 따는 법', '프로세코 까바 차이', '브뤼 뜻', '연말 와인'],
    sections:[
      ['종류: 어디서, 어떻게 만들었나', `
        <table class="ptable"><thead><tr><th>이름</th><th>나라</th><th>맛</th><th>이럴 때</th></tr></thead><tbody>
          <tr><th scope="row">샴페인</th><td>프랑스 샹파뉴</td><td>기포가 섬세하고 빵 · 견과 향</td><td>특별한 날, 선물</td></tr>
          <tr><th scope="row">크레망</th><td>프랑스 다른 지역</td><td>샴페인과 같은 방식, 더 가벼운 값</td><td>샴페인 느낌을 합리적으로</td></tr>
          <tr><th scope="row">까바</th><td>스페인</td><td>깔끔하고 산뜻해요</td><td>칵테일 베이스, 여럿이 마실 때</td></tr>
          <tr><th scope="row">프로세코</th><td>이탈리아</td><td>배 · 사과 같은 과일 향, 기포가 부드러워요</td><td>${r('aperol-spritz')}, 미모사</td></tr>
          <tr><th scope="row">모스카토 다스티</th><td>이탈리아</td><td>달콤하고 도수가 낮아요(5% 안팎)</td><td>디저트와 함께, 술이 약한 손님</td></tr>
        </tbody></table>`],
      ['당도 표기 읽는 법', `
        <p>라벨에 적힌 말로 얼마나 단지 알 수 있어요. 헷갈리기 쉬운 점은 <b>엑스트라 드라이가 브뤼보다 달다</b>는 거예요.</p>
        <table class="ptable"><thead><tr><th>표기</th><th>맛</th></tr></thead><tbody>
          <tr><th scope="row">브뤼 나튀르 · 엑스트라 브뤼</th><td>거의 달지 않아요</td></tr>
          <tr><th scope="row">브뤼 (Brut)</th><td>달지 않은 편. 가장 흔하고 음식과 두루 잘 맞아요</td></tr>
          <tr><th scope="row">엑스트라 드라이</th><td>살짝 달아요</td></tr>
          <tr><th scope="row">드라이 · 섹</th><td>꽤 달아요</td></tr>
          <tr><th scope="row">드미섹 · 두</th><td>달콤해요. 디저트와 함께</td></tr>
        </tbody></table>
        <p class="note">처음 고른다면 브뤼가 가장 무난해요. 굴, 샤퀴테리, 튀김처럼 짭짤한 안주와 잘 어울려요.</p>`],
      ['차갑게, 6~8℃', `
        <ul class="plist">
          <li><b>냉장고</b>: 마시기 3시간 전에 넣어요.</li>
          <li><b>급할 때</b>: 얼음 버킷에 얼음과 물을 반반 넣고 소금 한 줌을 넣은 뒤 병을 20분 담가요. 얼음만 넣는 것보다 훨씬 빨리 차가워져요.</li>
          <li><b>냉동실은 조심</b>: 잊어버리면 병이 얼어 터질 수 있어요. 넣는다면 20분 타이머를 맞춰요.</li>
        </ul>`],
      ['펑 소리 없이 안전하게 따는 법', `
        <ol class="steps">
          <li>병은 흔들지 말고, 충분히 차가운 상태로 따요. 미지근하면 압력이 높아 코르크가 튀어 나가요.</li>
          <li>호일을 벗기고, 엄지로 코르크를 누른 채 철사 고리를 여섯 바퀴 반 돌려 풀어요. 이때부터 엄지를 떼지 마세요.</li>
          <li>병을 45도로 기울이고, 입구가 사람이나 전등을 향하지 않게 해요.</li>
          <li>마른 행주로 코르크를 감싸 쥐고, 코르크가 아니라 <b>병을 천천히 돌려요</b>.</li>
          <li>코르크가 밀려 나오는 게 느껴지면 힘을 빼고, 피식 하는 작은 소리와 함께 빼요. 펑 소리가 나지 않을수록 기포가 덜 빠져요.</li>
        </ol>
        <p class="note">코르크는 생각보다 빠르게 날아가 눈을 다칠 수 있어요. 아이들이 있는 자리라면 특히 조심하세요.</p>`],
      ['남은 와인 보관과 칵테일', `
        <p>남은 스파클링 와인은 전용 스토퍼로 막아 냉장고에 세워 두면 1~2일은 기포가 남아요. 숟가락을 병 입구에 꽂아 두는 방법은 효과가 거의 없어요. 기포가 조금 빠졌다면 칵테일로 쓰세요.</p>
        ${buy('stopper', 'flute')}
        <ul class="plist">
          <li>${r('french-75')}: 진, 레몬과 섞어 상큼하게</li>
          <li>${r('kir-royal')}: 카시스 한 숟갈로 붉은 건배주</li>
          <li>${r('mimosa')}: 오렌지 주스와 반반, 새해 브런치에</li>
          <li>${r('aperol-spritz')}: 쌉쌀한 주황빛 식전주</li>
        </ul>
        ${g(['c', 'mimosa', '오렌지 주스와 반반'], ['c', 'aperol-spritz', '쌉쌀한 주황'])}
        <p>스파클링 와인과 가장 잘 맞는 안주는 ${f('oysters')}와 ${f('charcuterie-board')}예요. 와인 기본 상식은 ${s('wine', '와인 주류 상식')}에서 볼 수 있어요.</p>`]
    ],
    cocktails:['french-75', 'kir-royal', 'mimosa', 'aperol-spritz'],
    foods:['oysters', 'charcuterie-board', 'salmon', 'caprese-wreath'],
    memo:''
  },
  {
    id:'christmas-dessert-pairing', date:'2026-12-22', updated:'2026-12-22',
    eyebrow:'Dessert Pairing',
    title:'크리스마스 케이크와 어울리는 술 · 와인 · 칵테일 페어링 | 지거바',
    h1:'크리스마스 케이크에 어울리는 술, 케이크별로 골라요',
    desc:'딸기 생크림, 초콜릿, 치즈케이크, 티라미수, 슈톨렌까지 크리스마스 디저트별로 어울리는 와인 · 칵테일과 무알콜 음료.',
    lead:'크리스마스 저녁의 마지막은 케이크예요. 케이크 옆에 어울리는 술 한 잔을 두면 디저트가 하나의 코스처럼 완성돼요. 많이 먹는 케이크 종류별로 어울리는 술과, 아이와 함께 마실 무알콜 음료까지 골랐어요.',
    cover:['magazine', 'christmas-dessert-pairing-cover'],
    keywords:['케이크 와인 페어링', '케이크와 어울리는 와인', '크리스마스 디저트', '디저트 칵테일', '디저트 와인', '케이크와 어울리는 술'],
    sections:[
      ['페어링 기본 원칙 하나', `
        <p>디저트와 술을 짝지을 때는 <b>술이 디저트만큼 달거나 더 달아야</b> 해요. 단 케이크 옆에 달지 않은 와인을 두면 와인이 시고 쓰게 느껴져요. 반대로 아주 단 칵테일에 단 케이크를 더하면 금방 물리니, 그럴 때는 산미나 쌉쌀함이 있는 술로 균형을 맞춰요.</p>`],
      ['케이크별 어울리는 술', `
        <table class="ptable"><thead><tr><th>디저트</th><th>어울리는 술</th><th>이유</th></tr></thead><tbody>
          <tr><th scope="row">딸기 생크림 케이크</th><td>모스카토 다스티, ${r('kir-royal')}</td><td>달콤한 기포와 베리 향이 딸기와 크림을 가볍게 해요</td></tr>
          <tr><th scope="row">초콜릿 케이크</th><td>${r('espresso-martini')}, 포트 와인</td><td>쌉쌀한 커피와 진한 단맛이 초콜릿과 만나요</td></tr>
          <tr><th scope="row">치즈케이크</th><td>달콤한 리슬링, ${r('white-russian')}</td><td>산미가 꾸덕한 맛을 정리하고, 크림은 크림과 어울려요</td></tr>
          <tr><th scope="row">티라미수</th><td>${r('irish-coffee')}, 커피 리큐르</td><td>커피와 커피가 겹쳐 향이 깊어져요</td></tr>
          <tr><th scope="row">부쉬 드 노엘(통나무 초코롤)</th><td>${r('brandy-alexander')}</td><td>브랜디와 크림이 초콜릿 크림과 잘 맞아요</td></tr>
          <tr><th scope="row">슈톨렌 · 파네토네</th><td>${r('mulled-wine')}, 셰리</td><td>말린 과일과 향신료가 따뜻한 와인과 같은 계열이에요</td></tr>
        </tbody></table>
        ${g(['c', 'espresso-martini', '초콜릿 케이크와'], ['c', 'brandy-alexander', '초코롤과'], ['f', 'chocolate', '쌉쌀한 한입'])}`],
      ['디저트 칵테일은 작은 잔으로', `
        <p>크림이나 리큐르가 들어간 디저트 칵테일은 달고 진해서 한 잔을 다 마시기 어려워요. 평소 양의 절반으로 작은 잔에 담으면 케이크와 함께 끝까지 맛있게 즐길 수 있어요. 레시피에 적힌 재료를 모두 절반으로 줄이면 돼요.</p>
        <ul class="plist">
          <li>${r('espresso-martini')}: 진한 에스프레소의 쌉쌀함</li>
          <li>${r('white-russian')}: 커피 우유처럼 부드럽게</li>
          <li>${r('grasshopper')}: 민트 초콜릿 아이스크림 같은 초록빛</li>
          <li>${r('b-52')}: 층이 예쁜 작은 한 잔</li>
        </ul>
        <p>에스프레소 머신이 없다면 가스레인지에 올리는 모카포트로 진한 커피를 내릴 수 있어요. 에스프레소 마티니, 아이리시 커피, 아포가토에 모두 써요.</p>
        ${buy('mokapot')}`],
      ['아이와 함께 마시는 디저트 음료', `
        <p>가족 파티라면 케이크와 함께 마실 무알콜 음료를 같은 잔에 담아 주세요.</p>
        <ul class="plist">
          <li>${r('virgin-mulled-wine')}: 슈톨렌, 과일 케이크와 함께</li>
          <li>${r('hot-apple-cider')}: 시나몬 향이 초콜릿 케이크와 잘 맞아요</li>
          <li>${r('cranberry-sparkler')}: 새콤한 기포가 생크림 케이크를 가볍게 해요</li>
        </ul>
        ${buy('mulledkit', 'heatmug')}`],
      ['온도와 양, 이것만 지키면 돼요', `
        <ul class="plist">
          <li><b>스파클링 · 모스카토 · 리슬링</b>: 냉장고에서 차갑게(6~8℃) 내요. 케이크를 자르기 30분 전에 얼음물 버킷에 담가 두면 더 좋아요.</li>
          <li><b>포트 · 셰리</b>: 서늘한 실온(16℃ 안팎)이 좋아요. 너무 차가우면 단맛과 향이 잘 느껴지지 않아요.</li>
          <li><b>따르는 양</b>: 디저트 와인은 단맛이 진해서 한 잔에 60~90ml면 충분해요. 보통 와인 한 잔(약 150ml)의 절반 정도예요.</li>
          <li><b>따뜻한 술</b>: ${r('mulled-wine')}나 ${r('irish-coffee')}는 잔을 뜨거운 물로 먼저 데워 두면 끝까지 따뜻해요.</li>
        </ul>`],
      ['케이크와 함께 내기 좋은 것', `
        <p>케이크만으로 아쉽다면 ${f('burrata-strawberry')}나 ${f('fruit-platter')}처럼 산뜻한 과일 접시를 곁들이세요. 따뜻한 디저트가 좋다면 ${f('affogato')}도 간단해요. 크리스마스 칵테일 전체 메뉴는 <a href="/magazine/christmas-cocktails/">크리스마스 칵테일 추천</a>에 정리했어요.</p>
        ${g(['f', 'burrata-strawberry', '딸기와 부라타'], ['f', 'affogato', '에스프레소와 아이스크림'])}`],
      ['자주 묻는 질문', `
        <ul class="plist">
          <li><b>케이크에 레드 와인은 안 어울리나요?</b> 달지 않은 레드 와인은 단 케이크와 만나면 떫고 쓰게 느껴지기 쉬워요. 레드를 마시고 싶다면 과일 향이 진한 레드를 초콜릿 케이크와 맞추거나, 달콤한 레드인 포트 와인을 고르세요.</li>
          <li><b>집에 있는 샴페인(브뤼)을 케이크와 함께 내도 되나요?</b> 브뤼(Brut)는 거의 달지 않은 스파클링이라 생크림 케이크 옆에서는 시게 느껴져요. 케이크와 함께라면 라벨에 드미섹(Demi-Sec)이라고 적힌 것이나 모스카토 다스티처럼 단맛이 있는 것을 고르고, 브뤼는 케이크 전 건배용으로 쓰세요. 라벨 읽는 법은 <a href="/magazine/sparkling-wine-guide/">스파클링 와인 고르는 법</a>에 정리했어요.</li>
          <li><b>편의점에서 쉽게 살 수 있는 짝꿍은요?</b> 편의점 와인 코너에서 자주 보이는 모스카토가 딸기 생크림 케이크와 가장 무난해요. 커피 리큐르가 있다면 차가운 우유에 섞어 초콜릿 케이크나 티라미수와 함께 내도 좋아요.</li>
          <li><b>술을 못 마시는 사람과 함께라면요?</b> 짝을 맞추는 원칙은 무알콜도 같아요. 딸기 케이크에는 새콤한 탄산, 초콜릿 케이크에는 시나몬 향의 따뜻한 음료가 잘 맞아요. 메뉴는 <a href="/magazine/mocktail-party/">무알콜 칵테일 8가지</a>에서 더 볼 수 있어요.</li>
          <li><b>남은 디저트 와인은 얼마나 두고 마셔요?</b> 모스카토 같은 스파클링은 전용 스토퍼로 막아 냉장고에서 1~2일, 포트 와인은 마개를 단단히 닫아 냉장 보관하면 몇 주까지 맛이 크게 변하지 않아요.</li>
        </ul>`]
    ],
    cocktails:['white-russian', 'irish-coffee', 'espresso-martini', 'brandy-alexander'],
    foods:['chocolate', 'fruit-platter', 'burrata-strawberry', 'affogato'],
    memo:''
  },
  {
    id:'new-year-countdown', date:'2026-12-24', updated:'2026-12-24',
    eyebrow:'Countdown Party',
    title:'새해 카운트다운 홈파티 · 자정 건배주와 야식 | 지거바',
    h1:'새해 카운트다운 홈파티, 자정까지 시간표대로',
    desc:'12월 31일 밤 9시부터 자정 건배, 새벽 야식까지. 시간대별 메뉴와 건배주, 무알콜 메뉴, 귀가까지 챙기는 카운트다운 파티 준비.',
    lead:'12월 31일 밤은 길어요. 저녁부터 자정까지 서너 시간을 함께 보내니, 처음부터 모든 걸 꺼내기보다 시간에 맞춰 메뉴를 나눠 내는 게 좋아요. 손님이 도착할 때부터 자정 건배, 새벽 야식까지 시간표로 정리했어요.',
    cover:['magazine', 'new-year-countdown-cover'],
    keywords:['카운트다운 파티', '새해 홈파티', '연말 홈파티 메뉴', '새해 건배주', '12월 31일'],
    sections:[
      ['시간표로 보는 카운트다운 파티', `
        <table class="ptable"><thead><tr><th>시간</th><th>할 일</th><th>메뉴</th></tr></thead><tbody>
          <tr><th scope="row">밤 9시</th><td>손님 도착, 가벼운 웰컴 드링크</td><td>${r('kir-royal')}, ${r('cranberry-sparkler')}</td></tr>
          <tr><th scope="row">밤 9시 30분</th><td>천천히 집어 먹는 안주</td><td>${f('charcuterie-board')}, ${f('caprese-wreath')}</td></tr>
          <tr><th scope="row">밤 10시 30분</th><td>따뜻한 메인 요리</td><td>${f('millefeuille-nabe')}, ${f('gambas')}</td></tr>
          <tr><th scope="row">밤 11시 30분</th><td>스파클링 와인 칠링, 잔 준비</td><td>얼음 버킷에 병 담그기, 플루트 잔 꺼내기</td></tr>
          <tr><th scope="row">자정</th><td>카운트다운과 건배</td><td>스파클링 와인, ${r('french-75')}</td></tr>
          <tr><th scope="row">새벽 0시 30분</th><td>야식과 해장</td><td>${f('tteokbokki')}, ${f('fishcake-soup')}</td></tr>
        </tbody></table>`],
      ['자정 건배주 고르기', `
        <ul class="plist">
          <li><b>스파클링 와인</b>: 가장 쉬운 선택이에요. 고르는 법과 안전하게 따는 법은 <a href="/magazine/sparkling-wine-guide/">스파클링 와인 가이드</a>에 정리했어요.</li>
          <li><b>${r('french-75')}</b>: 진과 레몬을 미리 섞어 셰이커에 준비해 두면 자정에 스파클링 와인만 부으면 돼요.</li>
          <li><b>${r('kir-royal')}</b>: 잔에 카시스를 미리 넣어 두고 자정에 스파클링 와인을 채워요. 붉은 색이라 사진이 예뻐요.</li>
          <li><b>무알콜</b>: ${r('cranberry-sparkler')}를 같은 플루트 잔에 담으면 모두가 같은 잔으로 건배해요. 술을 안 마시는 손님이 많다면 <a href="/magazine/mocktail-party/">무알콜 칵테일 8가지</a>에서 메뉴를 더 골라 보세요.</li>
        </ul>
        <p class="note">자정 10분 전에 잔을 채워 두면 카운트다운을 놓치지 않아요. 기포가 빠지지 않게 스파클링은 1~2분 전에 부어요.</p>
        <p>남은 스파클링 와인은 전용 스토퍼로 막아 냉장고에 세워 두세요. 새해 첫날 브런치에 오렌지 주스를 섞어 ${r('mimosa')}로 마시기 좋아요.</p>
        ${buy('flute', 'stopper')}`],
      ['오래 즐기는 메뉴의 조건', `
        <p>카운트다운 파티는 시간이 길어서 식어도 맛있거나, 식탁에서 데우며 먹는 메뉴가 좋아요. ${f('charcuterie-board')}는 미리 차려 두면 손이 가지 않고, ${f('millefeuille-nabe')}는 휴대용 버너 위에서 계속 따뜻하게 먹을 수 있어요. 튀김처럼 금방 눅눅해지는 메뉴는 피하세요.</p>`],
      ['새해 맞이 작은 놀이', `
        <ul class="plist">
          <li><b>새해 다짐 카드</b>: 작은 종이에 다짐을 적어 봉투에 넣고, 내년 이맘때 열어 보기로 해요.</li>
          <li><b>올해의 한 장면</b>: 휴대폰 사진첩에서 올해 가장 좋았던 사진을 한 장씩 보여 주며 이야기해요.</li>
          <li><b>건배사 돌리기</b>: 자정 직전에 한 사람씩 한 문장 건배사를 해요.</li>
        </ul>`],
      ['귀가까지 챙기기', `
        <p>새해 첫날 새벽은 택시 잡기가 어려워요. 손님이 언제 어떻게 돌아갈지 미리 물어 두고, 대리운전이나 택시를 일찍 부르세요. 술 한 잔에 물 한 잔을 마실 수 있게 생수를 넉넉히 두고, 무알콜 메뉴도 끝까지 준비해 두면 좋아요. 연말 모임 준비물 전체는 ${p('holiday')}와 <a href="/magazine/year-end-party/">송년회 홈파티 준비</a>에서 볼 수 있어요.</p>`]
    ],
    cocktails:['french-75', 'kir-royal', 'cranberry-sparkler', 'mimosa'],
    foods:['millefeuille-nabe', 'charcuterie-board', 'tteokbokki', 'fishcake-soup'],
    memo:''
  },
  {
    id:'new-year-brunch', date:'2026-12-31', updated:'2026-12-31',
    eyebrow:'New Year Brunch',
    title:'미모사 만드는 법 · 새해 첫날 브런치 칵테일 | 지거바',
    h1:'새해 첫날 브런치, 미모사 한 잔으로 시작해요',
    desc:'미모사 황금비율 1:1과 만드는 순서, 키르 로얄 · 블러디 메리 같은 브런치 칵테일과 무알콜 메뉴, 어울리는 브런치 안주.',
    lead:'새해 첫날은 늦잠을 자고 느지막이 브런치를 먹기 좋은 날이에요. 전날 밤 남은 스파클링 와인이 있다면 오렌지 주스만 더해 미모사를 만들어 보세요. 미모사 만드는 법부터 브런치에 어울리는 칵테일과 무알콜 메뉴, 함께 차릴 음식까지 정리했어요.',
    cover:['magazine', 'new-year-brunch-cover'],
    keywords:['미모사 만드는 법', '미모사 칵테일', '브런치 칵테일', '새해 브런치', '미모사 비율'],
    sections:[
      ['미모사, 비율은 1 대 1', `
        <p>${r('mimosa')}는 스파클링 와인과 오렌지 주스를 <b>1:1</b>로 섞은 칵테일이에요. 플루트 잔 하나에 각각 75ml씩 넣으면 도수 약 ${rec('mimosa').abv}%로 가볍게 마실 수 있어요.</p>
        <ol class="steps">
          <li>스파클링 와인과 오렌지 주스를 냉장고에서 차갑게 해 둬요. 얼음은 넣지 않아요.</li>
          <li>잔을 살짝 기울여 스파클링 와인을 먼저 천천히 부어요.</li>
          <li>오렌지 주스를 위에 채우면 저을 필요 없이 자연스럽게 섞여요.</li>
        </ol>
        ${g(['c', 'mimosa', '스파클링 와인 + 오렌지 주스'])}
        <ul class="plist">
          <li><b>오렌지 주스는 과육 없는 착즙 주스</b>: 과육이 많으면 거품이 많이 올라와 넘치기 쉬워요.</li>
          <li><b>스파클링 와인은 단맛이 적은 브뤼</b>: 오렌지 주스가 달아서 드라이한 와인이 균형이 맞아요. 고르는 법은 <a href="/magazine/sparkling-wine-guide/">스파클링 와인 가이드</a>에 있어요.</li>
          <li><b>가볍게 마시려면 1:2</b>: 오렌지 주스를 늘리면 도수가 더 낮아져요.</li>
        </ul>
        <p>전날 따 둔 스파클링 와인은 스토퍼로 막아 두면 다음 날까지 기포가 꽤 남아 있어요.</p>
        ${buy('flute', 'stopper')}`],
      ['브런치에 어울리는 칵테일 3가지 더', `
        ${g(['c', 'kir-royal', '카시스로 붉은빛'], ['c', 'bloody-mary', '짭짤한 토마토'], ['c', 'aperol-spritz', '쌉쌀한 오렌지빛'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>도수</th></tr></thead><tbody>
          <tr><th scope="row">${r('kir-royal')}</th><td>${esc(ingLine('kir-royal'))}</td><td>약 ${rec('kir-royal').abv}%</td></tr>
          <tr><th scope="row">${r('bloody-mary')}</th><td>${esc(ingLine('bloody-mary'))}</td><td>약 ${rec('bloody-mary').abv}%</td></tr>
          <tr><th scope="row">${r('aperol-spritz')}</th><td>${esc(ingLine('aperol-spritz'))}</td><td>약 ${rec('aperol-spritz').abv}%</td></tr>
        </tbody></table>
        <p>남은 스파클링 와인 한 병으로 미모사와 키르 로얄을 번갈아 만들 수 있어요. 짭짤한 맛을 좋아하면 블러디 메리가 달걀 요리와 잘 맞아요.</p>`],
      ['술 없이 함께 마시는 메뉴', `
        <p>새해 첫날은 운전할 가족이나 전날 늦게까지 마신 사람도 있어요. 같은 잔에 담으면 모두 함께 건배할 수 있어요.</p>
        ${g(['c', 'cranberry-sparkler', '플루트 잔 무알콜'], ['c', 'virgin-mary', '술 없는 블러디 메리'], ['c', 'fresh-lemon-squash', '상큼한 레몬'])}
        <ul class="plist">
          <li><b>무알콜 미모사</b>: 스파클링 와인 대신 탄산수나 무알콜 스파클링 와인에 오렌지 주스를 1:1로 섞어요.</li>
          <li><b>${r('virgin-mary')}</b>: 블러디 메리에서 보드카만 뺐어요. 짭짤하고 든든해요.</li>
          <li><b>${r('cranberry-sparkler')}</b>: 붉은빛이라 미모사 옆에 두면 테이블이 화사해져요.</li>
        </ul>
        <p>무알콜 칵테일을 더 고르고 싶다면 <a href="/magazine/mocktail-party/">무알콜 칵테일 8가지</a>를 보세요.</p>`],
      ['함께 차리는 브런치', `
        <p>브런치는 달걀 요리, 빵, 과일만 있어도 상이 차요. 미모사의 오렌지 향은 짭짤한 음식, 상큼한 과일과 모두 잘 어울려요.</p>
        ${g(['f', 'rolled-omelette', '계란말이'], ['f', 'salmon', '연어 카나페'], ['f', 'fruit-platter', '과일 플래터'], ['f', 'burrata-strawberry', '딸기 부라타'])}
        <p>제철 딸기로 만드는 ${f('burrata-strawberry')}는 스파클링 와인과 특히 잘 맞아요. 준비 순서와 장보기 목록은 ${p('brunch')}에 정리했어요.</p>`]
    ],
    cocktails:['mimosa', 'kir-royal', 'bloody-mary', 'aperol-spritz'],
    foods:['rolled-omelette', 'salmon', 'fruit-platter', 'burrata-strawberry'],
    memo:''
  },
  {
    id:'rum-cocktails', date:'2027-01-05', updated:'2027-01-05',
    eyebrow:'Rum Cocktails',
    title:'럼 칵테일 추천 · 럼 종류와 집에서 만드는 8가지 | 지거바',
    h1:'럼 한 병으로 만드는 칵테일 8가지',
    desc:'화이트 · 골드 · 다크 · 스파이스드 럼 고르는 법과 모히토, 다이키리, 피냐 콜라다까지 럼 칵테일 8가지.',
    lead:'럼은 사탕수수로 만든 술이라 은은한 단맛이 있어요. 그래서 라임, 콜라, 파인애플처럼 새콤하거나 달콤한 재료와 특히 잘 어울려요. 어떤 럼을 사야 하는지부터, 잔에 붓기만 하면 되는 것과 블렌더로 가는 것까지 럼 칵테일 8가지를 골랐어요.',
    cover:['magazine', 'rum-cocktails-cover'],
    keywords:['럼 칵테일', '럼 칵테일 추천', '럼 종류', '화이트 럼 칵테일', '다크 럼 칵테일'],
    sections:[
      ['먼저, 어떤 럼을 살까요', `
        <p>럼은 숙성 기간과 색에 따라 크게 네 가지로 나눠요. 칵테일을 처음 만든다면 <b>화이트 럼 한 병</b>이면 충분해요. 이 글의 8가지 중 7가지가 화이트(라이트) 럼으로 만들어요.</p>
        <table class="ptable"><thead><tr><th>종류</th><th>맛</th><th>잘 맞는 칵테일</th></tr></thead><tbody>
          <tr><th scope="row">화이트(라이트)</th><td>투명하고 깔끔해요. 다른 재료 맛을 살려 줘요</td><td>${r('mojito')}, ${r('daiquiri')}, ${r('cuba-libre')}</td></tr>
          <tr><th scope="row">골드</th><td>통에서 숙성해 부드럽고 살짝 달콤해요</td><td>쿠바 리브레, 콜라 · 진저에일과 섞기</td></tr>
          <tr><th scope="row">다크</th><td>오래 숙성해 캐러멜 · 바닐라 향이 진해요</td><td>${r('dark-n-stormy')}, 스트레이트</td></tr>
          <tr><th scope="row">스파이스드</th><td>바닐라 · 계피 같은 향을 더했어요</td><td>콜라 · 진저에일과 섞기</td></tr>
        </tbody></table>
        <p>럼의 도수와 원료, 만드는 법은 ${s('rum', '럼 도수와 종류')}에 자세히 정리했어요.</p>`],
      ['잔에 붓기만 하면 되는 3가지', `
        <p>셰이커가 없어도 괜찮아요. 얼음을 채운 잔에 재료를 차례로 붓고 저어 주면 돼요.</p>
        ${g(['c', 'mojito', '민트 · 라임'], ['c', 'cuba-libre', '럼 + 콜라'], ['c', 'dark-n-stormy', '다크 럼 + 진저비어'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>도수</th></tr></thead><tbody>
          <tr><th scope="row">${r('mojito')}</th><td>${esc(ingLine('mojito'))}</td><td>약 ${rec('mojito').abv}%</td></tr>
          <tr><th scope="row">${r('cuba-libre')}</th><td>${esc(ingLine('cuba-libre'))}</td><td>약 ${rec('cuba-libre').abv}%</td></tr>
          <tr><th scope="row">${r('dark-n-stormy')}</th><td>${esc(ingLine('dark-n-stormy'))}</td><td>약 ${rec('dark-n-stormy').abv}%</td></tr>
        </tbody></table>
        <p class="note">모히토의 민트는 잔 바닥에서 살짝 눌러 향만 내요. 세게 으깨면 쓴맛이 나와요.</p>`],
      ['셰이커로 만드는 2가지', `
        <p>럼, 라임, 단맛 세 가지만 있으면 되는 클래식이에요. 재료는 단순하지만 셰이커로 차갑게 흔들어야 맛이 살아요.</p>
        ${g(['c', 'daiquiri', '새콤달콤 기본'], ['c', 'bacardi', '그레나딘으로 분홍빛'])}
        <ul class="plist">
          <li><b>${r('daiquiri')}</b>: 화이트 럼 · 라임주스 · 심플 시럽만으로 만들어요. 럼 칵테일의 기본이라 비율을 익히기 좋아요.</li>
          <li><b>${r('bacardi')}</b>: 다이키리에 그레나딘 시럽을 조금 넣어 분홍빛을 낸 한 잔이에요. 조주기능사 실기 표준에도 들어 있어요.</li>
        </ul>
        ${tool('shaker', 'jigger')}
        ${buy('grenadine')}`],
      ['블렌더로 가는 트로피컬 3가지', `
        <p>얼음과 함께 블렌더에 갈면 슬러시처럼 시원한 한 잔이 돼요. 파인애플 주스가 들어가서 겨울에도 여행 온 기분을 내기 좋아요.</p>
        ${g(['c', 'pina-colada', '코코넛 · 파인애플'], ['c', 'blue-hawaiian', '파란색 한 잔'], ['c', 'mai-tai', '과일 주스 여러 가지'])}
        <ul class="plist">
          <li><b>${r('pina-colada')}</b>: 화이트 럼, 코코넛 크림, 파인애플 주스를 1:1:1로 갈아요. 가장 쉬워요.</li>
          <li><b>${r('blue-hawaiian')}</b>: 블루 큐라소로 파란색을 내요. 파티 사진이 예쁘게 나와요.</li>
          <li><b>${r('mai-tai')}</b>: 과일 주스가 세 가지 들어가 맛이 풍성해요. 그레나딘 시럽을 마지막에 조금 넣어요.</li>
        </ul>
        <p class="note">블렌더가 없으면 셰이커로 흔들어 얼음 잔에 따라도 돼요. 질감은 가볍지만 맛은 비슷해요.</p>`],
      ['편의점 재료로 섞어 마시기', `
        <p>레시피가 번거로우면 럼 1, 음료 3 비율만 기억하세요. 얼음을 가득 채운 잔에 럼을 먼저 붓고 음료를 채워요.</p>
        <table class="ptable"><thead><tr><th>섞을 음료</th><th>맛</th></tr></thead><tbody>
          <tr><th scope="row">콜라 + 레몬 · 라임 한 조각</th><td>쿠바 리브레를 간단하게 즐기는 방법이에요</td></tr>
          <tr><th scope="row">진저에일</th><td>다크 · 스파이스드 럼과 잘 맞아요. 다크 앤 스토미와 비슷해요</td></tr>
          <tr><th scope="row">파인애플 주스</th><td>달콤한 열대 과일 맛이에요</td></tr>
          <tr><th scope="row">탄산수 + 라임</th><td>달지 않고 깔끔해요. 식사와 함께 마시기 좋아요</td></tr>
        </tbody></table>`],
      ['럼 칵테일과 어울리는 안주', `
        <p>라임과 열대 과일 맛이 나는 럼 칵테일은 짭짤하고 매콤한 안주, 라틴 음식과 잘 어울려요.</p>
        ${g(['f', 'nachos', '나초 & 살사'], ['f', 'fish-tacos', '라임 향 타코'], ['f', 'shrimp', '갈릭 버터 새우'])}
        <p>보드카로 만드는 칵테일은 <a href="/magazine/vodka-cocktails/">보드카 칵테일 8가지</a>에 모았어요.</p>`]
    ],
    cocktails:['mojito', 'daiquiri', 'pina-colada', 'dark-n-stormy'],
    foods:['nachos', 'fish-tacos', 'ceviche', 'shrimp'],
    memo:''
  },
  {
    id:'how-to-drink-whisky', date:'2027-01-08', updated:'2027-01-08',
    eyebrow:'How to Drink Whisky',
    title:'위스키 마시는 법 · 니트 · 온더록 · 하이볼 비율 | 지거바',
    h1:'위스키 맛있게 마시는 법, 물 몇 방울부터 시작해요',
    desc:'위스키를 니트, 온더록, 물 타서, 하이볼로 마시는 법과 비율. 잔 고르기, 어울리는 안주, 개봉 후 보관법까지.',
    lead:'위스키는 도수가 40도가 넘어서 처음엔 독하게 느껴져요. 하지만 마시는 방법을 바꾸면 같은 위스키도 훨씬 부드럽고 향이 풍부해져요. 그대로 마시기부터 얼음, 물, 탄산을 더하는 방법까지 차근차근 정리했어요.',
    cover:['magazine', 'how-to-drink-whisky-cover'],
    keywords:['위스키 마시는 법', '위스키 맛있게 먹는 법', '위스키 온더록', '위스키 물 타서', '위스키 하이볼 비율'],
    sections:[
      ['마시는 방법 한눈에 보기', `
        <table class="ptable"><thead><tr><th>방법</th><th>만드는 법</th><th>느낌</th></tr></thead><tbody>
          <tr><th scope="row">니트(스트레이트)</th><td>상온의 위스키 30ml를 그대로</td><td>향이 가장 또렷해요</td></tr>
          <tr><th scope="row">물 몇 방울</th><td>니트에 물을 몇 방울 떨어뜨려요</td><td>알코올이 줄고 숨은 향이 올라와요</td></tr>
          <tr><th scope="row">온더록</th><td>큰 얼음 하나에 위스키 30~45ml</td><td>차갑고 부드러워요. 녹을수록 순해져요</td></tr>
          <tr><th scope="row">물 타서(미즈와리)</th><td>위스키 1 : 찬물 2~2.5, 얼음</td><td>식사와 함께 마시기 좋아요</td></tr>
          <tr><th scope="row">하이볼</th><td>위스키 1 : 탄산수 3~4, 얼음</td><td>가볍고 청량해요</td></tr>
        </tbody></table>
        <p class="note">위스키 한 잔(30ml)은 알코올 양으로 소주 한 잔 반쯤이에요. 물을 곁에 두고 천천히 마셔요.</p>`],
      ['니트로 마실 때는 물 몇 방울', `
        <ol class="steps">
          <li>입구가 살짝 좁은 잔에 위스키를 20~30ml 따라요. 향이 잔 안에 모여요.</li>
          <li>바로 마시지 말고 잔을 코 가까이 대고 향을 먼저 맡아요. 너무 깊이 들이마시면 알코올이 코를 찔러요.</li>
          <li>입에 조금 머금고 혀 전체로 굴린 뒤 넘겨요.</li>
          <li>독하게 느껴지면 물을 몇 방울 떨어뜨려 다시 마셔 봐요. 향이 훨씬 풍부해져요.</li>
        </ol>
        <p>니트로는 위스키를 차갑게 하지 않아요. 차가우면 향이 닫혀서 잘 느껴지지 않아요.</p>`],
      ['온더록은 얼음이 크게', `
        <p>작은 얼음 여러 개보다 <b>큰 얼음 하나</b>가 좋아요. 천천히 녹아서 처음엔 진하게, 시간이 지날수록 순하게 마실 수 있어요. 집에서는 실리콘 얼음 틀로 큰 얼음을 만들어 두면 편해요. 얼음이 반쯤 녹을 때쯤이 가장 마시기 좋다는 사람도 많아요.</p>
        ${g(['c', 'old-fashioned', '온더록 잔 칵테일'], ['c', 'rusty-nail', '위스키 + 드람뷔'])}
        <p>온더록 잔에 조금 더 맛을 내고 싶다면 ${r('old-fashioned')}나 ${r('rusty-nail')}처럼 위스키에 단맛을 살짝 더한 칵테일도 좋아요.</p>`],
      ['물이나 탄산과 섞기', `
        <p>독한 술이 부담스럽다면 섞어 마시는 게 가장 쉬워요. 찬물과 섞는 미즈와리는 위스키 1에 물 2~2.5, 탄산수와 섞는 하이볼은 1에 3~4가 기본이에요. 위스키를 먼저 넣고 잘 저은 뒤 물이나 탄산을 채워요.</p>
        ${g(['c', 'whisky-highball', '위스키 + 탄산'], ['c', 'whiskey-sour', '레몬 · 단맛'], ['c', 'hot-toddy', '따뜻한 한 잔'])}
        <p>하이볼을 맛있게 만드는 순서와 편의점 조합은 <a href="/magazine/highball-at-home/">하이볼 만드는 법</a>에 정리했어요. 추운 날에는 따뜻한 물과 꿀, 레몬을 넣은 ${r('hot-toddy')}도 좋아요.</p>`],
      ['위스키와 어울리는 안주', `
        <p>위스키는 향이 진해서 안주도 맛이 진한 것과 잘 맞아요. 다만 너무 맵거나 짠 안주는 위스키 향을 가려요.</p>
        ${g(['f', 'cheese', '숙성 치즈'], ['f', 'chocolate', '다크초콜릿'], ['f', 'nuts', '고소한 견과'])}
        <ul class="plist">
          <li><b>스모키한 위스키</b>: ${f('smoked-duck')}, 훈제 치즈처럼 같은 훈연 향이 나는 안주</li>
          <li><b>달콤한 버번</b>: ${f('chocolate')}, 캐러멜 넛츠처럼 단맛이 있는 안주</li>
          <li><b>가벼운 블렌디드</b>: ${f('dried-snacks')}, ${f('fruit-platter')}처럼 부담 없는 안주</li>
        </ul>`],
      ['잔과 보관', `
        <p>전용 잔이 없어도 괜찮아요. 니트로 마실 때는 와인 잔처럼 입구가 좁아지는 잔이 향을 잘 모아 주고, 온더록과 하이볼은 평소 쓰는 유리컵으로 충분해요.</p>
        <p>위스키는 병을 <b>세워서</b> 보관해요. 눕혀 두면 도수 높은 술이 코르크에 닿아 마개가 상할 수 있어요. 햇빛이 들지 않는 서늘한 곳이 좋고, 뚜껑을 연 뒤 남은 양이 적어지면 공기와 닿는 면이 넓어져 향이 조금씩 빠지니 너무 오래 두지 마세요. 위스키 종류별 도수와 차이는 ${s('whisky', '위스키 도수와 종류')}에서 볼 수 있어요.</p>`]
    ],
    cocktails:['whisky-highball', 'old-fashioned', 'whiskey-sour', 'hot-toddy'],
    foods:['cheese', 'chocolate', 'nuts', 'smoked-duck'],
    memo:''
  },
  {
    id:'gin-cocktails', date:'2027-01-12', updated:'2027-01-12',
    eyebrow:'Gin Cocktails',
    title:'진 칵테일 추천 · 진토닉부터 집에서 만드는 8가지 | 지거바',
    h1:'진 한 병으로 만드는 칵테일 8가지',
    desc:'진토닉, 톰 콜린스, 김렛, 마티니, 네그로니까지 진 칵테일 8가지를 쉬운 순서로. 토닉워터 비율과 편의점 조합도.',
    lead:'진은 주니퍼 베리(노간주 열매)와 여러 허브로 향을 낸 술이에요. 상쾌한 솔 향과 시트러스 향 덕분에 레몬, 라임, 탄산과 특히 잘 어울려요. 진토닉 한 잔부터 바에서 마시는 클래식까지, 진 칵테일 8가지를 쉬운 순서로 골랐어요.',
    cover:['magazine', 'gin-cocktails-cover'],
    keywords:['진 칵테일', '진 칵테일 추천', '진 칵테일 종류', '진토닉 비율', '진 섞어 마시기'],
    sections:[
      ['잔에 붓기만 하면 되는 2가지', `
        <p>얼음을 채운 잔에 진을 붓고 탄산을 채우기만 하면 돼요. 진을 처음 산 날 바로 만들어 보세요.</p>
        ${g(['c', 'gin-tonic', '진 + 토닉워터'], ['c', 'tom-collins', '레몬 · 소다'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>도수</th></tr></thead><tbody>
          <tr><th scope="row">${r('gin-tonic')}</th><td>${esc(ingLine('gin-tonic'))}</td><td>약 ${rec('gin-tonic').abv}%</td></tr>
          <tr><th scope="row">${r('tom-collins')}</th><td>${esc(ingLine('tom-collins'))}</td><td>약 ${rec('tom-collins').abv}%</td></tr>
        </tbody></table>
        <p class="note">진토닉은 진 1, 토닉워터 2가 기본이에요. 라임을 짜 넣고 잔에 떨어뜨리면 향이 훨씬 살아나요.</p>`],
      ['셰이커로 만드는 4가지', `
        <p>레몬이나 라임에 단맛을 더해 흔드는 칵테일이에요. 새콤달콤해서 진 향이 낯선 사람도 편하게 마셔요.</p>
        ${g(['c', 'gimlet', '진 + 라임'], ['c', 'gin-fizz', '레몬 · 소다'], ['c', 'singapore-sling', '체리 브랜디'], ['c', 'french-75', '스파클링 와인'])}
        <ul class="plist">
          <li><b>${r('gimlet')}</b>: 진, 라임주스, 시럽 세 가지로 끝나요. 새콤하고 깔끔해요.</li>
          <li><b>${r('gin-fizz')}</b>: 흔든 뒤 소다수를 채워 가볍게 마셔요. 조주기능사 실기 표준이에요.</li>
          <li><b>${r('singapore-sling')}</b>: 체리 브랜디로 붉은빛을 내요. 역시 실기 표준이에요.</li>
          <li><b>${r('french-75')}</b>: 진과 레몬을 흔들어 스파클링 와인을 채워요. 기념일 건배주로 좋아요.</li>
        </ul>
        ${tool('shaker', 'jigger')}`],
      ['진 향을 그대로 즐기는 2가지', `
        <p>진의 향을 좋아하게 됐다면 도수가 높은 클래식에 도전해 보세요. 재료를 얼음과 저어 차갑게 만들어요.</p>
        ${g(['c', 'martini', '진 + 드라이 베르무트'], ['c', 'negroni', '쌉쌀한 붉은 한 잔'])}
        <ul class="plist">
          <li><b>${r('martini')}</b>: 진 60ml에 드라이 베르무트 10ml. 도수가 약 ${rec('martini').abv}%로 높아서 작은 잔으로 천천히 마셔요.</li>
          <li><b>${r('negroni')}</b>: 진, 캄파리, 스위트 베르무트를 1:1:1로 넣어요. 쌉쌀한 맛이 식전주로 잘 어울려요.</li>
        </ul>
        ${buy('martini')}`],
      ['편의점 재료로 섞어 마시기', `
        <p>진 1, 음료 2~3 비율이면 무엇과 섞어도 크게 실패하지 않아요.</p>
        <table class="ptable"><thead><tr><th>섞을 음료</th><th>맛</th></tr></thead><tbody>
          <tr><th scope="row">토닉워터 + 라임</th><td>가장 기본인 진토닉이에요</td></tr>
          <tr><th scope="row">탄산수 + 레몬</th><td>달지 않고 진 향이 또렷해요</td></tr>
          <tr><th scope="row">자몽 주스 · 자몽 에이드</th><td>쌉쌀한 맛이 진의 허브 향과 잘 맞아요</td></tr>
          <tr><th scope="row">진저에일</th><td>생강 향이 더해져 따뜻한 느낌이 나요</td></tr>
        </tbody></table>
        <p>진의 도수와 종류별 차이는 ${s('gin', '진 도수와 종류')}에 정리했어요. 럼으로 만드는 칵테일은 <a href="/magazine/rum-cocktails/">럼 칵테일 8가지</a>에서 볼 수 있어요.</p>`],
      ['진 칵테일과 어울리는 안주', `
        <p>허브 향이 나는 진 칵테일은 짭짤한 해산물, 튀김과 잘 어울려요.</p>
        ${g(['f', 'salmon', '연어 카나페'], ['f', 'karaage', '가라아게'], ['f', 'olives', '마리네이드 올리브'])}`]
    ],
    cocktails:['gin-tonic', 'gimlet', 'martini', 'negroni'],
    foods:['salmon', 'karaage', 'olives', 'shrimp'],
    memo:''
  },
  {
    id:'seollal-gift-liquor', date:'2027-01-15', updated:'2027-01-15',
    eyebrow:'Seollal Gifts',
    title:'설 선물 술 고르는 법 · 부모님 전통주 · 위스키 | 지거바',
    h1:'설 선물로 술을 고른다면, 우리 술부터 보세요',
    desc:'부모님과 어른께 드리는 설 선물 술 고르는 법. 증류식 소주 · 약주 · 과실주 등 전통주와 위스키, 주문 시기와 함께 드릴 것.',
    lead:'설에는 부모님과 어른께 드릴 선물을 고르게 돼요. 술은 상에 올려 함께 나눌 수 있어서 명절 선물로 잘 어울려요. 어른들 입맛에 맞는 우리 술을 중심으로, 받는 분과 상황에 맞게 고르는 법을 정리했어요.',
    cover:['magazine', 'seollal-gift-liquor-cover'],
    keywords:['설 선물 술', '명절 술 선물', '부모님 술 선물', '전통주 선물', '설 선물 추천'],
    sections:[
      ['받는 분을 먼저 떠올려요', `
        <table class="ptable"><thead><tr><th>받는 분</th><th>추천</th><th>이유</th></tr></thead><tbody>
          <tr><th scope="row">소주를 즐기는 아버지</th><td>증류식 소주</td><td>익숙한 소주와 비슷하지만 향과 맛이 깊어요</td></tr>
          <tr><th scope="row">술을 가볍게 드시는 어머니</th><td>과실주, 약주 · 청주</td><td>도수가 낮고 향이 부드러워요</td></tr>
          <tr><th scope="row">가족이 모두 함께</th><td>약주 · 청주, 막걸리</td><td>명절 음식 상에 바로 올리기 좋아요</td></tr>
          <tr><th scope="row">양주를 좋아하는 분</th><td>위스키</td><td>오래 두고 조금씩 드실 수 있어요</td></tr>
        </tbody></table>`],
      ['우리 술 종류 알아 두기', `
        <ul class="plist">
          <li><b>증류식 소주</b>: 쌀이나 보리로 빚은 술을 증류해 만들어요. 도수가 높고 향이 진해서 조금씩 음미하며 마셔요. ${s('soju', '소주 종류와 도수')}</li>
          <li><b>약주 · 청주</b>: 맑게 거른 우리 술이에요. 도수 13~16% 안팎으로 명절 음식과 잘 맞고, 차례주로도 써요. ${s('yakju', '청주 · 약주')}</li>
          <li><b>과실주</b>: 복분자, 오미자, 사과처럼 과일로 빚어 새콤달콤해요. 술을 많이 안 드시는 분께 좋아요.</li>
          <li><b>막걸리</b>: 친근하지만 생막걸리는 유통기한이 짧아요. 선물로는 살균 막걸리나 프리미엄 막걸리가 좋아요. ${s('takju', '막걸리 종류')}</li>
        </ul>`],
      ['선물 고를 때 볼 것', `
        <ul class="plist">
          <li><b>도수</b>: 술을 자주 드시지 않는 분께는 높은 도수보다 15% 안팎이 부담 없어요.</li>
          <li><b>용량</b>: 큰 병 하나보다 작은 병 두세 가지를 묶은 세트가 여러 맛을 보기 좋아요.</li>
          <li><b>포장</b>: 명절 선물은 상자와 보자기 포장이 있는 제품이 들고 가기 편해요.</li>
          <li><b>보관</b>: 생막걸리처럼 냉장이 필요한 술은 바로 드실 수 있는지 미리 확인해요.</li>
        </ul>
        <p class="note">우리나라는 술을 온라인으로 팔 수 없지만, 전통주는 예외라서 온라인 주문과 택배 배송이 돼요. 설 연휴 전에는 택배 마감이 빨라지니 1~2주 일찍 주문하세요.</p>`],
      ['우리 술로 만드는 칵테일도 있어요', `
        <p>선물 받은 전통주는 그대로 마셔도 좋지만, 칵테일로 만들면 젊은 가족도 함께 즐길 수 있어요. 조주기능사 실기 표준에는 우리 술로 만드는 칵테일이 다섯 가지 들어 있어요.</p>
        ${g(['c', 'gochang', '복분자주 + 스프라이트'], ['c', 'puppy-love', '안동소주 + 사과'], ['c', 'jindo', '진도 홍주'])}
        <p>${r('gochang')}는 복분자주에 트리플 섹과 스프라이트를 더해 도수 약 ${rec('gochang').abv}%로 가볍게 마셔요. 인삼주로 만드는 ${r('geumsan')}, 감홍로로 만드는 ${r('healing')}도 레시피 페이지에서 볼 수 있어요.</p>`],
      ['함께 드리면 좋은 것', `
        <ul class="plist">
          <li><b>잔</b>: 전통주용 작은 잔 세트를 함께 드리면 선물이 한층 정성스러워 보여요.</li>
          <li><b>안주</b>: 육포, 견과처럼 오래 두고 먹을 수 있는 안주를 곁들여요. ${f('dried-snacks')}, ${f('nuts')}</li>
          <li><b>짧은 카드</b>: 어떤 술인지, 어떻게 마시면 좋은지 한 줄 적어 드리면 더 반가워하세요.</li>
        </ul>
        <p>와인, 위스키 선물을 예산별로 고르는 법은 <a href="/magazine/year-end-gift-liquor/">술 선물 고르는 법</a>에서 볼 수 있어요.</p>`]
    ],
    cocktails:['gochang', 'puppy-love', 'jindo', 'geumsan'],
    foods:['beef-jeon', 'suyuk', 'dried-snacks', 'nuts'],
    memo:''
  },
  {
    id:'korean-cocktails', date:'2027-01-19', updated:'2027-01-19',
    eyebrow:'Korean Spirits Cocktails',
    title:'전통주 칵테일 5가지 · 조주기능사 실기 우리술 레시피 | 지거바',
    h1:'우리 술로 만드는 칵테일 5가지',
    desc:'금산, 진도, 풋사랑, 힐링, 고창. 조주기능사 실기 표준 전통주 칵테일 5가지의 재료와 만드는 법, 외우는 요령.',
    lead:'칵테일은 서양 술로만 만드는 게 아니에요. 인삼주, 홍주, 안동소주, 복분자주 같은 우리 술로도 맛있는 칵테일을 만들 수 있어요. 조주기능사 실기 표준에 들어 있는 전통주 칵테일 5가지를 재료와 만드는 법, 외우는 요령까지 정리했어요.',
    cover:['magazine', 'korean-cocktails-cover'],
    keywords:['전통주 칵테일', '우리술 칵테일', '조주기능사 실기 전통주', '금산 칵테일', '고창 칵테일'],
    sections:[
      ['5가지 한눈에 보기', `
        ${g(['c', 'geumsan', '금산 인삼주'], ['c', 'jindo', '진도 홍주'], ['c', 'puppy-love', '안동소주'], ['c', 'healing', '감홍로'])}
        <table class="ptable"><thead><tr><th>칵테일</th><th>재료</th><th>기법</th><th>도수</th></tr></thead><tbody>
          <tr><th scope="row">${r('geumsan')}</th><td>${esc(ingLine('geumsan'))}</td><td>${rec('geumsan').method}</td><td>약 ${rec('geumsan').abv}%</td></tr>
          <tr><th scope="row">${r('jindo')}</th><td>${esc(ingLine('jindo'))}</td><td>${rec('jindo').method}</td><td>약 ${rec('jindo').abv}%</td></tr>
          <tr><th scope="row">${r('puppy-love')}</th><td>${esc(ingLine('puppy-love'))}</td><td>${rec('puppy-love').method}</td><td>약 ${rec('puppy-love').abv}%</td></tr>
          <tr><th scope="row">${r('healing')}</th><td>${esc(ingLine('healing'))}</td><td>${rec('healing').method}</td><td>약 ${rec('healing').abv}%</td></tr>
          <tr><th scope="row">${r('gochang')}</th><td>${esc(ingLine('gochang'))}</td><td>${rec('gochang').method}</td><td>약 ${rec('gochang').abv}%</td></tr>
        </tbody></table>`],
      ['베이스가 되는 우리 술', `
        <ul class="plist">
          <li><b>금산 인삼주</b>: 충남 금산의 인삼으로 빚은 술이에요. 쌉쌀한 인삼 향을 커피 리큐르와 사과 향이 감싸요.</li>
          <li><b>진도 홍주</b>: 지초라는 식물 뿌리로 붉은색을 낸 전남 진도의 증류주예요. 칵테일도 붉은빛이 나요.</li>
          <li><b>안동소주</b>: 경북 안동의 증류식 소주예요. 깔끔한 맛에 사과 향 리큐르를 더해 풋사과처럼 상큼해요.</li>
          <li><b>감홍로</b>: 약재를 넣어 내린 전통 증류주로, 은은한 단맛과 붉은 빛깔이 있어요.</li>
          <li><b>선운산 복분자주</b>: 전북 고창의 복분자로 빚은 과실주예요. 스프라이트를 더해 가볍게 마셔요.</li>
        </ul>
        <p>우리 술의 종류와 도수는 ${s('soju', '소주')}, ${s('yakju', '청주 · 약주')}, ${s('takju', '막걸리')} 페이지에서 볼 수 있어요.</p>`],
      ['헷갈리지 않게 외우는 요령', `
        <ul class="plist">
          <li><b>스터는 고창 하나</b>: 다섯 가지 중 ${r('gochang')}만 스터, 나머지 넷은 모두 셰이크예요.</li>
          <li><b>잔도 고창만 달라요</b>: 고창은 플루트 잔, 나머지는 칵테일(마티니) 잔이에요.</li>
          <li><b>애플 퍼커는 금산 · 풋사랑</b>: 사과 맛 리큐르가 들어가는 건 두 가지예요. 풋사랑은 '풋사과'로 기억해요.</li>
          <li><b>베이스 이름 = 칵테일 이름</b>: 금산 인삼주는 금산, 진도 홍주는 진도, 선운산 복분자주는 고창(선운산이 있는 지역)이에요.</li>
        </ul>
        <p class="note">레시피 페이지마다 실기 표준 계량과 잔, 장식을 정리해 두었어요. 필기 시험 준비는 <a href="/quiz/">조주기능사 필기 모의고사</a>에서 할 수 있어요.</p>
        ${tool('shaker', 'jigger')}`],
      ['재료 구하기와 집에서 연습하기', `
        <p>전통주는 온라인으로 주문할 수 있어서 지역 술도 구하기 어렵지 않아요. 다섯 병을 다 사기 부담스럽다면 먼저 연습량이 많은 셰이크 칵테일 하나를 골라, 남은 술은 스트레이트나 탄산수와 섞어 마셔 보세요. 시험 연습이라면 맛보다 계량과 순서, 기법을 정확히 지키는 게 중요해요.</p>`],
      ['우리 술 칵테일과 어울리는 안주', `
        <p>우리 술로 만든 칵테일은 한식 안주와도 잘 어울려요.</p>
        ${g(['f', 'beef-jeon', '육전'], ['f', 'octopus', '문어숙회'], ['f', 'acorn-jelly', '도토리묵무침'])}
        <p>설 선물로 전통주를 고른다면 <a href="/magazine/seollal-gift-liquor/">설 선물 술 고르는 법</a>도 함께 보세요.</p>`]
    ],
    cocktails:['geumsan', 'jindo', 'puppy-love', 'healing', 'gochang'],
    foods:['beef-jeon', 'octopus', 'acorn-jelly', 'pajeon'],
    memo:''
  },
  {
    id:'seollal-food-pairing', date:'2027-01-22', updated:'2027-01-22',
    eyebrow:'Seollal Pairing',
    title:'설 명절 음식과 어울리는 술 · 전 · 갈비찜 · 수육 | 지거바',
    h1:'설 명절 상에 어울리는 술, 음식별로 골라요',
    desc:'전에는 막걸리, 갈비찜엔 레드와인, 수육엔 청주. 설 명절 음식별로 어울리는 술과 남은 술, 아이도 함께 마실 음료.',
    lead:'설 명절 상에는 기름진 전부터 달콤 짭짤한 갈비찜, 담백한 수육까지 맛이 다른 음식이 한꺼번에 올라와요. 음식마다 어울리는 술이 달라서, 한두 가지만 준비해도 상이 훨씬 즐거워져요. 명절 음식별로 어울리는 술을 정리했어요.',
    cover:['magazine', 'seollal-food-pairing-cover'],
    keywords:['명절 음식 술', '설날 술', '전과 어울리는 술', '갈비찜 와인', '차례주'],
    sections:[
      ['음식별 어울리는 술', `
        <table class="ptable"><thead><tr><th>음식</th><th>어울리는 술</th><th>이유</th></tr></thead><tbody>
          <tr><th scope="row">전 · 부침개</th><td>막걸리, 하이볼</td><td>탄산과 산미가 기름진 맛을 씻어 줘요</td></tr>
          <tr><th scope="row">갈비찜</th><td>가벼운 레드와인, 청주</td><td>달콤 짭짤한 양념과 과일 향이 잘 맞아요</td></tr>
          <tr><th scope="row">수육 · 편육</th><td>청주 · 약주, 소주</td><td>담백한 고기 맛을 가리지 않아요</td></tr>
          <tr><th scope="row">잡채 · 나물</th><td>청주, 가벼운 화이트 와인</td><td>은은한 맛끼리 어울려요</td></tr>
          <tr><th scope="row">떡국</th><td>청주 · 약주</td><td>새해 아침 한 잔으로 부담 없어요</td></tr>
        </tbody></table>`],
      ['전에는 막걸리가 짝꿍이에요', `
        <p>기름에 지진 전은 막걸리와 가장 잘 어울려요. 막걸리의 산미와 탄산이 입안의 기름기를 정리해 줘요. 막걸리를 안 드시는 분께는 탄산이 있는 하이볼이나 탄산수를 곁들여도 좋아요.</p>
        ${g(['f', 'beef-jeon', '육전'], ['f', 'potato-pancake', '감자전'], ['f', 'pajeon', '김치파전'])}
        <p class="note">남은 전은 기름을 두르지 않은 팬에 약불로 데우거나 에어프라이어에 돌리면 바삭함이 돌아와요. 전자레인지는 눅눅해져요.</p>`],
      ['갈비찜과 수육', `
        <p>달콤 짭짤한 갈비찜에는 떫은맛이 강하지 않은 가벼운 레드와인이 잘 맞아요. 와인이 낯선 어른들께는 청주를 살짝 차갑게 드려도 좋아요. 담백한 ${f('suyuk')}에는 맑은 청주나 소주처럼 깔끔한 술이 고기 맛을 살려요.</p>
        ${g(['f', 'suyuk', '수육'], ['f', 'jokbal', '족발 플레이트'], ['f', 'octopus', '문어숙회'])}`],
      ['차례주와 남은 술', `
        <p>차례에는 보통 맑은 청주를 올려요. 차례를 지낸 뒤 가족이 나눠 마시는 술을 음복주라고 해요. 남은 청주는 뚜껑을 꼭 닫아 냉장고에 세워 두고 일주일쯤 안에 마시는 게 좋아요. 요리에 넣으면 고기 잡내를 잡아 줘서, 명절 뒤 고기 요리에 쓰기 좋아요.</p>
        <p>청주와 약주의 차이, 도수는 ${s('yakju', '청주 · 약주')}에 정리했어요. 남은 청주나 복분자주로는 ${r('gochang')} 같은 칵테일도 만들 수 있어요.</p>`],
      ['아이와 운전하는 가족도 함께', `
        <p>명절에는 아이들과 운전할 가족도 함께 상에 앉아요. 식혜나 수정과를 차갑게 준비하면 모두가 같은 상에서 건배할 수 있어요. 무알콜 칵테일은 <a href="/magazine/mocktail-party/">무알콜 칵테일 8가지</a>에서 고를 수 있어요.</p>
        <p class="note">귀성길, 귀경길 운전 전에는 한 잔도 마시지 않아요. 전날 늦게까지 마셨다면 다음 날 아침까지 알코올이 남아 있을 수 있어요.</p>
        <p>가족 모임 준비물 전체는 ${p('family')}에서 볼 수 있어요.</p>`]
    ],
    cocktails:['whisky-highball', 'gochang', 'cranberry-sparkler', 'shirley-temple'],
    foods:['beef-jeon', 'potato-pancake', 'suyuk', 'pajeon'],
    memo:''
  }
  ];
}
